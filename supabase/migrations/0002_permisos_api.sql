-- Mía Nova · Permisos de acceso de la app a las tablas.
-- Los proyectos nuevos de Supabase no dan acceso automático a las tablas
-- nuevas: aquí se concede. Las reglas RLS siguen decidiendo qué filas ve cada una.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.perfiles, public.ajustes to service_role;
grant select, update on public.perfiles, public.ajustes to authenticated;
revoke all on public.perfiles, public.ajustes from anon;
