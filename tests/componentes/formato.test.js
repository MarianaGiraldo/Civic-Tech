import { describe, expect, it } from 'vitest';
import { textoDistancia } from '../../src/features/eventos/formato.js';

describe('textoDistancia', () => {
  it.each([
    [4, 'a 4 m'],
    [44, 'a 40 m'],
    [620, 'a 620 m'],
    [996, 'a 1 km'],
    [1260, 'a 1,3 km'],
  ])('%i m → %s', (metros, texto) => {
    expect(textoDistancia(metros)).toBe(texto);
  });
});
