import { pedirSinToken } from './cliente.js';

/** POST /dispositivos → { token } */
export function crearDispositivo(plataforma) {
  return pedirSinToken('/dispositivos', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ plataforma }),
  });
}
