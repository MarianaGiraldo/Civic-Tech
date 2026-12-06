import { Icon } from './Icon.jsx';
import styles from './OpcionSeleccionable.module.css';

/**
 * Opción de un grupo de radios (Figma "Opción"). Mantiene el <input type="radio"> nativo dentro de su <label>.
 * Seleccionada: borde de 4 px, texto en negrita y check blanco sobre círculo azul, para no depender del color (WCAG 1.4.1).
 * `layout`: "tarjeta" (ícono arriba, texto abajo) o "compacta" (solo texto). `invalid` pinta el borde de error.
 */
export function OpcionSeleccionable({ layout = 'tarjeta', invalid = false, className, children, ...inputProps }) {
  const clases = [styles.opcion, styles[layout], invalid && styles.invalida, className].filter(Boolean).join(' ');
  return (
    <label className={clases}>
      <input type="radio" aria-invalid={invalid ? true : undefined} {...inputProps} />
      <span className={styles.marca} aria-hidden="true">
        <Icon name="check" size={layout === 'compacta' ? 16 : 20} />
      </span>
      {children}
    </label>
  );
}
