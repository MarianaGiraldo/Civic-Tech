// Estado del consentimiento en la PWA (US-10). El servidor es la fuente de verdad (responde 403);
// aquí se recuerda la versión aceptada para no mostrar el aviso en cada visita.
import { useCallback, useEffect, useState } from 'react';
import { obtenerAvisoVigente, registrarConsentimiento } from '../../api/privacidad.js';

const CLAVE = 'civic-tech.consentimiento';

const leerVersionAceptada = () => {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
};

/**
 * estado: 'cargando' | 'pendiente' (hay que mostrar el aviso) | 'aceptado' | 'error'.
 * `decidir(aceptado)` registra la decisión en el servidor con la versión vigente.
 */
export function useConsentimiento() {
  const [aviso, setAviso] = useState(null);
  const [estado, setEstado] = useState('cargando');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setEstado('cargando');
    obtenerAvisoVigente()
      .then((nuevo) => {
        if (!vigente) return;
        setAviso(nuevo);
        setEstado(leerVersionAceptada() === nuevo.version ? 'aceptado' : 'pendiente');
      })
      .catch(() => {
        if (!vigente) return;
        // Sin conexión: si ya aceptó alguna vez, puede seguir; el servidor vuelve a revisar al enviar.
        setEstado(leerVersionAceptada() ? 'aceptado' : 'error');
      });
    return () => {
      vigente = false;
    };
  }, [intento]);

  const decidir = useCallback(
    async (aceptado) => {
      await registrarConsentimiento({ version_aviso: aviso.version, aceptado });
      try {
        if (aceptado) localStorage.setItem(CLAVE, aviso.version);
        else localStorage.removeItem(CLAVE);
      } catch {
        // Sin almacenamiento local se vuelve a mostrar el aviso en la próxima visita.
      }
      if (aceptado) setEstado('aceptado');
    },
    [aviso],
  );

  return { aviso, estado, decidir, reintentar: () => setIntento((n) => n + 1) };
}
