import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../api/_lib/db.js';
import { vecinoConConsentimiento } from './ayudas.js';
import { nuevoToken, usarApi } from './servidor.js';

const pedir = usarApi();

beforeEach(async () => {
  await db()`delete from notificacion`;
  await db()`delete from suscripcion_alerta`;
});

const PUSH = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'p256', auth: 'aut' } };
const guardar = (token, cuerpo) => pedir('/alertas/suscripcion', { metodo: 'PUT', token, cuerpo });
const leer = (token) => pedir('/alertas/suscripcion', { token });

describe('PUT /alertas/suscripcion (US-23)', () => {
  it('responde 200 y guarda la zona redondeada a 3 decimales, con el radio y la suscripción push', async () => {
    const { token, id } = await vecinoConConsentimiento(pedir);

    const { status, cuerpo } = await guardar(token, { radio_m: 1000, zona: { lat: 4.638149, lon: -74.084487 }, push: PUSH });

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ zona: { lat: 4.638, lon: -74.084 }, radio_m: 1000, activa: true, actualizado_en: expect.any(String) });
    const [fila] = await db()`
      select st_y(zona::geometry) as lat, st_x(zona::geometry) as lon, radio_m, endpoint, p256dh, auth, activa
      from suscripcion_alerta where dispositivo_id = ${id}`;
    expect(fila).toEqual({ lat: 4.638, lon: -74.084, radio_m: 1000, endpoint: PUSH.endpoint, p256dh: 'p256', auth: 'aut', activa: true });
  });

  it('el radio es 500 m si no se envía', async () => {
    const { token } = await vecinoConConsentimiento(pedir);

    const { cuerpo } = await guardar(token, { zona: { lat: 4.6, lon: -74.08 }, push: PUSH });

    expect(cuerpo.radio_m).toBe(500);
  });

  it('cambiar solo el radio no mueve la zona', async () => {
    const { token } = await vecinoConConsentimiento(pedir);
    await guardar(token, { radio_m: 500, zona: { lat: 4.6381, lon: -74.0844 }, push: PUSH });

    const { status, cuerpo } = await guardar(token, { radio_m: 300 });

    expect(status).toBe(200);
    expect(cuerpo).toMatchObject({ zona: { lat: 4.638, lon: -74.084 }, radio_m: 300 });
  });

  it('"Usar mi ubicación actual" reemplaza la zona, redondeada', async () => {
    const { token } = await vecinoConConsentimiento(pedir);
    await guardar(token, { radio_m: 500, zona: { lat: 4.6381, lon: -74.0844 }, push: PUSH });

    const { cuerpo } = await guardar(token, { radio_m: 500, zona: { lat: 4.70119, lon: -74.04155 } });

    expect(cuerpo.zona).toEqual({ lat: 4.701, lon: -74.042 });
  });

  it('una suscripción push nueva reemplaza la anterior y la vuelve a activar', async () => {
    const { token, id } = await vecinoConConsentimiento(pedir);
    await guardar(token, { zona: { lat: 4.6, lon: -74.08 }, push: PUSH });
    await db()`update suscripcion_alerta set activa = false where dispositivo_id = ${id}`;

    await guardar(token, { push: { endpoint: 'https://fcm.googleapis.com/fcm/send/nuevo', keys: { p256dh: 'x', auth: 'y' } } });

    const [fila] = await db()`select endpoint, activa from suscripcion_alerta where dispositivo_id = ${id}`;
    expect(fila).toEqual({ endpoint: 'https://fcm.googleapis.com/fcm/send/nuevo', activa: true });
  });

  it.each([300, 500, 1000])('acepta el radio %i', async (radio_m) => {
    const { token } = await vecinoConConsentimiento(pedir);

    expect((await guardar(token, { radio_m, zona: { lat: 4.6, lon: -74.08 }, push: PUSH })).status).toBe(200);
  });

  it.each([
    ['radio 700', { radio_m: 700, zona: { lat: 4.6, lon: -74.08 }, push: PUSH }],
    ['radio como texto', { radio_m: '500', zona: { lat: 4.6, lon: -74.08 }, push: PUSH }],
    ['sin zona la primera vez', { radio_m: 500, push: PUSH }],
    ['sin push la primera vez', { radio_m: 500, zona: { lat: 4.6, lon: -74.08 } }],
    ['con zona fuera de rango', { radio_m: 500, zona: { lat: 95, lon: -74.08 }, push: PUSH }],
    ['con push sin https', { radio_m: 500, zona: { lat: 4.6, lon: -74.08 }, push: { ...PUSH, endpoint: 'http://x' } }],
    ['con push a un host que no es de push', { radio_m: 500, zona: { lat: 4.6, lon: -74.08 }, push: { ...PUSH, endpoint: 'https://ejemplo.com/recibe' } }],
  ])('responde 422 con %s y no guarda nada', async (_caso, cuerpo) => {
    const { token, id } = await vecinoConConsentimiento(pedir);

    expect((await guardar(token, cuerpo)).status).toBe(422);
    expect(await db()`select id from suscripcion_alerta where dispositivo_id = ${id}`).toHaveLength(0);
  });

  it('con radio inválido no cambia una suscripción que ya existía', async () => {
    const { token } = await vecinoConConsentimiento(pedir);
    await guardar(token, { radio_m: 500, zona: { lat: 4.6, lon: -74.08 }, push: PUSH });

    expect((await guardar(token, { radio_m: 700 })).status).toBe(422);
    expect((await leer(token)).cuerpo.radio_m).toBe(500);
  });

  it('responde 403 sin consentimiento', async () => {
    const token = await nuevoToken(pedir);

    expect((await guardar(token, { radio_m: 500, zona: { lat: 4.6, lon: -74.08 }, push: PUSH })).status).toBe(403);
  });

  it('responde 403 si el dispositivo rechazó el aviso', async () => {
    const token = await nuevoToken(pedir);
    const { cuerpo: aviso } = await pedir('/aviso-privacidad/vigente', { token });
    await pedir('/consentimientos', { metodo: 'POST', token, cuerpo: { version_aviso: aviso.version, aceptado: false } });

    expect((await guardar(token, { radio_m: 500, zona: { lat: 4.6, lon: -74.08 }, push: PUSH })).status).toBe(403);
  });

  it('responde 401 sin token', async () => {
    expect((await guardar(undefined, { radio_m: 500 })).status).toBe(401);
  });
});

