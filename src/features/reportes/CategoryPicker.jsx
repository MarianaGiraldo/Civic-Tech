import { Icon } from '../../components/ui/Icon.jsx';
import styles from './Picker.module.css';

/** Elegir la categoría con un toque (US-01): ícono y texto, área táctil de 88 px de alto. */
export function CategoryPicker({ categorias, value, onChange, error }) {
  return (
    <fieldset className={`${styles.grupo} ${error ? styles.invalido : ''}`} aria-describedby={error ? 'error-categoria' : undefined}>
      <legend className={styles.titulo}>1. ¿Qué pasa?</legend>
      <div className={styles.opciones}>
        {categorias.map((categoria) => (
          <label key={categoria.id} className={styles.opcion}>
            <input
              type="radio"
              name="categoria"
              value={categoria.id}
              checked={value === categoria.id}
              onChange={() => onChange(categoria.id)}
              aria-invalid={error ? true : undefined}
            />
            <span className={styles.marca} aria-hidden="true">
              <Icon name="check" size={20} />
            </span>
            <Icon name={categoria.icono} size={32} />
            {categoria.nombre}
          </label>
        ))}
      </div>
      {error && (
        <p id="error-categoria" className={styles.error} role="alert">
          <Icon name="gravedad-alta" /> {error}
        </p>
      )}
    </fieldset>
  );
}
