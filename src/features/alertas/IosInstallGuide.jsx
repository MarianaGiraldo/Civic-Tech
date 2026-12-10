import { Notice } from '../../components/ui/Notice.jsx';
import styles from './IosInstallGuide.module.css';

// Pasos más detallados después de la prueba del 9 de diciembre: P4 (iPhone) no sabía cómo agregar la app a inicio.
// Safari cambió en iOS 26: Compartir quedó dentro del menú junto a la dirección y "Agregar a inicio" dentro de "Ver más".
const PRIMER_PASO = { titulo: '1. Abre en Safari', texto: 'Entra a Civic Tech desde Safari, no desde otra app.' };
const ABRIR = 'Abre Civic Tech desde el ícono nuevo y permite las notificaciones.';

export const PASOS_POR_VERSION = {
  nuevo: {
    nombre: 'iOS 26 o más nuevo',
    pasos: [
      PRIMER_PASO,
      {
        titulo: '2. Abre el menú y toca Compartir',
        texto: 'Toca el botón de menú que está junto a la dirección de la página y elige “Compartir”.',
      },
      {
        titulo: '3. Agrega a inicio',
        texto: `Toca “Ver más” y elige “Agregar a inicio”. Deja activado “Abrir como app web” y toca “Agregar”. ${ABRIR}`,
      },
    ],
  },
  anterior: {
    nombre: 'iOS 18 o anterior',
    pasos: [
      PRIMER_PASO,
      {
        titulo: '2. Toca Compartir',
        texto: 'Es el cuadrado con una flecha hacia arriba, en la barra de abajo de Safari (en iPad, arriba).',
      },
      {
        titulo: '3. Agrega a inicio',
        texto: `Baja en el menú, elige “Agregar a inicio” y toca “Agregar”. ${ABRIR}`,
      },
    ],
  },
};

/**
 * Versión de Safari: iOS 26 congela la versión del sistema en el userAgent, pero "Version/26" sí cambia.
 * Sin versión legible se muestran primero los pasos nuevos.
 */
export function versionDeSafari(userAgent = navigator.userAgent) {
  const version = Number(/Version\/(\d+)/.exec(userAgent)?.[1]);
  return version && version < 26 ? 'anterior' : 'nuevo';
}

function Pasos({ pasos }) {
  return (
    <ol className={styles.pasos}>
      {pasos.map(({ titulo, texto }) => (
        <li key={titulo}>
          <strong className={styles.paso}>{titulo}</strong>
          <span>{texto}</span>
        </li>
      ))}
    </ol>
  );
}

/** Guía para iPhone fuera de la pantalla de inicio (pantalla 04, ADR 0003), dentro de la configuración. */
export function IosInstallGuide() {
  const principal = versionDeSafari();
  const otra = principal === 'nuevo' ? 'anterior' : 'nuevo';
  return (
    <Notice variant="info" icon="compartir" title="¿Usas iPhone? Sigue estos 3 pasos">
      <p>Para recibir alertas en iPhone, primero agrega la app a tu pantalla de inicio.</p>
      <Pasos pasos={PASOS_POR_VERSION[principal].pasos} />
      <details className={styles.otra}>
        <summary>¿Tu iPhone se ve distinto? Pasos para {PASOS_POR_VERSION[otra].nombre}</summary>
        <Pasos pasos={PASOS_POR_VERSION[otra].pasos} />
      </details>
      <p>Las alertas en iPhone necesitan iOS 16.4 o superior.</p>
    </Notice>
  );
}
