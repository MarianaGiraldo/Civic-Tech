import { pedir } from './cliente.js';

/** GET /aviso-privacidad/vigente → { version, resumen, secciones: [{ titulo, texto }] } */
export function obtenerAvisoVigente() {
  return pedir('/aviso-privacidad/vigente');
}

/** POST /consentimientos → { id, version_aviso, aceptado, creado_en } */
export function registrarConsentimiento({ version_aviso, aceptado }) {
  return pedir('/consentimientos', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ version_aviso, aceptado }),
  });
}
