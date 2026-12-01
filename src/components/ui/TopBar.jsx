import { Icon } from './Icon.jsx';
import styles from './TopBar.module.css';

/** Barra superior (Figma "Barra superior"). Con `onBack` muestra el botón Atrás (variante Atrás=Sí). */
export function TopBar({ title, onBack, actions }) {
  return (
    <header className={styles.barra}>
      {onBack && (
        <button type="button" className={styles.atras} onClick={onBack} aria-label="Atrás">
          <Icon name="atras" />
        </button>
      )}
      <h1 className={styles.titulo}>{title}</h1>
      {actions && <div className={styles.acciones}>{actions}</div>}
    </header>
  );
}
