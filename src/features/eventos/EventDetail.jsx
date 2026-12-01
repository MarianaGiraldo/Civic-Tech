import { Icon } from '../../components/ui/Icon.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import { textoHace, textoVecinos } from './formato.js';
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
      <dl className={styles.datos}>
        <div>
          <dt>Reportado</dt>
          <dd>{textoHace(evento.creado_en)}</dd>
        </div>
        <div>
          <dt>Vecinos</dt>
          <dd>{textoVecinos(evento.contador)}</dd>
        </div>
      </dl>
      {children}
    </article>
  );
}
