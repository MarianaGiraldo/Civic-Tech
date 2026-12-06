import { avisarVecinos } from '../_lib/alertas.js';
import { conConsentimiento } from '../_lib/consentimiento.js';
import { db } from '../_lib/db.js';
import { json, leerJson } from '../_lib/http.js';
import { leerReporte } from '../_lib/reportes.js';

/** Límite (D22, RNF-12): máximo 5 reportes por dispositivo en 10 minutos. */
const LIMITE_REPORTES = 5;

/**
 * POST /api/v1/reportes con { categoria_id, gravedad, lat, lon, precision_m, punto_manual }.
 * 201 con { evento_id, sumado, vecinos_avisados, contador }.
 */
export const POST = conConsentimiento(async (request, dispositivoId) => {
  const { reporte, error } = leerReporte(await leerJson(request));
  if (error) return json(422, { error });

  const resultado = await db().begin(async (sql) => {
    // Serializa los reportes del mismo dispositivo para que el límite aguante envíos simultáneos.
    await sql`select pg_advisory_xact_lock(hashtextextended(${dispositivoId}, 0))`;
    const [{ recientes }] = await sql`
      select count(*)::int as recientes from reporte
      where dispositivo_id = ${dispositivoId} and creado_en > now() - interval '10 minutes'`;
    if (recientes >= LIMITE_REPORTES) return { limite: true };

    const [categoria] = await sql`select id from categoria where id = ${reporte.categoria_id}`;
    if (!categoria) return { categoriaInvalida: true };

    const [registrado] = await sql`
      select evento_id, sumado, contador from registrar_reporte(
        ${dispositivoId}, ${reporte.categoria_id}, ${reporte.gravedad},
        ${reporte.lat}, ${reporte.lon}, ${reporte.precision_m}, ${reporte.punto_manual}
      )`;
    return { registrado };
  });

  if (resultado.limite) {
    return json(429, { error: 'Ya enviaste 5 reportes en los últimos 10 minutos. Espera un momento antes de enviar otro.' });
  }
  if (resultado.categoriaInvalida) return json(422, { error: 'La categoría no existe' });

  const { evento_id, sumado, contador } = resultado.registrado;
  // Una sola alerta por incidente (D20, ADR 0006): solo avisa el reporte que creó el evento.
  // El reporte ya está guardado; si el envío falla, responde 201 igual.
  let vecinos_avisados = 0;
  if (!sumado) {
    try {
      vecinos_avisados = await avisarVecinos(evento_id, dispositivoId);
    } catch (error) {
      console.error('No se pudieron enviar las alertas', error);
    }
  }
  return json(201, { evento_id, sumado, vecinos_avisados, contador });
});
