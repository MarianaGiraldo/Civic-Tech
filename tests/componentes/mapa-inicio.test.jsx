// US-17: el mapa del inicio muestra tu ubicación, marcadores reconocibles y agrupa eventos superpuestos.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App.jsx';
import { agruparEventos } from '../../src/features/eventos/EventMap.jsx';
import { conConsentimientoAceptado, usarApiFalsa } from './api-falsa.js';
import { usarGpsFalso } from './gps-falso.js';

// El setup reemplaza el mapa por uno falso; estas pruebas usan el real (Leaflet corre en jsdom).
vi.unmock('../../src/features/eventos/EventMap.jsx');

const evento = (id, codigo, nombre, icono, gravedad, lat = 4.6, lon = -74.08) => ({
  id,
  categoria: { codigo, nombre, icono, muestra_123: false },
  gravedad,
  estado: 'ACTIVO',
  lat,
  lon,
  distancia_m: 0,
  contador: 1,
  creado_en: new Date().toISOString(),
  vence_en: new Date(Date.now() + 3_000_000).toISOString(),
});

const INCENDIO = evento('e1', 'incendio', 'Incendio', 'llama', 'MEDIA');
const ACCIDENTE = evento('e2', 'accidente_transito', 'Accidente de tránsito', 'auto', 'BAJA');
const SEGURIDAD = evento('e3', 'seguridad', 'Seguridad', 'escudo-alerta', 'ALTA');

function abrir(eventos) {
  conConsentimientoAceptado();
  usarGpsFalso({ lat: 4.6381, lon: -74.084, precision: 2000 });
  usarApiFalsa({ 'GET /eventos': () => eventos });
  window.history.replaceState(null, '', '/');
  render(<App />);
}

describe('agruparEventos', () => {
  it('junta los que están en el mismo punto o a pocos metros y toma la mayor gravedad', () => {
    const cerca = { ...ACCIDENTE, lat: 4.60001 }; // ~1 m
    const lejos = { ...SEGURIDAD, lat: 4.61 }; // ~1,1 km
    const grupos = agruparEventos([INCENDIO, cerca, lejos]);
    expect(grupos).toHaveLength(2);
    expect(grupos[0].eventos.map((e) => e.id)).toEqual(['e1', 'e2']);
    expect(grupos[0].gravedad).toBe('MEDIA');
    expect(grupos[1].gravedad).toBe('ALTA');
  });
});

describe('HomePage: mapa', () => {
  it('dibuja tu ubicación con nombre accesible cuando hay GPS', async () => {
    abrir([]);
    expect(await screen.findByRole('img', { name: 'Tu ubicación' })).toBeInTheDocument();
  });

  it('el marcador de un evento lleva el ícono de su categoría y un nombre accesible', async () => {
    abrir([INCENDIO]);
    const marcador = await screen.findByTitle('Incendio, gravedad media');
    expect(marcador.querySelector('svg path')).not.toBeNull();
    expect(marcador.querySelectorAll('svg')).toHaveLength(2); // categoría y gravedad
  });

  it('varios eventos en el mismo punto son un solo marcador con contador', async () => {
    abrir([INCENDIO, ACCIDENTE, SEGURIDAD]);
    const marcador = await screen.findByTitle(/3 eventos aquí/);
    expect(marcador).toHaveTextContent('3');
    expect(marcador.className).toMatch(/ALTA/);
    expect(screen.queryByTitle('Incendio, gravedad media')).toBeNull();
  });

  it('al tocar el grupo se listan sus eventos y cada uno abre su detalle', async () => {
    abrir([INCENDIO, ACCIDENTE, SEGURIDAD]);
    fireEvent.click(await screen.findByTitle(/3 eventos aquí/)); // userEvent dispara un dblclick falso que Leaflet no puede ubicar en jsdom

    const ventana = await screen.findByText('3 eventos aquí');
    const lista = within(ventana.closest('div'));
    expect(lista.getAllByRole('button')).toHaveLength(3);

    fireEvent.click(lista.getByRole('button', { name: 'Seguridad, gravedad alta' }));
    expect(window.location.pathname).toBe('/eventos/e3');
  });

  it('un grupo en tu ubicación queda por encima del punto azul para que se lea el contador', async () => {
    conConsentimientoAceptado();
    usarGpsFalso({ lat: 4.6, lon: -74.08, precision: 10 });
    usarApiFalsa({ 'GET /eventos': () => [INCENDIO, SEGURIDAD] });
    window.history.replaceState(null, '', '/');
    render(<App />);
    const grupo = await screen.findByTitle(/2 eventos aquí/);
    const yo = screen.getByRole('img', { name: 'Tu ubicación' }).closest('.leaflet-marker-icon');
    expect(Number(grupo.style.zIndex)).toBeGreaterThan(Number(yo.style.zIndex));
  });

  it('la insignia de gravedad es un ícono suelto, sin contenedor circular propio', async () => {
    abrir([INCENDIO]);
    const marcador = await screen.findByTitle('Incendio, gravedad media');
    const insignia = marcador.querySelector('.insignia');
    expect(insignia.children).toHaveLength(1);
    expect(insignia.firstElementChild.tagName.toLowerCase()).toBe('svg');
  });
});

describe('HomePage: botón para volver a mi ubicación', () => {
  it('está junto al zoom, con nombre accesible, y deshabilitado mientras el mapa está centrado', async () => {
    abrir([]);
    const boton = await screen.findByRole('button', { name: 'Volver a mi ubicación' });
    expect(boton).toBeDisabled();
    expect(boton.closest('.leaflet-control-container')).not.toBeNull();
  });

  it('se habilita al alejar el zoom y vuelve a deshabilitarse al recentrar', async () => {
    abrir([]);
    const boton = await screen.findByRole('button', { name: 'Volver a mi ubicación' });
    fireEvent.click(document.querySelector('.leaflet-control-zoom-out'));
    await waitFor(() => expect(boton).toBeEnabled());
    fireEvent.click(boton);
    await waitFor(() => expect(boton).toBeDisabled());
  });

  it('no aparece sin ubicación real (GPS negado)', async () => {
    conConsentimientoAceptado();
    usarGpsFalso({ error: 1 });
    usarApiFalsa({ 'GET /eventos': () => [] });
    window.history.replaceState(null, '', '/');
    render(<App />);
    await screen.findByRole('heading', { name: /cerca de ti/ });
    expect(screen.queryByRole('button', { name: 'Volver a mi ubicación' })).toBeNull();
  });
});
