// AlertsSetupPage (seam 3 del #1) y MyAlertsPage. US-23.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App.jsx';
import { conConsentimientoAceptado, usarApiFalsa } from './api-falsa.js';
import { usarGpsFalso } from './gps-falso.js';
import { quitarIphone, simularIphone, SUSCRIPCION_PUSH, usarPushFalso } from './push-falso.js';

vi.mock('../../src/components/ui/PointPickerMap.jsx', () => ({
  PointPickerMap: ({ label, onConfirm }) => (
    <div role="application" aria-label={label}>
      <button type="button" onClick={() => onConfirm({ lat: 4.71234, lon: -74.05678 })}>
        Usar este punto
      </button>
    </div>
  ),
}));

afterEach(quitarIphone);

const SUSCRIPCION = { zona: { lat: 4.638, lon: -74.084 }, radio_m: 500, activa: true, actualizado_en: new Date().toISOString() };

function abrir(ruta, rutas = {}) {
  conConsentimientoAceptado();
  const llamadas = usarApiFalsa({
    'GET /push/clave-publica': () => ({ clave: 'BAECAwQ' }),
    'PUT /alertas/suscripcion': (cuerpo) => ({ ...SUSCRIPCION, ...cuerpo, zona: cuerpo.zona ?? SUSCRIPCION.zona }),
    'GET /alertas/suscripcion': () => SUSCRIPCION,
    'DELETE /alertas/suscripcion': () => [204, null],
    ...rutas,
  });
  window.history.replaceState(null, '', ruta);
  render(<App />);
  return llamadas;
}

const puts = (llamadas) => llamadas.filter((l) => l.metodo === 'PUT');

