// Validación del cuerpo de POST /reportes (US-01, US-02).

export const GRAVEDADES = ['BAJA', 'MEDIA', 'ALTA'];

const esNumero = (valor) => typeof valor === 'number' && Number.isFinite(valor);

/** Devuelve { reporte } con los datos listos o { error } con el motivo del 422. */
export function leerReporte(cuerpo) {
  const { categoria_id, gravedad, lat, lon, precision_m = null, punto_manual = false } = cuerpo;
  if (!GRAVEDADES.includes(gravedad)) return { error: 'Elige la gravedad: BAJA, MEDIA o ALTA' };
  if (!Number.isInteger(categoria_id)) return { error: 'Elige la categoría' };
  if (!esNumero(lat) || lat < -90 || lat > 90) return { error: 'lat debe estar entre -90 y 90' };
  if (!esNumero(lon) || lon < -180 || lon > 180) return { error: 'lon debe estar entre -180 y 180' };
  if (precision_m !== null && (!esNumero(precision_m) || precision_m < 0)) {
    return { error: 'precision_m debe ser un número positivo o null' };
  }
  if (typeof punto_manual !== 'boolean') return { error: 'punto_manual debe ser true o false' };
  return { reporte: { categoria_id, gravedad, lat, lon, precision_m, punto_manual } };
}
