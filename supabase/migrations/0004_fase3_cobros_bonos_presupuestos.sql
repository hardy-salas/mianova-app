-- =====================================================================
-- Mía Nova · Fase 3: cobros, bonos y presupuestos
-- Se puede ejecutar más de una vez.
-- =====================================================================

-- ---------- MÉTODOS DE PAGO (editables por Hardy) ----------
create table if not exists public.metodos_pago (
  id      serial primary key,
  nombre  text not null unique,
  activo  boolean not null default true,
  orden   int not null default 0
);
insert into public.metodos_pago (nombre, orden) values
  ('Yape', 1), ('Plin', 2), ('Efectivo', 3), ('Tarjeta', 4), ('Transferencia', 5)
on conflict (nombre) do nothing;

-- ---------- CATÁLOGO DE BONOS Y PAQUETES ----------
create table if not exists public.bonos_tipos (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null,
  servicio_id  uuid references public.servicios (id) on delete set null,
  sesiones     int not null check (sesiones between 1 and 100),
  precio       numeric(10,2) not null check (precio >= 0),
  validez_dias int check (validez_dias is null or validez_dias > 0),
  activo       boolean not null default true,
  creado_en    timestamptz not null default now()
);

-- ---------- PRESUPUESTOS (solo Hardy) ----------
do $$ begin create type public.estado_presupuesto as enum ('pendiente', 'aceptado', 'rechazado');
exception when duplicate_object then null; end $$;

create table if not exists public.presupuestos (
  id          uuid primary key default gen_random_uuid(),
  clienta_id  uuid not null references public.clientas (id) on delete cascade,
  fecha       date not null default (now() at time zone 'America/Lima')::date,
  valido_hasta date,
  estado      public.estado_presupuesto not null default 'pendiente',
  notas       text,
  creado_en   timestamptz not null default now()
);
create table if not exists public.presupuestos_lineas (
  id              uuid primary key default gen_random_uuid(),
  presupuesto_id  uuid not null references public.presupuestos (id) on delete cascade,
  servicio_id     uuid references public.servicios (id) on delete set null,
  bono_tipo_id    uuid references public.bonos_tipos (id) on delete set null,
  descripcion     text not null,
  sesiones        int not null default 1 check (sesiones between 1 and 100),
  precio          numeric(10,2) not null check (precio >= 0),  -- precio total de la línea
  orden           int not null default 0
);

-- ---------- BONOS DE CADA CLIENTA ----------
create table if not exists public.bonos (
  id              uuid primary key default gen_random_uuid(),
  clienta_id      uuid not null references public.clientas (id) on delete cascade,
  tipo_id         uuid references public.bonos_tipos (id) on delete set null,
  servicio_id     uuid references public.servicios (id) on delete set null,
  nombre          text not null,
  sesiones        int not null check (sesiones between 1 and 100),
  precio          numeric(10,2) not null check (precio >= 0),
  fecha_compra    date not null default (now() at time zone 'America/Lima')::date,
  caduca          date,
  presupuesto_id  uuid references public.presupuestos (id) on delete set null,
  creado_en       timestamptz not null default now(),
  creado_por      uuid references auth.users (id) on delete set null
);
create index if not exists bonos_clienta_idx on public.bonos (clienta_id);

-- Citas: precio acordado (si es distinto al del servicio) y bono usado
alter table public.citas add column if not exists precio numeric(10,2) check (precio is null or precio >= 0);
alter table public.citas add column if not exists bono_id uuid references public.bonos (id) on delete set null;
create index if not exists citas_bono_idx on public.citas (bono_id);

-- ---------- COBROS ----------
create table if not exists public.pagos (
  id          uuid primary key default gen_random_uuid(),
  clienta_id  uuid not null references public.clientas (id) on delete cascade,
  cita_id     uuid references public.citas (id) on delete set null,
  bono_id     uuid references public.bonos (id) on delete set null,
  importe     numeric(10,2) not null check (importe > 0),
  metodo      text not null,
  adelanto    boolean not null default false,
  recibo      text,          -- nº de recibo por honorarios (SUNAT)
  fecha       timestamptz not null default now(),
  creado_por  uuid references auth.users (id) on delete set null,
  check (cita_id is not null or bono_id is not null)
);
create index if not exists pagos_fecha_idx on public.pagos (fecha);
create index if not exists pagos_cita_idx on public.pagos (cita_id);
create index if not exists pagos_bono_idx on public.pagos (bono_id);

