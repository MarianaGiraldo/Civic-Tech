import { pedir } from './cliente.js';

/** GET /eventos?lat=&lon=&radio= → eventos activos cerca, del más cercano al más lejano. */
export function obtenerEventosCerca({ lat, lon, radio }) {
  const consulta = new URLSearchParams({ lat, lon, radio });
  return pedir(`/eventos?${consulta}`);
}

/** GET /eventos/{id} → detalle con estado, contador y mi_confirmacion. */
export function obtenerEvento(id) {
  return pedir(`/eventos/${encodeURIComponent(id)}`);
}

/** PUT /eventos/{id}/confirmacion → { estado, contador, vence_en, mi_confirmacion }. */
export function confirmarEvento(id, tipo) {
  return pedir(`/eventos/${encodeURIComponent(id)}/confirmacion`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tipo }),
  });
}
