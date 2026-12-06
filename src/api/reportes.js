import { pedir } from './cliente.js';

/** POST /reportes → { evento_id, sumado, vecinos_avisados, contador } */
export function enviarReporte(reporte) {
  return pedir('/reportes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(reporte),
  });
}
