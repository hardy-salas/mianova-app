"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Resultado = { ok?: string; error?: string };

export async function guardarGasto(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirAdmin();
  const id = String(f.get("id") ?? "") || null;
  const fecha = String(f.get("fecha") ?? "");
  const categoria_id = Number(f.get("categoria_id")) || null;
  const concepto = String(f.get("concepto") ?? "").trim();
  const importe = Number(String(f.get("importe") ?? "").replace(",", "."));
  const metodo = String(f.get("metodo") ?? "") || null;
  const notas = String(f.get("notas") ?? "").trim() || null;
  const comprobante = String(f.get("comprobante") ?? "") || null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { error: "Elige la fecha." };
  if (!categoria_id) return { error: "Elige la categoría." };
  if (!concepto) return { error: "Escribe el concepto." };
  if (!(importe > 0)) return { error: "Escribe el importe." };
  const datos: Record<string, unknown> = { fecha, categoria_id, concepto, importe, metodo, notas };
  if (comprobante) datos.comprobante = comprobante;
  const supabase = await crearClienteServidor();
  const { error } = id ? await supabase.from("gastos").update(datos).eq("id", id) : await supabase.from("gastos").insert(datos);
  if (error) return { error: error.message };
  revalidatePath("/gastos");
  revalidatePath("/balances");
  redirect(`/gastos?mes=${fecha.slice(0, 7)}`);
}

export async function borrarGasto(id: string): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { data: g } = await supabase.from("gastos").select("comprobante, fecha").eq("id", id).maybeSingle();
  if (g?.comprobante) await supabase.storage.from("gastos").remove([g.comprobante]);
  const { error } = await supabase.from("gastos").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/gastos");
  redirect(`/gastos?mes=${(g?.fecha ?? "").slice(0, 7)}`);
}
