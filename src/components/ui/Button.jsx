import styles from './Button.module.css';

/** Botón del sistema de diseño (Figma "Botón"). Por ahora solo el tipo Primario. */
export function Button({ type = 'button', ...props }) {
  return <button type={type} className={styles.boton} {...props} />;
}
