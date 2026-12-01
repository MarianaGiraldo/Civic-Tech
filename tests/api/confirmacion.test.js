// US-24: "Sigue ahí" y "Ya no está" (ADR 0007), seam 1 del #1.
import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../api/_lib/db.js';
import { cuerpoReporte, limpiarEventos, vecinoConConsentimiento } from './ayudas.js';
import { usarEnviadorFalso } from './falsos/enviador-push.js';
import { nuevoToken, usarApi } from './servidor.js';

const pedir = usarApi();
usarEnviadorFalso();

beforeEach(limpiarEventos);

/** A crea un evento; devuelve su id. */
async function eventoDe(vecino) {
  const { cuerpo } = await pedir('/reportes', { metodo: 'POST', token: vecino.token, cuerpo: await cuerpoReporte() });
  return cuerpo.evento_id;
}

const confirmar = (vecino, id, tipo) =>
  pedir(`/eventos/${id}/confirmacion`, { metodo: 'PUT', token: vecino.token, cuerpo: { tipo } });

/** Deja vence_en del evento a 5 minutos, para ver si una confirmación lo corre. */
const acortar = (id) => db()`update evento set vence_en = now() + interval '5 minutes' where id = ${id}`;

const venceEn = async (id) => (await db()`select vence_en from evento where id = ${id}`)[0].vence_en;
const minutosRestantes = async (id) => ((await venceEn(id)).getTime() - Date.now()) / 60_000;
const filas = (id, vecino) => db()`select tipo, primer_sigue_ahi_en from confirmacion where evento_id = ${id} and dispositivo_id = ${vecino.id}`;

