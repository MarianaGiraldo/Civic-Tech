// ReportPage (seam 4 del #1): US-01, US-02 y US-15 con geolocalización falsa.
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App.jsx';
import { conConsentimientoAceptado, usarApiFalsa } from './api-falsa.js';
import { ponerConexion, usarGpsFalso } from './gps-falso.js';

// Leaflet no dibuja en jsdom: el mapa falso confirma su centro o un punto movido.
vi.mock('../../src/components/ui/PointPickerMap.jsx', () => ({
  PointPickerMap: ({ center, label, onConfirm }) => (
    <div role="application" aria-label={label} data-centro={`${center.lat},${center.lon}`}>
      <button type="button" onClick={() => onConfirm({ lat: center.lat, lon: center.lon })}>
        Usar este punto
      </button>
      <button type="button" onClick={() => onConfirm({ lat: 4.7, lon: -74.1 })}>
        Mover el mapa y usar el punto
      </button>
    </div>
  ),
}));

const RESPUESTA = { evento_id: 'e1', sumado: false, vecinos_avisados: 3, contador: 1 };

function abrirReporte(rutas = {}) {
  conConsentimientoAceptado();
  const llamadas = usarApiFalsa({ 'POST /reportes': () => [201, RESPUESTA], ...rutas });
  window.history.replaceState(null, '', '/reportar');
  render(<App />);
  return llamadas;
}

const posts = (llamadas) => llamadas.filter((l) => l.metodo === 'POST' && l.ruta === '/reportes');

afterEach(() => ponerConexion(true));

