"use server";

import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Resultado = { ok?: string; error?: string };

export async function cambiarMiContrasena(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirSesion();
  const nueva = String(formData.get("nueva") ?? "");
  const repetir = String(formData.get("repetir") ?? "");
  if (nueva.length < 8) return { error: "La contraseña necesita al menos 8 caracteres." };
  if (nueva !== repetir) return { error: "Las dos contraseñas no coinciden." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.updateUser({ password: nueva });
  if (error) {
    if (error.code === "same_password") return { error: "Es la misma contraseña que ya tienes." };
    return { error: `No se pudo cambiar: ${error.message}` };
  }
  return { ok: "Listo. Tu contraseña está cambiada." };
}
