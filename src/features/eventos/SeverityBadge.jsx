import { Icon } from '../../components/ui/Icon.jsx';
import { gravedad } from '../reportes/gravedades.js';
import styles from './SeverityBadge.module.css';

/** Gravedad con ícono y texto, nunca solo con color (RNF-10). `severity`: BAJA, MEDIA o ALTA. */
export function SeverityBadge({ severity }) {
  const { texto, icono } = gravedad(severity);
  return (
    <span className={`${styles.insignia} ${styles[severity]}`}>
      <Icon name={icono} size={20} />
      Gravedad {texto.toLowerCase()}
    </span>
  );
}
