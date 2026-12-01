import { pedir } from './cliente.js';

/** GET /alertas/suscripcion → { zona: { lat, lon }, radio_m, activa, actualizado_en }; lanza 404 si no hay. */
export function obtenerSuscripcion() {
  return pedir('/alertas/suscripcion');
}

/** PUT /alertas/suscripcion con { radio_m?, zona?, push? }. */
export function guardarSuscripcion(cambios) {
  return pedir('/alertas/suscripcion', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(cambios),
  });
}

/** DELETE /alertas/suscripcion: borra la zona. */
export function borrarSuscripcion() {
  return pedir('/alertas/suscripcion', { method: 'DELETE' });
}
