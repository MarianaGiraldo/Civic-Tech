import { Icon } from '../../components/ui/Icon.jsx';
import styles from './LocationStatus.module.css';

/** Estado de la ubicación del reporte (US-02). */
export function LocationStatus({ estado, precision }) {
  if (estado === 'listo') {
    return (
      <p className={`${styles.estado} ${styles.ok}`} role="status">
        <Icon name="ubicacion" /> Ubicación detectada · precisión {Math.round(precision)} m
      </p>
    );
  }
  return (
    <p className={styles.estado} role="status">
      <Icon name="ubicacion" /> Buscando tu ubicación…
    </p>
  );
}
