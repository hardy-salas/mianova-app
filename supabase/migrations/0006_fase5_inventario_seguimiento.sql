-- =====================================================================
-- Mía Nova · Fase 5: inventario, cartuchos HIFU y seguimiento de clientas
-- Se puede ejecutar más de una vez.
-- =====================================================================

-- ---------- INVENTARIO ----------
create table if not exists public.productos (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null,
  categoria     text,
  unidad        text not null default 'unidades',
  cantidad      numeric(10,2) not null default 0 check (cantidad >= 0),
  stock_minimo  numeric(10,2) not null default 0 check (stock_minimo >= 0),
  activo        boolean not null default true,
  notas         text,
  creado_en     timestamptz not null default now()
);
-- Precio de compra: SOLO Hardy (tabla aparte)
create table if not exists public.productos_costes (
  producto_id    uuid primary key references public.productos (id) on delete cascade,
  precio_compra  numeric(10,2) not null default 0 check (precio_compra >= 0),
  proveedor      text
);

-- ---------- CARTUCHOS HIFU ----------
create table if not exists public.cartuchos (
  id               uuid primary key default gen_random_uuid(),
  nombre           text not null,              -- p. ej. "Cartucho 4.5 mm"
  disparos_totales int not null check (disparos_totales > 0),
  disparos_usados  int not null default 0 check (disparos_usados >= 0),
  aviso_quedan     int not null default 1000 check (aviso_quedan >= 0),
  activo           boolean not null default true,
  fecha_alta       date not null default (now() at time zone 'America/Lima')::date,
  creado_en        timestamptz not null default now()
);
alter table public.sesiones add column if not exists cartucho_id uuid references public.cartuchos (id) on delete set null;

-- Al anotar una sesión con cartucho y disparos, se descuentan solos del cartucho
create or replace function public.descontar_disparos()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE', 'DELETE') and old.cartucho_id is not null and coalesce(old.disparos, 0) > 0 then
    update public.cartuchos set disparos_usados = greatest(disparos_usados - old.disparos, 0) where id = old.cartucho_id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.cartucho_id is not null and coalesce(new.disparos, 0) > 0 then
    update public.cartuchos set disparos_usados = disparos_usados + new.disparos where id = new.cartucho_id;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists sesiones_disparos on public.sesiones;
create trigger sesiones_disparos after insert or update of cartucho_id, disparos or delete on public.sesiones
  for each row execute function public.descontar_disparos();

-- La empleada puede actualizar cantidades (y solo eso)
create or replace function public.ajustar_stock(p_producto uuid, p_cantidad numeric)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_usuaria_activa() then raise exception 'Sin permiso'; end if;
  if p_cantidad < 0 then raise exception 'La cantidad no puede ser negativa'; end if;
  update public.productos set cantidad = p_cantidad where id = p_producto;
end $$;
revoke all on function public.ajustar_stock(uuid, numeric) from public, anon;
grant execute on function public.ajustar_stock(uuid, numeric) to authenticated, service_role;

-- ---------- SEGUIMIENTO ----------
-- tipo: 'dia7', 'dia30' (por cita), 'hifu', 'inactiva' (por clienta)
create table if not exists public.seguimientos (
  id          uuid primary key default gen_random_uuid(),
  clienta_id  uuid not null references public.clientas (id) on delete cascade,
  cita_id     uuid references public.citas (id) on delete cascade,
  tipo        text not null check (tipo in ('dia7', 'dia30', 'hifu', 'inactiva')),
  creado_en   timestamptz not null default now(),
  creado_por  uuid references auth.users (id) on delete set null
);
create index if not exists seguimientos_clienta_idx on public.seguimientos (clienta_id, tipo);
create unique index if not exists seguimientos_cita_tipo_idx on public.seguimientos (cita_id, tipo) where cita_id is not null;

alter table public.ajustes add column if not exists meses_inactiva int not null default 4 check (meses_inactiva between 1 and 24);
grant select (meses_inactiva) on public.ajustes to authenticated;

-- ---------- SEGURIDAD (RLS) ----------
alter table public.productos         enable row level security;
alter table public.productos_costes  enable row level security;
alter table public.cartuchos         enable row level security;
alter table public.seguimientos      enable row level security;
revoke all on public.productos, public.productos_costes, public.cartuchos, public.seguimientos from anon;
grant select, insert, update, delete on public.productos, public.productos_costes, public.cartuchos, public.seguimientos
  to authenticated, service_role;

drop policy if exists "productos: leer" on public.productos;
create policy "productos: leer" on public.productos for select to authenticated using (public.es_usuaria_activa());
drop policy if exists "productos: admin" on public.productos;
create policy "productos: admin" on public.productos for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

drop policy if exists "productos_costes: admin" on public.productos_costes;
create policy "productos_costes: admin" on public.productos_costes for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

drop policy if exists "cartuchos: equipo" on public.cartuchos;
create policy "cartuchos: equipo" on public.cartuchos for select to authenticated using (public.es_usuaria_activa());
drop policy if exists "cartuchos: equipo crea" on public.cartuchos;
create policy "cartuchos: equipo crea" on public.cartuchos for insert to authenticated with check (public.es_usuaria_activa());
drop policy if exists "cartuchos: equipo cambia" on public.cartuchos;
create policy "cartuchos: equipo cambia" on public.cartuchos for update to authenticated
  using (public.es_usuaria_activa()) with check (public.es_usuaria_activa());
drop policy if exists "cartuchos: admin borra" on public.cartuchos;
create policy "cartuchos: admin borra" on public.cartuchos for delete to authenticated using (public.es_admin());

drop policy if exists "seguimientos: equipo" on public.seguimientos;
create policy "seguimientos: equipo" on public.seguimientos for all to authenticated
  using (public.es_usuaria_activa()) with check (public.es_usuaria_activa());