describe('AlertsSetupPage (US-23)', () => {
  it('muestra los textos validados, los dos pasos y el radio en 500 m con 300, 500 y 1000', async () => {
    usarGpsFalso();
    usarPushFalso();
    abrir('/alertas/activar');

    expect(await screen.findByText('Toca cada botón y elige “Permitir” en tu celular. Puedes cambiarlo después.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lo que pasa cerca, a tiempo.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ubicación' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Notificaciones' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Radio para recibir alertas' })).toBeInTheDocument();
    expect(screen.getByText('Paso 2 de 2')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '500 m' })).toBeChecked();
    expect(screen.getAllByRole('radio').map((r) => r.value)).toEqual(['300', '500', '1000']);
  });

  it('no pide ningún permiso hasta que la persona toca cada botón', async () => {
    const gps = usarGpsFalso();
    const { requestPermission } = usarPushFalso();
    abrir('/alertas/activar');

    await screen.findByRole('button', { name: 'Permitir ubicación' });

    expect(gps).not.toHaveBeenCalled();
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('con los dos permisos guarda la zona del GPS, el radio elegido y la suscripción push', async () => {
    usarGpsFalso({ lat: 4.638149, lon: -74.084487, precision: 10 });
    usarPushFalso();
    const llamadas = abrir('/alertas/activar');
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('button', { name: 'Permitir ubicación' }));
    await usuario.click(screen.getByRole('button', { name: 'Permitir notificaciones' }));
    await screen.findByText('Alertas activadas');
    await usuario.click(screen.getByRole('radio', { name: '1 km' }));
    await usuario.click(screen.getByRole('button', { name: 'Ir al mapa' }));

    expect(puts(llamadas)[0].cuerpo).toEqual({
      radio_m: 1000,
      zona: { lat: 4.638149, lon: -74.084487 },
      push: SUSCRIPCION_PUSH,
    });
    await waitFor(() => expect(window.location.pathname).toBe('/'));
  });

  it('con el GPS negado deja marcar la zona en el mapa', async () => {
    usarGpsFalso({ error: 1 });
    usarPushFalso();
    const llamadas = abrir('/alertas/activar');
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('button', { name: 'Permitir ubicación' }));
    await usuario.click(screen.getByRole('button', { name: 'Usar este punto' }));
    await usuario.click(screen.getByRole('button', { name: 'Permitir notificaciones' }));
    await screen.findByText('Alertas activadas');
    await usuario.click(screen.getByRole('button', { name: 'Ir al mapa' }));

    expect(puts(llamadas)[0].cuerpo.zona).toEqual({ lat: 4.71234, lon: -74.05678 });
  });

  it('con GPS impreciso pide confirmar la zona en el mapa', async () => {
    usarGpsFalso({ lat: 4.6, lon: -74.08, precision: 120 });
    usarPushFalso();
    const llamadas = abrir('/alertas/activar');
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('button', { name: 'Permitir ubicación' }));
    expect(screen.getByText('Ubicación aproximada · precisión 120 m')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Usar este punto' }));
    await usuario.click(screen.getByRole('button', { name: 'Permitir notificaciones' }));
    await screen.findByText('Alertas activadas');
    await usuario.click(screen.getByRole('button', { name: 'Ir al mapa' }));

    expect(puts(llamadas)[0].cuerpo.zona).toEqual({ lat: 4.71234, lon: -74.05678 });
  });

  it('si niega las notificaciones no llama a PUT, explica cómo activarlas y deja seguir usando la app', async () => {
    usarGpsFalso();
    usarPushFalso({ permiso: 'denied' });
    const llamadas = abrir('/alertas/activar');
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('button', { name: 'Permitir ubicación' }));
    await usuario.click(screen.getByRole('button', { name: 'Permitir notificaciones' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Las alertas están bloqueadas');
    expect(screen.getByRole('alert')).toHaveTextContent('Abre Ajustes del celular → Notificaciones → Civic Tech y permite las alertas.');
    expect(screen.getByRole('button', { name: 'Volver a intentar' })).toBeInTheDocument();

    await usuario.click(screen.getByRole('button', { name: 'Ir al mapa' }));
    expect(puts(llamadas)).toHaveLength(0);
    expect(window.location.pathname).toBe('/');
  });

  it('al tocar Volver a intentar el aviso de bloqueo no se desmonta: el botón queda deshabilitado con Activando…', async () => {
    usarGpsFalso();
    const { requestPermission } = usarPushFalso({ permiso: 'denied' });
    abrir('/alertas/activar');
    const usuario = userEvent.setup();
    await usuario.click(await screen.findByRole('button', { name: 'Permitir notificaciones' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('Las alertas están bloqueadas');

    let responder;
    requestPermission.mockImplementationOnce(() => new Promise((r) => (responder = r)));
    await usuario.click(screen.getByRole('button', { name: 'Volver a intentar' }));

    // Mientras espera, es el mismo nodo (no se desmontó y volvió a aparecer) y el botón no se puede tocar de nuevo.
    expect(screen.getByRole('alert')).toBe(aviso);
    expect(screen.getByRole('button', { name: 'Activando…' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Permitir notificaciones' })).not.toBeInTheDocument();

    responder('denied');
    await screen.findByRole('button', { name: 'Volver a intentar' });
    expect(screen.getByRole('alert')).toBe(aviso);
  });

  it('si falla la activación, el mensaje de error sigue en pantalla mientras se reintenta', async () => {
    usarGpsFalso();
    const { subscribe } = usarPushFalso();
    subscribe.mockRejectedValueOnce(new Error('sin red'));
    abrir('/alertas/activar');
    const usuario = userEvent.setup();
    await usuario.click(await screen.findByRole('button', { name: 'Permitir notificaciones' }));
    const error = await screen.findByText('No pudimos activar las alertas. Inténtalo de nuevo.');

    let responder;
    subscribe.mockImplementationOnce(() => new Promise((r) => (responder = r)));
    await usuario.click(screen.getByRole('button', { name: 'Permitir notificaciones' }));

    expect(screen.getByText('No pudimos activar las alertas. Inténtalo de nuevo.')).toBe(error);
    expect(screen.getByRole('button', { name: 'Activando…' })).toBeDisabled();
    responder({ toJSON: () => SUSCRIPCION_PUSH });
    await screen.findByText('Alertas activadas');
  });

  it('en iPhone fuera de la pantalla de inicio muestra la guía debajo del título y no pide el permiso', async () => {
    simularIphone({ standalone: false });
    usarGpsFalso();
    const { requestPermission } = usarPushFalso();
    abrir('/alertas/activar');

    const guia = await screen.findByRole('heading', { name: '¿Usas iPhone? Sigue estos 3 pasos' });
    const instrucciones = screen.getByText('Toca cada botón y elige “Permitir” en tu celular. Puedes cambiarlo después.');
    expect(guia.compareDocumentPosition(instrucciones) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Permitir notificaciones' })).not.toBeInTheDocument();
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('en iPhone fuera de la pantalla de inicio avisa que las alertas no quedan activas y no ofrece el radio', async () => {
    // Prueba del 9 de diciembre (P4): elegía el radio en Safari y creía que había quedado guardado.
    simularIphone({ standalone: false });
    usarGpsFalso();
    usarPushFalso();
    const llamadas = abrir('/alertas/activar');

    expect(await screen.findByRole('heading', { name: 'Tus alertas todavía no quedan activas' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: '500 m' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ir al mapa' }));
    expect(puts(llamadas)).toHaveLength(0);
  });

  it('en iPhone con la app en la pantalla de inicio no muestra el aviso de alertas sin activar', async () => {
    simularIphone({ standalone: true });
    usarGpsFalso();
    usarPushFalso();
    abrir('/alertas/activar');

    await screen.findByRole('button', { name: 'Permitir notificaciones' });
    expect(screen.queryByRole('heading', { name: 'Tus alertas todavía no quedan activas' })).not.toBeInTheDocument();
  });

  it('en iPhone con la app en la pantalla de inicio no muestra la guía', async () => {
    simularIphone({ standalone: true });
    usarGpsFalso();
    usarPushFalso();
    abrir('/alertas/activar');

    expect(await screen.findByRole('button', { name: 'Permitir notificaciones' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '¿Usas iPhone? Sigue estos 3 pasos' })).not.toBeInTheDocument();
  });

  it('en Android no muestra la guía de iPhone', async () => {
    usarGpsFalso();
    usarPushFalso();
    abrir('/alertas/activar');

    await screen.findByRole('button', { name: 'Permitir notificaciones' });
    expect(screen.queryByRole('heading', { name: '¿Usas iPhone? Sigue estos 3 pasos' })).not.toBeInTheDocument();
  });
});

describe('MyAlertsPage (US-23, pantallas 21 a 23)', () => {
  it('muestra la suscripción activa con su radio', async () => {
    abrir('/mis-alertas');

    expect(await screen.findByRole('heading', { name: 'Tus alertas' })).toBeInTheDocument();
    expect(
      screen.getByText('Te avisamos de lo que pasa cerca de tu zona. La guardamos aproximada, a unos 100 m, y nadie más la ve.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Cambiar el radio' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '500 m' })).toBeChecked();
    expect(screen.getByRole('heading', { name: '¿Ya no quieres alertas?' })).toBeInTheDocument();
  });

  it('cambiar el radio manda solo el radio, sin zona', async () => {
    const llamadas = abrir('/mis-alertas');

    await userEvent.click(await screen.findByRole('radio', { name: '300 m' }));

    expect(puts(llamadas)[0].cuerpo).toEqual({ radio_m: 300 });
    expect(await screen.findByText('Guardamos el nuevo radio.')).toBeInTheDocument();
  });

  it('"Usar mi ubicación actual" manda la zona nueva', async () => {
    usarGpsFalso({ lat: 4.7, lon: -74.04, precision: 15 });
    const llamadas = abrir('/mis-alertas');

    await userEvent.click(await screen.findByRole('button', { name: 'Usar mi ubicación actual' }));

    expect(await screen.findByText('Movimos tu zona a donde estás ahora.')).toBeInTheDocument();
    expect(puts(llamadas)[0].cuerpo).toEqual({ radio_m: 500, zona: { lat: 4.7, lon: -74.04 } });
  });

  it('"Usar mi ubicación actual" con GPS impreciso pide confirmar en el mapa antes de guardar', async () => {
    usarGpsFalso({ lat: 4.7, lon: -74.04, precision: 300 });
    const llamadas = abrir('/mis-alertas');
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('button', { name: 'Usar mi ubicación actual' }));
    expect(puts(llamadas)).toHaveLength(0);
    await usuario.click(screen.getByRole('button', { name: 'Usar este punto' }));

    expect(puts(llamadas)[0].cuerpo).toEqual({ radio_m: 500, zona: { lat: 4.71234, lon: -74.05678 } });
  });

  it('quitar las alertas pregunta, llama a DELETE, lleva la vista arriba y deja claro a dónde ir', async () => {
    const llamadas = abrir('/mis-alertas');
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('button', { name: 'Quitar mis alertas' }));
    expect(screen.getByRole('alertdialog', { name: '¿Quitar tus alertas?' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
    expect(llamadas.some((l) => l.metodo === 'DELETE')).toBe(false);

    await usuario.click(screen.getByRole('button', { name: 'Sí, quitar mis alertas' }));

    expect(llamadas.filter((l) => l.metodo === 'DELETE')).toHaveLength(1);
    expect(await screen.findByRole('heading', { name: 'Listo, ya no vas a recibir alertas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Alertas quitadas' })).toBeInTheDocument();
    // Prueba del 9 de diciembre (P5): después de quitar la alerta no supo qué hacer.
    expect(screen.getByRole('main')).toHaveFocus();
    expect(screen.getByText('Toca “Volver al mapa” para seguir usando la app.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Volver al mapa' })).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Activar alertas otra vez' }));
    expect(window.location.pathname).toBe('/alertas/activar');
  });

  it('cancelar no borra nada', async () => {
    const llamadas = abrir('/mis-alertas');
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('button', { name: 'Quitar mis alertas' }));
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(llamadas.some((l) => l.metodo === 'DELETE')).toBe(false);
    expect(screen.getByRole('heading', { name: 'Tus alertas' })).toBeInTheDocument();
  });

  it('sin suscripción ofrece activar las alertas', async () => {
    abrir('/mis-alertas', { 'GET /alertas/suscripcion': () => [404, { error: 'No tienes alertas activas' }] });

    await userEvent.click(await screen.findByRole('button', { name: 'Activar alertas' }));

    expect(window.location.pathname).toBe('/alertas/activar');
  });

  it('sin suscripción explica que el radio y el borrado aparecen al activar las alertas', async () => {
    abrir('/mis-alertas', { 'GET /alertas/suscripcion': () => [404, { error: 'No tienes alertas activas' }] });

    expect(await screen.findByText('Cuando las actives, aquí vas a poder cambiar el radio y borrar tu zona.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '¿Usas iPhone? Sigue estos 3 pasos' })).not.toBeInTheDocument();
  });

  it('en iPhone fuera de la pantalla de inicio y sin suscripción explica por qué y muestra la guía', async () => {
    // Prueba del 9 de diciembre (P4): en Safari "Mis alertas" no mostraba nada para cambiar el radio ni borrar.
    simularIphone({ standalone: false });
    abrir('/mis-alertas', { 'GET /alertas/suscripcion': () => [404, { error: 'No tienes alertas activas' }] });

    expect(await screen.findByText(/En iPhone, las alertas solo funcionan con la app en tu pantalla de inicio/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '¿Usas iPhone? Sigue estos 3 pasos' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Activar alertas' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Volver al mapa' }));
    expect(window.location.pathname).toBe('/');
  });

  it('el inicio tiene en el panel un botón para cambiar o quitar las alertas', async () => {
    // Prueba del 9 de diciembre: dos personas mayores no encontraron "Mis alertas" en la barra de arriba.
    usarGpsFalso();
    abrir('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar o quitar mis alertas' }));
    expect(window.location.pathname).toBe('/mis-alertas');
  });

  it('"Quitar mis alertas" aparece antes que la alerta de prueba', async () => {
    abrir('/mis-alertas');

    const borrar = await screen.findByRole('button', { name: 'Quitar mis alertas' });
    const prueba = screen.getByRole('heading', { name: 'Alerta de prueba' });
    expect(borrar.compareDocumentPosition(prueba) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('el inicio tiene un botón con el texto "Mis alertas" a la vista para ir a Mis alertas', async () => {
    usarGpsFalso();
    abrir('/');

    const boton = await screen.findByRole('button', { name: 'Mis alertas' });
    // El texto se ve, no solo el aria-label (prueba con usuarios del 9 de diciembre).
    expect(boton).toHaveTextContent('Mis alertas');
    expect(boton).not.toHaveAttribute('aria-label');
    await userEvent.click(boton);

    expect(window.location.pathname).toBe('/mis-alertas');
  });
});

// Hallazgo de la prueba con tres dispositivos (9 de diciembre): el navegador tiene el permiso, pero
// el sistema puede bloquear o retrasar la notificación. La app manda una alerta de prueba y pregunta.
describe('Alerta de prueba (US-23)', () => {
  function simularSistema(userAgent) {
    Object.defineProperty(navigator, 'userAgent', { value: userAgent, configurable: true });
  }
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';
  const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36';

  async function activarNotificaciones(rutas) {
    usarGpsFalso();
    usarPushFalso();
    const llamadas = abrir('/alertas/activar', rutas);
    await userEvent.click(await screen.findByRole('button', { name: 'Permitir notificaciones' }));
    return llamadas;
  }

  it('al activar las notificaciones manda una alerta de prueba con la suscripción y pregunta si llegó', async () => {
    const llamadas = await activarNotificaciones({ 'POST /push/prueba': () => ({ ok: true, status: 201, caducada: false }) });

    expect(await screen.findByText(/¿Te llegó\?/)).toBeInTheDocument();
    const pruebas = llamadas.filter((l) => l.metodo === 'POST' && l.ruta === '/push/prueba');
    expect(pruebas).toHaveLength(1);
    expect(pruebas[0].cuerpo).toEqual(SUSCRIPCION_PUSH);
  });

  it('con "Sí, me llegó" confirma que las alertas llegan y deja seguir al mapa', async () => {
    await activarNotificaciones({ 'POST /push/prueba': () => ({ ok: true, status: 201, caducada: false }) });

    await userEvent.click(await screen.findByRole('button', { name: 'Sí, me llegó' }));

    expect(screen.getByText('Las alertas llegan a este dispositivo.')).toBeInTheDocument();
    // Prueba del 9 de diciembre (P5): después de la prueba no sabía qué seguía.
    expect(screen.getByText('Listo. Ahora elige el radio y toca “Ir al mapa” para terminar.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ir al mapa' })).toBeEnabled();
  });

  it('con "No me llegó" en Android explica las notificaciones del navegador y el ahorro de batería', async () => {
    simularSistema(ANDROID);
    await activarNotificaciones({ 'POST /push/prueba': () => ({ ok: true, status: 201, caducada: false }) });

    await userEvent.click(await screen.findByRole('button', { name: 'No me llegó' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Tu dispositivo no está mostrando las alertas');
    expect(screen.getByText(/Batería, elige “Sin restricciones”/)).toBeInTheDocument();
    expect(screen.queryByText(/Configuración > Sistema > Notificaciones/)).not.toBeInTheDocument();
  });

  it('con "No me llegó" en Windows explica las notificaciones del sistema y No molestar', async () => {
    simularSistema(WINDOWS);
    await activarNotificaciones({ 'POST /push/prueba': () => ({ ok: true, status: 201, caducada: false }) });

    await userEvent.click(await screen.findByRole('button', { name: 'No me llegó' }));

    expect(screen.getByText(/Configuración > Sistema > Notificaciones/)).toBeInTheDocument();
    expect(screen.getByText('Que No molestar esté apagado.')).toBeInTheDocument();
  });

  it('"Enviar otra prueba" vuelve a mandar la alerta y a preguntar', async () => {
    const llamadas = await activarNotificaciones({ 'POST /push/prueba': () => ({ ok: true, status: 201, caducada: false }) });

    await userEvent.click(await screen.findByRole('button', { name: 'No me llegó' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar otra prueba' }));

    expect(await screen.findByText(/¿Te llegó\?/)).toBeInTheDocument();
    expect(llamadas.filter((l) => l.ruta === '/push/prueba')).toHaveLength(2);
  });

  it('si el servicio de push rechaza la prueba lo dice y deja reintentar', async () => {
    await activarNotificaciones({ 'POST /push/prueba': () => ({ ok: false, status: 403, caducada: false }) });

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos enviar la alerta de prueba');
    expect(screen.getByRole('button', { name: 'Enviar otra prueba' })).toBeInTheDocument();
  });

  it('en Mis alertas la prueba se manda solo cuando la persona toca "Probar alertas"', async () => {
    usarPushFalso();
    const llamadas = abrir('/mis-alertas', { 'POST /push/prueba': () => ({ ok: true, status: 201, caducada: false }) });

    const boton = await screen.findByRole('button', { name: 'Probar alertas' });
    expect(llamadas.filter((l) => l.ruta === '/push/prueba')).toHaveLength(0);

    await userEvent.click(boton);

    expect(await screen.findByText(/¿Te llegó\?/)).toBeInTheDocument();
    expect(llamadas.filter((l) => l.ruta === '/push/prueba')).toHaveLength(1);
  });
});
