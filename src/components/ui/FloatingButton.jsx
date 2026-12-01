import styles from './FloatingButton.module.css';

/** Botón flotante (Figma "Botón flotante"): ícono y texto, abajo a la derecha. */
export function FloatingButton({ icon, children, ...props }) {
  return (
    <button type="button" className={styles.flotante} {...props}>
      {icon}
      {children}
    </button>
  );
}
