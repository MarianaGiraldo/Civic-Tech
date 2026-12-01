// Pantalla 07 (Avisamos a tus vecinos). Textos validados del CLAUDE.md.
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import styles from './ReportConfirmation.module.css';

export function ReportConfirmation({ resultado, onVolver }) {
  const avisados = resultado.vecinos_avisados;
  return (
    <section className={styles.confirmacion} aria-labelledby="titulo-confirmacion">
      <span className={styles.icono}>
        <Icon name="check" size={48} />
      </span>
      <h2 id="titulo-confirmacion" className={styles.titulo} tabIndex={-1}>
        Tu aviso ayuda a quienes están cerca.
      </h2>
      <p className={styles.dato}>{avisados === 1 ? 'Avisamos a 1 vecino' : `Avisamos a ${avisados} vecinos`}</p>
      <Notice variant="advertencia" icon="telefono">
        <p>Tu reporte ya está en el mapa. Los bomberos y la policía no reciben este aviso: si es grave, llama al 123.</p>
      </Notice>
      <Button block onClick={onVolver}>
        Volver al mapa
      </Button>
    </section>
  );
}
