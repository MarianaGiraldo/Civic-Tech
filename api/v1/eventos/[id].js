import { protegido } from '../../_lib/auth.js';
import { detalleEvento } from '../../_lib/eventos.js';
import { json, parametroDeRuta } from '../../_lib/http.js';

/**
 * GET /api/v1/eventos/{id}: estado, contador y mi_confirmacion. Un evento VENCIDO también
 * responde 200, para que una alerta vieja muestre que ya no está activo (#1, US-22).
 */
export const GET = protegido(async (request, dispositivoId) => {
  const evento = await detalleEvento(parametroDeRuta(request, 'eventos'), dispositivoId);
  if (!evento) return json(404, { error: 'El evento no existe' });
  return json(200, evento);
});
