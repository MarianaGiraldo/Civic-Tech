// Suscripción a las alertas del dispositivo (US-23): zona, radio y suscripción push.
// La zona se guarda redondeada a 3 decimales (unos 100 m) y solo la ve su dispositivo (D19, RNF-15).
import { protegido } from '../../_lib/auth.js';
import { conConsentimiento } from '../../_lib/consentimiento.js';
import { db } from '../../_lib/db.js';
import { json, leerJson } from '../../_lib/http.js';
import { leerSuscripcion } from '../../_lib/push.js';

const RADIOS = [300, 500, 1000];
const RADIO_POR_DEFECTO = 500;

const redondear = (grados) => Math.round(grados * 1000) / 1000;

function leerZona(zona) {
  const { lat, lon } = zona ?? {};
  const valido = (n, max) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= max;
  if (!valido(lat, 90) || !valido(lon, 180)) return null;
  return { lat: redondear(lat), lon: redondear(lon) };
}

const columnas = (sql) => sql`
  extensions.st_y(zona::extensions.geometry) as lat,
  extensions.st_x(zona::extensions.geometry) as lon,
  radio_m, activa, actualizado_en`;

const respuesta = ({ lat, lon, radio_m, activa, actualizado_en }) => ({ zona: { lat, lon }, radio_m, activa, actualizado_en });

/** GET /api/v1/alertas/suscripcion: la del propio dispositivo, o 404. */
export const GET = protegido(async (_request, dispositivoId) => {
  const sql = db();
  const [fila] = await sql`select ${columnas(sql)} from suscripcion_alerta where dispositivo_id = ${dispositivoId}`;
  if (!fila) return json(404, { error: 'No tienes alertas activas' });
  return json(200, respuesta(fila));
});

/**
 * PUT /api/v1/alertas/suscripcion con { radio_m?, zona?: { lat, lon }, push?: PushSubscription.toJSON() }.
 * La primera vez exige zona y push. Después, lo que no llega no cambia: cambiar el radio no mueve la zona.
 */
export const PUT = conConsentimiento(async (request, dispositivoId) => {
  const cuerpo = await leerJson(request);
  if (cuerpo.radio_m !== undefined && !RADIOS.includes(cuerpo.radio_m)) {
    return json(422, { error: `radio_m debe ser ${RADIOS.join(', ')}` });
  }
  const zona = cuerpo.zona === undefined ? undefined : leerZona(cuerpo.zona);
  if (zona === null) return json(422, { error: 'zona debe tener lat y lon válidas' });
  const push = cuerpo.push === undefined ? undefined : leerSuscripcion(cuerpo.push);
  if (push === null) return json(422, { error: 'push debe ser una suscripción push válida' });

  const sql = db();
  const punto = zona && sql`extensions.st_setsrid(extensions.st_makepoint(${zona.lon}, ${zona.lat}), 4326)::extensions.geography`;
  const [existente] = await sql`select id from suscripcion_alerta where dispositivo_id = ${dispositivoId}`;

  let fila;
  if (!existente) {
    if (!zona || !push) return json(422, { error: 'La primera vez hacen falta la zona y la suscripción push' });
    [fila] = await sql`
      insert into suscripcion_alerta (dispositivo_id, zona, radio_m, endpoint, p256dh, auth)
      values (${dispositivoId}, ${punto}, ${cuerpo.radio_m ?? RADIO_POR_DEFECTO}, ${push.endpoint}, ${push.keys.p256dh}, ${push.keys.auth})
      on conflict (dispositivo_id) do update set
        zona = excluded.zona, radio_m = excluded.radio_m, endpoint = excluded.endpoint,
        p256dh = excluded.p256dh, auth = excluded.auth, activa = true, actualizado_en = now()
      returning ${columnas(sql)}`;
  } else {
    [fila] = await sql`
      update suscripcion_alerta set
        radio_m = ${cuerpo.radio_m ?? sql`radio_m`},
        zona = ${punto ?? sql`zona`},
        endpoint = ${push?.endpoint ?? sql`endpoint`},
        p256dh = ${push?.keys.p256dh ?? sql`p256dh`},
        auth = ${push?.keys.auth ?? sql`auth`},
        activa = ${push ? true : sql`activa`},
        actualizado_en = now()
      where dispositivo_id = ${dispositivoId}
      returning ${columnas(sql)}`;
    // Se borró entre la consulta y la actualización: que la PWA vuelva a empezar.
    if (!fila) return json(404, { error: 'No tienes alertas activas' });
  }
  return json(200, respuesta(fila));
});

/** DELETE /api/v1/alertas/suscripcion: borra la zona y deja de enviar alertas (US-10). Siempre 204. */
export const DELETE = protegido(async (_request, dispositivoId) => {
  await db()`delete from suscripcion_alerta where dispositivo_id = ${dispositivoId}`;
  return new Response(null, { status: 204 });
});
