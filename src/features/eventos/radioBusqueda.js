const RADIO_MAXIMO_M = 5000; // mismo tope que GET /eventos

/**
 * Radio que se dibuja y se consulta en el inicio. Un GPS de PC (wifi o IP) puede errar por
 * cientos o miles de metros: si el radio fuera menor que esa imprecisión, el círculo no incluiría
 * la ubicación real. Se amplía al menos hasta la precisión reportada (con el tope de la API).
 */
export function radioEfectivo(radio, precision) {
  const imprecision = Number.isFinite(precision) ? Math.ceil(precision) : 0;
  return Math.min(Math.max(radio, imprecision), RADIO_MAXIMO_M);
}
