import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Rol = "admin" | "empleada";

export type Perfil = {
  id: string;
  usuario: string;
  nombre: string;
  rol: Rol;
  activa: boolean;
};

/** Devuelve la usuaria conectada y su perfil, o null si no hay sesión válida. */
export const obtenerPerfil = cache(async (): Promise<Perfil | null> => {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("id, usuario, nombre, rol, activa")
    .eq("id", id)
    .maybeSingle();

  if (!perfil || !perfil.activa) return null;
  return perfil as Perfil;
});

/** Para páginas de la app: si no hay sesión, a la pantalla de entrada. */
export async function exigirSesion() {
  const perfil = await obtenerPerfil();
  if (!perfil) redirect("/entrar");
  return perfil;
}

/** Para páginas y acciones solo de Hardy. */
export async function exigirAdmin() {
  const perfil = await exigirSesion();
  if (perfil.rol !== "admin") redirect("/");
  return perfil;
}

export async function obtenerMinutosInactividad() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("ajustes")
    .select("minutos_inactividad")
    .eq("id", 1)
    .maybeSingle();
  return data?.minutos_inactividad ?? 15;
}
