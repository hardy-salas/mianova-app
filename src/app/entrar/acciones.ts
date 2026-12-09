"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioACorreo } from "@/lib/usuario";

export type EstadoEntrar = { error?: string };

export async function entrar(
  _prev: EstadoEntrar,
  formData: FormData,
): Promise<EstadoEntrar> {
  const usuario = String(formData.get("usuario") ?? "");
  const contrasena = String(formData.get("contrasena") ?? "");

  if (!usuario || !contrasena) {
    return { error: "Escribe tu usuario y tu contraseña, por favor." };
  }

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usuarioACorreo(usuario),
    password: contrasena,
  });

  if (error || !data.user) {
    if (error?.code === "user_banned") {
      return { error: "Esta cuenta está desactivada. Habla con Hardy." };
    }
    return { error: "El usuario o la contraseña no coinciden. Inténtalo de nuevo." };
  }

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("activa")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!perfil?.activa) {
    await supabase.auth.signOut();
    return { error: "Esta cuenta está desactivada. Habla con Hardy." };
  }

  redirect("/");
}
