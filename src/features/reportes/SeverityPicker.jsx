import { Icon } from '../../components/ui/Icon.jsx';
import { GRAVEDADES } from './gravedades.js';
import styles from './Picker.module.css';

/** Elegir la gravedad con un toque (US-01). Cada opción con ícono y texto. */
export function SeverityPicker({ value, onChange, error }) {
  return (
    <fieldset className={`${styles.grupo} ${error ? styles.invalido : ''}`} aria-describedby={error ? 'error-gravedad' : undefined}>
      <legend className={styles.titulo}>2. ¿Qué tan grave?</legend>
      <div className={`${styles.opciones} ${styles.opcionesGravedad}`}>
        {GRAVEDADES.map(({ valor, texto, icono }) => (
          <label key={valor} className={styles.opcion}>
            <input
              type="radio"
              name="gravedad"
              value={valor}
              checked={value === valor}
              onChange={() => onChange(valor)}
              aria-invalid={error ? true : undefined}
            />
            <span className={styles.marca} aria-hidden="true">
              <Icon name="check" size={20} />
            </span>
            <span className={styles[valor]}>
              <Icon name={icono} size={32} />
            </span>
            {texto}
          </label>
        ))}
      </div>
      {error && (
        <p id="error-gravedad" className={styles.error} role="alert">
          <Icon name="gravedad-alta" /> {error}
        </p>
      )}
    </fieldset>
  );
}
