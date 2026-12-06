import { describe, expect, it } from 'vitest';
import { textoDistancia } from '../../src/features/eventos/formato.js';

describe('textoDistancia', () => {
  it.each([
    [4, 'A 4 m'],
    [44, 'A 40 m'],
    [620, 'A 620 m'],
    [996, 'A 1 km'],
    [1260, 'A 1,3 km'],
  ])('%i m → %s', (metros, texto) => {
    expect(textoDistancia(metros)).toBe(texto);
  });
});
