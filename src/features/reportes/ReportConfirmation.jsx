// Pantalla 07 (Avisamos a tus vecinos). Textos validados del CLAUDE.md.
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
        Avisamos a tus vecinos
      </h2>
      <p>Tu reporte ya está en el mapa…</p>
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