-- ---------- LO QUE FALTA POR COBRAR (sin enseñar listados ni totales) ----------
create or replace function public.pendiente_cita(p_cita uuid)
returns numeric language sql stable security definer set search_path = public as $$
  select case when not public.es_usuaria_activa() then null
              when c.bono_id is not null then 0
              else greatest(coalesce(c.precio, s.precio, 0)
                   - coalesce((select sum(importe) from public.pagos p where p.cita_id = c.id), 0), 0) end
  from public.citas c left join public.servicios s on s.id = c.servicio_id
  where c.id = p_cita
$$;

create or replace function public.pendiente_bono(p_bono uuid)
returns numeric language sql stable security definer set search_path = public as $$
  select case when not public.es_usuaria_activa() then null
              else greatest(b.precio - coalesce((select sum(importe) from public.pagos p where p.bono_id = b.id), 0), 0) end
  from public.bonos b where b.id = p_bono
$$;

revoke all on function public.pendiente_cita(uuid), public.pendiente_bono(uuid) from public, anon;
grant execute on function public.pendiente_cita(uuid), public.pendiente_bono(uuid) to authenticated, service_role;

-- ---------- SEGURIDAD (RLS) ----------
alter table public.metodos_pago         enable row level security;
alter table public.bonos_tipos          enable row level security;
alter table public.presupuestos         enable row level security;
alter table public.presupuestos_lineas  enable row level security;
alter table public.bonos                enable row level security;
alter table public.pagos                enable row level security;

revoke all on public.metodos_pago, public.bonos_tipos, public.presupuestos, public.presupuestos_lineas,
  public.bonos, public.pagos from anon;
grant select, insert, update, delete on public.metodos_pago, public.bonos_tipos, public.presupuestos,
  public.presupuestos_lineas, public.bonos, public.pagos to authenticated, service_role;
grant usage, select on sequence public.metodos_pago_id_seq to authenticated, service_role;

-- Métodos de pago y catálogo de bonos: todas leen, solo Hardy cambia
drop policy if exists "metodos: leer" on public.metodos_pago;
create policy "metodos: leer" on public.metodos_pago for select to authenticated using (public.es_usuaria_activa());
drop policy if exists "metodos: admin" on public.metodos_pago;
create policy "metodos: admin" on public.metodos_pago for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

drop policy if exists "bonos_tipos: leer" on public.bonos_tipos;
create policy "bonos_tipos: leer" on public.bonos_tipos for select to authenticated using (public.es_usuaria_activa());
drop policy if exists "bonos_tipos: admin" on public.bonos_tipos;
create policy "bonos_tipos: admin" on public.bonos_tipos for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- Presupuestos: solo Hardy
drop policy if exists "presupuestos: admin" on public.presupuestos;
create policy "presupuestos: admin" on public.presupuestos for all to authenticated
  using (public.es_admin()) with check (public.es_admin());
drop policy if exists "presupuestos_lineas: admin" on public.presupuestos_lineas;
create policy "presupuestos_lineas: admin" on public.presupuestos_lineas for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- Bonos de clientas: el equipo los ve y los vende; solo Hardy los cambia o borra
drop policy if exists "bonos: leer" on public.bonos;
create policy "bonos: leer" on public.bonos for select to authenticated using (public.es_usuaria_activa());
drop policy if exists "bonos: vender" on public.bonos;
create policy "bonos: vender" on public.bonos for insert to authenticated with check (public.es_usuaria_activa());
drop policy if exists "bonos: admin cambia" on public.bonos;
create policy "bonos: admin cambia" on public.bonos for update to authenticated
  using (public.es_admin()) with check (public.es_admin());
drop policy if exists "bonos: admin borra" on public.bonos;
create policy "bonos: admin borra" on public.bonos for delete to authenticated using (public.es_admin());

-- Cobros: la empleada puede REGISTRAR, pero no leer (ni listados ni totales). Solo Hardy ve y corrige.
drop policy if exists "pagos: registrar" on public.pagos;
create policy "pagos: registrar" on public.pagos for insert to authenticated
  with check (public.es_usuaria_activa() and creado_por = auth.uid());
drop policy if exists "pagos: admin lee" on public.pagos;
create policy "pagos: admin lee" on public.pagos for select to authenticated using (public.es_admin());
drop policy if exists "pagos: admin cambia" on public.pagos;
create policy "pagos: admin cambia" on public.pagos for update to authenticated
  using (public.es_admin()) with check (public.es_admin());
drop policy if exists "pagos: admin borra" on public.pagos;
create policy "pagos: admin borra" on public.pagos for delete to authenticated using (public.es_admin());
