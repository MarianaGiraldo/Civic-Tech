// "Sigue ahí" y "Ya no está" (US-24, pantallas 10b, 11 y 12). Una confirmación por dispositivo, que se puede cambiar.
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import styles from './EventConfirmation.module.css';

const OPCIONES = [
  // Pantalla 10b: con su "Sigue ahí" ya marcado, el botón lo dice.
  { tipo: 'sigue_ahi', texto: 'Sigue ahí', marcado: 'Ya confirmaste que sigue ahí', icono: 'check' },
  { tipo: 'ya_no_esta', texto: 'Ya no está', marcado: 'Ya no está', icono: 'cerrar' },
];

// Pantallas 11 y 12, dentro del detalle.
const RESPUESTAS = {
  sigue_ahi: { titulo: 'Gracias por confirmar', texto: 'Sumamos tu confirmación al incidente. No enviamos otra alerta.' },
  ya_no_esta: {
    titulo: 'Gracias por avisar',
    texto: 'Registramos que ya no está. Si otro vecino también lo confirma, dejamos de mostrarlo en el mapa.',
  },
};

export function EventConfirmation({ miConfirmacion, enviando, onConfirmar }) {
  const respuesta = RESPUESTAS[miConfirmacion];
  return (
    <section className={styles.confirmacion} aria-labelledby="titulo-confirmar">
      <h3 id="titulo-confirmar" className={styles.titulo}>
        ¿Qué ves ahora?
      </h3>
      <div className={styles.botones}>
        {OPCIONES.map(({ tipo, texto, marcado, icono }) => (
          <Button
            key={tipo}
            variant={miConfirmacion === tipo ? 'primario' : 'secundario'}
            aria-pressed={miConfirmacion === tipo}
            icon={<Icon name={icono} />}
            disabled={enviando}
            onClick={() => onConfirmar(tipo)}
          >
            {miConfirmacion === tipo ? marcado : texto}
          </Button>
        ))}
      </div>
      <div aria-live="polite">
        {respuesta && (
          <div className={styles.respuesta}>
            <p className={styles.respuestaTitulo}>{respuesta.titulo}</p>
            <p>{respuesta.texto}</p>
            <p className={styles.nota}>Tu confirmación no genera notificaciones repetidas.</p>
          </div>
        )}
      </div>
    </section>
  );
}
