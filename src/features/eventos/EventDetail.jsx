import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import { debeMostrarAviso123 } from '../reportes/EmergencyCallNotice.jsx';
import { textoDondeYCuando, textoVecinos } from './formato.js';
import { SeverityBadge } from './SeverityBadge.jsx';
import styles from './EventDetail.module.css';

/** Detalle de un evento (pantallas 10, 17 y 18; D2 en escritorio). `children` lleva las acciones. */
export function EventDetail({ evento, children }) {
  const activo = evento.estado === 'ACTIVO';
  return (
    <article className={styles.detalle} aria-labelledby="titulo-evento">
      <header className={styles.cabecera}>
        <span className={styles.icono}>
          <Icon name={evento.categoria.icono} size={32} />
        </span>
        <h2 id="titulo-evento" className={styles.titulo}>
          {evento.categoria.nombre}
        </h2>
      </header>
      <SeverityBadge severity={evento.gravedad} />
      {!activo && (
        <Notice variant="info" title="Este evento ya no está activo">
          <p>
            {evento.motivo_vencimiento === 'ya_no_esta'
              ? 'Dos vecinos confirmaron que ya no está.'
              : 'Nadie confirmó que siguiera ahí en la última hora.'}{' '}
            Ya no aparece en el mapa.
          </p>
        </Notice>
      )}
      <p className={styles.dato}>{textoDondeYCuando(evento.distancia_m, evento.creado_en)}</p>
      <p className={styles.dato}>{textoVecinos(evento.contador)}</p>
      {activo &&
        (debeMostrarAviso123(evento.categoria, evento.gravedad) ? (
          // Pantalla 10: mismo título y botón validados que en el reporte, con la primera frase sola.
          <Notice variant="peligro" icon="telefono" title="Para que vengan los bomberos o la policía, llama tú al 123">
            <p>Esta app solo avisa a tus vecinos.</p>
            <Button href="tel:123" variant="peligro" block icon={<Icon name="telefono" />}>
              Llamar directamente al 123
            </Button>
          </Notice>
        ) : (
          <Notice variant="info">
            <p>Información compartida por tus vecinos. Confirma solo si puedes verlo sin ponerte en riesgo.</p>
          </Notice>
        ))}
      {children}
    </article>
  );
}
