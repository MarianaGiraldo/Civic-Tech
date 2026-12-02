// Prueba de push de punta a punta (#3). No guarda nada: envía una notificación fija a la
// suscripción que llega en el cuerpo y devuelve lo que respondió el servicio de push.
import { protegido } from '../../_lib/auth.js';
import { json, leerJson } from '../../_lib/http.js';
import { enviarPush, estaCaducada, leerSuscripcion } from '../../_lib/push.js';

const NOTIFICACION_DE_PRUEBA = {
  titulo: 'Civic Tech · Prueba',
  cuerpo: 'Si ves esto, las alertas llegan a este celular.',
  url: '/',
};

/** POST /api/v1/push/prueba con el cuerpo de PushSubscription.toJSON(). */
export const POST = protegido(async (request) => {
  const suscripcion = leerSuscripcion(await leerJson(request));
  if (!suscripcion) return json(422, { error: 'Suscripción push inválida' });

  const { ok, status } = await enviarPush(suscripcion, NOTIFICACION_DE_PRUEBA);
  return json(200, { ok, status, caducada: estaCaducada(status) });
});
