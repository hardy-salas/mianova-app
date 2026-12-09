-- =====================================================================
-- Mía Nova · Fase 2: servicios, clientas, sesiones, agenda y horario
-- Se puede ejecutar más de una vez.
-- =====================================================================
create extension if not exists btree_gist;

-- ---------- SERVICIOS ----------
do $$ begin create type public.area as enum ('facial', 'corporal');
exception when duplicate_object then null; end $$;

create table if not exists public.servicios (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null,
  area          public.area not null,
  duracion_min  int not null check (duracion_min between 15 and 300),
  precio        numeric(10,2) not null check (precio >= 0),
  descripcion   text,
  activo        boolean not null default true,
  creado_en     timestamptz not null default now()
);

-- Coste de productos por sesión: SOLO Hardy (tabla aparte para que nunca llegue a la empleada)
create table if not exists public.servicios_costes (
  servicio_id      uuid primary key references public.servicios (id) on delete cascade,
  coste_productos  numeric(10,2) not null default 0 check (coste_productos >= 0)
);

-- ---------- CLIENTAS ----------
create table if not exists public.clientas (
  id                 uuid primary key default gen_random_uuid(),
  nombre             text not null,
  dni                text,
  telefono           text,
  email              text,
  fecha_nacimiento   date,
  como_nos_conocio   text,
  notas              text,
  -- Ficha de evaluación
  tipo_piel          text,
  zonas              text,
  objetivos          text,
  alergias           text,
  -- Contraindicaciones (claves) + detalle libre
  contraindicaciones text[] not null default '{}',
  contraindicaciones_detalle text,
  -- Autorizaciones (Ley 29733)
  autoriza_datos     boolean not null default false,
  autoriza_fotos_redes boolean not null default false,
  creado_en          timestamptz not null default now(),
  creado_por         uuid references auth.users (id) on delete set null
);
create index if not exists clientas_nombre_idx on public.clientas (lower(nombre));

-- ---------- AGENDA ----------
do $$ begin create type public.estado_cita as enum ('reservada', 'confirmada', 'realizada', 'cancelada', 'no_asistio');
exception when duplicate_object then null; end $$;

create table if not exists public.citas (
  id             uuid primary key default gen_random_uuid(),
  clienta_id     uuid not null references public.clientas (id) on delete cascade,
  servicio_id    uuid references public.servicios (id) on delete set null,
  inicio         timestamptz not null,
  fin            timestamptz not null,
  ocupado_hasta  timestamptz not null,   -- fin + tiempo de limpieza
  estado         public.estado_cita not null default 'reservada',
  notas          text,
  creado_en      timestamptz not null default now(),
  creado_por     uuid references auth.users (id) on delete set null,
  check (fin > inicio and ocupado_hasta >= fin)
);
create index if not exists citas_inicio_idx on public.citas (inicio);
create index if not exists citas_clienta_idx on public.citas (clienta_id);

-- Una sola cabina: dos citas activas no pueden solaparse
do $$ begin
  alter table public.citas add constraint citas_sin_solape
    exclude using gist (tstzrange(inicio, ocupado_hasta) with &&)
    where (estado in ('reservada', 'confirmada', 'realizada'));
exception when duplicate_object then null; end $$;

-- ---------- HISTORIAL DE SESIONES ----------
create table if not exists public.sesiones (
  id            uuid primary key default gen_random_uuid(),
  clienta_id    uuid not null references public.clientas (id) on delete cascade,
  cita_id       uuid references public.citas (id) on delete set null,
  servicio_id   uuid references public.servicios (id) on delete set null,
  fecha         date not null default (now() at time zone 'America/Lima')::date,
  zona          text,
  profundidad   text,
  disparos      int check (disparos is null or disparos >= 0),
  parametros    text,
  observaciones text,
  creado_en     timestamptz not null default now(),
  creado_por    uuid references auth.users (id) on delete set null
);
create index if not exists sesiones_clienta_idx on public.sesiones (clienta_id, fecha desc);

-- ---------- DOCUMENTOS (consentimientos y fotos) ----------
do $$ begin create type public.tipo_documento as enum ('consentimiento', 'antes', 'despues', 'otro');
exception when duplicate_object then null; end $$;

create table if not exists public.documentos (
  id          uuid primary key default gen_random_uuid(),
  clienta_id  uuid not null references public.clientas (id) on delete cascade,
  sesion_id   uuid references public.sesiones (id) on delete set null,
  tipo        public.tipo_documento not null,
  ruta        text not null unique,      -- ruta dentro del almacén privado "clientas"
  nombre      text,
  creado_en   timestamptz not null default now(),
  creado_por  uuid references auth.users (id) on delete set null
);
create index if not exists documentos_clienta_idx on public.documentos (clienta_id);

