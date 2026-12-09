import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Encabezado } from "@/components/Encabezado";
import { FormProducto } from "../FormProducto";

export const metadata = { title: "Producto · Mía Nova" };

export default async function EditarProducto({ params }: PageProps<"/inventario/[id]">) {
  await exigirAdmin();
  const { id } = await params;
  const supabase = await crearClienteServidor();
  const { data: p } = await supabase.from("productos").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();
  const { data: c } = await supabase.from("productos_costes").select("precio_compra, proveedor").eq("producto_id", id).maybeSingle();
  return (
    <>
      <Encabezado etiqueta="Inventario" titulo={p.nombre} />
      <FormProducto
        p={{
          ...p,
          cantidad: Number(p.cantidad),
          stock_minimo: Number(p.stock_minimo),
          precio_compra: c ? Number(c.precio_compra) : undefined,
          proveedor: c?.proveedor ?? null,
        }}
      />
    </>
  );
}
