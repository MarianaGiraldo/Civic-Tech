import { useEffect, useState } from 'react';
import { obtenerEventosCerca } from '../../api/eventos.js';

const REFRESCO_MS = 60_000;

/** Eventos activos alrededor de `centro` (o null mientras no hay centro). Se refresca cada minuto. */
export function useNearbyEvents(centro, radio) {
  const [estado, setEstado] = useState({ cargando: true, eventos: [], error: false });
  const lat = centro?.lat;
  const lon = centro?.lon;

  useEffect(() => {
    if (lat == null || lon == null) return undefined;
    let vigente = true;
    const cargar = () =>
      obtenerEventosCerca({ lat, lon, radio })
        .then((eventos) => vigente && setEstado({ cargando: false, eventos, error: false }))
        .catch(() => vigente && setEstado((e) => ({ ...e, cargando: false, error: true })));
    cargar();
    const intervalo = setInterval(cargar, REFRESCO_MS);
    return () => {
      vigente = false;
      clearInterval(intervalo);
    };
  }, [lat, lon, radio]);

  return estado;
}
