// Ayudas comunes de las pruebas de API: dispositivos con consentimiento y reportes.
import { decodeJwt } from 'jose';
import { AVISO_VIGENTE } from '../../api/_lib/aviso-privacidad.js';
import { db } from '../../api/_lib/db.js';
import { nuevoToken } from './servidor.js';

/** Crea un dispositivo que ya aceptó el aviso vigente. Devuelve { token, id }. */
export async function vecinoConConsentimiento(pedir, plataforma = 'android') {
  const token = await nuevoToken(pedir, plataforma);
  await pedir('/consentimientos', {
    metodo: 'POST',
    token,
    cuerpo: { version_aviso: AVISO_VIGENTE.version, aceptado: true },
  });
  return { token, id: decodeJwt(token).sub };
}

export async function idCategoria(codigo) {
  const [{ id }] = await db()`select id from categoria where codigo = ${codigo}`;
  return id;
}

/** Punto de referencia (Bogotá) y puntos desplazados `metros` hacia el norte o el este. */
export const P = { lat: 4.6381, lon: -74.084 };
const METROS_POR_GRADO_LAT = 110_574;
export const alNorte = (punto, metros) => ({ lat: punto.lat + metros / METROS_POR_GRADO_LAT, lon: punto.lon });

/** Distancia en metros entre dos puntos, medida por PostGIS sobre geography. */
export async function distancia(a, b) {
  const [{ m }] = await db()`
    select st_distance(
      st_setsrid(st_makepoint(${a.lon}, ${a.lat}), 4326)::geography,
      st_setsrid(st_makepoint(${b.lon}, ${b.lat}), 4326)::geography
    ) as m`;
  return m;
}

/** Cuerpo válido de POST /reportes, con lo que se quiera cambiar. */
export async function cuerpoReporte(cambios = {}) {
  const { categoria = 'accidente_transito', ...resto } = cambios;
  return {
    categoria_id: await idCategoria(categoria),
    gravedad: 'MEDIA',
    lat: P.lat,
    lon: P.lon,
    precision_m: 12,
    punto_manual: false,
    ...resto,
  };
}

/** Deja la base sin eventos ni reportes para que las pruebas de distancia no se crucen. */
export async function limpiarEventos() {
  await db()`delete from notificacion`;
  await db()`delete from confirmacion`;
  await db()`delete from reporte`;
  await db()`delete from evento`;
}
