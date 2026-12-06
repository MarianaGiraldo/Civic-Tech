// US-17: el mapa del inicio muestra tu ubicación, marcadores reconocibles y agrupa eventos superpuestos.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import L from 'leaflet';
import { App } from '../../src/App.jsx';
import { agruparEventos, distanciaParaAgrupar, metrosPorPixel } from '../../src/features/eventos/EventMap.jsx';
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

  it('con una distancia mayor junta también los que quedan a 100 m', () => {
    const a100 = { ...ACCIDENTE, lat: 4.60090 }; // ~100 m
    expect(agruparEventos([INCENDIO, a100])).toHaveLength(2);
    expect(agruparEventos([INCENDIO, a100], 150)).toHaveLength(1);
  });

  it('el radio de agrupación crece al alejar el zoom y no baja de 25 m al acercarlo', () => {
    expect(metrosPorPixel(4.6, 15)).toBeCloseTo(4.76, 1);
    expect(distanciaParaAgrupar(4.6, 15)).toBeGreaterThan(200); // 44 px a ~4,8 m/px
    expect(distanciaParaAgrupar(4.6, 14)).toBeGreaterThan(distanciaParaAgrupar(4.6, 15));
    expect(distanciaParaAgrupar(4.6, 19)).toBe(25);
  });

  it('con 60 eventos dispersos a lo largo de 1 km ningún par de grupos queda más cerca que el marcador', () => {
    const eventos = Array.from({ length: 60 }, (_, i) => ({ ...INCENDIO, id: `x${i}`, lat: 4.6 + i * 0.00015, lon: -74.08 }));
    const distancia = distanciaParaAgrupar(4.6, 15);
    const grupos = agruparEventos(eventos, distancia);
    expect(grupos.length).toBeLessThan(60);
    for (let i = 0; i < grupos.length; i++) {
      for (let j = i + 1; j < grupos.length; j++) {
        expect(L.latLng(grupos[i].lat, grupos[i].lon).distanceTo([grupos[j].lat, grupos[j].lon])).toBeGreaterThan(distancia);
      }
    }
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
    // y se dibuja desplazado hacia arriba para no tapar el punto de tu ubicación
    expect(grupo.style.marginTop).toBe('-60px');
    expect(yo.style.marginTop).toBe('-8px');
  });

  it('el punto azul pintado no queda dentro del rectángulo del grupo que está en tu ubicación', async () => {
    conConsentimientoAceptado();
    usarGpsFalso({ lat: 4.6, lon: -74.08, precision: 10 });
    usarApiFalsa({ 'GET /eventos': () => [INCENDIO, ACCIDENTE, SEGURIDAD] });
    window.history.replaceState(null, '', '/');
    render(<App />);
    const grupo = await screen.findByTitle(/3 eventos aquí/);
    const yo = screen.getByRole('img', { name: 'Tu ubicación' }).closest('.leaflet-marker-icon');
    // Posición pintada: traslación de Leaflet más el margen del ancla; tamaño del ícono.
    const rect = (el) => ({
      x: el._leaflet_pos.x + parseFloat(el.style.marginLeft),
      y: el._leaflet_pos.y + parseFloat(el.style.marginTop),
      w: parseFloat(el.style.width),
      h: parseFloat(el.style.height),
    });
    const g = rect(grupo);
    const p = rect(yo);
    const seTocan = p.x < g.x + g.w && p.x + p.w > g.x && p.y < g.y + g.h && p.y + p.h > g.y;
    expect(seTocan).toBe(false);
  });

  it('un evento lejos de tu ubicación no se desplaza', async () => {
    abrir([{ ...INCENDIO, lat: 4.65 }]);
    const marcador = await screen.findByTitle('Incendio, gravedad media');
    expect(marcador.style.marginTop).toBe('-22px');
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
  it('está junto al zoom, con nombre accesible y activo, aunque el mapa ya esté centrado', async () => {
    abrir([]);
    const boton = await screen.findByRole('button', { name: 'Volver a mi ubicación' });
    expect(boton).toBeEnabled();
    expect(boton.closest('.leaflet-control-container')).not.toBeNull();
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

describe('HomePage: encuadre del círculo', () => {
  it('con el mapa ya medido, encuadra todo el círculo centrado en tu ubicación', async () => {
    vi.spyOn(L.Map.prototype, 'getSize').mockReturnValue(L.point(800, 600));
    const encuadre = vi.spyOn(L.Map.prototype, 'fitBounds');
    try {
      abrir([]); // precisión 2000 m → radio 2000 m
      await screen.findByRole('img', { name: 'Tu ubicación' });
      const limites = encuadre.mock.calls.at(-1)[0];
      expect(limites.getCenter().lat).toBeCloseTo(4.6381, 4);
      expect(limites.getCenter().lng).toBeCloseTo(-74.084, 4);
      expect(limites.getSouthWest().distanceTo(limites.getNorthEast())).toBeGreaterThan(5000); // diagonal de 4 km × 4 km
    } finally {
      vi.restoreAllMocks();
    }
  });
});

describe('HomePage: ubicación aproximada', () => {
  function conPrecision(precision) {
    conConsentimientoAceptado();
    usarGpsFalso({ lat: 4.6381, lon: -74.084, precision });
    usarApiFalsa({ 'GET /eventos': () => [] });
    window.history.replaceState(null, '', '/');
    render(<App />);
  }

  it('avisa cuando la precisión es peor que 1 km', async () => {
    conPrecision(2500);
    expect(await screen.findByText('Ubicación aproximada (±2,5 km). Activa el GPS para mayor precisión.')).toBeInTheDocument();
  });

  it('no avisa con un GPS preciso', async () => {
    conPrecision(30);
    await screen.findByRole('heading', { name: /cerca de ti/ });
    expect(screen.queryByText(/Ubicación aproximada/)).toBeNull();
  });
});

describe('HomePage: muchos eventos', () => {
  const muchos = (n) => Array.from({ length: n }, (_, i) => ({ ...INCENDIO, id: `m${i}`, lat: 4.6 + i * 0.001 }));

  it('con el tope de 50 eventos avisa que son los más cercanos', async () => {
    abrir(muchos(50));
    expect(await screen.findByRole('heading', { name: '50 eventos cerca de ti' })).toBeInTheDocument();
    expect(screen.getByText('Mostramos los 50 eventos más cercanos.')).toBeInTheDocument();
  });

  it('con menos del tope no muestra ese aviso', async () => {
    abrir(muchos(49));
    expect(await screen.findByRole('heading', { name: '49 eventos cerca de ti' })).toBeInTheDocument();
    expect(screen.queryByText(/más cercanos/)).toBeNull();
  });
});

describe('HomePage: saltar a la lista', () => {
  it('es el primer elemento enfocable y lleva el foco a la lista de eventos', async () => {
    abrir([INCENDIO, ACCIDENTE]);
    await screen.findByRole('heading', { name: '2 eventos cerca de ti' });
    const enlace = screen.getByRole('link', { name: 'Saltar a la lista' });
    const primero = document.querySelector('a[href], button, [tabindex="0"]');
    expect(primero).toBe(enlace);

    fireEvent.click(enlace);
    const principal = screen.getByRole('main');
    expect(principal).toHaveFocus();
    expect(principal).toHaveAttribute('tabindex', '-1');
    expect(window.location.hash).toBe('');
  });
});
