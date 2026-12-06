import { OpcionSeleccionable } from '../../components/ui/OpcionSeleccionable.jsx';
import styles from './RadiusPicker.module.css';

export const RADIOS = [
  { valor: 300, texto: '300 m' },
  { valor: 500, texto: '500 m' },
  { valor: 1000, texto: '1 km' },
];

/** Radio de alerta: 300 m, 500 m (por defecto) o 1 km (US-23). */
export function RadiusPicker({ value = 500, onChange, disabled, legend = 'Radio para recibir alertas' }) {
  return (
    <fieldset className={styles.grupo} disabled={disabled}>
      <legend className={styles.titulo}>{legend}</legend>
      <div className={styles.opciones}>
        {RADIOS.map(({ valor, texto }) => (
          <OpcionSeleccionable
            key={valor}
            layout="compacta"
            name="radio"
            value={valor}
            checked={value === valor}
            onChange={() => onChange(valor)}
          >
            {texto}
          </OpcionSeleccionable>
        ))}
      </div>
    </fieldset>
  );
}
