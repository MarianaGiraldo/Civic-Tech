// US-17: botón "Actualizar" del inicio. No desmonta la lista ni el mapa, conserva los datos si falla.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App.jsx';
import { textoActualizado, textoErrorEventos } from '../../src/pages/HomePage.jsx';
import { conConsentimientoAceptado, usarApiFalsa } from './api-falsa.js';
import { usarGpsFalso } from './gps-falso.js';

const evento = (id, nombre) => ({
  id,
  categoria: { codigo: 'incendio', nombre, icono: 'llama', muestra_123: true },
  gravedad: 'MEDIA',
  estado: 'ACTIVO',
  lat: 4.6381,
  lon: -74.084,
  distancia_m: 20,
  contador: 1,
  creado_en: new Date().toISOString(),
  vence_en: new Date(Date.now() + 3_000_000).toISOString(),
});

/** Respuesta de /eventos que el test controla a mano: cada llamada espera a `resolver`. */
function abrir(respuestas) {
  conConsentimientoAceptado();
  usarGpsFalso({ lat: 4.6381, lon: -74.084, precision: 12 });
  let n = 0;
  const pendientes = [];
  const llamadas = usarApiFalsa({
    'GET /eventos': () => {
      const actual = respuestas[Math.min(n++, respuestas.length - 1)];
      return new Promise((resolver) => pendientes.push(() => resolver(actual)));
    },
  });
  window.history.replaceState(null, '', '/');
  render(<App />);
  const responder = async () => {
    await waitFor(() => expect(pendientes.length).toBeGreaterThan(0));
    await act(async () => pendientes.shift()());
  };
  return { llamadas, responder };
}

describe('HomePage: botón Actualizar', () => {
  it('pide de nuevo los eventos, se deshabilita y la lista sigue montada mientras tanto', async () => {
    const { llamadas, responder } = abrir([[evento('e1', 'Incendio')], [evento('e1', 'Incendio'), evento('e2', 'Incendio nuevo')]]);
    await responder();
    const boton = await screen.findByRole('button', { name: 'Actualizar' });
    const tarjeta = await screen.findByText('Incendio');
    expect(boton).toBeEnabled();

    fireEvent.click(boton);
    const ocupado = await screen.findByRole('button', { name: 'Actualizando…' });
    expect(ocupado).toBeDisabled();
    // Mientras actualiza, el contenido anterior sigue en pantalla (mismo nodo, sin desmontar).
    expect(screen.getByText('Incendio')).toBe(tarjeta);
    expect(screen.getByRole('heading', { name: '1 evento cerca de ti' })).toBeInTheDocument();
    expect(screen.queryByText('Buscando eventos cerca…')).toBeNull();

    await responder();
    expect(await screen.findByRole('button', { name: 'Actualizar' })).toBeEnabled();
    expect(await screen.findByText('Incendio nuevo')).toBeInTheDocument();
    expect(screen.getByText('Lista actualizada')).toBeInTheDocument();
    expect(screen.getByText('Actualizado hace un momento')).toBeInTheDocument();
    expect(llamadas.filter((l) => l.ruta === '/eventos')).toHaveLength(2);
  });

  it('con un error del servidor conserva los eventos y avisa en la región en vivo', async () => {
    const { responder } = abrir([[evento('e1', 'Incendio')]]);
    await responder();
    await screen.findByText('Incendio');
    // La región en vivo existe antes de que haya algo que anunciar.
    const region = document.querySelector('[aria-live="polite"]');
    expect(region).not.toBeNull();

    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'Error' }), { status: 500, headers: { 'content-type': 'application/json' } })));
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));

    await waitFor(() => expect(region).toHaveTextContent('el servidor no respondió bien'));
    expect(region).toHaveTextContent('Te mostramos lo último que tenemos');
    expect(screen.getByText('Incendio')).toBeInTheDocument();
    expect(screen.queryByText('Lista actualizada')).toBeNull();
    expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled();
  });

  it('sin conexión (fetch rechaza) lo distingue de un error del servidor y conserva los datos', async () => {
    const { responder } = abrir([[evento('e1', 'Incendio')]]);
    await responder();
    await screen.findByText('Incendio');
    const region = document.querySelector('[aria-live="polite"]');

    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));

    await waitFor(() => expect(region).toHaveTextContent('No hay conexión'));
    expect(region).not.toHaveTextContent('servidor');
    expect(screen.getByText('Incendio')).toBeInTheDocument();
  });
});

// El setup reemplaza el mapa por uno falso; esta prueba necesita el real.
vi.unmock('../../src/features/eventos/EventMap.jsx');

describe('HomePage: popup de grupo', () => {
  it('actualizar con los mismos eventos no cierra el popup de un grupo abierto', async () => {
    vi.resetModules();
    const { responder } = abrir([[evento('e1', 'Incendio'), evento('e2', 'Accidente')]]);
    await responder();
    const marcador = await screen.findByTitle(/2 eventos aquí/);
    fireEvent.click(marcador);
    expect(await screen.findByText('2 eventos aquí')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));
    await responder();
    await screen.findByText('Lista actualizada');
    expect(screen.getByText('2 eventos aquí')).toBeInTheDocument();
  });
});

describe('textos de actualización', () => {
  it('muestra "hace un momento" el primer minuto y la hora después', () => {
    const f = new Date(2026, 11, 6, 9, 5);
    expect(textoActualizado(f, f.getTime() + 20_000)).toBe('Actualizado hace un momento');
    expect(textoActualizado(f, f.getTime() + 120_000)).toMatch(/^Actualizado a las .*5/);
  });
  it('distingue servidor de conexión y si hay datos previos', () => {
    expect(textoErrorEventos('sin-conexion', false)).toMatch(/Revisa tu conexión/);
    expect(textoErrorEventos('servidor', false)).toMatch(/servidor/);
    expect(textoErrorEventos('sin-conexion', true)).toMatch(/lo último/);
  });
});
