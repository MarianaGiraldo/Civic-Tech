// Service worker propio (injectManifest): precache de la PWA, push y clic en la notificación.
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// registerType 'autoUpdate': la versión nueva toma el control sin esperar a que se cierren las pestañas.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

// El servidor manda { titulo, cuerpo, url } (api/_lib/push.js). iOS exige mostrar una notificación por cada push.
self.addEventListener('push', (evento) => {
  let datos = {};
  try {
    datos = evento.data?.json() ?? {};
  } catch {
    datos = { cuerpo: evento.data?.text() };
  }
  evento.waitUntil(
    self.registration.showNotification(datos.titulo ?? 'Civic Tech', {
      body: datos.cuerpo ?? '',
      icon: '/icons/icono-192.png',
      badge: '/icons/icono-192.png',
      lang: 'es-CO',
      data: { url: rutaSegura(datos.url) },
    }),
  );
});

// Al tocar la notificación: si la PWA ya está abierta la lleva a la ruta; si no, la abre ahí.
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const destino = new URL(evento.notification.data?.url ?? '/', self.location.origin).href;
  evento.waitUntil(
    (async () => {
      const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const abierta = ventanas.find((ventana) => new URL(ventana.url).origin === self.location.origin);
      if (abierta) {
        try {
          await abierta.focus();
          // navigate() falla si la ventana no la controla este service worker (por ejemplo, tras una recarga forzada).
          if (await abierta.navigate(destino)) return;
        } catch {
          // Se abre una ventana nueva abajo.
        }
      }
      await self.clients.openWindow(destino);
    })(),
  );
});

/** Solo rutas de esta misma PWA: una notificación nunca abre otro sitio. */
function rutaSegura(url) {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') ? url : '/';
}
