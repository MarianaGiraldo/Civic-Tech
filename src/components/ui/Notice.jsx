import { Icon } from './Icon.jsx';
import styles from './Notice.module.css';

const ICONOS = { info: 'info', peligro: 'gravedad-alta', exito: 'check', advertencia: 'gravedad-media' };

/** Recuadro de aviso (Figma "Aviso"). `variant`: info, peligro, exito o advertencia. */
export function Notice({ variant = 'info', title, icon, role, children }) {
  return (
    <section className={`${styles.aviso} ${styles[variant]}`} role={role}>
      <span className={styles.icono}>
        <Icon name={icon ?? ICONOS[variant]} />
      </span>
      <div className={styles.cuerpo}>
        {title && <h2 className={styles.titulo}>{title}</h2>}
        {children}
      </div>
    </section>
  );
}
