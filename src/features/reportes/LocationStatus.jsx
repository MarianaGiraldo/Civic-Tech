// Ubicación del reporte (US-02): pantalla 19 (GPS impreciso) y 13 (sin GPS) como estados.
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

  if (gps.estado === 'buscando') {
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

  const impreciso = gps.estado === 'listo';
  return (
    <div className={styles.bloque}>
      <Notice
        variant="advertencia"
        icon="ubicacion"
        title={impreciso ? `Tu ubicación no es precisa (${Math.round(gps.posicion.precision)} m)` : 'No tenemos tu ubicación'}
        role={error ? 'alert' : undefined}
      >
        <p>
          {impreciso
            ? 'Mueve el mapa hasta que el pin quede donde pasó y toca "Usar este punto".'
            : 'Marca en el mapa dónde pasó. El reporte será menos preciso.'}
        </p>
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
