import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Encabezado } from "@/components/Encabezado";
import { FormServicio } from "../FormServicio";

export const metadata = { title: "Editar servicio · Mía Nova" };

export default async function EditarServicio({ params }: PageProps<"/servicios/[id]">) {
  await exigirAdmin();
  const { id } = await params;
  const supabase = await crearClienteServidor();
  const { data: s } = await supabase.from("servicios").select("*").eq("id", id).maybeSingle();
  if (!s) notFound();
  const { data: c } = await supabase.from("servicios_costes").select("coste_productos").eq("servicio_id", id).maybeSingle();
  return (
    <>
      <Encabezado etiqueta="Servicios" titulo={`Editar · ${s.nombre}`} />
      <FormServicio s={{ ...s, precio: Number(s.precio), coste_productos: Number(c?.coste_productos ?? 0) }} />
    </>
  );
}
