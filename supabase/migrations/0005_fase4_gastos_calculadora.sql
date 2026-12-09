-- =====================================================================
-- Mía Nova · Fase 4: gastos y calculadora de precios (todo SOLO Hardy)
-- Se puede ejecutar más de una vez.
-- =====================================================================
do $$ begin create type public.tipo_gasto as enum ('fijo', 'variable');
exception when duplicate_object then null; end $$;

create table if not exists public.categorias_gasto (
  id      serial primary key,
  nombre  text not null unique,
  tipo    public.tipo_gasto not null,
  activo  boolean not null default true
);
insert into public.categorias_gasto (nombre, tipo) values
  ('Alquiler', 'fijo'), ('Luz', 'fijo'), ('Agua', 'fijo'), ('Internet y teléfono', 'fijo'),
  ('Sueldos', 'fijo'), ('Publicidad', 'fijo'), ('Contador', 'fijo'),
  ('Productos', 'variable'), ('Cartuchos HIFU', 'variable'), ('Material desechable', 'variable'),
  ('Mantenimiento', 'variable'), ('Otros', 'variable')
on conflict (nombre) do nothing;

create table if not exists public.gastos (
  id            uuid primary key default gen_random_uuid(),
  fecha         date not null default (now() at time zone 'America/Lima')::date,
  categoria_id  int references public.categorias_gasto (id) on delete set null,
  concepto      text not null,
  importe       numeric(10,2) not null check (importe > 0),
  metodo        text,
  comprobante   text,   -- ruta en el almacén privado "gastos"
  notas         text,
  creado_en     timestamptz not null default now()
);
create index if not exists gastos_fecha_idx on public.gastos (fecha);

-- Valores guardados de la calculadora
alter table public.ajustes add column if not exists calculadora jsonb not null default '{}'::jsonb;

alter table public.categorias_gasto enable row level security;
alter table public.gastos           enable row level security;
revoke all on public.categorias_gasto, public.gastos from anon;
grant select, insert, update, delete on public.categorias_gasto, public.gastos to authenticated, service_role;
grant usage, select on sequence public.categorias_gasto_id_seq to authenticated, service_role;

drop policy if exists "categorias_gasto: admin" on public.categorias_gasto;
create policy "categorias_gasto: admin" on public.categorias_gasto for all to authenticated
  using (public.es_admin()) with check (public.es_admin());
drop policy if exists "gastos: admin" on public.gastos;
create policy "gastos: admin" on public.gastos for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- La tabla ajustes la leen todas (minutos de cierre), pero la calculadora es solo de Hardy:
-- se guarda aparte en una vista/columna que la app solo pide para Hardy. Para que la empleada
-- no pueda leerla ni siquiera pidiéndola, quitamos el permiso de lectura de esa columna.
revoke select on public.ajustes from authenticated;
grant select (id, minutos_inactividad, minutos_limpieza, actualizado_en) on public.ajustes to authenticated;
create or replace function public.leer_calculadora()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.es_admin() then (select calculadora from public.ajustes where id = 1) else null end
$$;
revoke all on function public.leer_calculadora() from public, anon;
grant execute on function public.leer_calculadora() to authenticated, service_role;

-- Almacén privado de comprobantes de gastos: solo Hardy
insert into storage.buckets (id, name, public, file_size_limit)
values ('gastos', 'gastos', false, 15728640)
on conflict (id) do update set public = false;
drop policy if exists "gastos archivos: admin" on storage.objects;
create policy "gastos archivos: admin" on storage.objects for all to authenticated
  using (bucket_id = 'gastos' and public.es_admin()) with check (bucket_id = 'gastos' and public.es_admin());
