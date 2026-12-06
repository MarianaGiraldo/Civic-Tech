// Router mínimo sobre la History API: la PWA tiene seis pantallas y no necesita más.
// vercel.json manda todas las rutas que no son /api/ a index.html, así que recargar funciona.
import { useSyncExternalStore } from 'react';

const suscriptores = new Set();

function suscribir(avisar) {
  suscriptores.add(avisar);
  window.addEventListener('popstate', avisar);
  return () => {
    suscriptores.delete(avisar);
    window.removeEventListener('popstate', avisar);
  };
}

/** Cambia de pantalla sin recargar. Con `reemplazar` no deja la pantalla actual en el historial. */
export function navegar(ruta, { reemplazar = false } = {}) {
  window.history[reemplazar ? 'replaceState' : 'pushState'](null, '', ruta);
  window.scrollTo?.(0, 0);
  for (const avisar of suscriptores) avisar();
}

/** Ruta actual (pathname), y la pantalla se vuelve a dibujar cuando cambia. */
export function useRuta() {
  return useSyncExternalStore(suscribir, () => window.location.pathname);
}
