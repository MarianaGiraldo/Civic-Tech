import { AVISO_VIGENTE } from '../../_lib/aviso-privacidad.js';
import { protegido } from '../../_lib/auth.js';
import { json } from '../../_lib/http.js';

/** GET /api/v1/aviso-privacidad/vigente → { version, resumen, secciones: [{ titulo, texto }] } */
export const GET = protegido(async () => json(200, AVISO_VIGENTE));
