// US-22: una sola alerta push a los vecinos en el radio (seam 1 del #1, con el enviador falso).
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../api/_lib/db.js';
import { cuerpoReporte, limpiarEventos, P, proyectar, vecinoConConsentimiento } from './ayudas.js';
import { usarEnviadorFalso } from './falsos/enviador-push.js';
import { usarApi } from './servidor.js';

const pedir = usarApi();
const enviador = usarEnviadorFalso();

beforeEach(async () => {
  await limpiarEventos();
  await db()`delete from suscripcion_alerta`;
});

let numero = 0;
/** Vecino suscrito con la zona en `zona` y radio `radio_m`. Devuelve { token, id, endpoint }. */
async function vecinoSuscrito(zona, radio_m = 500) {
  const vecino = await vecinoConConsentimiento(pedir);
  const endpoint = `https://fcm.googleapis.com/fcm/send/${++numero}`;
  const { status } = await pedir('/alertas/suscripcion', {
    metodo: 'PUT',
    token: vecino.token,
    cuerpo: { radio_m, zona, push: { endpoint, keys: { p256dh: 'p', auth: 'a' } } },
  });
  expect(status).toBe(200);
  return { ...vecino, endpoint };
}

/** El redondeo de la zona a 3 decimales la mueve hasta ~78 m: los vecinos se ubican sobre puntos ya redondeados. */
const Z = { lat: 4.638, lon: -74.084 };

const reportar = async (token, cambios = {}) =>
  pedir('/reportes', { metodo: 'POST', token, cuerpo: await cuerpoReporte({ categoria: 'incendio', gravedad: 'ALTA', ...cambios }) });

const notificaciones = () => db()`select evento_id, suscripcion_id, enviado_en, ok from notificacion order by enviado_en`;