describe('US-01: reportar con 3 toques', () => {
  it('categoría, gravedad y Enviar mandan el reporte sin usar el teclado', async () => {
    usarGpsFalso();
    const llamadas = abrirReporte();
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('radio', { name: 'Accidente de tránsito' }));
    await usuario.click(screen.getByRole('radio', { name: 'Media' }));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(posts(llamadas)).toHaveLength(1);
    expect(posts(llamadas)[0].cuerpo).toEqual({
      categoria_id: 1,
      gravedad: 'MEDIA',
      lat: 4.6381,
      lon: -74.084,
      precision_m: 12,
      punto_manual: false,
    });
    expect(await screen.findByText('Tu reporte ya está en el mapa. Los bomberos y la policía no reciben este aviso: si es grave, llama al 123.')).toBeInTheDocument();
  });

  it('cada categoría tiene ícono y texto', async () => {
    usarGpsFalso();
    abrirReporte();

    await screen.findByRole('radio', { name: 'Accidente de tránsito' });
    const categorias = screen.getAllByRole('radio').filter((o) => o.name === 'categoria');
    expect(categorias.map((o) => o.closest('label').textContent)).toEqual([
      'Accidente de tránsito',
      'Seguridad',
      'Infraestructura',
      'Emergencia médica',
      'Incendio',
    ]);
    for (const opcion of categorias) expect(opcion.closest('label').querySelector('svg')).not.toBeNull();
  });

  it('sin gravedad marca el campo como en las pantallas "· Error" y no envía nada', async () => {
    usarGpsFalso();
    const llamadas = abrirReporte();
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('radio', { name: 'Accidente de tránsito' }));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(screen.getByText('Elige la gravedad para enviar')).toBeInTheDocument();
    for (const opcion of screen.getAllByRole('radio').filter((o) => o.name === 'gravedad')) {
      expect(opcion).toHaveAttribute('aria-invalid', 'true');
    }
    expect(posts(llamadas)).toHaveLength(0);
  });

  it('con el límite alcanzado (429) explica por qué no se guardó', async () => {
    usarGpsFalso();
    abrirReporte({ 'POST /reportes': () => [429, { error: 'límite' }] });
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('radio', { name: 'Seguridad' }));
    await usuario.click(screen.getByRole('radio', { name: 'Baja' }));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya enviaste 5 reportes en los últimos 10 minutos');
    expect(screen.queryByText('Tu reporte ya está en el mapa. Los bomberos y la policía no reciben este aviso: si es grave, llama al 123.')).not.toBeInTheDocument();
  });

  it('un 500 sin JSON (como el FUNCTION_INVOCATION_FAILED de Vercel) es un error del servidor, no "Sin conexión"', async () => {
    usarGpsFalso();
    abrirReporte();
    const fetchFalso = globalThis.fetch;
    vi.stubGlobal('fetch', (entrada, opciones = {}) =>
      opciones.method === 'POST' && String(entrada).endsWith('/reportes')
        ? Promise.resolve(
            new Response('A server error has occurred\n\nFUNCTION_INVOCATION_FAILED', {
              status: 500,
              headers: { 'content-type': 'text/plain' },
            }),
          )
        : fetchFalso(entrada, opciones),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('radio', { name: 'Seguridad' }));
    await usuario.click(screen.getByRole('radio', { name: 'Baja' }));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos enviar el reporte');
    expect(screen.queryByText('Tu reporte no se ha enviado')).not.toBeInTheDocument();
    expect(console.error).toHaveBeenCalledWith('/api/v1 respondió 500', expect.anything());
  });

  it('sin conexión, al tocar Enviar muestra la pantalla 15 y no envía nada', async () => {
    usarGpsFalso();
    const llamadas = abrirReporte();
    const usuario = userEvent.setup();
    await usuario.click(await screen.findByRole('radio', { name: 'Seguridad' }));
    await usuario.click(screen.getByRole('radio', { name: 'Baja' }));

    act(() => ponerConexion(false));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Tu reporte no se ha enviado');
    expect(screen.getByRole('link', { name: 'Llamar al 123' })).toHaveAttribute('href', 'tel:123');
    expect(posts(llamadas)).toHaveLength(0);
  });

  it('desde la pantalla 15 vuelve al reporte con la selección intacta y reintenta al volver la conexión', async () => {
    usarGpsFalso();
    const llamadas = abrirReporte();
    const usuario = userEvent.setup();
    await usuario.click(await screen.findByRole('radio', { name: 'Seguridad' }));
    await usuario.click(screen.getByRole('radio', { name: 'Baja' }));
    act(() => ponerConexion(false));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    await usuario.click(screen.getByRole('button', { name: 'Volver al reporte' }));
    expect(screen.getByRole('radio', { name: 'Seguridad' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Baja' })).toBeChecked();

    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));
    act(() => ponerConexion(true));
    await usuario.click(screen.getByRole('button', { name: 'Reintentar envío' }));

    expect(await screen.findByText('Avisamos a 3 vecinos', { exact: false })).toBeInTheDocument();
    expect(posts(llamadas)).toHaveLength(1);
  });

  it('Reintentar envío sin señal se queda en la pantalla 15 y avisa que sigue sin conexión', async () => {
    usarGpsFalso();
    abrirReporte();
    const usuario = userEvent.setup();
    await usuario.click(await screen.findByRole('radio', { name: 'Seguridad' }));
    await usuario.click(screen.getByRole('radio', { name: 'Baja' }));
    act(() => ponerConexion(false));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    await usuario.click(screen.getByRole('button', { name: 'Reintentar envío' }));

    expect(screen.getByRole('heading', { name: 'Tu reporte no se ha enviado' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Seguridad' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Seguimos sin conexión');
  });

  it('la confirmación dice que los bomberos y la policía no reciben el aviso', async () => {
    usarGpsFalso();
    abrirReporte();
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('radio', { name: 'Infraestructura' }));
    await usuario.click(screen.getByRole('radio', { name: 'Baja' }));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    const confirmacion = await screen.findByRole('region', { name: 'Tu aviso ayuda a quienes están cerca.' });
    expect(
      within(confirmacion).getByText(/Los bomberos y la policía no reciben este aviso: si es grave, llama al 123\./),
    ).toBeInTheDocument();
  });
});

