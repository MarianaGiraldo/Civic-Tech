// "Sigue ahí" y "Ya no está" (US-24, pantallas 10b, 11 y 12). Una confirmación por dispositivo, que se puede cambiar.
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import styles from './EventConfirmation.module.css';

const OPCIONES = [
  { tipo: 'sigue_ahi', texto: 'Sigue ahí', icono: 'check' },
  { tipo: 'ya_no_esta', texto: 'Ya no está', icono: 'cerrar' },
];

export function EventConfirmation({ miConfirmacion, enviando, onConfirmar }) {
  return (
    <section className={styles.confirmacion} aria-labelledby="titulo-confirmar">
      <h3 id="titulo-confirmar" className={styles.titulo}>
        ¿Sigue ahí?
      </h3>
      <div className={styles.botones}>
        {OPCIONES.map(({ tipo, texto, icono }) => (
          <Button
            key={tipo}
            variant={miConfirmacion === tipo ? 'primario' : 'secundario'}
            aria-pressed={miConfirmacion === tipo}
            icon={<Icon name={icono} />}
            disabled={enviando}
            onClick={() => onConfirmar(tipo)}
          >
            {texto}
          </Button>
        ))}
      </div>
      <div aria-live="polite">
        {miConfirmacion === 'ya_no_esta' && <p>Si otro vecino también lo confirma, dejamos de mostrarlo en el mapa.</p>}
        {miConfirmacion === 'sigue_ahi' && <p>Gracias. Lo seguimos mostrando en el mapa para tus vecinos.</p>}
      </div>
    </section>
  );
}
