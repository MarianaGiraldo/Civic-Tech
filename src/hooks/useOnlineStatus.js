import { useSyncExternalStore } from 'react';

function suscribir(avisar) {
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  return () => {
    window.removeEventListener('online', avisar);
    window.removeEventListener('offline', avisar);
  };
}

/** true si el navegador cree que hay conexión (navigator.onLine). */
export function useOnlineStatus() {
  return useSyncExternalStore(suscribir, () => navigator.onLine, () => true);
}
