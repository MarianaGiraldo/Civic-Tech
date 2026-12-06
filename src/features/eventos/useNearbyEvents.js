import { useCallback, useEffect, useRef, useState } from 'react';
import { obtenerEventosCerca } from '../../api/eventos.js';

const REFRESCO_MS = 60_000;

/** Sin `status` el fetch ni llegó al servidor (sin conexión); con `status`, el servidor respondió con error. */
export const tipoDeError = (e) => (e?.status ? 'servidor' : 'sin-conexion');

/**
 * Eventos activos alrededor de `centro` (o null mientras no hay centro). Se refresca cada minuto
 * y a pedido con `refrescar()`. Al refrescar se conservan los eventos anteriores; si la respuesta
 * trae lo mismo, se mantiene el mismo arreglo para que el mapa no redibuje (ni cierre un popup).
 */
export function useNearbyEvents(centro, radio) {
  const [estado, setEstado] = useState({
    cargando: true,
    actualizando: false,
    eventos: [],
    error: false,
    tipoError: null,
    actualizadoEn: null,
    version: 0,
  });
  const lat = centro?.lat;
  const lon = centro?.lon;
  const enCurso = useRef(null);
  const cargarRef = useRef(null);

  useEffect(() => {
    if (lat == null || lon == null) return undefined;
    let vigente = true;
    enCurso.current = null;
    // `manual`: la persona pidió actualizar; solo entonces se muestra "Actualizando…" y se anuncia el resultado.
    const cargar = (manual = false) => {
      if (manual) setEstado((e) => ({ ...e, actualizando: true }));
      // Ya hay una petición en vuelo (por ejemplo, la del minuto): se espera esa en vez de lanzar otra.
      if (enCurso.current) return enCurso.current;
      enCurso.current = obtenerEventosCerca({ lat, lon, radio })
        .then((nuevos) => {
          if (!vigente) return 'ok';
          setEstado((e) => ({
            ...e,
            cargando: false,
            actualizando: false,
            eventos: JSON.stringify(e.eventos) === JSON.stringify(nuevos) ? e.eventos : nuevos,
            error: false,
            tipoError: null,
            actualizadoEn: new Date(),
            version: e.version + 1,
          }));
          return 'ok';
        })
        .catch((fallo) => {
          if (vigente) {
            setEstado((e) => ({ ...e, cargando: false, actualizando: false, error: true, tipoError: tipoDeError(fallo), version: e.version + 1 }));
          }
          return 'error';
        })
        .finally(() => {
          if (vigente) enCurso.current = null;
        });
      return enCurso.current;
    };
    cargarRef.current = cargar;
    cargar();
    const intervalo = setInterval(() => cargar(), REFRESCO_MS);
    return () => {
      vigente = false;
      clearInterval(intervalo);
    };
  }, [lat, lon, radio]);

  const refrescar = useCallback(() => cargarRef.current?.(true), []);
  return { ...estado, refrescar };
}
