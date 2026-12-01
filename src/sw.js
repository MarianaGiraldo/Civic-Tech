// Service worker propio (injectManifest). Por ahora solo precachea la PWA; el push llega en el #3.
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// registerType 'autoUpdate': la versión nueva toma el control sin esperar a que se cierren las pestañas.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));
