// Aviso del 123 (US-15). Textos validados con usuarios (CLAUDE.md): no cambiarlos sin pedirlo.
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Notice } from '../../components/ui/Notice.jsx';

/** Sale si la categoría tiene muestra_123 (emergencia médica, incendio) o si la gravedad es Alta. */
export function debeMostrarAviso123(categoria, gravedad) {
  return Boolean(categoria?.muestra_123) || gravedad === 'ALTA';
}

/** El aviso siempre está en la página; `visible` solo lo muestra u oculta. No suma toques al reporte. */
export function EmergencyCallNotice({ visible }) {
  return (
    <div hidden={!visible}>
      <Notice variant="peligro" icon="telefono" title="Para que vengan los bomberos o la policía, llama tú al 123">
        <p>Esta app solo avisa a tus vecinos. Después de llamar, vuelve y envía el aviso.</p>
        <Button href="tel:123" variant="peligro" block icon={<Icon name="telefono" />}>
          Llamar directamente al 123
        </Button>
      </Notice>
    </div>
  );
}
