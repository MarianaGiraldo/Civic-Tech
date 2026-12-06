// Consultas de eventos compartidas por GET /eventos, GET /eventos/{id} y la confirmación.
import { db } from './db.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const esUuid = (valor) => typeof valor === 'string' && UUID.test(valor);

/**
 * Detalle de un evento tal como lo ve `dispositivoId`, o null si no existe.
 * Un evento ACTIVO con vence_en pasado se informa como VENCIDO por sin_confirmaciones,
 * aunque el job de pg_cron todavía no lo haya marcado.
 */
export async function detalleEvento(id, dispositivoId, sql = db()) {
  if (!esUuid(id)) return null;
  const [evento] = await sql`
    select e.id,
           json_build_object('codigo', c.codigo, 'nombre', c.nombre, 'icono', c.icono, 'muestra_123', c.muestra_123) as categoria,
           e.gravedad,
           case when e.estado = 'ACTIVO' and e.vence_en <= now() then 'VENCIDO' else e.estado end as estado,
           extensions.st_y(e.ubicacion::extensions.geometry) as lat,
           extensions.st_x(e.ubicacion::extensions.geometry) as lon,
           contador_vecinos(e.id) as contador,
           e.creado_en, e.vence_en,
           case when e.estado = 'ACTIVO' and e.vence_en <= now() then e.vence_en else e.vencido_en end as vencido_en,
           case when e.estado = 'ACTIVO' and e.vence_en <= now() then 'sin_confirmaciones' else e.motivo_vencimiento end
             as motivo_vencimiento,
           (select tipo from confirmacion where evento_id = e.id and dispositivo_id = ${dispositivoId}) as mi_confirmacion
    from evento e
    join categoria c on c.id = e.categoria_id
    where e.id = ${id}`;
  return evento ?? null;
}
