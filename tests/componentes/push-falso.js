import { vi } from 'vitest';

export const SUSCRIPCION_PUSH = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'p256', auth: 'aut' } };

/** Falsos de Notification, PushManager y serviceWorker (seam 3 del #1). */
export function usarPushFalso({ permiso = 'granted' } = {}) {
  const requestPermission = vi.fn(async () => permiso);
  const subscribe = vi.fn(async () => ({ toJSON: () => SUSCRIPCION_PUSH }));
  vi.stubGlobal('Notification', { permission: 'default', requestPermission });
  vi.stubGlobal('PushManager', function PushManager() {});
  Object.defineProperty(navigator, 'serviceWorker', {
    value: { ready: Promise.resolve({ pushManager: { getSubscription: async () => null, subscribe } }) },
    configurable: true,
  });
  return { requestPermission, subscribe };
}

/** Simula un iPhone con la PWA abierta en Safari (standalone = false) o desde la pantalla de inicio. */
export function simularIphone({ standalone }) {
  Object.defineProperty(navigator, 'userAgent', {
    value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1',
    configurable: true,
  });
  Object.defineProperty(navigator, 'standalone', { value: standalone, configurable: true });
}

export function quitarIphone() {
  delete navigator.userAgent;
  delete navigator.standalone;
}
