// Enviador de push falso: el único falso del arnés (#1, seam 1). Registra cada llamada
// y responde con el status que se le programe por endpoint (por defecto 201).
import { afterEach, beforeEach } from 'vitest';
import { usarEnviador } from '../../../api/_lib/push.js';

/** Instala el enviador falso antes de cada prueba del archivo y devuelve su control. */
export function usarEnviadorFalso() {
  const falso = {
    llamadas: [],
    respuestas: new Map(),
    /** Programa la respuesta del servicio de push para un endpoint: 404, 410, 500… */
    responderCon(endpoint, status) {
      falso.respuestas.set(endpoint, status);
    },
    /** El enviador lanza una excepción para este endpoint (un error que web-push no atrapó). */
    lanzarCon(endpoint) {
      falso.respuestas.set(endpoint, 'lanzar');
    },
  };

  beforeEach(() => {
    falso.llamadas = [];
    falso.respuestas = new Map();
    usarEnviador(async (suscripcion, payload) => {
      falso.llamadas.push({ suscripcion, payload });
      const status = falso.respuestas.get(suscripcion.endpoint) ?? 201;
      if (status === 'lanzar') throw new Error('Falla inesperada del enviador');
      return { ok: status >= 200 && status < 300, status };
    });
  });

  afterEach(() => usarEnviador(null));

  return falso;
}
