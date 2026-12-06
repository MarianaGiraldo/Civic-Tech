-- RNF-14: el 95 % de las alertas sale en menos de 30 s.
-- Latencia de cada alerta = notificacion.enviado_en - evento.creado_en (las dos con el reloj de la base).
-- Mide hasta que el servicio de push (FCM, Apple, Mozilla o Windows) acepta el envío, no hasta que la
-- alerta llega al celular: esa parte depende del servicio y del celular y no queda registrada aquí.
-- Correr en el editor SQL de Supabase. Cambiar el rango de fechas según la prueba.
select
  count(*)                                                             as alertas,
  count(*) filter (where n.ok)                                         as alertas_ok,
  round(percentile_cont(0.95) within group (
    order by extract(epoch from n.enviado_en - e.creado_en))::numeric, 2) as p95_segundos,
  round(avg(extract(epoch from n.enviado_en - e.creado_en))::numeric, 2) as promedio_segundos,
  round(100.0 * count(*) filter (where n.enviado_en - e.creado_en < interval '30 seconds') / nullif(count(*), 0), 1)
                                                                       as porcentaje_bajo_30_s
from notificacion n
join evento e on e.id = n.evento_id
where n.ok
  and e.creado_en >= now() - interval '7 days';
