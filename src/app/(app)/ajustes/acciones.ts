"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/server";
import { normalizarUsuario, usuarioACorreo, usuarioValido } from "@/lib/usuario";

export type Resultado = { ok?: string; error?: string };

export async function crearEmpleada(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirAdmin();
  const nombre = String(formData.get("nombre") ?? "").trim();
  const usuario = normalizarUsuario(String(formData.get("usuario") ?? ""));
  const contrasena = String(formData.get("contrasena") ?? "");

  if (!nombre) return { error: "Escribe su nombre." };
  if (!usuarioValido(usuario))
    return { error: "El usuario debe tener de 3 a 30 letras o números, sin espacios." };
  if (contrasena.length < 8) return { error: "La contraseña necesita al menos 8 caracteres." };

  const admin = crearClienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: usuarioACorreo(usuario),
    password: contrasena,
    email_confirm: true,
    user_metadata: { nombre },
  });
  if (error || !data.user) {
    const existe = error?.code === "email_exists" || /already/i.test(error?.message ?? "");
    return { error: existe ? "Ese usuario ya existe. Prueba con otro." : `No se pudo crear: ${error?.message}` };
  }
  const { error: e2 } = await admin
    .from("perfiles")
    .insert({ id: data.user.id, usuario, nombre, rol: "empleada" });
  if (e2) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: `No se pudo guardar: ${e2.message}` };
  }
  revalidatePath("/ajustes");
  return { ok: `Listo. ${nombre} ya puede entrar con el usuario «${usuario}».` };
}

export async function cambiarEstado(id: string, activa: boolean): Promise<Resultado> {
  const yo = await exigirAdmin();
  if (id === yo.id) return { error: "No puedes desactivar tu propia cuenta." };
  const admin = crearClienteAdmin();
  const { error } = await admin.from("perfiles").update({ activa }).eq("id", id);
  if (error) return { error: error.message };
  // Bloquea (o desbloquea) también la cuenta en Supabase, y cierra sus sesiones
  await admin.auth.admin.updateUserById(id, { ban_duration: activa ? "none" : "876000h" });
  revalidatePath("/ajustes");
  return { ok: activa ? "Cuenta activada." : "Cuenta desactivada. Ya no puede entrar." };
}

export async function cambiarContrasena(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirAdmin();
  const id = String(formData.get("id") ?? "");
  const contrasena = String(formData.get("contrasena") ?? "");
  if (contrasena.length < 8) return { error: "La contraseña necesita al menos 8 caracteres." };
  const admin = crearClienteAdmin();
  const { error } = await admin.auth.admin.updateUserById(id, { password: contrasena });
  if (error) return { error: error.message };
  return { ok: "Contraseña cambiada." };
}

export async function guardarInactividad(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirAdmin();
  const minutos = Number(formData.get("minutos"));
  if (!Number.isInteger(minutos) || minutos < 1 || minutos > 240)
    return { error: "Elige un número de minutos entre 1 y 240." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase
    .from("ajustes")
    .update({ minutos_inactividad: minutos, actualizado_en: new Date().toISOString() })
    .eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: `Guardado. La sesión se cerrará tras ${minutos} minutos sin uso.` };
}
