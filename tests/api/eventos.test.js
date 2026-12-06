import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../api/_lib/db.js';
import { cuerpoReporte, limpiarEventos, nuevoDispositivo, P, proyectar, registrarReporte, vecinoConConsentimiento } from './ayudas.js';
import { usarEnviadorFalso } from './falsos/enviador-push.js';
import { nuevoToken, usarApi } from './servidor.js';

const pedir = usarApi();
usarEnviadorFalso();

beforeEach(limpiarEventos);

async function crearEvento(token, { categoria = 'incendio', gravedad = 'MEDIA', punto = P } = {}) {
  const { cuerpo } = await pedir('/reportes', {
    metodo: 'POST',
    token,
    cuerpo: await cuerpoReporte({ categoria, gravedad, lat: punto.lat, lon: punto.lon }),
  });
  return cuerpo.evento_id;
}

const cerca = (token, { lat = P.lat, lon = P.lon, radio = 1000 } = {}) =>
  pedir(`/eventos?lat=${lat}&lon=${lon}&radio=${radio}`, { token });

describe('GET /eventos (US-17)', () => {
  it('responde 200 solo con los ACTIVOS dentro del radio, del más cercano al más lejano, con contador', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const b = await vecinoConConsentimiento(pedir);
    const lejos = await crearEvento(a.token, { punto: await proyectar(P, 800) });
    const medio = await crearEvento(a.token, { categoria: 'seguridad', punto: await proyectar(P, 300, 90) });
    const junto = await crearEvento(a.token, { categoria: 'accidente_transito', gravedad: 'ALTA', punto: await proyectar(P, 20, 180) });
    await crearEvento(b.token, { categoria: 'accidente_transito', punto: await proyectar(P, 25, 180) }); // se suma a "junto"
    await crearEvento(a.token, { punto: await proyectar(P, 1500) }); // fuera del radio

    const { status, cuerpo } = await cerca(a.token);

    expect(status).toBe(200);
    expect(cuerpo.map((e) => e.id)).toEqual([junto, medio, lejos]);
    expect(cuerpo[0]).toEqual({
      id: junto,
      categoria: { codigo: 'accidente_transito', nombre: 'Accidente de tránsito', icono: 'auto', muestra_123: false },
      gravedad: 'ALTA',
      estado: 'ACTIVO',
      lat: expect.any(Number),
      lon: expect.any(Number),
      distancia_m: expect.any(Number),
      contador: 2,
      creado_en: expect.any(String),
      vence_en: expect.any(String),
    });
    expect(cuerpo[0].distancia_m).toBeCloseTo(20, 0);
    expect(cuerpo[2].contador).toBe(1);
  });

  it('no muestra un evento VENCIDO ni uno ACTIVO con vence_en pasado aunque el job no haya corrido', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const vencido = await crearEvento(a.token, { categoria: 'incendio' });
    const pasado = await crearEvento(a.token, { categoria: 'seguridad' });
    const vivo = await crearEvento(a.token, { categoria: 'infraestructura' });
    await db()`update evento set estado = 'VENCIDO', vencido_en = now(), motivo_vencimiento = 'ya_no_esta' where id = ${vencido}`;
    await db()`update evento set vence_en = now() - interval '1 second' where id = ${pasado}`;

    const { cuerpo } = await cerca(a.token);

    expect(cuerpo.map((e) => e.id)).toEqual([vivo]);
  });

  it('nunca devuelve la zona de ninguna suscripción', async () => {
    const a = await vecinoConConsentimiento(pedir);
    await crearEvento(a.token);

    const { cuerpo } = await cerca(a.token);

    expect(JSON.stringify(cuerpo)).not.toMatch(/zona|radio_m|endpoint/);
  });

  it.each([
    ['sin lat', 'lon=-74&radio=500'],
    ['con lat que no es número', 'lat=abc&lon=-74&radio=500'],
    ['con lon fuera de rango', 'lat=4&lon=200&radio=500'],
    ['con radio 0', 'lat=4&lon=-74&radio=0'],
    ['con radio mayor a 5000', 'lat=4&lon=-74&radio=5001'],
  ])('responde 422 %s', async (_caso, consulta) => {
    const token = await nuevoToken(pedir);

    expect((await pedir(`/eventos?${consulta}`, { token })).status).toBe(422);
  });

  it('devuelve como máximo 50 eventos y quedan los más cercanos, en orden', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const dispositivoId = await nuevoDispositivo();
    const ids = [];
    for (let i = 0; i < 52; i++) {
      // 90 m entre eventos (más que los 50 m de agrupación) hacia el norte.
      const { evento_id: id } = await registrarReporte({ dispositivoId, punto: await proyectar(P, 90 * (i + 1)) });
      ids.push(id);
    }

    const { status, cuerpo } = await cerca(a.token, { radio: 5000 });

    expect(status).toBe(200);
    expect(cuerpo).toHaveLength(50);
    expect(cuerpo.map((e) => e.id)).toEqual(ids.slice(0, 50));
  });

  it('con 50 o menos eventos no recorta nada', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const dispositivoId = await nuevoDispositivo();
    for (let i = 0; i < 50; i++) await registrarReporte({ dispositivoId, punto: await proyectar(P, 90 * (i + 1)) });

    expect((await cerca(a.token, { radio: 5000 })).cuerpo).toHaveLength(50);
  });

  it('sin radio usa 1000 m', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const dentro = await crearEvento(a.token, { punto: await proyectar(P, 900) });
    await crearEvento(a.token, { categoria: 'seguridad', punto: await proyectar(P, 1100) });

    const { cuerpo } = await pedir(`/eventos?lat=${P.lat}&lon=${P.lon}`, { token: a.token });

    expect(cuerpo.map((e) => e.id)).toEqual([dentro]);
  });

  it('responde 401 sin token', async () => {
    expect((await pedir(`/eventos?lat=${P.lat}&lon=${P.lon}`)).status).toBe(401);
  });
});

