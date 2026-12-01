// ReportPage (seam 4 del #1): US-01, US-02 y US-15 con geolocalización falsa.
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App.jsx';
import { conConsentimientoAceptado, usarApiFalsa } from './api-falsa.js';
import { ponerConexion, usarGpsFalso } from './gps-falso.js';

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
    expect(await screen.findByText('Tu reporte ya está en el mapa…')).toBeInTheDocument();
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

    expect(screen.getByText('Elige la gravedad')).toBeInTheDocument();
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
    expect(screen.queryByText('Tu reporte ya está en el mapa…')).not.toBeInTheDocument();
  });

  it('sin conexión muestra la pantalla 15 y no envía nada', async () => {
    usarGpsFalso();
    const llamadas = abrirReporte();
    await screen.findByRole('radio', { name: 'Seguridad' });

    act(() => ponerConexion(false));

    expect(screen.getByRole('alert')).toHaveTextContent('Sin conexión');
    expect(screen.queryByRole('button', { name: 'Enviar' })).not.toBeInTheDocument();
    expect(posts(llamadas)).toHaveLength(0);
  });

  it('al volver la conexión se puede seguir con el reporte', async () => {
    usarGpsFalso();
    ponerConexion(false);
    abrirReporte();
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');

    act(() => ponerConexion(true));

    expect(await screen.findByRole('button', { name: 'Enviar' })).toBeInTheDocument();
  });

  it('la confirmación dice que los bomberos y la policía no reciben el aviso', async () => {
    usarGpsFalso();
    abrirReporte();
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole('radio', { name: 'Infraestructura' }));
    await usuario.click(screen.getByRole('radio', { name: 'Baja' }));
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    const confirmacion = await screen.findByRole('region', { name: 'Avisamos a tus vecinos' });
    expect(
      within(confirmacion).getByText('Los bomberos y la policía no reciben este aviso: si es grave, llama al 123.'),
    ).toBeInTheDocument();
  });
});

describe('US-02: la ubicación sale del GPS', () => {
  it('con GPS preciso muestra "Ubicación detectada · precisión N m"', async () => {
    usarGpsFalso({ lat: 4.6, lon: -74.08, precision: 12.4 });
    abrirReporte();

    expect(await screen.findByText(/Ubicación detectada · precisión 12 m/)).toBeInTheDocument();
  });
});
