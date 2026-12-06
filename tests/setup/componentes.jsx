import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// Leaflet no dibuja en jsdom: el mapa de eventos falso lista los marcadores como botones.
vi.mock('../../src/features/eventos/EventMap.jsx', () => ({
  EventMap: ({ eventos, onOpen, label = 'Mapa de eventos cerca' }) => (
    <div role="region" aria-label={label}>
      {eventos.map((e) => (
        <button key={e.id} type="button" onClick={() => onOpen?.(e.id)}>
          Marcador {e.categoria.nombre}
        </button>
      ))}
    </div>
  ),
}));
