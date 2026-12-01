-- La Data API de Supabase expone por /rpc las funciones de public que anon y authenticated
-- pueden ejecutar. Hoy el RLS frena registrar_reporte, confirmar_evento y vencer_eventos porque
-- corren con los permisos de quien llama, pero ese acceso se cierra aquí: solo la API, que se
-- conecta con el rol dueño, las llama. pg_cron corre el job como su dueño, así que no lo afecta.
revoke execute on all functions in schema public from public;

-- Las funciones que se creen después tampoco quedan abiertas. Para public hay que tocar el
-- default global: un default "in schema" no puede quitar lo que da el global.
alter default privileges revoke execute on functions from public;

-- anon y authenticated existen en Supabase; en un Postgres sin ellos (como el de las pruebas sin
-- esos roles) esta parte no hace nada.
do $$
declare
  rol text;
begin
  foreach rol in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = rol) then
      execute format('revoke execute on all functions in schema public from %I', rol);
      execute format('alter default privileges in schema public revoke execute on functions from %I', rol);
      execute format('alter default privileges revoke execute on functions from %I', rol);
    else
      raise notice 'El rol % no existe: no hay permisos que quitarle', rol;
    end if;
  end loop;
end;
$$;
