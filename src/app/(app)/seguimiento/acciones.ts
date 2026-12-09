"use server";

import { revalidatePath } from "next/cache";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { TipoSeguimiento } from "@/lib/seguimiento";

export async function marcarSeguimiento(clienta_id: string, cita_id: string | null, tipo: TipoSeguimiento) {
  const yo = await exigirSesion();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("seguimientos").insert({ clienta_id, cita_id, tipo, creado_por: yo.id });
  if (error && error.code !== "23505") return { error: error.message };
  revalidatePath("/seguimiento");
  revalidatePath("/");
  return { ok: "Hecho" };
}
