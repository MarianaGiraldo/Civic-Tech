-- US-04 (D8, REQ-04): registrar_reporte suma el reporte a un evento ACTIVO de la misma categoría
-- a 50 m o menos, o crea uno nuevo. Reemplaza la versión de la migración 3, que siempre creaba.

-- Contador de vecinos: dispositivos distintos que reportaron el evento o que tienen "Sigue ahí"
-- como confirmación actual. Se calcula, no se guarda.
create or replace function contador_vecinos(p_evento_id uuid) returns integer
language sql stable
as $$
  select count(*)::integer from (
    select dispositivo_id from reporte where evento_id = p_evento_id
    union
    select dispositivo_id from confirmacion where evento_id = p_evento_id and tipo = 'sigue_ahi'
  ) vecinos;
$$;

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
  v_sumado boolean := false;
begin
  -- Serializa los reportes de la misma categoría hasta el final de la transacción: si dos llegan
  -- a la vez, el segundo espera y ve el evento que creó el primero (no se crean dos eventos).
  perform pg_advisory_xact_lock(hashtext('registrar_reporte'), p_categoria_id);

  -- Candidato: ACTIVO y sin vencer aunque el job no haya corrido, misma categoría, a 50 m o menos
  -- (ST_DWithin sobre geography mide en metros). El más cercano; si empatan, el más antiguo.
  -- El borde cuenta: un punto a 50 m exactos (ST_Distance = 50) a veces da ST_DWithin(…, 50) = false
  -- por redondeo de punto flotante, según la dirección. Por eso se compara con 50 m + 1 mm.
  select e.id into v_evento_id
  from evento e
  where e.categoria_id = p_categoria_id
    and e.estado = 'ACTIVO'
    and e.vence_en > now()
    and extensions.st_dwithin(e.ubicacion, v_ubicacion, 50.001)
  order by extensions.st_distance(e.ubicacion, v_ubicacion), e.creado_en, e.id
  limit 1
  for update;

  if v_evento_id is not null then
    -- Se suma: el evento guarda la gravedad más alta y vuelve a vivir 60 minutos. La ubicación no cambia.
    v_sumado := true;
    update evento e
    set gravedad = case
          when array_position(array['BAJA', 'MEDIA', 'ALTA'], p_gravedad)
             > array_position(array['BAJA', 'MEDIA', 'ALTA'], e.gravedad) then p_gravedad
          else e.gravedad
        end,
        vence_en = now() + interval '60 minutes'
    where e.id = v_evento_id;
  else
    insert into evento (categoria_id, ubicacion, gravedad)
    values (p_categoria_id, v_ubicacion, p_gravedad)
    returning id into v_evento_id;
  end if;

  insert into reporte (evento_id, dispositivo_id, gravedad, ubicacion, precision_m, punto_manual)
  values (v_evento_id, p_dispositivo_id, p_gravedad, v_ubicacion, p_precision_m, p_punto_manual);

  return query select v_evento_id, v_sumado, contador_vecinos(v_evento_id);
end;
$$;
