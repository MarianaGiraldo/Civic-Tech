import { Icon } from '../../components/ui/Icon.jsx';
import { textoDondeYCuando, textoVecinos } from './formato.js';
import { SeverityBadge } from './SeverityBadge.jsx';
import styles from './EventCard.module.css';

/** Tarjeta de un evento en la lista. Toda la tarjeta es un enlace al detalle. */
export function EventCard({ evento, onOpen, selected = false }) {
  return (
    <a
      href={`/eventos/${evento.id}`}
      className={`${styles.tarjeta} ${selected ? styles.seleccionada : ''}`}
      aria-current={selected ? 'page' : undefined}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        onOpen(evento.id);
      }}
    >
      <span className={styles.icono}>
        <Icon name={evento.categoria.icono} size={28} />
      </span>
      <span className={styles.cuerpo}>
        <SeverityBadge severity={evento.gravedad} />
        <span className={styles.titulo}>{evento.categoria.nombre}</span>
        <span className={styles.detalle}>{textoDondeYCuando(evento.distancia_m, evento.creado_en)}</span>
        <span className={styles.detalle}>{textoVecinos(evento.contador)}</span>
      </span>
    </a>
  );
}