describe('PUT /eventos/{id}/confirmacion (US-24)', () => {
  it('el primer "Sigue ahí" responde 200 ACTIVO, sube el contador a 2 y corre vence_en a ahora + 60 min', async () => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await acortar(id);

    const { status, cuerpo } = await confirmar(b, id, 'sigue_ahi');

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ estado: 'ACTIVO', contador: 2, vence_en: expect.any(String), mi_confirmacion: 'sigue_ahi' });
    expect(await minutosRestantes(id)).toBeGreaterThan(59);
    const [fila] = await filas(id, b);
    expect(fila.primer_sigue_ahi_en).toEqual(expect.any(Date));
  });

  it('repetir "Sigue ahí" responde 200, no cambia nada y no corre vence_en (ADR 0007)', async () => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await confirmar(b, id, 'sigue_ahi');
    const [antes] = await filas(id, b);
    await acortar(id);
    const vence = await venceEn(id);

    const { status, cuerpo } = await confirmar(b, id, 'sigue_ahi');

    expect(status).toBe(200);
    expect(cuerpo.contador).toBe(2);
    expect(await venceEn(id)).toEqual(vence);
    expect(await filas(id, b)).toEqual([antes]);
  });

  it('cambiar a "Ya no está" responde 200 (no 409): una sola fila, el contador baja y el evento sigue ACTIVO', async () => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await confirmar(b, id, 'sigue_ahi');

    const { status, cuerpo } = await confirmar(b, id, 'ya_no_esta');

    expect(status).toBe(200);
    expect(cuerpo).toMatchObject({ estado: 'ACTIVO', contador: 1, mi_confirmacion: 'ya_no_esta' });
    expect(await filas(id, b)).toEqual([{ tipo: 'ya_no_esta', primer_sigue_ahi_en: expect.any(Date) }]);
  });

  it('"Ya no está" y después "Sigue ahí" corre vence_en, porque es su primer "Sigue ahí"', async () => {
    const [a, c] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await confirmar(c, id, 'ya_no_esta');
    expect((await filas(id, c))[0].primer_sigue_ahi_en).toBeNull();
    await acortar(id);

    const { cuerpo } = await confirmar(c, id, 'sigue_ahi');

    expect(cuerpo).toMatchObject({ estado: 'ACTIVO', contador: 2 });
    expect(await minutosRestantes(id)).toBeGreaterThan(59);
  });

  it('"Sigue ahí" → "Ya no está" → "Sigue ahí" no vuelve a correr vence_en, pero el contador sube', async () => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await confirmar(b, id, 'sigue_ahi');
    const [{ primer_sigue_ahi_en: primero }] = await filas(id, b);
    await confirmar(b, id, 'ya_no_esta');
    await acortar(id);
    const vence = await venceEn(id);

    const { cuerpo } = await confirmar(b, id, 'sigue_ahi');

    expect(cuerpo.contador).toBe(2);
    expect(await venceEn(id)).toEqual(vence);
    expect((await filas(id, b))[0].primer_sigue_ahi_en).toEqual(primero);
  });

  it('el contador no cuenta dos veces a quien reportó y además dice "Sigue ahí"', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const id = await eventoDe(a);

    const { cuerpo } = await confirmar(a, id, 'sigue_ahi');

    expect(cuerpo.contador).toBe(1);
  });

  it('dos dispositivos distintos con "Ya no está" vencen el evento en la misma transacción', async () => {
    const [a, b, c] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await confirmar(b, id, 'ya_no_esta');

    const { status, cuerpo } = await confirmar(c, id, 'ya_no_esta');

    expect(status).toBe(200);
    expect(cuerpo.estado).toBe('VENCIDO');
    const [evento] = await db()`select estado, motivo_vencimiento, vencido_en from evento where id = ${id}`;
    expect(evento).toEqual({ estado: 'VENCIDO', motivo_vencimiento: 'ya_no_esta', vencido_en: expect.any(Date) });
    const lista = await pedir(`/eventos?lat=4.6381&lon=-74.084`, { token: a.token });
    expect(lista.cuerpo.map((e) => e.id)).not.toContain(id);
  });

  it('quien reportó también puede decir "Ya no está" y cuenta como uno de los dos', async () => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await confirmar(a, id, 'ya_no_esta');

    const { cuerpo } = await confirmar(b, id, 'ya_no_esta');

    expect(cuerpo.estado).toBe('VENCIDO');
  });

  it('el mismo dispositivo con "Ya no está" dos veces no vence el evento', async () => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await confirmar(b, id, 'ya_no_esta');

    const { status, cuerpo } = await confirmar(b, id, 'ya_no_esta');

    expect(status).toBe(200);
    expect(cuerpo.estado).toBe('ACTIVO');
  });

  it('un "Ya no está" que después cambió a "Sigue ahí" ya no cuenta para vencer', async () => {
    const [a, b, c] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await confirmar(b, id, 'ya_no_esta');
    await confirmar(b, id, 'sigue_ahi');

    const { cuerpo } = await confirmar(c, id, 'ya_no_esta');

    expect(cuerpo.estado).toBe('ACTIVO');
  });

  it('GET /eventos/{id} devuelve mi_confirmacion con el tipo actual', async () => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await confirmar(b, id, 'sigue_ahi');
    await confirmar(b, id, 'ya_no_esta');

    expect((await pedir(`/eventos/${id}`, { token: b.token })).cuerpo.mi_confirmacion).toBe('ya_no_esta');
  });

  it.each([
    ['VENCIDO', (id) => db()`update evento set estado = 'VENCIDO', vencido_en = now(), motivo_vencimiento = 'sin_confirmaciones' where id = ${id}`],
    ['ACTIVO con vence_en pasado', (id) => db()`update evento set vence_en = now() - interval '1 second' where id = ${id}`],
  ])('sobre un evento %s responde 410 y no guarda nada', async (_caso, vencer) => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);
    await vencer(id);

    expect((await confirmar(b, id, 'sigue_ahi')).status).toBe(410);
    expect(await filas(id, b)).toHaveLength(0);
  });

  it('responde 403 sin consentimiento', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const id = await eventoDe(a);
    const token = await nuevoToken(pedir);

    expect((await pedir(`/eventos/${id}/confirmacion`, { metodo: 'PUT', token, cuerpo: { tipo: 'sigue_ahi' } })).status).toBe(403);
  });

  it.each([['un id que no existe', randomUUID()], ['un id que no es uuid', 'abc']])('responde 404 con %s', async (_caso, id) => {
    const b = await vecinoConConsentimiento(pedir);

    expect((await confirmar(b, id, 'sigue_ahi')).status).toBe(404);
  });

  it.each([['otro tipo', 'tal_vez'], ['sin tipo', undefined]])('responde 422 con %s', async (_caso, tipo) => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);

    expect((await confirmar(b, id, tipo)).status).toBe(422);
    expect(await filas(id, b)).toHaveLength(0);
  });

  it('responde 401 sin token', async () => {
    expect((await pedir(`/eventos/${randomUUID()}/confirmacion`, { metodo: 'PUT', cuerpo: { tipo: 'sigue_ahi' } })).status).toBe(401);
  });

  it('no hay POST (ADR 0007)', async () => {
    const [a, b] = [await vecinoConConsentimiento(pedir), await vecinoConConsentimiento(pedir)];
    const id = await eventoDe(a);

    expect((await pedir(`/eventos/${id}/confirmacion`, { metodo: 'POST', token: b.token, cuerpo: { tipo: 'sigue_ahi' } })).status).toBe(405);
  });
});
