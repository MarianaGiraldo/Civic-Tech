// Pantallas 07 (Avisamos a tus vecinos) y 08 (Reporte ya existente, US-04).
// Los textos del reporte nuevo son los validados del CLAUDE.md.
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import styles from './ReportConfirmation.module.css';

export function ReportConfirmation({ resultado, onVerEvento, onInicio }) {
  return (
    <section className={styles.confirmacion} aria-labelledby="titulo-confirmacion">
      <span className={styles.icono}>
        <Icon name="check" size={48} />
      </span>
      <h2 id="titulo-confirmacion" className={styles.titulo} tabIndex={-1}>
        {resultado.sumado ? 'Alguien ya lo había reportado' : 'Avisamos a tus vecinos'}
      </h2>
      {resultado.sumado ? (
        <p>
          Sumamos tu reporte al que ya estaba en el mapa.{' '}
          {resultado.contador === 1 ? 'Lo reportaste tú.' : `Ya son ${resultado.contador} vecinos que lo vieron.`}
        </p>
      ) : (
        <p>Tu reporte ya está en el mapa…</p>
      )}
      <Notice variant="advertencia" icon="telefono">
        <p>Los bomberos y la policía no reciben este aviso: si es grave, llama al 123.</p>
      </Notice>
      <Button block onClick={() => onVerEvento(resultado.evento_id)}>
        Ver en el mapa
      </Button>
      <Button block variant="secundario" onClick={onInicio}>
        Volver al inicio
      </Button>
    </section>
  );
}
