import styles from './TopBar.module.css';

/** Barra superior (Figma "Barra superior", variante Atrás=No). */
export function TopBar({ title }) {
  return (
    <header className={styles.barra}>
      <h1 className={styles.titulo}>{title}</h1>
    </header>
  );
}
