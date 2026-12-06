import { Notice } from '../../components/ui/Notice.jsx';
import styles from './IosInstallGuide.module.css';

const PASOS = [
  { titulo: '1. Abre en Safari', texto: 'Entra a Civic Tech desde Safari.' },
  { titulo: '2. Toca Compartir', texto: 'Busca el botón de compartir del navegador.' },
  { titulo: '3. Agrega a inicio', texto: 'Elige “Agregar a inicio”. Abre la app y permite las notificaciones.' },
];

/** Guía para iPhone fuera de la pantalla de inicio (pantalla 04, ADR 0003), dentro de la configuración. */
export function IosInstallGuide() {
  return (
    <Notice variant="info" icon="compartir" title="¿Usas iPhone? Sigue estos 3 pasos">
      <p>Para recibir alertas en iPhone, primero agrega la app a tu pantalla de inicio.</p>
      <ol className={styles.pasos}>
        {PASOS.map(({ titulo, texto }) => (
          <li key={titulo}>
            <strong className={styles.paso}>{titulo}</strong>
            <span>{texto}</span>
          </li>
        ))}
      </ol>
      <p>Las alertas en iPhone necesitan iOS 16.4 o superior.</p>
    </Notice>
  );
}
