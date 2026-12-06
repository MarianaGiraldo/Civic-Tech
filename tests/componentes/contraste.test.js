// Contraste real (WCAG 2.x) de los pares críticos, calculado con los hex de src/styles/tokens.css (RNF-10).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const variables = Object.fromEntries([...css.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

function hex(nombre) {
  let valor = variables[`--${nombre}`];
  while (valor?.startsWith('var(')) valor = variables[valor.slice(4, -1)];
  if (!/^#[0-9a-f]{6}$/i.test(valor ?? '')) throw new Error(`--${nombre} no es un color: ${valor}`);
  return valor;
}

function luminancia(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a, b) {
  const [x, y] = [luminancia(hex(a)), luminancia(hex(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// [primer plano, fondo]. Texto: 4,5:1. Bordes e íconos de interfaz: 3:1 (WCAG 1.4.3 y 1.4.11).
const TEXTO = [
  ['texto-principal', 'fondo-base'],
  ['texto-principal', 'fondo-seleccion'],
  ['texto-principal', 'fondo-superficie'],
  ['texto-secundario', 'fondo-base'],
  ['texto-secundario', 'fondo-superficie'],
  ['texto-accion', 'fondo-base'],
  ['texto-accion', 'fondo-seleccion'],
  ['texto-invertido', 'accion-primaria'],
  ['texto-invertido', 'accion-primaria-presionada'],
  ['texto-invertido', 'peligro-fuerte'],
  ['texto-invertido', 'peligro-presionado'],
  ['peligro-fuerte', 'fondo-base'],
  ['peligro-fuerte', 'peligro-suave'],
  ['exito-fuerte', 'exito-suave'],
  ['gravedad-alta', 'fondo-base'],
  ['gravedad-media', 'fondo-base'],
  ['gravedad-baja', 'fondo-base'],
  ['gravedad-alta', 'gravedad-alta-suave'],
  ['gravedad-media', 'gravedad-media-suave'],
  ['gravedad-baja', 'gravedad-baja-suave'],
];

const INTERFAZ = [
  ['borde-control', 'fondo-base'], // opción sin seleccionar sobre la página
  ['borde-control', 'fondo-superficie'], // y con el puntero encima (hover)
  ['borde-control', 'fondo-seleccion'], // junto a una opción seleccionada
  ['borde-accion', 'fondo-base'], // borde de la opción seleccionada
  ['borde-accion', 'fondo-seleccion'],
  ['borde-accion', 'fondo-superficie'],
  ['borde-foco', 'fondo-base'], // anillo de foco
  ['borde-foco', 'fondo-seleccion'],
  ['borde-foco', 'fondo-superficie'],
  ['icono-invertido', 'accion-primaria'], // check blanco sobre el círculo azul
  ['accion-primaria', 'fondo-seleccion'], // círculo del check sobre el tinte
  ['icono-accion', 'fondo-base'],
  ['icono-secundario', 'fondo-base'],
  ['peligro-fuerte', 'fondo-base'], // borde de opción con error
  ['icono-invertido', 'texto-deshabilitado'], // check de una opción deshabilitada
];

describe('contraste de tokens.css', () => {
  it.each(TEXTO)('texto %s sobre %s: al menos 4,5:1', (fg, bg) => {
    expect(contraste(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(INTERFAZ)('borde o ícono %s sobre %s: al menos 3:1', (fg, bg) => {
    expect(contraste(fg, bg)).toBeGreaterThanOrEqual(3);
  });
});
