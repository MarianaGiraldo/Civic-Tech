import { AVISO_VIGENTE } from '../_lib/aviso-privacidad.js';
import { protegido } from '../_lib/auth.js';
import { db } from '../_lib/db.js';
import { json, leerJson } from '../_lib/http.js';

/**
 * POST /api/v1/consentimientos con { version_aviso, aceptado }. Guarda la decisión, sea aceptar
 * o rechazar, con la versión del aviso que vio la persona (KCI-1). Solo acepta la versión vigente.
 */
export const POST = protegido(async (request, dispositivoId) => {
  const { version_aviso, aceptado } = await leerJson(request);
  if (typeof aceptado !== 'boolean') return json(422, { error: 'aceptado debe ser true o false' });
  if (version_aviso !== AVISO_VIGENTE.version) {
    return json(422, { error: `version_aviso debe ser la vigente (${AVISO_VIGENTE.version})` });
  }

  const [consentimiento] = await db()`
    insert into consentimiento (dispositivo_id, version_aviso, aceptado)
    values (${dispositivoId}, ${version_aviso}, ${aceptado})
    returning id, version_aviso, aceptado, creado_en`;
  return json(201, consentimiento);
});