async function elegirYEnviar(usuario) {
  await usuario.click(await screen.findByRole('radio', { name: 'Seguridad' }));
  await usuario.click(screen.getByRole('radio', { name: 'Media' }));
  await usuario.click(screen.getByRole('button', { name: 'Enviar' }));
}

describe('US-02: la ubicación sale del GPS', () => {
  it('con precisión de 50 m exactos no pide confirmar en el mapa', async () => {
    usarGpsFalso({ lat: 4.6, lon: -74.08, precision: 50 });
    const llamadas = abrirReporte();

    await elegirYEnviar(userEvent.setup());

    expect(screen.queryByRole('application')).not.toBeInTheDocument();
    expect(posts(llamadas)[0].cuerpo).toMatchObject({ precision_m: 50, punto_manual: false });
  });

  it('con precisión peor que 50 m pide confirmar el punto en el mapa antes de enviar (pantalla 19)', async () => {
    usarGpsFalso({ lat: 4.6, lon: -74.08, precision: 80 });
    const llamadas = abrirReporte();
    const usuario = userEvent.setup();

    expect(await screen.findByText('Ubicación aproximada · precisión 80 m', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('application', { name: 'Mapa para marcar dónde pasó' })).toHaveAttribute('data-centro', '4.6,-74.08');
    await elegirYEnviar(usuario);
    expect(posts(llamadas)).toHaveLength(0);

    await usuario.click(screen.getByRole('button', { name: 'Usar este punto' }));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(posts(llamadas)[0].cuerpo).toMatchObject({ lat: 4.6, lon: -74.08, precision_m: 80, punto_manual: false });
  });

  it('con GPS impreciso, si la persona mueve el punto se envía como punto manual', async () => {
    usarGpsFalso({ lat: 4.6, lon: -74.08, precision: 200 });
    const llamadas = abrirReporte();
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('button', { name: 'Mover el mapa y usar el punto' }));
    await elegirYEnviar(usuario);

    expect(posts(llamadas)[0].cuerpo).toMatchObject({ lat: 4.7, lon: -74.1, precision_m: null, punto_manual: true });
  });

  it('con el GPS negado deja marcar el punto, avisa que será menos preciso y envía punto_manual = true (pantalla 13)', async () => {
    usarGpsFalso({ error: 1 });
    const llamadas = abrirReporte();
    const usuario = userEvent.setup();

    expect(await screen.findByText('No pudimos detectar tu ubicación')).toBeInTheDocument();
    expect(screen.getByText(/Tu reporte será menos preciso/)).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Mover el mapa y usar el punto' }));
    await elegirYEnviar(usuario);

    expect(posts(llamadas)[0].cuerpo).toMatchObject({ lat: 4.7, lon: -74.1, precision_m: null, punto_manual: true });
  });

  it('con el GPS negado, el centro del mapa sin mover también cuenta como punto manual', async () => {
    usarGpsFalso({ error: 1 });
    const llamadas = abrirReporte();
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('button', { name: 'Usar este punto' }));
    await elegirYEnviar(usuario);

    expect(posts(llamadas)[0].cuerpo).toMatchObject({ punto_manual: true, precision_m: null });
  });

  it('con GPS preciso muestra "Ubicación detectada · precisión N m"', async () => {
    usarGpsFalso({ lat: 4.6, lon: -74.08, precision: 12.4 });
    abrirReporte();

    expect(await screen.findByText(/Ubicación detectada · precisión 12 m/)).toBeInTheDocument();
  });
});