-- ---------- HORARIO ----------
create table if not exists public.horario (
  dia_semana       int primary key check (dia_semana between 0 and 6), -- 0 = domingo
  abierto          boolean not null default true,
  abre             time not null default '09:00',
  cierra           time not null default '19:00',
  descanso_inicio  time,
  descanso_fin     time
);
insert into public.horario (dia_semana, abierto, abre, cierra, descanso_inicio, descanso_fin) values
  (0, false, '09:00', '13:00', null, null),
  (1, true,  '09:00', '19:00', '13:00', '14:00'),
  (2, true,  '09:00', '19:00', '13:00', '14:00'),
  (3, true,  '09:00', '19:00', '13:00', '14:00'),
  (4, true,  '09:00', '19:00', '13:00', '14:00'),
  (5, true,  '09:00', '19:00', '13:00', '14:00'),
  (6, true,  '09:00', '14:00', null, null)
on conflict (dia_semana) do nothing;

create table if not exists public.dias_bloqueados (
  fecha   date primary key,
  motivo  text
);

alter table public.ajustes add column if not exists minutos_limpieza int not null default 15
  check (minutos_limpieza between 0 and 120);

-- ---------- SEGURIDAD (RLS) ----------
alter table public.servicios         enable row level security;
alter table public.servicios_costes  enable row level security;
alter table public.clientas          enable row level security;
alter table public.citas             enable row level security;
alter table public.sesiones          enable row level security;
alter table public.documentos        enable row level security;
alter table public.horario           enable row level security;
alter table public.dias_bloqueados   enable row level security;

revoke all on public.servicios, public.servicios_costes, public.clientas, public.citas,
  public.sesiones, public.documentos, public.horario, public.dias_bloqueados from anon;

grant select, insert, update, delete on public.servicios, public.servicios_costes, public.clientas,
  public.citas, public.sesiones, public.documentos, public.horario, public.dias_bloqueados
  to authenticated, service_role;

-- Servicios: todas leen; solo Hardy crea o cambia (precios)
drop policy if exists "servicios: leer" on public.servicios;
create policy "servicios: leer" on public.servicios for select to authenticated
  using (public.es_usuaria_activa());
drop policy if exists "servicios: admin escribe" on public.servicios;
create policy "servicios: admin escribe" on public.servicios for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- Costes: solo Hardy, ni siquiera lectura para la empleada
drop policy if exists "costes: solo admin" on public.servicios_costes;
create policy "costes: solo admin" on public.servicios_costes for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- Clientas, citas, sesiones, documentos: todo el equipo activo
do $$
declare t text;
begin
  foreach t in array array['clientas', 'citas', 'sesiones', 'documentos'] loop
    execute format('drop policy if exists "%1$s: equipo" on public.%1$I', t);
    execute format(
      'create policy "%1$s: equipo" on public.%1$I for all to authenticated
         using (public.es_usuaria_activa()) with check (public.es_usuaria_activa())', t);
  end loop;
end $$;

-- Borrar clientas: solo Hardy
drop policy if exists "clientas: equipo" on public.clientas;
drop policy if exists "clientas: leer y editar" on public.clientas;
create policy "clientas: leer y editar" on public.clientas for select to authenticated
  using (public.es_usuaria_activa());
drop policy if exists "clientas: crear" on public.clientas;
create policy "clientas: crear" on public.clientas for insert to authenticated
  with check (public.es_usuaria_activa());
drop policy if exists "clientas: editar" on public.clientas;
create policy "clientas: editar" on public.clientas for update to authenticated
  using (public.es_usuaria_activa()) with check (public.es_usuaria_activa());
drop policy if exists "clientas: borrar solo admin" on public.clientas;
create policy "clientas: borrar solo admin" on public.clientas for delete to authenticated
  using (public.es_admin());

-- Horario y días bloqueados: todas leen; solo Hardy cambia
drop policy if exists "horario: leer" on public.horario;
create policy "horario: leer" on public.horario for select to authenticated using (public.es_usuaria_activa());
drop policy if exists "horario: admin" on public.horario;
create policy "horario: admin" on public.horario for all to authenticated
  using (public.es_admin()) with check (public.es_admin());
drop policy if exists "bloqueados: leer" on public.dias_bloqueados;
create policy "bloqueados: leer" on public.dias_bloqueados for select to authenticated using (public.es_usuaria_activa());
drop policy if exists "bloqueados: admin" on public.dias_bloqueados;
create policy "bloqueados: admin" on public.dias_bloqueados for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- ---------- ALMACÉN PRIVADO DE FOTOS Y CONSENTIMIENTOS ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('clientas', 'clientas', false, 15728640)
on conflict (id) do update set public = false;

drop policy if exists "clientas archivos: equipo lee" on storage.objects;
create policy "clientas archivos: equipo lee" on storage.objects for select to authenticated
  using (bucket_id = 'clientas' and public.es_usuaria_activa());
drop policy if exists "clientas archivos: equipo sube" on storage.objects;
create policy "clientas archivos: equipo sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'clientas' and public.es_usuaria_activa());
drop policy if exists "clientas archivos: admin borra" on storage.objects;
create policy "clientas archivos: admin borra" on storage.objects for delete to authenticated
  using (bucket_id = 'clientas' and public.es_admin());
