"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Resultado = { ok?: string; error?: string };

export async function guardarServicio(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirAdmin();
  const id = String(f.get("id") ?? "") || null;
  const nombre = String(f.get("nombre") ?? "").trim();
  const area = String(f.get("area") ?? "");
  const duracion = Number(f.get("duracion_min"));
  const precio = Number(String(f.get("precio") ?? "").replace(",", "."));
  const coste = Number(String(f.get("coste_productos") ?? "0").replace(",", ".") || 0);
  const descripcion = String(f.get("descripcion") ?? "").trim() || null;
  const activo = f.get("activo") === "on";

  if (!nombre) return { error: "Escribe el nombre del servicio." };
  if (!["facial", "corporal"].includes(area)) return { error: "Elige si es facial o corporal." };
  if (!Number.isFinite(duracion) || duracion < 15 || duracion > 300)
    return { error: "La duración debe estar entre 15 y 300 minutos." };
  if (!Number.isFinite(precio) || precio < 0) return { error: "Escribe un precio válido." };
  if (!Number.isFinite(coste) || coste < 0) return { error: "Escribe un coste válido (o 0)." };

  const supabase = await crearClienteServidor();
  const datos = { nombre, area, duracion_min: duracion, precio, descripcion, activo };
  let servicioId = id;
  if (id) {
    const { error } = await supabase.from("servicios").update(datos).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase.from("servicios").insert(datos).select("id").single();
    if (error) return { error: error.message };
    servicioId = data.id;
  }
  const { error: e2 } = await supabase
    .from("servicios_costes")
    .upsert({ servicio_id: servicioId, coste_productos: coste });
  if (e2) return { error: e2.message };

  revalidatePath("/servicios");
  redirect("/servicios");
}

export async function guardarBonoTipo(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirAdmin();
  const id = String(f.get("id") ?? "") || null;
  const nombre = String(f.get("nombre") ?? "").trim();
  const servicio_id = String(f.get("servicio_id") ?? "") || null;
  const sesiones = Number(f.get("sesiones"));
  const precio = Number(String(f.get("precio") ?? "").replace(",", "."));
  const validezTexto = String(f.get("validez_meses") ?? "").trim();
  const meses = validezTexto ? Number(validezTexto) : null;
  const activo = f.get("activo") === "on";
  if (!nombre) return { error: "Escribe el nombre del bono." };
  if (!Number.isInteger(sesiones) || sesiones < 1 || sesiones > 100) return { error: "Número de sesiones entre 1 y 100." };
  if (!Number.isFinite(precio) || precio < 0) return { error: "Escribe un precio válido." };
  if (meses !== null && (!Number.isInteger(meses) || meses < 1 || meses > 60)) return { error: "La caducidad va de 1 a 60 meses (o vacía)." };
  const datos = { nombre, servicio_id, sesiones, precio, validez_dias: meses ? meses * 30 : null, activo };
  const supabase = await crearClienteServidor();
  const { error } = id
    ? await supabase.from("bonos_tipos").update(datos).eq("id", id)
    : await supabase.from("bonos_tipos").insert(datos);
  if (error) return { error: error.message };
  revalidatePath("/servicios");
  redirect("/servicios");
}
