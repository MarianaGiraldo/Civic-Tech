// Pantallas 07 (Avisamos a tus vecinos) y 08 (Reporte ya existente, US-04).
// Los textos del reporte nuevo son los validados del CLAUDE.md.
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
        {resultado.sumado ? 'Un incidente, una sola alerta.' : 'Tu aviso ayuda a quienes están cerca.'}
      </h2>
      {resultado.sumado ? (
        <>
          <p className={styles.dato}>Ya lo habían reportado</p>
          <p>
            Sumamos tu confirmación al mismo evento.{' '}
            {resultado.contador === 1 ? 'Ya va 1 vecino' : `Ya van ${resultado.contador} vecinos`} y no enviamos otra alerta.
          </p>
        </>
      ) : (
        <>
          <p className={styles.dato}>{avisados === 1 ? 'Avisamos a 1 vecino' : `Avisamos a ${avisados} vecinos`}</p>
          <Notice variant="advertencia" icon="telefono">
            <p>Tu reporte ya está en el mapa. Los bomberos y la policía no reciben este aviso: si es grave, llama al 123.</p>
          </Notice>
        </>
      )}
      <Button block onClick={onVolver}>
        Volver al mapa
      </Button>
    </section>
  );
}