describe('GET /alertas/suscripcion (US-23)', () => {
  it('devuelve la zona y el radio del propio dispositivo', async () => {
    const { token } = await vecinoConConsentimiento(pedir);
    await guardar(token, { radio_m: 300, zona: { lat: 4.6381, lon: -74.0844 }, push: PUSH });

    const { status, cuerpo } = await leer(token);

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ zona: { lat: 4.638, lon: -74.084 }, radio_m: 300, activa: true, actualizado_en: expect.any(String) });
    expect(JSON.stringify(cuerpo)).not.toMatch(/endpoint|p256dh|auth/);
  });

  it('nunca devuelve la zona de otro dispositivo (RNF-15)', async () => {
    const a = await vecinoConConsentimiento(pedir);
    const b = await vecinoConConsentimiento(pedir);
    await guardar(a.token, { radio_m: 300, zona: { lat: 4.6381, lon: -74.0844 }, push: PUSH });

    expect((await leer(b.token)).status).toBe(404);
  });

  it('responde 404 si no hay suscripción', async () => {
    const token = await nuevoToken(pedir);

    expect((await leer(token)).status).toBe(404);
  });

  it('responde 401 sin token', async () => {
    expect((await leer()).status).toBe(401);
  });
});

describe('DELETE /alertas/suscripcion (US-10, US-23)', () => {
  it('responde 204, borra la zona y después GET responde 404', async () => {
    const { token, id } = await vecinoConConsentimiento(pedir);
    await guardar(token, { radio_m: 500, zona: { lat: 4.6, lon: -74.08 }, push: PUSH });

    const { status } = await pedir('/alertas/suscripcion', { metodo: 'DELETE', token });

    expect(status).toBe(204);
    expect((await leer(token)).status).toBe(404);
    expect(await db()`select id from suscripcion_alerta where dispositivo_id = ${id}`).toHaveLength(0);
  });

  it('responde 204 aunque no hubiera suscripción', async () => {
    const token = await nuevoToken(pedir);

    expect((await pedir('/alertas/suscripcion', { metodo: 'DELETE', token })).status).toBe(204);
  });

  it('se puede borrar sin consentimiento (retirar los datos siempre está permitido)', async () => {
    const { token } = await vecinoConConsentimiento(pedir);
    await guardar(token, { radio_m: 500, zona: { lat: 4.6, lon: -74.08 }, push: PUSH });
    const { cuerpo: aviso } = await pedir('/aviso-privacidad/vigente', { token });
    await pedir('/consentimientos', { metodo: 'POST', token, cuerpo: { version_aviso: aviso.version, aceptado: false } });

    expect((await pedir('/alertas/suscripcion', { metodo: 'DELETE', token })).status).toBe(204);
  });

  it('responde 401 sin token', async () => {
    expect((await pedir('/alertas/suscripcion', { metodo: 'DELETE' })).status).toBe(401);
  });
});
