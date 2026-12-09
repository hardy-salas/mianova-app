import "server-only";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Producto = { id: string; nombre: string; categoria: string | null; unidad: string; cantidad: number; stock_minimo: number; activo: boolean };
export type Cartucho = { id: string; nombre: string; disparos_totales: number; disparos_usados: number; aviso_quedan: number; fecha_alta: string };

export async function obtenerInventario() {
  const supabase = await crearClienteServidor();
  const [{ data: p }, { data: c }] = await Promise.all([
    supabase.from("productos").select("id, nombre, categoria, unidad, cantidad, stock_minimo, activo").order("categoria").order("nombre"),
    supabase.from("cartuchos").select("id, nombre, disparos_totales, disparos_usados, aviso_quedan, fecha_alta").eq("activo", true).order("fecha_alta"),
  ]);
  const productos = (p ?? []).map((x) => ({ ...x, cantidad: Number(x.cantidad), stock_minimo: Number(x.stock_minimo) })) as Producto[];
  const cartuchos = (c ?? []) as Cartucho[];
  const bajos = productos.filter((x) => x.activo && x.cantidad <= x.stock_minimo);
  const cartuchosBajos = cartuchos.filter((x) => x.disparos_totales - x.disparos_usados <= x.aviso_quedan);
  return { productos, cartuchos, bajos, cartuchosBajos };
}
