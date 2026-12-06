// Ubicación del reporte (US-02): pantalla 19 (GPS impreciso) y 13 (sin GPS) como estados.
import { useRef } from 'react';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import { PointPickerMap } from '../../components/ui/PointPickerMap.jsx';
import styles from './LocationStatus.module.css';

/** Peor que esto, la PWA pide confirmar el punto en el mapa (CLAUDE.md). */
export const PRECISION_MAXIMA_M = 50;
/** Centro del mapa cuando no hay GPS: Bogotá (Plaza de Bolívar). */
export const CENTRO_POR_DEFECTO = { lat: 4.5981, lon: -74.0758 };

/**
 * `gps` es lo que devuelve useGeolocation. `marcado` es el punto que la persona confirmó en el
 * mapa (o null). `onMarcar(punto)` lo guarda y `onCambiar()` vuelve a abrir el mapa.
 */
export function LocationStatus({ gps, marcado, onMarcar, onCambiar, error }) {
  // Si el mapa ya estaba abierto, "reintentar" no lo cierra mientras busca: así no parpadea ni pierde el encuadre.
  const mapaAbierto = useRef(false);
  if (marcado) {
    return (
      <div className={styles.bloque}>
        <p className={`${styles.estado} ${styles.ok}`} role="status">
          <Icon name="ubicacion" /> {marcado.manual ? 'Punto marcado en el mapa' : 'Punto confirmado en el mapa'}
        </p>
        <Button variant="texto" onClick={onCambiar}>
          Cambiar el punto
        </Button>
      </div>
    );
  }

  if (gps.estado === 'buscando' && !mapaAbierto.current) {
    return (
      <p className={styles.estado} role="status">
        <Icon name="ubicacion" /> Buscando tu ubicación…
      </p>
    );
  }

  if (gps.estado === 'listo' && gps.posicion.precision <= PRECISION_MAXIMA_M) {
    return (
      <p className={`${styles.estado} ${styles.ok}`} role="status">
        <Icon name="ubicacion" /> Ubicación detectada · precisión {Math.round(gps.posicion.precision)} m
      </p>
    );
  }

  mapaAbierto.current = true;
  const impreciso = gps.estado === 'listo';
  return (
    <div className={styles.bloque}>
      {impreciso && (
        <p className={styles.estado} role="status">
          <Icon name="ubicacion" /> Ubicación aproximada · precisión {Math.round(gps.posicion.precision)} m
        </p>
      )}
      <Notice
        variant="advertencia"
        icon="ubicacion"
        title={impreciso ? 'Ubicación aproximada' : 'No pudimos detectar tu ubicación'}
        role={error ? 'alert' : undefined}
      >
        {impreciso ? (
          <p>Tu reporte será menos preciso. Puedes ajustar el punto en el mapa.</p>
        ) : (
          <>
            {/* Figma 13 no deja marcar el punto; CLAUDE.md sí (punto_manual): la segunda línea es propia. */}
            <p>Activa el GPS y permite la ubicación en tu navegador.</p>
            <p>Si no puedes, marca en el mapa dónde pasó. Tu reporte será menos preciso.</p>
            {gps.reintentar && (
              <Button variant="secundario" onClick={gps.reintentar} disabled={gps.estado === 'buscando'}>
                {gps.estado === 'buscando' ? 'Buscando tu ubicación…' : 'Activé el GPS, reintentar'}
              </Button>
            )}
          </>
        )}
      </Notice>
      <PointPickerMap
        center={impreciso ? gps.posicion : CENTRO_POR_DEFECTO}
        zoom={impreciso ? 17 : 13}
        label="Mapa para marcar dónde pasó"
        onConfirm={(punto) => onMarcar(punto)}
      />
    </div>
  );
}
