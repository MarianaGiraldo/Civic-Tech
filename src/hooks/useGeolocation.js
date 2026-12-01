// Ubicación del celular (US-02). Pide una sola lectura con alta precisión.
import { useCallback, useEffect, useState } from 'react';

/**
 * estado: 'buscando' | 'listo' | 'negado' (la persona negó el permiso) | 'no-disponible'
 * (sin GPS, sin señal o se acabó el tiempo). Con 'listo', `posicion` es { lat, lon, precision }.
 * Con `activo = false` no pide nada (por ejemplo, antes del consentimiento).
 */
export function useGeolocation({ activo = true } = {}) {
  const [lectura, setLectura] = useState({ estado: 'buscando', posicion: null });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!activo) return undefined;
    if (!navigator.geolocation) {
      setLectura({ estado: 'no-disponible', posicion: null });
      return undefined;
    }
    let vigente = true;
    setLectura({ estado: 'buscando', posicion: null });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        vigente &&
        setLectura({
          estado: 'listo',
          posicion: { lat: coords.latitude, lon: coords.longitude, precision: coords.accuracy },
        }),
      (error) =>
        vigente &&
        setLectura({ estado: error.code === error.PERMISSION_DENIED ? 'negado' : 'no-disponible', posicion: null }),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
    return () => {
      vigente = false;
    };
  }, [activo, intento]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);
  return { ...lectura, reintentar };
}
