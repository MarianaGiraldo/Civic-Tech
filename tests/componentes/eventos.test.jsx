// US-17: inicio con mapa y lista, y detalle del evento.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/App.jsx';
import { conConsentimientoAceptado, usarApiFalsa } from './api-falsa.js';
import { usarGpsFalso } from './gps-falso.js';

const hace = (min) => new Date(Date.now() - min * 60_000).toISOString();
const categoria = (codigo, nombre, icono) => ({ codigo, nombre, icono, muestra_123: codigo === 'incendio' });

const EVENTOS = [
  { id: 'e1', categoria: categoria('accidente_transito', 'Accidente de tránsito', 'auto'), gravedad: 'ALTA', estado: 'ACTIVO', lat: 4.6, lon: -74.08, distancia_m: 40, contador: 3, creado_en: hace(5), vence_en: hace(-55) },
  { id: 'e2', categoria: categoria('infraestructura', 'Infraestructura', 'cono'), gravedad: 'BAJA', estado: 'ACTIVO', lat: 4.61, lon: -74.08, distancia_m: 620, contador: 1, creado_en: hace(30), vence_en: hace(-30) },
];

const detalle = (cambios = {}) => ({
  ...EVENTOS[0],
  vencido_en: null,
  motivo_vencimiento: null,
  mi_confirmacion: null,
  ...cambios,
});

function abrir(ruta, rutas = {}) {
  conConsentimientoAceptado();
  const llamadas = usarApiFalsa({ 'GET /eventos': () => EVENTOS, 'GET /eventos/:id': () => detalle(), ...rutas });
  window.history.replaceState(null, '', ruta);
  render(<App />);
  return llamadas;
}

describe('HomePage (US-17)', () => {
  it('pide los eventos alrededor del GPS y los lista en el orden del servidor', async () => {
    usarGpsFalso({ lat: 4.6381, lon: -74.084, precision: 10 });
    const llamadas = abrir('/');

    const lista = await screen.findByRole('list', { name: 'Eventos activos cerca' });

    const consulta = llamadas.find((l) => l.ruta === '/eventos').url.searchParams;
    expect(Object.fromEntries(consulta)).toEqual({ lat: '4.6381', lon: '-74.084', radio: '1000' });
    const tarjetas = within(lista).getAllByRole('link');
    expect(tarjetas.map((t) => t.textContent)).toEqual([
      expect.stringContaining('Accidente de tránsito'),
      expect.stringContaining('Infraestructura'),
    ]);
    expect(tarjetas[0]).toHaveTextContent('a 40 m · hace 5 min · 3 vecinos lo vieron');
    expect(tarjetas[1]).toHaveTextContent('a 620 m');
  });

  it('la gravedad se muestra con ícono y texto', async () => {
    usarGpsFalso();
    abrir('/');

    const lista = await screen.findByRole('list', { name: 'Eventos activos cerca' });

    const insignia = within(lista).getByText('Gravedad alta');
    expect(insignia.querySelector('svg')).not.toBeNull();
    expect(within(lista).getByText('Gravedad baja')).toBeInTheDocument();
  });

  it('al tocar una tarjeta abre el detalle', async () => {
    usarGpsFalso();
    abrir('/');

    await userEvent.click(await screen.findByRole('link', { name: /Infraestructura/ }));

    expect(window.location.pathname).toBe('/eventos/e2');
    expect(await screen.findByRole('heading', { name: 'Accidente de tránsito' })).toBeInTheDocument();
  });

  it('sin GPS muestra el centro de Bogotá y lo explica', async () => {
    usarGpsFalso({ error: 1 });
    const llamadas = abrir('/');

    expect(await screen.findByText(/No tenemos tu ubicación/)).toBeInTheDocument();
    await screen.findByRole('list', { name: 'Eventos activos cerca' });
    expect(llamadas.find((l) => l.ruta === '/eventos').url.searchParams.get('lat')).toBe('4.5981');
  });

  it('sin eventos lo dice', async () => {
    usarGpsFalso();
    abrir('/', { 'GET /eventos': () => [] });

    expect(await screen.findByText(/No hay eventos activos cerca/)).toBeInTheDocument();
  });

  it('el botón Reportar lleva al reporte', async () => {
    usarGpsFalso();
    abrir('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Reportar' }));

    expect(window.location.pathname).toBe('/reportar');
  });
});

describe('EventDetailPage (US-17)', () => {
  it('muestra categoría, gravedad con ícono y texto, y el contador', async () => {
    abrir('/eventos/e1');

    expect(await screen.findByRole('heading', { name: 'Accidente de tránsito' })).toBeInTheDocument();
    expect(screen.getByText('Gravedad alta').querySelector('svg')).not.toBeNull();
    expect(screen.getByText('3 vecinos lo vieron')).toBeInTheDocument();
  });

  it('un evento VENCIDO carga y dice que ya no está activo', async () => {
    abrir('/eventos/e1', {
      'GET /eventos/:id': () => detalle({ estado: 'VENCIDO', motivo_vencimiento: 'sin_confirmaciones', vencido_en: hace(1) }),
    });

    expect(await screen.findByRole('heading', { name: 'Este evento ya no está activo' })).toBeInTheDocument();
  });

  it('un id que no existe muestra que el evento no existe', async () => {
    abrir('/eventos/no-existe', { 'GET /eventos/:id': () => [404, { error: 'El evento no existe' }] });

    expect(await screen.findByRole('heading', { name: 'Este evento no existe' })).toBeInTheDocument();
  });

  it('el botón Atrás tiene nombre accesible', async () => {
    abrir('/eventos/e1');

    expect(await screen.findByRole('button', { name: 'Atrás' })).toBeInTheDocument();
  });
});
