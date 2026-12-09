"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin, exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Resultado = { ok?: string; error?: string };

const num = (f: FormData, k: string) => Number(String(f.get(k) ?? "").replace(",", "."));

function refrescar() {
  revalidatePath("/inventario");
  revalidatePath("/");
}

export async function guardarProducto(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirAdmin();
  const id = String(f.get("id") ?? "") || null;
  const nombre = String(f.get("nombre") ?? "").trim();
  const datos = {
    nombre,
    categoria: String(f.get("categoria") ?? "").trim() || null,
    unidad: String(f.get("unidad") ?? "").trim() || "unidades",
    cantidad: num(f, "cantidad") || 0,
    stock_minimo: num(f, "stock_minimo") || 0,
    activo: f.get("activo") === "on",
    notas: String(f.get("notas") ?? "").trim() || null,
  };
  if (!nombre) return { error: "Escribe el nombre del producto." };
  if (datos.cantidad < 0 || datos.stock_minimo < 0) return { error: "Las cantidades no pueden ser negativas." };
  const supabase = await crearClienteServidor();
  let productoId = id;
  if (id) {
    const { error } = await supabase.from("productos").update(datos).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase.from("productos").insert(datos).select("id").single();
    if (error) return { error: error.message };
    productoId = data.id;
  }
  const { error: e2 } = await supabase.from("productos_costes").upsert({
    producto_id: productoId,
    precio_compra: num(f, "precio_compra") || 0,
    proveedor: String(f.get("proveedor") ?? "").trim() || null,
  });
  if (e2) return { error: e2.message };
  refrescar();
  redirect("/inventario");
}

export async function borrarProducto(id: string): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("productos").delete().eq("id", id);
  if (error) return { error: error.message };
  refrescar();
  redirect("/inventario");
}

/** Cambiar la cantidad (lo puede hacer la empleada). */
export async function ajustarStock(id: string, cantidad: number): Promise<Resultado> {
  await exigirSesion();
  if (!Number.isFinite(cantidad) || cantidad < 0) return { error: "Cantidad no válida." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("ajustar_stock", { p_producto: id, p_cantidad: cantidad });
  if (error) return { error: error.message };
  refrescar();
  return { ok: "Cantidad actualizada." };
}

export async function nuevoCartucho(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirSesion();
  const nombre = String(f.get("nombre") ?? "").trim();
  const total = num(f, "disparos_totales");
  const aviso = num(f, "aviso_quedan");
  if (!nombre) return { error: "Escribe qué cartucho es (por ejemplo «4.5 mm»)." };
  if (!Number.isInteger(total) || total <= 0) return { error: "Escribe los disparos que trae el cartucho." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase
    .from("cartuchos")
    .insert({ nombre, disparos_totales: total, aviso_quedan: Number.isInteger(aviso) && aviso >= 0 ? aviso : 1000 });
  if (error) return { error: error.message };
  refrescar();
  return { ok: "Cartucho añadido." };
}

export async function retirarCartucho(id: string): Promise<Resultado> {
  await exigirSesion();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("cartuchos").update({ activo: false }).eq("id", id);
  if (error) return { error: error.message };
  refrescar();
  return { ok: "Cartucho retirado." };
}
