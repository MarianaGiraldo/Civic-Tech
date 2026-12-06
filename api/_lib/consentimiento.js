import { protegido } from './auth.js';
import { db } from './db.js';
import { json } from './http.js';

/**
 * Como `protegido`, y además responde 403 si la última decisión del dispositivo sobre el aviso
 * de privacidad no es aceptarlo (US-10). Se usa en POST /reportes, PUT /alertas/suscripcion
 * y PUT /eventos/{id}/confirmacion.
 */
export function conConsentimiento(manejador) {
  return protegido(async (request, dispositivoId) => {
    if (!(await tieneConsentimiento(dispositivoId))) {
      return json(403, { error: 'Primero acepta el aviso de privacidad' });
    }
    return manejador(request, dispositivoId);
  });
}

export async function tieneConsentimiento(dispositivoId) {
  const [ultimo] = await db()`
    select aceptado from consentimiento
    where dispositivo_id = ${dispositivoId}
    order by creado_en desc, id desc
    limit 1`;
  return ultimo?.aceptado === true;
}