describe('Alertas al crear un evento (US-22)', () => {
  it('avisa a la zona a 400 m con radio 500, con el texto y la ruta del detalle, y guarda la notificación', async () => {
    const vecino = await vecinoSuscrito(Z, 500);
    const reportante = await vecinoConConsentimiento(pedir);
    const punto = await proyectar(Z, 400, 90);

    const { status, cuerpo } = await reportar(reportante.token, punto);

    expect(status).toBe(201);
    expect(cuerpo.vecinos_avisados).toBe(1);
    expect(enviador.llamadas).toEqual([
      {
        suscripcion: { endpoint: vecino.endpoint, keys: { p256dh: 'p', auth: 'a' } },
        payload: {
          titulo: 'Incendio a 400 m',
          cuerpo: 'Gravedad alta. Reporte nuevo cerca de tu zona. Toca para ver el detalle.',
          url: `/eventos/${cuerpo.evento_id}`,
        },
      },
    ]);
    const [{ id: suscripcionId }] = await db()`select id from suscripcion_alerta where dispositivo_id = ${vecino.id}`;
    expect(await notificaciones()).toEqual([
      { evento_id: cuerpo.evento_id, suscripcion_id: suscripcionId, enviado_en: expect.any(Date), ok: true },
    ]);
  });

  it.each([0, 45, 135, 225])('avisa a una zona a exactamente 500 m con radio 500 (azimut %i°)', async (azimut) => {
    await vecinoSuscrito(Z, 500);
    const reportante = await vecinoConConsentimiento(pedir);

    const { cuerpo } = await reportar(reportante.token, await proyectar(Z, 500, azimut));

    expect(cuerpo.vecinos_avisados).toBe(1);
  });

  it('no avisa a una zona a 500,01 m con radio 500', async () => {
    await vecinoSuscrito(Z, 500);
    const reportante = await vecinoConConsentimiento(pedir);

    const { cuerpo } = await reportar(reportante.token, await proyectar(Z, 500.01, 45));

    expect(cuerpo.vecinos_avisados).toBe(0);
  });

  it('no avisa a una zona a 600 m con radio 500, pero sí con radio 1000', async () => {
    const cerca = await vecinoSuscrito(Z, 500);
    const lejos = await vecinoSuscrito(Z, 1000);
    const reportante = await vecinoConConsentimiento(pedir);

    const { cuerpo } = await reportar(reportante.token, await proyectar(Z, 600, 0));

    expect(cuerpo.vecinos_avisados).toBe(1);
    expect(enviador.llamadas.map((l) => l.suscripcion.endpoint)).toEqual([lejos.endpoint]);
    expect(enviador.llamadas.map((l) => l.suscripcion.endpoint)).not.toContain(cerca.endpoint);
  });

  it('no avisa al dispositivo que reportó aunque su zona esté dentro del radio', async () => {
    const vecino = await vecinoSuscrito(Z, 500);

    const { cuerpo } = await reportar(vecino.token, Z);

    expect(cuerpo.vecinos_avisados).toBe(0);
    expect(enviador.llamadas).toHaveLength(0);
  });

  it('no avisa a una suscripción con activa = false', async () => {
    const vecino = await vecinoSuscrito(Z, 500);
    await db()`update suscripcion_alerta set activa = false where dispositivo_id = ${vecino.id}`;
    const reportante = await vecinoConConsentimiento(pedir);

    const { cuerpo } = await reportar(reportante.token, Z);

    expect(cuerpo.vecinos_avisados).toBe(0);
    expect(enviador.llamadas).toHaveLength(0);
  });

  it('no avisa a quien borró su zona', async () => {
    const vecino = await vecinoSuscrito(Z, 500);
    await pedir('/alertas/suscripcion', { metodo: 'DELETE', token: vecino.token });
    const reportante = await vecinoConConsentimiento(pedir);

    await reportar(reportante.token, Z);

    expect(enviador.llamadas).toHaveLength(0);
  });

  it('un reporte que se suma no llama al enviador y responde vecinos_avisados = 0 (ADR 0006)', async () => {
    await vecinoSuscrito(Z, 500);
    const a = await vecinoConConsentimiento(pedir);
    const b = await vecinoConConsentimiento(pedir);
    await reportar(a.token, Z);
    enviador.llamadas.length = 0;

    const { cuerpo } = await reportar(b.token, await proyectar(Z, 20));

    expect(cuerpo).toMatchObject({ sumado: true, vecinos_avisados: 0 });
    expect(enviador.llamadas).toHaveLength(0);
    expect(await notificaciones()).toHaveLength(1);
  });

  it('si el evento anterior venció, el reporte en el mismo sitio crea otro evento y sí avisa', async () => {
    await vecinoSuscrito(Z, 500);
    const a = await vecinoConConsentimiento(pedir);
    const b = await vecinoConConsentimiento(pedir);
    const primero = await reportar(a.token, Z);
    await db()`update evento set vence_en = now() - interval '1 second' where id = ${primero.cuerpo.evento_id}`;

    const { cuerpo } = await reportar(b.token, await proyectar(Z, 10));

    expect(cuerpo).toMatchObject({ sumado: false, vecinos_avisados: 1 });
    expect(enviador.llamadas).toHaveLength(2);
  });

  it('dos reportes simultáneos del mismo incidente envían una sola alerta', async () => {
    await vecinoSuscrito(Z, 500);
    const a = await vecinoConConsentimiento(pedir);
    const b = await vecinoConConsentimiento(pedir);
    const punto = await proyectar(Z, 20);

    const respuestas = await Promise.all([reportar(a.token, Z), reportar(b.token, punto)]);

    expect(respuestas.map((r) => r.cuerpo.sumado).sort()).toEqual([false, true]);
    expect(enviador.llamadas).toHaveLength(1);
  });

  it.each([404, 410])('si el servicio responde %i guarda ok = false y borra la suscripción', async (codigo) => {
    const vecino = await vecinoSuscrito(Z, 500);
    enviador.responderCon(vecino.endpoint, codigo);
    const reportante = await vecinoConConsentimiento(pedir);

    const { status, cuerpo } = await reportar(reportante.token, Z);

    expect(status).toBe(201);
    expect(cuerpo.vecinos_avisados).toBe(0);
    expect(await notificaciones()).toEqual([
      { evento_id: cuerpo.evento_id, suscripcion_id: null, enviado_en: expect.any(Date), ok: false },
    ]);
    expect(await db()`select id from suscripcion_alerta where dispositivo_id = ${vecino.id}`).toHaveLength(0);
  });

  it.each([500, 0])('si el servicio falla con %i guarda ok = false, no reintenta, no la cuenta y el reporte responde 201', async (codigo) => {
    const falla = await vecinoSuscrito(Z, 500);
    await vecinoSuscrito(Z, 1000);
    enviador.responderCon(falla.endpoint, codigo);
    const reportante = await vecinoConConsentimiento(pedir);

    const { status, cuerpo } = await reportar(reportante.token, Z);

    expect(status).toBe(201);
    expect(cuerpo.vecinos_avisados).toBe(1);
    expect(enviador.llamadas.filter((l) => l.suscripcion.endpoint === falla.endpoint)).toHaveLength(1);
    expect((await notificaciones()).map((n) => n.ok).sort()).toEqual([false, true]);
    expect(await db()`select id from suscripcion_alerta where dispositivo_id = ${falla.id}`).toHaveLength(1);
  });

  it('si el enviador lanza un error, el reporte se guarda igual y responde 201', async () => {
    const vecino = await vecinoSuscrito(Z, 500);
    enviador.lanzarCon(vecino.endpoint);
    const reportante = await vecinoConConsentimiento(pedir);

    const { status, cuerpo } = await reportar(reportante.token, Z);

    expect(status).toBe(201);
    expect(cuerpo.vecinos_avisados).toBe(0);
    expect(await db()`select id from reporte where evento_id = ${cuerpo.evento_id}`).toHaveLength(1);
  });

  it('guarda enviado_en para medir la latencia (RNF-14)', async () => {
    await vecinoSuscrito(Z, 500);
    const reportante = await vecinoConConsentimiento(pedir);

    await reportar(reportante.token, Z);

    const [{ segundos }] = await db()`
      select extract(epoch from n.enviado_en - e.creado_en)::float as segundos
      from notificacion n join evento e on e.id = n.evento_id`;
    expect(segundos).toBeGreaterThanOrEqual(0);
    expect(segundos).toBeLessThan(30);
  });

  it.each([
    ['BAJA', 'accidente_transito', 'Accidente de tránsito a 730 m', 'Gravedad baja. Reporte nuevo cerca de tu zona. Toca para ver el detalle.'],
    ['MEDIA', 'seguridad', 'Incidente de seguridad a 730 m', 'Gravedad media. Reporte nuevo cerca de tu zona. Toca para ver el detalle.'],
  ])('el texto lleva la categoría, la distancia y la gravedad %s en palabras (pantalla 09)', async (gravedad, categoria, titulo, cuerpo) => {
    await vecinoSuscrito(Z, 1000);
    const reportante = await vecinoConConsentimiento(pedir);

    await reportar(reportante.token, { categoria, gravedad, ...(await proyectar(Z, 733, 45)) });

    expect(enviador.llamadas[0].payload).toMatchObject({ titulo, cuerpo });
  });
});
