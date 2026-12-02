// Envío de Web Push. Los manejadores usan `enviarPush(suscripcion, payload) → { ok, status }`;
// en producción lo implementa `web-push` con las llaves VAPID del entorno, y las pruebas
// instalan un enviador falso con `usarEnviador` (#1, "Enviador de push como interfaz").
import webpush from 'web-push';

let enviadorDePrueba = null;

/** Reemplaza el enviador real (solo pruebas). Con null vuelve a usar web-push. */
export function usarEnviador(enviador) {
  enviadorDePrueba = enviador;
}

/** Suscripción con la forma de PushSubscription.toJSON(): { endpoint, keys: { p256dh, auth } }. */
export function enviarPush(suscripcion, payload) {
  return (enviadorDePrueba ?? enviarConWebPush)(suscripcion, payload);
}

/** El servicio de push respondió que la suscripción ya no existe: hay que borrarla. */
export const estaCaducada = (status) => status === 404 || status === 410;

// Solo los servicios de push de los navegadores. Sin esta lista, un token bastaría para que el
// servidor mande peticiones a cualquier URL (con /push/prueba de inmediato, o con una suscripción
// guardada cada vez que se crea un evento cerca).
const HOSTS_DE_PUSH = new Set(['fcm.googleapis.com', 'web.push.apple.com', 'updates.push.services.mozilla.com']);
const SUFIJOS_DE_PUSH = ['.notify.windows.com'];

/** true si el endpoint es https, sin usuario ni puerto propio, y su host es de un servicio de push real. */
export function esEndpointDePush(endpoint) {
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
  const host = url.hostname;
  return HOSTS_DE_PUSH.has(host) || SUFIJOS_DE_PUSH.some((sufijo) => host.endsWith(sufijo));
}

/** Valida el cuerpo que manda la PWA; devuelve la suscripción normalizada o null. */
export function leerSuscripcion(cuerpo) {
  const { endpoint, keys } = cuerpo ?? {};
  if (typeof endpoint !== 'string' || endpoint.length > 2048 || !esEndpointDePush(endpoint)) return null;
  const { p256dh, auth } = keys ?? {};
  if (typeof p256dh !== 'string' || !p256dh || typeof auth !== 'string' || !auth) return null;
  if (p256dh.length > 512 || auth.length > 512) return null;
  return { endpoint, keys: { p256dh, auth } };
}

async function enviarConWebPush(suscripcion, payload) {
  try {
    const { statusCode } = await webpush.sendNotification(suscripcion, JSON.stringify(payload), {
      vapidDetails: {
        subject: process.env.VAPID_SUBJECT,
        publicKey: process.env.VAPID_PUBLIC_KEY,
        privateKey: process.env.VAPID_PRIVATE_KEY,
      },
      // Una alerta de hace más de 10 minutos ya no sirve; urgencia alta para que llegue con el celular en reposo.
      TTL: 600,
      urgency: 'high',
      timeout: 10_000,
    });
    return { ok: true, status: statusCode };
  } catch (error) {
    // WebPushError trae el statusCode del servicio; un timeout o un error de red no trae ninguno.
    return { ok: false, status: error.statusCode ?? 0 };
  }
}
