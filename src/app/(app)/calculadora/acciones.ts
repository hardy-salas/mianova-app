"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Valores = {
  inversion: number;
  meses: number;
  fijos: number;
  coste: number;
  sesiones: number;
  margen: number;
  precio: number;
};

export async function guardarCalculadora(v: Valores): Promise<{ ok?: string; error?: string }> {
  await exigirAdmin();
  const limpio = Object.fromEntries(Object.entries(v).map(([k, n]) => [k, Number.isFinite(Number(n)) ? Number(n) : 0]));
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("ajustes").update({ calculadora: limpio }).eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/calculadora");
  return { ok: "Valores guardados." };
}
