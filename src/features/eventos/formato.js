/** "a 120 m" o "a 1,2 km". */
export function textoDistancia(metros) {
  if (metros < 1000) return `a ${Math.round(metros / 10) * 10 || Math.round(metros)} m`;
  return `a ${(metros / 1000).toLocaleString('es-CO', { maximumFractionDigits: 1 })} km`;
}

/** "hace un momento", "hace 5 min" o "hace 2 h", contra `ahora`. */
export function textoHace(fecha, ahora = Date.now()) {
  const minutos = Math.floor((ahora - new Date(fecha).getTime()) / 60_000);
  if (minutos < 1) return 'hace un momento';
  if (minutos < 60) return `hace ${minutos} min`;
  return `hace ${Math.floor(minutos / 60)} h`;
}

/** "1 vecino" o "N vecinos". */
export const textoVecinos = (n) => (n === 1 ? '1 vecino lo vio' : `${n} vecinos lo vieron`);
