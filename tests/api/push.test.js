import { afterEach, describe, expect, it, vi } from 'vitest';
import { usarEnviadorFalso } from './falsos/enviador-push.js';
import { nuevoToken, usarApi } from './servidor.js';

const pedir = usarApi();
const enviador = usarEnviadorFalso();

const suscripcion = (endpoint = 'https://push.ejemplo/abc') => ({
  endpoint,
  keys: { p256dh: 'clave-p256dh', auth: 'clave-auth' },
});

afterEach(() => vi.unstubAllEnvs());

describe('GET /push/clave-publica', () => {
  it('responde 200 con la llave pública VAPID de las variables de entorno', async () => {
    vi.stubEnv('VAPID_PUBLIC_KEY', 'BPublicaDePrueba');
    const token = await nuevoToken(pedir);

    const { status, cuerpo } = await pedir('/push/clave-publica', { token });

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ clave: 'BPublicaDePrueba' });
  });

  it('responde 503 si el servidor no tiene llaves VAPID', async () => {
    vi.stubEnv('VAPID_PUBLIC_KEY', '');
    const token = await nuevoToken(pedir);

    expect((await pedir('/push/clave-publica', { token })).status).toBe(503);
  });

  it('responde 401 sin token', async () => {
    expect((await pedir('/push/clave-publica')).status).toBe(401);
  });
});

describe('POST /push/prueba', () => {
  it('envía una notificación de prueba a la suscripción recibida y responde 200', async () => {
    const token = await nuevoToken(pedir);

    const { status, cuerpo } = await pedir('/push/prueba', { metodo: 'POST', token, cuerpo: suscripcion() });

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ ok: true, status: 201, caducada: false });
    expect(enviador.llamadas).toHaveLength(1);
    const [{ suscripcion: enviada, payload }] = enviador.llamadas;
    expect(enviada).toEqual(suscripcion());
    expect(payload).toEqual({ titulo: expect.any(String), cuerpo: expect.any(String), url: '/' });
  });

  it.each([404, 410])('detecta la suscripción caducada cuando el servicio responde %i', async (codigo) => {
    const token = await nuevoToken(pedir);
    enviador.responderCon('https://push.ejemplo/vieja', codigo);

    const { status, cuerpo } = await pedir('/push/prueba', {
      metodo: 'POST',
      token,
      cuerpo: suscripcion('https://push.ejemplo/vieja'),
    });

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ ok: false, status: codigo, caducada: true });
  });

  it('informa la falla del servicio sin marcarla como caducada', async () => {
    const token = await nuevoToken(pedir);
    enviador.responderCon('https://push.ejemplo/falla', 500);

    const { cuerpo } = await pedir('/push/prueba', { metodo: 'POST', token, cuerpo: suscripcion('https://push.ejemplo/falla') });

    expect(cuerpo).toEqual({ ok: false, status: 500, caducada: false });
  });

  it.each([
    ['sin endpoint', { keys: { p256dh: 'a', auth: 'b' } }],
    ['con un endpoint que no es https', { endpoint: 'http://push.ejemplo/x', keys: { p256dh: 'a', auth: 'b' } }],
    ['sin llaves', { endpoint: 'https://push.ejemplo/x' }],
  ])('responde 422 %s y no envía nada', async (_caso, cuerpo) => {
    const token = await nuevoToken(pedir);

    expect((await pedir('/push/prueba', { metodo: 'POST', token, cuerpo })).status).toBe(422);
    expect(enviador.llamadas).toHaveLength(0);
  });

  it('responde 401 sin token', async () => {
    expect((await pedir('/push/prueba', { metodo: 'POST', cuerpo: suscripcion() })).status).toBe(401);
  });
});
