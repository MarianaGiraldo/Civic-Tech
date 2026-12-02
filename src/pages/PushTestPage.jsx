// Prueba de push de punta a punta (#3), en /prueba-push. No está enlazada desde la app:
// la usa el equipo para verificar a mano el push en Android y en iPhone.
import { useState } from 'react';
import { enviarPushDePrueba } from '../api/push.js';
import { Button } from '../components/ui/Button.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { usePushSubscription } from '../features/alertas/usePushSubscription.js';
import styles from './PushTestPage.module.css';

const MENSAJES = {
  'no-disponible':
    'Este navegador no recibe notificaciones. En iPhone, agrega la app a la pantalla de inicio y ábrela desde ahí (iOS 16.4 o superior).',
  negado: 'Las notificaciones están bloqueadas. Actívalas en los ajustes del navegador para este sitio.',
  error: 'No pudimos suscribir este celular. Revisa la conexión e inténtalo de nuevo.',
};

export function PushTestPage() {
  const { estado, suscribir } = usePushSubscription();
  const [resultado, setResultado] = useState(null);

  async function probar() {
    setResultado(null);
    try {
      const suscripcion = await suscribir();
      if (!suscripcion) return;
      const { ok, status, caducada } = await enviarPushDePrueba(suscripcion);
      setResultado(
        ok
          ? 'Enviamos la notificación. Debería llegar en unos segundos.'
          : caducada
            ? `El servicio de push dice que la suscripción ya no existe (${status}).`
            : `El servicio de push falló (${status || 'sin respuesta'}).`,
      );
    } catch {
      setResultado(MENSAJES.error);
    }
  }

  return (
    <>
      <TopBar title="Prueba de notificaciones" />
      <main className={styles.contenido}>
        <p>Toca el botón, elige “Permitir” y espera la notificación. Al tocarla, se abre la app.</p>
        <Button onClick={probar} disabled={estado === 'pidiendo' || estado === 'no-disponible'}>
          Enviar notificación de prueba
        </Button>
        {MENSAJES[estado] && <p role="alert">{MENSAJES[estado]}</p>}
        {resultado && <p role="status">{resultado}</p>}
      </main>
    </>
  );
}
