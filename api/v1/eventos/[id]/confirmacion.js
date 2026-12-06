import { conConsentimiento } from '../../../_lib/consentimiento.js';
import { db } from '../../../_lib/db.js';
import { esUuid } from '../../../_lib/eventos.js';
import { json, leerJson, parametroDeRuta } from '../../../_lib/http.js';

const TIPOS = ['sigue_ahi', 'ya_no_esta'];

/**
 * PUT /api/v1/eventos/{id}/confirmacion con { tipo }: una confirmación por dispositivo que se puede
 * cambiar (ADR 0007). 200 con { estado, contador, vence_en, mi_confirmacion }; 410 si el evento venció.
 */
export const PUT = conConsentimiento(async (request, dispositivoId) => {
  const id = parametroDeRuta(request, 'eventos');
  if (!esUuid(id)) return json(404, { error: 'El evento no existe' });
  const { tipo } = await leerJson(request);
  if (!TIPOS.includes(tipo)) return json(422, { error: `tipo debe ser ${TIPOS.join(' o ')}` });

  const [fila] = await db()`select * from confirmar_evento(${id}, ${dispositivoId}, ${tipo})`;
  if (fila.resultado === 'no_existe') return json(404, { error: 'El evento no existe' });
  if (fila.resultado === 'vencido') return json(410, { error: 'Este evento ya no está activo' });
  return json(200, { estado: fila.estado, contador: fila.contador, vence_en: fila.vence_en, mi_confirmacion: tipo });
});
