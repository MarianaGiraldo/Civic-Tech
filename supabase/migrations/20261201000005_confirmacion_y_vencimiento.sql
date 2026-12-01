-- US-24 (ADR 0007, D15): "Sigue ahí" y "Ya no está", y vencimiento de eventos.
-- La columna confirmacion.primer_sigue_ahi_en ya existe desde la migración 1.

-- Una confirmación por dispositivo y evento, que se puede cambiar. Todo en una transacción:
-- - solo el primer "Sigue ahí" del dispositivo (primer_sigue_ahi_en en null) corre vence_en;
-- - repetir el mismo tipo no cambia nada;
-- - si quedan dos dispositivos distintos con "Ya no está", el evento vence con motivo ya_no_esta.
-- resultado: 'ok', 'no_existe' o 'vencido' (el handler lo traduce a 200, 404 o 410).
create or replace function confirmar_evento(p_evento_id uuid, p_dispositivo_id uuid, p_tipo text)
returns table (resultado text, estado text, contador integer, vence_en timestamptz)
language plpgsql
as $$
declare
  v_evento evento%rowtype;
  v_actual confirmacion%rowtype;
  v_corre boolean := false;
begin
  if p_tipo not in ('sigue_ahi', 'ya_no_esta') then
    raise exception 'tipo inválido: %', p_tipo using errcode = '22023';
  end if;

  -- Bloquea el evento: dos confirmaciones simultáneas se aplican una después de la otra.
  select * into v_evento from evento e where e.id = p_evento_id for update;
  if not found then
    return query select 'no_existe'::text, null::text, null::integer, null::timestamptz;
    return;
  end if;
  if v_evento.estado <> 'ACTIVO' or v_evento.vence_en <= now() then
    return query select 'vencido'::text, 'VENCIDO'::text, null::integer, v_evento.vence_en;
    return;
  end if;

  select * into v_actual from confirmacion c where c.evento_id = p_evento_id and c.dispositivo_id = p_dispositivo_id;

  if not found then
    v_corre := p_tipo = 'sigue_ahi';
    insert into confirmacion (evento_id, dispositivo_id, tipo, primer_sigue_ahi_en)
    values (p_evento_id, p_dispositivo_id, p_tipo, case when v_corre then now() end);
  elsif v_actual.tipo <> p_tipo then
    v_corre := p_tipo = 'sigue_ahi' and v_actual.primer_sigue_ahi_en is null;
    update confirmacion c
    set tipo = p_tipo,
        primer_sigue_ahi_en = coalesce(c.primer_sigue_ahi_en, case when v_corre then now() end),
        actualizado_en = now()
    where c.id = v_actual.id;
  end if;

  if v_corre then
    update evento e set vence_en = now() + interval '60 minutes' where e.id = p_evento_id;
  end if;

  if p_tipo = 'ya_no_esta'
     and (select count(distinct c.dispositivo_id) from confirmacion c
          where c.evento_id = p_evento_id and c.tipo = 'ya_no_esta') >= 2 then
    update evento e
    set estado = 'VENCIDO', vencido_en = now(), motivo_vencimiento = 'ya_no_esta'
    where e.id = p_evento_id;
  end if;

  return query
    select 'ok'::text, e.estado, contador_vecinos(e.id), e.vence_en from evento e where e.id = p_evento_id;
end;
$$;

-- Vence con sin_confirmaciones los eventos ACTIVOS con vence_en menor o igual a p_ahora.
-- pg_cron la llama cada minuto sin argumentos; las pruebas le pasan la hora.
create or replace function vencer_eventos(p_ahora timestamptz default now())
returns integer
language sql
as $$
  with vencidos as (
    update evento
    set estado = 'VENCIDO', vencido_en = p_ahora, motivo_vencimiento = 'sin_confirmaciones'
    where estado = 'ACTIVO' and vence_en <= p_ahora
    returning 1
  )
  select count(*)::integer from vencidos;
$$;

-- Job de pg_cron cada minuto. Si el Postgres no tiene pg_cron (por ejemplo, el de las pruebas),
-- la migración se aplica igual y solo avisa. GET /eventos no depende del job (filtra por vence_en).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('vencer-eventos', '* * * * *', 'select public.vencer_eventos()');
  else
    raise notice 'pg_cron no está disponible: el job vencer-eventos no se programó';
  end if;
end;
$$;
