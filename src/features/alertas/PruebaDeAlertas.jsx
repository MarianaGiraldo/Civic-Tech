// Alerta de prueba (US-23). El navegador puede decir que el permiso está concedido y aun así el
// sistema bloquea o retrasa la notificación (Windows con las de Chrome apagadas, Android con el
// ahorro de batería). La app no puede saberlo: manda una alerta de prueba y le pregunta a la persona.
// Hallazgo de la prueba con tres dispositivos del 9 de diciembre de 2026.
import { useCallback, useEffect, useRef, useState } from 'react';
import { enviarPushDePrueba } from '../../api/push.js';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Notice } from '../../components/ui/Notice.jsx';
import { sistemaParaAyuda } from './plataforma.js';
import styles from './PruebaDeAlertas.module.css';

/** Qué revisar en cada sistema cuando la alerta de prueba no aparece. */
export const AYUDA_POR_SISTEMA = {
  android: [
    'En Ajustes > Apps > tu navegador (por ejemplo, Chrome) > Notificaciones, que estén permitidas.',
    'En Ajustes > Apps > tu navegador > Batería, elige “Sin restricciones”. Si no, el ahorro de batería guarda las alertas y te llegan tarde.',
    'Que el modo No molestar esté apagado.',
  ],
  ios: [
    'Que abras Civic Tech desde el ícono de tu pantalla de inicio, no desde Safari.',
    'En Ajustes > Notificaciones > Civic Tech, que estén permitidas.',
    'Que no tengas activo un modo de Concentración, como No molestar.',
  ],
  windows: [
    'En Configuración > Sistema > Notificaciones, que estén activadas y que tu navegador (por ejemplo, Google Chrome) esté permitido.',
    'Que No molestar esté apagado.',
  ],
  otro: [
    'En los ajustes de tu sistema, que tu navegador tenga permitidas las notificaciones.',
    'Que el modo No molestar esté apagado.',
  ],
};

/**
 * `obtenerSuscripcion` devuelve PushSubscription.toJSON() (o null si no hay permiso).
 * Con `automatica` manda la prueba apenas se monta (al terminar de activar las alertas);
 * sin ella espera a que la persona toque "Probar alertas" (Mis alertas).
 */
export function PruebaDeAlertas({ obtenerSuscripcion, automatica = false, siguiente }) {
  const [estado, setEstado] = useState(automatica ? 'enviando' : 'inicial');
  const yaEnviada = useRef(false);

  const enviar = useCallback(async () => {
    setEstado('enviando');
    try {
      const suscripcion = await obtenerSuscripcion();
      if (!suscripcion) return setEstado('sin-permiso');
      const { ok } = await enviarPushDePrueba(suscripcion);
      setEstado(ok ? 'preguntando' : 'fallo');
    } catch {
      setEstado('fallo');
    }
  }, [obtenerSuscripcion]);

  useEffect(() => {
    // Una sola vez, aunque React monte el efecto dos veces en desarrollo.
    if (!automatica || yaEnviada.current) return;
    yaEnviada.current = true;
    enviar();
  }, [automatica, enviar]);

  const reintentar = (
    <Button variant="secundario" icon={<Icon name="campana" />} onClick={enviar}>
      Enviar otra prueba
    </Button>
  );

  return (
    <section className={styles.prueba} aria-labelledby="titulo-prueba-alertas">
      <h3 id="titulo-prueba-alertas" className={styles.titulo}>
        Alerta de prueba
      </h3>
      {/* Siempre montado para que el lector de pantalla anuncie cada cambio. */}
      <div aria-live="polite" className={styles.estado}>
        {estado === 'enviando' && <p>Te estamos enviando una alerta de prueba…</p>}
        {estado === 'ok' && (
          <>
            <p className={styles.hecho}>
              <Icon name="check" /> Las alertas llegan a este dispositivo.
            </p>
            {/* Prueba del 9 de diciembre (P5): después de la alerta de prueba no supo qué hacer. */}
            {siguiente && <p>{siguiente}</p>}
          </>
        )}
      </div>

      {estado === 'inicial' && (
        <>
          <p className={styles.nota}>Te mandamos una alerta de prueba para revisar que tu celular la muestre.</p>
          <Button block variant="secundario" icon={<Icon name="campana" />} onClick={enviar}>
            Probar alertas
          </Button>
        </>
      )}

      {estado === 'preguntando' && (
        <>
          <p>Debería aparecer en unos segundos, como cualquier notificación de tu celular. ¿Te llegó?</p>
          <div className={styles.respuestas}>
            <Button variant="secundario" icon={<Icon name="check" />} onClick={() => setEstado('ok')}>
              Sí, me llegó
            </Button>
            <Button variant="secundario" onClick={() => setEstado('no-llego')}>
              No me llegó
            </Button>
          </div>
        </>
      )}

      {estado === 'no-llego' && (
        <Notice variant="advertencia" title="Tu dispositivo no está mostrando las alertas" role="alert">
          <p>La app tiene el permiso, pero tu dispositivo puede bloquear o retrasar las notificaciones. Revisa esto:</p>
          <ul className={styles.lista}>
            {AYUDA_POR_SISTEMA[sistemaParaAyuda()].map((paso) => (
              <li key={paso}>{paso}</li>
            ))}
          </ul>
          {reintentar}
        </Notice>
      )}

      {estado === 'sin-permiso' && (
        <Notice variant="advertencia" title="Las notificaciones están bloqueadas" role="alert">
          <p>Permite las notificaciones de esta página en los ajustes de tu navegador y vuelve a intentarlo.</p>
          {reintentar}
        </Notice>
      )}

      {estado === 'fallo' && (
        <Notice variant="peligro" title="No pudimos enviar la alerta de prueba" role="alert">
          <p>Revisa tu conexión e inténtalo de nuevo.</p>
          {reintentar}
        </Notice>
      )}
    </section>
  );
}
