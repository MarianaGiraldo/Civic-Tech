/** "A 120 m" o "A 1,2 km", como en las tarjetas del Figma. */
export function textoDistancia(metros) {
  const redondeado = metros < 10 ? Math.round(metros) : Math.round(metros / 10) * 10;
  if (redondeado < 1000) return `A ${redondeado} m`;
  return `A ${(metros / 1000).toLocaleString('es-CO', { maximumFractionDigits: 1 })} km`;
}

/** "hace un momento", "hace 5 min" o "hace 2 h", contra `ahora`. */
export function textoHace(fecha, ahora = Date.now()) {
  const minutos = Math.floor((ahora - new Date(fecha).getTime()) / 60_000);
  if (minutos < 1) return 'hace un momento';
  if (minutos < 60) return `hace ${minutos} min`;
  return `hace ${Math.floor(minutos / 60)} h`;
}

/** "1 vecino lo confirmó" o "N vecinos lo confirmaron" (Figma 05 y 10). */
export const textoVecinos = (n) => (n === 1 ? '1 vecino lo confirmó' : `${n} vecinos lo confirmaron`);

/** "A 230 m · hace 4 min", o solo "Hace 4 min" si no se sabe la distancia. */
export function textoDondeYCuando(distanciaM, creadoEn, ahora) {
  const hace = textoHace(creadoEn, ahora);
  if (distanciaM == null) return hace.charAt(0).toUpperCase() + hace.slice(1);
  return `${textoDistancia(distanciaM)} · ${hace}`;
}
