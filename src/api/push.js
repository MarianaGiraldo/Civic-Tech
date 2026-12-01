import { pedir } from './cliente.js';

/** GET /push/clave-publica → { clave } */
export function obtenerClavePublica() {
  return pedir('/push/clave-publica');
}

/** POST /push/prueba → { ok, status, caducada }. Solo para la prueba de push (#3). */
export function enviarPushDePrueba(suscripcion) {
  return pedir('/push/prueba', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(suscripcion),
  });
}
