import { Icon } from '../../components/ui/Icon.jsx';
import { Notice } from '../../components/ui/Notice.jsx';

/** Guía para iPhone fuera de la pantalla de inicio (pantalla 04, ADR 0003). */
export function IosInstallGuide() {
  return (
    <Notice variant="info" icon="compartir" title="¿Usas iPhone? Sigue estos 3 pasos">
      <ol>
        <li>
          Toca el botón Compartir <Icon name="compartir" size={20} label="(el cuadrado con la flecha hacia arriba)" /> en
          Safari.
        </li>
        <li>Elige “Agregar a pantalla de inicio”.</li>
        <li>Abre Civic Tech desde el ícono nuevo y vuelve a activar las alertas.</li>
      </ol>
      <p>Las alertas en iPhone necesitan iOS 16.4 o superior.</p>
    </Notice>
  );
}
