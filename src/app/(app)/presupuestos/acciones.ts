"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO, sumarDias } from "@/lib/fechas";

export type Resultado = { ok?: string; error?: string };

type Linea = { servicio_id: string | null; bono_tipo_id: string | null; descripcion: string; sesiones: number; precio: number };

export async function crearPresupuesto(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirAdmin();
  const clienta_id = String(f.get("clienta_id") ?? "");
  const notas = String(f.get("notas") ?? "").trim() || null;
  const dias = Number(f.get("validez_dias") ?? 15);
  let lineas: Linea[] = [];
  try {
    lineas = JSON.parse(String(f.get("lineas") ?? "[]"));
  } catch {
    return { error: "No se pudieron leer las líneas." };
  }
  lineas = lineas.filter((l) => l.descripcion?.trim());
  if (!clienta_id) return { error: "Elige la clienta." };
  if (!lineas.length) return { error: "Añade al menos un tratamiento o bono." };
  for (const l of lineas) {
    if (!Number.isInteger(l.sesiones) || l.sesiones < 1 || l.sesiones > 100) return { error: "Revisa el número de sesiones." };
    if (!(l.precio >= 0)) return { error: "Revisa los precios." };
  }
  const supabase = await crearClienteServidor();
  const hoy = diaISO(new Date());
  const { data, error } = await supabase
    .from("presupuestos")
    .insert({ clienta_id, notas, fecha: hoy, valido_hasta: dias > 0 ? sumarDias(hoy, dias) : null })
    .select("id")
    .single();
  if (error) return { error: error.message };
  const { error: e2 } = await supabase.from("presupuestos_lineas").insert(
    lineas.map((l, i) => ({
      presupuesto_id: data.id,
      servicio_id: l.servicio_id || null,
      bono_tipo_id: l.bono_tipo_id || null,
      descripcion: l.descripcion.trim(),
      sesiones: l.sesiones,
      precio: l.precio,
      orden: i,
    })),
  );
  if (e2) {
    await supabase.from("presupuestos").delete().eq("id", data.id);
    return { error: e2.message };
  }
  revalidatePath("/presupuestos");
  redirect(`/presupuestos/${data.id}`);
}

/** Aceptar: cada línea se convierte en un bono/paquete de la clienta, listo para reservar y cobrar. */
export async function aceptarPresupuesto(id: string): Promise<Resultado> {
  const yo = await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { data: p } = await supabase
    .from("presupuestos")
    .select("id, clienta_id, estado, presupuestos_lineas(*, bonos_tipos(validez_dias))")
    .eq("id", id)
    .maybeSingle();
  if (!p) return { error: "No encontrado." };
  if (p.estado === "aceptado") return { error: "Este presupuesto ya se aceptó." };
  const hoy = diaISO(new Date());
  type L = Linea & { bonos_tipos: { validez_dias: number | null } | null };
  const lineas = (p.presupuestos_lineas ?? []) as L[];
  const { error } = await supabase.from("bonos").insert(
    lineas.map((l) => ({
      clienta_id: p.clienta_id,
      tipo_id: l.bono_tipo_id,
      servicio_id: l.servicio_id,
      nombre: l.descripcion,
      sesiones: l.sesiones,
      precio: l.precio,
      fecha_compra: hoy,
      caduca: l.bonos_tipos?.validez_dias ? sumarDias(hoy, l.bonos_tipos.validez_dias) : null,
      presupuesto_id: p.id,
      creado_por: yo.id,
    })),
  );
  if (error) return { error: error.message };
  await supabase.from("presupuestos").update({ estado: "aceptado" }).eq("id", id);
  revalidatePath("/presupuestos");
  revalidatePath(`/presupuestos/${id}`);
  revalidatePath(`/clientas/${p.clienta_id}`);
  redirect(`/clientas/${p.clienta_id}`);
}

export async function rechazarPresupuesto(id: string): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("presupuestos").update({ estado: "rechazado" }).eq("id", id).neq("estado", "aceptado");
  if (error) return { error: error.message };
  revalidatePath("/presupuestos");
  revalidatePath(`/presupuestos/${id}`);
  return { ok: "Marcado como rechazado." };
}

export async function borrarPresupuesto(id: string): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("presupuestos").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/presupuestos");
  redirect("/presupuestos");
}
