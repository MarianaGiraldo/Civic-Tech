import { Icon } from '../../components/ui/Icon.jsx';
import { OpcionSeleccionable } from '../../components/ui/OpcionSeleccionable.jsx';
import styles from './Picker.module.css';

/** Elegir la categoría con un toque (US-01): ícono y texto, área táctil de 88 px de alto. */
export function CategoryPicker({ categorias, value, onChange, error }) {
  return (
    <fieldset className={styles.grupo} aria-describedby={error ? 'error-categoria' : undefined}>
      <legend className={styles.titulo}>1. ¿Qué pasa?</legend>
      <div className={styles.opciones}>
        {categorias.map((categoria) => (
          <OpcionSeleccionable
            key={categoria.id}
            name="categoria"
            value={categoria.id}
            checked={value === categoria.id}
            onChange={() => onChange(categoria.id)}
            invalid={Boolean(error)}
          >
            <Icon name={categoria.icono} size={32} />
            {categoria.nombre}
          </OpcionSeleccionable>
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
