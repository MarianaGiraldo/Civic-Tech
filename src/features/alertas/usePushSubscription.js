// Suscripción Web Push de este dispositivo. La usan la prueba de push (#3) y la configuración de alertas (US-23).
import { useCallback, useState } from 'react';
import { obtenerClavePublica } from '../../api/push.js';

/** ¿El navegador puede recibir push? En iPhone solo con la PWA en la pantalla de inicio (iOS 16.4+). */
export function pushDisponible() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/**
 * `suscribir()` pide el permiso de notificaciones, suscribe el dispositivo con la llave VAPID
 * y devuelve `PushSubscription.toJSON()` ({ endpoint, keys: { p256dh, auth } }).
 * Si la persona niega el permiso devuelve null y `estado` queda en 'negado'.
 * `pidiendo` es aparte de `estado`: mientras se espera, `estado` conserva el último valor estable
 * ('inicial', 'negado', 'error'...) para que la pantalla no cambie de vista al reintentar.
 */
export function usePushSubscription() {
  const [estado, setEstado] = useState(() => estadoInicial());
  const [pidiendo, setPidiendo] = useState(false);

  const suscribir = useCallback(async () => {
    if (!pushDisponible()) {
      setEstado('no-disponible');
      return null;
    }
    setPidiendo(true);
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== 'granted') {
        setEstado('negado');
        return null;
      }
      const registro = await navigator.serviceWorker.ready;
      const existente = await registro.pushManager.getSubscription();
      const suscripcion =
        existente ??
        (await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: aBytes((await obtenerClavePublica()).clave),
        }));
      setEstado('activo');
      return suscripcion.toJSON();
    } catch (error) {
      setEstado('error');
      throw error;
    } finally {
      setPidiendo(false);
    }
  }, []);

  return { estado, pidiendo, suscribir };
}

function estadoInicial() {
  if (!pushDisponible()) return 'no-disponible';
  if (Notification.permission === 'denied') return 'negado';
  return 'inicial';
}

/** La llave VAPID llega en base64url; PushManager la quiere en bytes. */
function aBytes(base64url) {
  const base64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}
