import { protegido } from '../_lib/auth.js';
import { db } from '../_lib/db.js';
import { json } from '../_lib/http.js';

const RADIO_POR_DEFECTO_M = 1000;
const RADIO_MAXIMO_M = 5000;
/** Máximo de eventos por respuesta: quedan los más cercanos. La PWA lo repite en `TOPE_EVENTOS`. */
export const TOPE_EVENTOS = 50;

function numero(texto) {
  if (texto === null || texto.trim() === '') return NaN;
  return Number(texto);
}

/**
 * GET /api/v1/eventos?lat=&lon=&radio= (US-17): eventos ACTIVOS y sin vencer a `radio` metros
 * o menos, del más cercano al más lejano, con el contador de vecinos. Devuelve como máximo
 * TOPE_EVENTOS (los más cercanos).
 */
export const GET = protegido(async (request) => {
  const consulta = new URL(request.url).searchParams;
  const lat = numero(consulta.get('lat'));
  const lon = numero(consulta.get('lon'));
  const radio = consulta.has('radio') ? numero(consulta.get('radio')) : RADIO_POR_DEFECTO_M;
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) {
    return json(422, { error: 'lat y lon son obligatorias y deben ser coordenadas válidas' });
  }
  if (!(radio > 0 && radio <= RADIO_MAXIMO_M)) {
    return json(422, { error: `radio debe estar entre 1 y ${RADIO_MAXIMO_M} metros` });
  }

  const eventos = await db()`
    with centro as (
      select extensions.st_setsrid(extensions.st_makepoint(${lon}, ${lat}), 4326)::extensions.geography as punto
    )
    select e.id,
           json_build_object('codigo', c.codigo, 'nombre', c.nombre, 'icono', c.icono, 'muestra_123', c.muestra_123) as categoria,
           e.gravedad, e.estado,
           extensions.st_y(e.ubicacion::extensions.geometry) as lat,
           extensions.st_x(e.ubicacion::extensions.geometry) as lon,
           round(extensions.st_distance(e.ubicacion, centro.punto))::integer as distancia_m,
           contador_vecinos(e.id) as contador,
           e.creado_en, e.vence_en
    from evento e
    join categoria c on c.id = e.categoria_id
    cross join centro
    where e.estado = 'ACTIVO'
      and e.vence_en > now()
      and extensions.st_dwithin(e.ubicacion, centro.punto, ${radio})
    order by extensions.st_distance(e.ubicacion, centro.punto), e.creado_en
    limit ${TOPE_EVENTOS}`;
  return json(200, eventos);
});
