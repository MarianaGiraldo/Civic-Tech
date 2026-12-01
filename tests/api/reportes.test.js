import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../api/_lib/db.js';
import { cuerpoReporte, limpiarEventos, P, proyectar, vecinoConConsentimiento } from './ayudas.js';
import { usarEnviadorFalso } from './falsos/enviador-push.js';
import { nuevoToken, usarApi } from './servidor.js';

const pedir = usarApi();
usarEnviadorFalso();

beforeEach(limpiarEventos);

const reportar = async (token, cambios) =>
  pedir('/reportes', { metodo: 'POST', token, cuerpo: await cuerpoReporte(cambios) });

describe('POST /reportes (US-01)', () => {
  it('responde 201 con evento_id, sumado, vecinos_avisados y contador, y guarda reporte y evento', async () => {
    const { token, id } = await vecinoConConsentimiento(pedir);

    const { status, cuerpo } = await reportar(token, { gravedad: 'ALTA', precision_m: 8.5 });

    expect(status).toBe(201);
    expect(cuerpo).toEqual({ evento_id: expect.any(String), sumado: false, vecinos_avisados: 0, contador: 1 });
    const [evento] = await db()`
      select gravedad, estado, vence_en - creado_en as vida, st_y(ubicacion::geometry) as lat
      from evento where id = ${cuerpo.evento_id}`;
    expect(evento).toMatchObject({ gravedad: 'ALTA', estado: 'ACTIVO', lat: expect.closeTo(4.6381, 6) });
    expect(evento.vida).toBe('01:00:00');
    const reportes = await db()`select dispositivo_id, gravedad, precision_m, punto_manual from reporte where evento_id = ${cuerpo.evento_id}`;
    expect(reportes).toEqual([{ dispositivo_id: id, gravedad: 'ALTA', precision_m: 8.5, punto_manual: false }]);
  });

  it('acepta un reporte con punto marcado a mano y sin precisión', async () => {
    const { token } = await vecinoConConsentimiento(pedir);

    const { status, cuerpo } = await reportar(token, { punto_manual: true, precision_m: null });

    expect(status).toBe(201);
    const [reporte] = await db()`select precision_m, punto_manual from reporte where evento_id = ${cuerpo.evento_id}`;
    expect(reporte).toEqual({ precision_m: null, punto_manual: true });
  });

  it('responde 403 sin consentimiento y no guarda nada', async () => {
    const token = await nuevoToken(pedir);

    expect((await reportar(token)).status).toBe(403);
    expect(await db()`select id from reporte`).toHaveLength(0);
  });

  it('responde 401 sin token', async () => {
    expect((await pedir('/reportes', { metodo: 'POST', cuerpo: await cuerpoReporte() })).status).toBe(401);
  });

  it.each([
    ['sin gravedad', { gravedad: undefined }],
    ['con una gravedad que no existe', { gravedad: 'URGENTE' }],
    ['sin categoría', { categoria_id: undefined }],
    ['con una categoría que no existe', { categoria_id: 999 }],
    ['sin latitud', { lat: undefined }],
    ['con una latitud fuera de rango', { lat: 91 }],
    ['con una longitud fuera de rango', { lon: -181 }],
    ['con una precisión negativa', { precision_m: -1 }],
    ['con punto_manual que no es booleano', { punto_manual: 'si' }],
  ])('responde 422 %s y no guarda nada', async (_caso, cambios) => {
    const { token } = await vecinoConConsentimiento(pedir);

    expect((await reportar(token, cambios)).status).toBe(422);
    expect(await db()`select id from reporte`).toHaveLength(0);
  });

  describe('límite de 5 reportes en 10 minutos (D22, RNF-12)', () => {
    it('el sexto responde 429 y no se guarda', async () => {
      const { token, id } = await vecinoConConsentimiento(pedir);
      for (let i = 0; i < 5; i++) expect((await reportar(token)).status).toBe(201);

      const sexto = await reportar(token);

      expect(sexto.status).toBe(429);
      const [{ total }] = await db()`select count(*)::int as total from reporte where dispositivo_id = ${id}`;
      expect(total).toBe(5);
    });

    it('los reportes de hace más de 10 minutos no cuentan', async () => {
      const { token, id } = await vecinoConConsentimiento(pedir);
      for (let i = 0; i < 5; i++) await reportar(token);
      await db()`update reporte set creado_en = now() - interval '10 minutes 1 second' where dispositivo_id = ${id}`;

      expect((await reportar(token)).status).toBe(201);
    });

    it('el límite es por dispositivo', async () => {
      const a = await vecinoConConsentimiento(pedir);
      const b = await vecinoConConsentimiento(pedir);
      for (let i = 0; i < 5; i++) await reportar(a.token);

      expect((await reportar(b.token)).status).toBe(201);
    });

    it('seis reportes simultáneos del mismo dispositivo guardan solo cinco', async () => {
      const { token, id } = await vecinoConConsentimiento(pedir);

      const respuestas = await Promise.all(Array.from({ length: 6 }, () => reportar(token)));

      expect(respuestas.map((r) => r.status).sort()).toEqual([201, 201, 201, 201, 201, 429]);
      const [{ total }] = await db()`select count(*)::int as total from reporte where dispositivo_id = ${id}`;
      expect(total).toBe(5);
    });
  });
});

describe('POST /reportes agrupa (US-04)', () => {
  it('un reporte a 30 m de la misma categoría responde sumado = true con el mismo evento y contador 2', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const b = await vecinoConConsentimiento(pedir);
    const primero = await reportar(a.token, { categoria: 'incendio' });

    const { status, cuerpo } = await reportar(b.token, { categoria: 'incendio', ...(await proyectar(P, 30)) });

    expect(status).toBe(201);
    expect(cuerpo).toEqual({ evento_id: primero.cuerpo.evento_id, sumado: true, vecinos_avisados: 0, contador: 2 });
  });

  it('un reporte que se suma cuenta para el límite del dispositivo', async () => {
    const a = await vecinoConConsentimiento(pedir);
    for (let i = 0; i < 5; i++) await reportar(a.token, { categoria: 'incendio' });
    const [{ eventos }] = await db()`select count(*)::int as eventos from evento`;
    expect(eventos).toBe(1);

    expect((await reportar(a.token, { categoria: 'incendio' })).status).toBe(429);
  });
});

describe('Sin operador (ADR 0001)', () => {
  it.each(['PATCH', 'DELETE'])('no hay %s sobre /reportes', async (metodo) => {
    const { token } = await vecinoConConsentimiento(pedir);

    expect((await pedir('/reportes', { metodo, token })).status).toBe(405);
  });
});
