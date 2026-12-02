import { protegido } from '../../_lib/auth.js';
import { json } from '../../_lib/http.js';

/** GET /api/v1/push/clave-publica: la llave pública VAPID con la que la PWA se suscribe al push. */
export const GET = protegido(async () => {
  const clave = process.env.VAPID_PUBLIC_KEY;
  if (!clave) return json(503, { error: 'El servidor no tiene configurado el push' });
  return json(200, { clave });
});
