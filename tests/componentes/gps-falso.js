import { vi } from 'vitest';

/** Reemplaza navigator.geolocation. `respuesta` es { lat, lon, precision } o { error: 1 } (permiso negado). */
export function usarGpsFalso(respuesta = { lat: 4.6381, lon: -74.084, precision: 12 }) {
  const getCurrentPosition = vi.fn((exito, falla) => {
    if (respuesta.error) falla({ code: respuesta.error, PERMISSION_DENIED: 1 });
    else exito({ coords: { latitude: respuesta.lat, longitude: respuesta.lon, accuracy: respuesta.precision } });
  });
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
  return getCurrentPosition;
}

/** Simula estar sin conexión (o volver a tenerla). */
export function ponerConexion(enLinea) {
  Object.defineProperty(navigator, 'onLine', { value: enLinea, configurable: true });
  window.dispatchEvent(new Event(enLinea ? 'online' : 'offline'));
}
