import { beforeEach, describe, expect, it, vi } from 'vitest';

// Carga src/sw.js con un `self` falso y comprueba qué muestra el push y a dónde lleva el clic.
vi.mock('workbox-precaching', () => ({ cleanupOutdatedCaches: vi.fn(), precacheAndRoute: vi.fn() }));

const manejadores = {};
const mostrar = vi.fn();
const abrirVentana = vi.fn();

beforeEach(async () => {
  vi.resetModules();
  mostrar.mockClear();
  abrirVentana.mockClear();
  globalThis.self = {
    __WB_MANIFEST: [],
    location: { origin: 'https://civic.test' },
    addEventListener: (tipo, fn) => { manejadores[tipo] = fn; },
    registration: { showNotification: mostrar },
    clients: { matchAll: async () => [], openWindow: abrirVentana, claim: vi.fn() },
    skipWaiting: vi.fn(),
  };
  await import('../../src/sw.js');
});

describe('service worker: notificación de alerta', () => {
  it('muestra título y cuerpo del servidor con icono y badge, y guarda la ruta del evento', () => {
    const payload = { titulo: 'Incendio a 70 m', cuerpo: 'Gravedad alta. Reporte nuevo cerca de tu zona. Toca para ver el detalle.', url: '/eventos/abc-123' };
    manejadores.push({ data: { json: () => payload }, waitUntil: vi.fn() });
    expect(mostrar).toHaveBeenCalledWith('Incendio a 70 m', expect.objectContaining({
      body: payload.cuerpo, icon: '/icons/icono-192.png', badge: '/icons/icono-192.png', data: { url: '/eventos/abc-123' },
    }));
  });

  it('al tocarla abre /eventos/{id} del evento avisado', async () => {
    const esperas = [];
    const cerrar = vi.fn();
    manejadores.notificationclick({ notification: { close: cerrar, data: { url: '/eventos/abc-123' } }, waitUntil: (p) => esperas.push(p) });
    await Promise.all(esperas);
    expect(cerrar).toHaveBeenCalled();
    expect(abrirVentana).toHaveBeenCalledWith('https://civic.test/eventos/abc-123');
  });
});
