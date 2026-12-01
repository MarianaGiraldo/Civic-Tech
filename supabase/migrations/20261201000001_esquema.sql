-- Esquema del diagrama entidad-relación del Hito 2 (ver CLAUDE.md, "Modelo de datos").
-- Las ubicaciones son geography(Point,4326) para que las distancias se midan en metros (ADR 0005).

create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

create table dispositivo (
  id uuid primary key default gen_random_uuid(),
  plataforma text not null check (plataforma in ('android', 'ios', 'otro')),
  creado_en timestamptz not null default now()
);

create table consentimiento (
  id uuid primary key default gen_random_uuid(),
  dispositivo_id uuid not null references dispositivo (id),
  version_aviso text not null,
  aceptado boolean not null,
  creado_en timestamptz not null default now()
);

create table suscripcion_alerta (
  id uuid primary key default gen_random_uuid(),
  dispositivo_id uuid not null unique references dispositivo (id),
  zona extensions.geography(Point, 4326) not null,
  radio_m integer not null default 500 check (radio_m in (300, 500, 1000)),
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  activa boolean not null default true,
  actualizado_en timestamptz not null default now()
);

create table categoria (
  id integer generated always as identity primary key,
  codigo text not null unique,
  nombre text not null,
  icono text not null,
  muestra_123 boolean not null default false
);

create table evento (
  id uuid primary key default gen_random_uuid(),
  categoria_id integer not null references categoria (id),
  ubicacion extensions.geography(Point, 4326) not null,
  gravedad text not null check (gravedad in ('BAJA', 'MEDIA', 'ALTA')),
  estado text not null default 'ACTIVO' check (estado in ('ACTIVO', 'VENCIDO')),
  creado_en timestamptz not null default now(),
  vence_en timestamptz not null default now() + interval '60 minutes',
  vencido_en timestamptz,
  motivo_vencimiento text check (motivo_vencimiento in ('sin_confirmaciones', 'ya_no_esta')),
  -- Un evento ACTIVO no tiene datos de vencimiento; uno VENCIDO tiene los dos.
  check (
    (estado = 'ACTIVO' and vencido_en is null and motivo_vencimiento is null)
    or (estado = 'VENCIDO' and vencido_en is not null and motivo_vencimiento is not null)
  )
);

create table reporte (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references evento (id),
  dispositivo_id uuid not null references dispositivo (id),
  gravedad text not null check (gravedad in ('BAJA', 'MEDIA', 'ALTA')),
  ubicacion extensions.geography(Point, 4326) not null,
  precision_m real,
  punto_manual boolean not null default false,
  creado_en timestamptz not null default now()
);

create table confirmacion (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references evento (id),
  dispositivo_id uuid not null references dispositivo (id),
  tipo text not null check (tipo in ('sigue_ahi', 'ya_no_esta')),
  -- Null hasta el primer "Sigue ahí" del dispositivo en el evento; después no cambia.
  primer_sigue_ahi_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (evento_id, dispositivo_id)
);

create table notificacion (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references evento (id),
  -- La suscripción se puede borrar (la persona borra su zona o el push responde 404/410);
  -- la notificación se conserva para medir la latencia (RNF-14).
  suscripcion_id uuid references suscripcion_alerta (id) on delete set null,
  enviado_en timestamptz not null default now(),
  ok boolean not null
);

create index evento_ubicacion_gist on evento using gist (ubicacion);
create index reporte_ubicacion_gist on reporte using gist (ubicacion);
create index suscripcion_alerta_zona_gist on suscripcion_alerta using gist (zona);

-- Supabase expone el esquema public por su API REST con la llave anónima.
-- Con RLS activo y sin políticas, nadie entra por ahí; la API usa el rol dueño de las tablas.
alter table dispositivo enable row level security;
alter table consentimiento enable row level security;
alter table suscripcion_alerta enable row level security;
alter table categoria enable row level security;
alter table evento enable row level security;
alter table reporte enable row level security;
alter table confirmacion enable row level security;
alter table notificacion enable row level security;