describe('GET /eventos/{id} (US-17)', () => {
  it('responde 200 con estado, contador y mi_confirmacion null', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const id = await crearEvento(a.token, { gravedad: 'ALTA' });

    const { status, cuerpo } = await pedir(`/eventos/${id}`, { token: a.token });

    expect(status).toBe(200);
    expect(cuerpo).toEqual({
      id,
      categoria: { codigo: 'incendio', nombre: 'Incendio', icono: 'llama', muestra_123: true },
      gravedad: 'ALTA',
      estado: 'ACTIVO',
      lat: expect.closeTo(P.lat, 6),
      lon: expect.closeTo(P.lon, 6),
      contador: 1,
      creado_en: expect.any(String),
      vence_en: expect.any(String),
      vencido_en: null,
      motivo_vencimiento: null,
      mi_confirmacion: null,
    });
  });

  it('un evento con vence_en pasado responde 200 como VENCIDO aunque el job no haya corrido', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const id = await crearEvento(a.token);
    await db()`update evento set vence_en = now() - interval '1 minute' where id = ${id}`;

    const { status, cuerpo } = await pedir(`/eventos/${id}`, { token: a.token });

    expect(status).toBe(200);
    expect(cuerpo.estado).toBe('VENCIDO');
  });

  it('un evento VENCIDO también responde 200, con su motivo', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const id = await crearEvento(a.token);
    await db()`update evento set estado = 'VENCIDO', vencido_en = now(), motivo_vencimiento = 'sin_confirmaciones' where id = ${id}`;

    const { status, cuerpo } = await pedir(`/eventos/${id}`, { token: a.token });

    expect(status).toBe(200);
    expect(cuerpo).toMatchObject({ estado: 'VENCIDO', motivo_vencimiento: 'sin_confirmaciones', vencido_en: expect.any(String) });
  });

  it('devuelve la confirmación actual del dispositivo que pregunta', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const b = await vecinoConConsentimiento(pedir);
    const id = await crearEvento(a.token);
    await db()`insert into confirmacion (evento_id, dispositivo_id, tipo) values (${id}, ${b.id}, 'ya_no_esta')`;

    expect((await pedir(`/eventos/${id}`, { token: b.token })).cuerpo.mi_confirmacion).toBe('ya_no_esta');
    expect((await pedir(`/eventos/${id}`, { token: a.token })).cuerpo.mi_confirmacion).toBeNull();
  });

  it.each([['un id que no existe', randomUUID()], ['un id que no es uuid', 'abc']])('responde 404 con %s', async (_caso, id) => {
    const token = await nuevoToken(pedir);

    expect((await pedir(`/eventos/${id}`, { token })).status).toBe(404);
  });

  it('responde 401 sin token', async () => {
    expect((await pedir(`/eventos/${randomUUID()}`)).status).toBe(401);
  });
});

describe('Sin operador (ADR 0001, ADR 0007)', () => {
  it.each(['PATCH', 'DELETE', 'PUT'])('no hay %s sobre /eventos/{id}', async (metodo) => {
    const a = await vecinoConConsentimiento(pedir);
    const id = await crearEvento(a.token);

    expect((await pedir(`/eventos/${id}`, { metodo, token: a.token, cuerpo: { estado: 'VENCIDO' } })).status).toBe(405);
  });

  it.each(['PATCH', 'DELETE', 'POST'])('no hay %s sobre /eventos', async (metodo) => {
    const token = await nuevoToken(pedir);

    expect((await pedir('/eventos', { metodo, token })).status).toBe(405);
  });
});