describe('US-15: aviso del 123', () => {
  const TITULO = 'Para que vengan los bomberos o la policía, llama tú al 123';
  const aviso = () => screen.queryByRole('heading', { name: TITULO });

  async function elegir(usuario, categoria, gravedad) {
    await screen.findByRole('radio', { name: 'Seguridad' });
    if (categoria) await usuario.click(screen.getByRole('radio', { name: categoria }));
    if (gravedad) await usuario.click(screen.getByRole('radio', { name: gravedad }));
  }

  it.each([
    ['Emergencia médica', 'Baja'],
    ['Emergencia médica', 'Media'],
    ['Incendio', 'Baja'],
    ['Incendio', 'Alta'],
    ['Incendio', null],
    ['Accidente de tránsito', 'Alta'],
    ['Seguridad', 'Alta'],
    ['Infraestructura', 'Alta'],
    [null, 'Alta'],
  ])('aparece con %s y gravedad %s', async (categoria, gravedad) => {
    usarGpsFalso();
    abrirReporte();

    await elegir(userEvent.setup(), categoria, gravedad);

    expect(aviso()).toBeInTheDocument();
    expect(screen.getByText('Esta app solo avisa a tus vecinos. Después de llamar, vuelve y envía el aviso.')).toBeVisible();
  });

  it.each([
    ['Accidente de tránsito', 'Baja'],
    ['Seguridad', 'Media'],
    ['Infraestructura', null],
    [null, 'Media'],
    [null, null],
  ])('no aparece con %s y gravedad %s', async (categoria, gravedad) => {
    usarGpsFalso();
    abrirReporte();

    await elegir(userEvent.setup(), categoria, gravedad);

    expect(aviso()).not.toBeInTheDocument();
  });

  it('el botón abre la marcación con tel:123', async () => {
    usarGpsFalso();
    abrirReporte();

    await elegir(userEvent.setup(), 'Incendio', null);

    expect(screen.getByRole('link', { name: 'Llamar directamente al 123' })).toHaveAttribute('href', 'tel:123');
  });

  it('el reporte se envía sin llamar y con los mismos 3 toques', async () => {
    usarGpsFalso();
    const llamadas = abrirReporte();
    const usuario = userEvent.setup();

    await elegir(usuario, 'Incendio', 'Alta');
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(posts(llamadas)).toHaveLength(1);
    expect(posts(llamadas)[0].cuerpo).toMatchObject({ categoria_id: 5, gravedad: 'ALTA' });
  });
});

describe('US-04: confirmación del caso sumado (pantalla 08)', () => {
  it('si el reporte se sumó lo dice, con el contador de vecinos', async () => {
    usarGpsFalso();
    abrirReporte({ 'POST /reportes': () => [201, { evento_id: 'e9', sumado: true, vecinos_avisados: 0, contador: 3 }] });

    await elegirYEnviar(userEvent.setup());

    const confirmacion = await screen.findByRole('region', { name: 'Un incidente, una sola alerta.' });
    expect(within(confirmacion).getByText(/Ya van 3 vecinos y no enviamos otra alerta/)).toBeInTheDocument();
    expect(within(confirmacion).getByText('Ya lo habían reportado')).toBeInTheDocument();
    expect(screen.queryByText(/Avisamos a/)).not.toBeInTheDocument();
  });
});

describe('Lo que falta al tocar Enviar (prueba del 9 de diciembre, P5)', () => {
  it('sin categoría lleva el foco a la primera categoría', async () => {
    abrirReporte();
    await screen.findByRole('radio', { name: /Incendio/ });
    await userEvent.click(screen.getByRole('radio', { name: /Alta/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(await screen.findByText('Elige qué pasa')).toBeInTheDocument();
    expect(screen.getAllByRole('radio').find((r) => r.name === 'categoria')).toHaveFocus();
  });

  it('con categoría y sin gravedad lleva el foco a la primera gravedad', async () => {
    abrirReporte();
    await userEvent.click(await screen.findByRole('radio', { name: /Incendio/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(await screen.findByText('Elige la gravedad para enviar')).toBeInTheDocument();
    expect(screen.getAllByRole('radio').find((r) => r.name === 'gravedad')).toHaveFocus();
  });
});
