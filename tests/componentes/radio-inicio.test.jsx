// US-17: el círculo de radio del inicio debe contener la ubicación real aunque el GPS sea impreciso.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/App.jsx';
import { radioEfectivo } from '../../src/features/eventos/radioBusqueda.js';
import { conConsentimientoAceptado, usarApiFalsa } from './api-falsa.js';
import { usarGpsFalso } from './gps-falso.js';

describe('radioEfectivo', () => {
  it('amplía el radio hasta la imprecisión del GPS', () => {
    expect(radioEfectivo(1000, 3200.2)).toBe(3201);
  });
  it('conserva el radio cuando el GPS es preciso o no informa precisión', () => {
    expect(radioEfectivo(1000, 12)).toBe(1000);
    expect(radioEfectivo(1000, undefined)).toBe(1000);
  });
  it('respeta el tope de 5000 m de la API', () => {
    expect(radioEfectivo(1000, 90_000)).toBe(5000);
  });
});

describe('HomePage: radio con GPS impreciso', () => {
  it('consulta con un radio que cubre la imprecisión', async () => {
    conConsentimientoAceptado();
    usarGpsFalso({ lat: 4.6381, lon: -74.084, precision: 2500 });
    const llamadas = usarApiFalsa({ 'GET /eventos': () => [] });
    window.history.replaceState(null, '', '/');
    render(<App />);
    await screen.findByRole('heading', { name: /cerca de ti/ });
    const consulta = llamadas.find((l) => l.ruta === '/eventos').url.searchParams;
    expect(consulta.get('radio')).toBe('2500');
  });
});
