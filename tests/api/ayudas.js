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

/**
 * Deja la base sin eventos, reportes ni suscripciones, para que las pruebas de distancia y de
 * alertas no se crucen con lo que dejaron otros archivos.
 */
export async function limpiarEventos() {
  await db()`delete from notificacion`;
  await db()`delete from suscripcion_alerta`;
  await db()`delete from confirmacion`;
  await db()`delete from reporte`;
  await db()`delete from evento`;
}

/** Punto a `metros` de `punto` en la dirección `azimut` (grados desde el norte), calculado por PostGIS. */
export async function proyectar(punto, metros, azimut = 0) {
  const [p] = await db()`
    select st_y(q::geometry) as lat, st_x(q::geometry) as lon from (
      select st_project(st_setsrid(st_makepoint(${punto.lon}, ${punto.lat}), 4326)::geography, ${metros}::float8, radians(${azimut}::float8)) as q
    ) t`;
  return p;
}

/** Llama a registrar_reporte directamente en SQL (seam 2 del #1). */
export async function registrarReporte({ dispositivoId, categoria = 'incendio', gravedad = 'MEDIA', punto = P }, sql = db()) {
  const [fila] = await sql`
    select * from registrar_reporte(${dispositivoId}, ${await idCategoria(categoria)}, ${gravedad},
      ${punto.lat}, ${punto.lon}, ${10}, ${false})`;
  return fila;
}

/** Crea un dispositivo directo en la base (sin token), para las pruebas de SQL. */
export async function nuevoDispositivo() {
  const [{ id }] = await db()`insert into dispositivo (plataforma) values ('otro') returning id`;
  return id;
}
