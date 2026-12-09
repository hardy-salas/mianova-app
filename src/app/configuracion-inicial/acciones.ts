"use server";

import { redirect } from "next/navigation";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/server";
import { hayUsuarias } from "@/lib/configuracion";
import { normalizarUsuario, usuarioACorreo, usuarioValido } from "@/lib/usuario";

export type EstadoConfig = { error?: string };

/** Crea la cuenta de Hardy. Solo funciona mientras no exista ninguna usuaria. */
export async function crearAdministradora(
  _prev: EstadoConfig,
  formData: FormData,
): Promise<EstadoConfig> {
  if (await hayUsuarias()) redirect("/entrar");

  const nombre = String(formData.get("nombre") ?? "").trim();
  const usuario = normalizarUsuario(String(formData.get("usuario") ?? ""));
  const contrasena = String(formData.get("contrasena") ?? "");
  const repetir = String(formData.get("repetir") ?? "");

  if (!nombre) return { error: "Escribe tu nombre." };
  if (!usuarioValido(usuario))
    return { error: "El usuario debe tener de 3 a 30 letras o números, sin espacios." };
  if (contrasena.length < 10)
    return { error: "La contraseña necesita al menos 10 caracteres." };
  if (contrasena !== repetir) return { error: "Las dos contraseñas no coinciden." };

  const admin = crearClienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: usuarioACorreo(usuario),
    password: contrasena,
    email_confirm: true,
    user_metadata: { nombre },
  });
  if (error || !data.user) {
    return { error: `No se pudo crear la cuenta: ${error?.message ?? "error desconocido"}` };
  }

  const { error: errorPerfil } = await admin.from("perfiles").insert({
    id: data.user.id,
    usuario,
    nombre,
    rol: "admin",
  });
  if (errorPerfil) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: `No se pudo guardar el perfil: ${errorPerfil.message}` };
  }

  const supabase = await crearClienteServidor();
  await supabase.auth.signInWithPassword({
    email: usuarioACorreo(usuario),
    password: contrasena,
  });
  redirect("/");
}
