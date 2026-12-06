-- registrar_reporte (US-01): guarda un reporte y su evento en una sola transacción.
-- En esta versión cada reporte crea su propio evento; la agrupación a 50 m llega con US-04.
create or replace function registrar_reporte(
  p_dispositivo_id uuid,
  p_categoria_id integer,
  p_gravedad text,
  p_lat double precision,
  p_lon double precision,
  p_precision_m real,
  p_punto_manual boolean
) returns table (evento_id uuid, sumado boolean, contador integer)
language plpgsql
as $$
declare
  v_ubicacion extensions.geography := extensions.st_setsrid(extensions.st_makepoint(p_lon, p_lat), 4326)::extensions.geography;
  v_evento_id uuid;
begin
  insert into evento (categoria_id, ubicacion, gravedad)
  values (p_categoria_id, v_ubicacion, p_gravedad)
  returning id into v_evento_id;

  insert into reporte (evento_id, dispositivo_id, gravedad, ubicacion, precision_m, punto_manual)
  values (v_evento_id, p_dispositivo_id, p_gravedad, v_ubicacion, p_precision_m, p_punto_manual);

  return query select v_evento_id, false, 1;
end;
$$;
