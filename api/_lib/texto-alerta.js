// Texto de la alerta push (US-22, pantalla 09). Es el único sitio donde se arma; el service worker
// solo muestra { titulo, cuerpo, url } tal cual. Sin dirección ni datos de quien reportó.

// La categoría lleva una palabra que la hace evento ("Incidente de…"); las demás ya lo son.
const NOMBRE_EN_ALERTA = {
  accidente_transito: 'Accidente de tránsito',
  seguridad: 'Incidente de seguridad',
  infraestructura: 'Incidente de infraestructura',
  emergencia_medica: 'Emergencia médica',
  incendio: 'Incendio',
};

const GRAVEDAD_EN_TEXTO = { BAJA: 'baja', MEDIA: 'media', ALTA: 'alta' };

/** "70 m" (redondeada a 10 m) o "1,2 km" desde 1000 m; el cuerpo y el título la usan con "a". */
export function distanciaLegible(metros) {
  if (metros < 1000) {
    const redondeado = metros < 10 ? Math.max(Math.round(metros), 1) : Math.round(metros / 10) * 10;
    if (redondeado < 1000) return `${redondeado} m`;
  }
  return `${(Math.round(metros / 100) / 10).toString().replace('.', ',')} km`;
}

/**
 * { titulo, cuerpo } de la alerta. `categoria` es el código (`incendio`), `gravedad` BAJA|MEDIA|ALTA.
 * Ejemplo: "Incidente de infraestructura a 70 m" / "Gravedad media. Reporte nuevo cerca de tu zona. Toca para ver el detalle."
 * El reporte acaba de crearse (D20), por eso el cuerpo dice "nuevo" en vez de una hora; no hay
 * confirmaciones todavía y el que reportó no recibe la alerta, así que tampoco se cuentan vecinos.
 */
export function textoAlerta({ categoria, nombreCategoria, gravedad, distanciaM }) {
  const nombre = NOMBRE_EN_ALERTA[categoria] ?? nombreCategoria;
  return {
    titulo: `${nombre} a ${distanciaLegible(distanciaM)}`,
    cuerpo: `Gravedad ${GRAVEDAD_EN_TEXTO[gravedad]}. Reporte nuevo cerca de tu zona. Toca para ver el detalle.`,
  };
}
