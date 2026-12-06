// Alertas de US-22 (D20, REQ-28): solo el reporte que crea el evento avisa a los vecinos.
import { db } from './db.js';
import { enviarPush, estaCaducada } from './push.js';
import { textoAlerta } from './texto-alerta.js';

/**
 * Avisa a las suscripciones activas cuya zona está a `radio_m` o menos del evento, sin contar
 * al dispositivo que reportó. Cada intento queda en `notificacion` con su hora (RNF-14).
 * Con 404 o 410 borra la suscripción. No reintenta. Devuelve cuántas alertas salieron bien.
 */
export async function avisarVecinos(eventoId, dispositivoQueReporto) {
  const sql = db();
  const destinatarios = await sql`
    select s.id, s.endpoint, s.p256dh, s.auth,
           extensions.st_distance(s.zona, e.ubicacion) as distancia_m,
           c.codigo as categoria, c.nombre as nombre_categoria, e.gravedad
    from evento e
    join categoria c on c.id = e.categoria_id
    join suscripcion_alerta s
      on s.activa
     and s.dispositivo_id <> ${dispositivoQueReporto}
     -- Distancia ≤ radio_m. El milímetro extra hace que el borde cuente en todas las direcciones
     -- (ST_DWithin a distancia exacta falla a veces por redondeo; ver la migración 4).
     and extensions.st_dwithin(s.zona, e.ubicacion, s.radio_m + 0.001)
    where e.id = ${eventoId}`;

  // allSettled: si falla el registro de un destinatario, los demás igual cuentan.
  const resultados = await Promise.allSettled(
    destinatarios.map(async (destinatario) => {
      // Pantalla 09. El texto se arma en texto-alerta.js; la hora la pone el sistema con la notificación.
      const payload = {
        ...textoAlerta({
          categoria: destinatario.categoria,
          nombreCategoria: destinatario.nombre_categoria,
          gravedad: destinatario.gravedad,
          distanciaM: destinatario.distancia_m,
        }),
        url: `/eventos/${eventoId}`,
      };
      let resultado;
      try {
        resultado = await enviarPush(
          { endpoint: destinatario.endpoint, keys: { p256dh: destinatario.p256dh, auth: destinatario.auth } },
          payload,
        );
      } catch {
        resultado = { ok: false, status: 0 };
      }
      await sql`insert into notificacion (evento_id, suscripcion_id, ok) values (${eventoId}, ${destinatario.id}, ${resultado.ok})`;
      if (estaCaducada(resultado.status)) {
        await sql`delete from suscripcion_alerta where id = ${destinatario.id}`;
      }
      return resultado.ok;
    }),
  );
  return resultados.filter((r) => r.status === 'fulfilled' && r.value).length;
}
