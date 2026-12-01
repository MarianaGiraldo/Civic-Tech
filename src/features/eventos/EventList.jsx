import { EventCard } from './EventCard.jsx';
import styles from './EventList.module.css';

/** Lista de eventos activos cerca, en el orden en que llegan (del más cercano al más lejano). */
export function EventList({ eventos, onOpen, selectedId }) {
  if (eventos.length === 0) {
    return <p className={styles.vacia}>No hay eventos activos cerca. Si ves algo, repórtalo.</p>;
  }
  return (
    <ul className={styles.lista} aria-label="Eventos activos cerca">
      {eventos.map((evento) => (
        <li key={evento.id}>
          <EventCard evento={evento} onOpen={onOpen} selected={evento.id === selectedId} />
        </li>
      ))}
    </ul>
  );
}
