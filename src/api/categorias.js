import { pedir } from './cliente.js';

/** GET /categorias → [{ id, codigo, nombre, icono, muestra_123 }] */
export function obtenerCategorias() {
  return pedir('/categorias');
}
