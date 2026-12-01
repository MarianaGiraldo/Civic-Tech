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

/** Valida el cuerpo que manda la PWA; devuelve la suscripción normalizada o null. */
export function leerSuscripcion(cuerpo) {
  const { endpoint, keys } = cuerpo ?? {};
  if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || endpoint.length > 2048) return null;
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
