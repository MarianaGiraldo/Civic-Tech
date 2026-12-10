import { Notice } from '../../components/ui/Notice.jsx';
import styles from './IosInstallGuide.module.css';

// Pasos más detallados después de la prueba del 9 de diciembre: P4 (iPhone) no sabía cómo agregar la app a inicio.
// En iOS 26, Compartir está dentro del menú junto a la dirección y "Agregar a inicio" dentro de "Ver más".
const PASOS = [
  { titulo: '1. Abre en Safari', texto: 'Entra a Civic Tech desde Safari, no desde otra app.' },
  {
    titulo: '2. Toca Compartir',
    texto:
      'Es el cuadrado con una flecha hacia arriba. En los iPhone más nuevos no está en la barra: toca el botón de menú que está junto a la dirección y elige “Compartir”.',
  },
  {
    titulo: '3. Agrega a inicio',
    texto:
      'Toca “Ver más” y elige “Agregar a inicio”. Deja activado “Abrir como app web” y toca “Agregar”. Abre Civic Tech desde el ícono nuevo y permite las notificaciones.',
  },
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
