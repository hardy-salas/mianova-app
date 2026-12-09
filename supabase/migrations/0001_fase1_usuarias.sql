-- =====================================================================
-- Mía Nova · Fase 1: usuarias, roles y ajustes
-- Pegar entero en Supabase > SQL Editor > New query > Run.
-- Se puede ejecutar más de una vez sin romper nada.
-- =====================================================================

-- Roles posibles
do $$ begin
  create type public.rol as enum ('admin', 'empleada');
exception when duplicate_object then null; end $$;

-- Perfil de cada usuaria (uno por cada cuenta de acceso)
create table if not exists public.perfiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  usuario    text not null unique,
  nombre     text not null,
  rol        public.rol not null default 'empleada',
  activa     boolean not null default true,
  creado_en  timestamptz not null default now()
);

-- Ajustes generales (una sola fila)
create table if not exists public.ajustes (
  id                   int primary key default 1 check (id = 1),
  minutos_inactividad  int not null default 15 check (minutos_inactividad between 1 and 240),
  actualizado_en       timestamptz not null default now()
);
insert into public.ajustes (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Funciones de ayuda para las reglas de seguridad
-- ---------------------------------------------------------------------
create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles
    where id = (select auth.uid()) and rol = 'admin' and activa
  );
$$;

create or replace function public.es_usuaria_activa()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles
    where id = (select auth.uid()) and activa
  );
$$;

revoke all on function public.es_admin() from public, anon;
revoke all on function public.es_usuaria_activa() from public, anon;
grant execute on function public.es_admin() to authenticated;
grant execute on function public.es_usuaria_activa() to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security (RLS): las reglas que aplica el servidor
-- ---------------------------------------------------------------------
alter table public.perfiles enable row level security;
alter table public.ajustes  enable row level security;

-- Nadie sin sesión puede leer ni escribir nada
revoke all on public.perfiles from anon;
revoke all on public.ajustes  from anon;

-- PERFILES: cada una ve el suyo; Hardy ve y gestiona todos
drop policy if exists "perfiles: ver el propio o admin" on public.perfiles;
create policy "perfiles: ver el propio o admin" on public.perfiles
  for select to authenticated
  using (id = (select auth.uid()) or public.es_admin());

drop policy if exists "perfiles: solo admin modifica" on public.perfiles;
create policy "perfiles: solo admin modifica" on public.perfiles
  for update to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- (crear y borrar perfiles se hace solo desde el servidor con la clave secreta)

-- AJUSTES: todas las usuarias activas los leen; solo Hardy los cambia
drop policy if exists "ajustes: leer usuarias activas" on public.ajustes;
create policy "ajustes: leer usuarias activas" on public.ajustes
  for select to authenticated
  using (public.es_usuaria_activa());

drop policy if exists "ajustes: solo admin modifica" on public.ajustes;
create policy "ajustes: solo admin modifica" on public.ajustes
  for update to authenticated
  using (public.es_admin()) with check (public.es_admin());
