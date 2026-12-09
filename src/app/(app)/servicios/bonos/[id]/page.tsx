import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Encabezado } from "@/components/Encabezado";
import { FormBonoTipo } from "../FormBonoTipo";

export const metadata = { title: "Editar bono · Mía Nova" };

export default async function EditarBono({ params }: PageProps<"/servicios/bonos/[id]">) {
  await exigirAdmin();
  const { id } = await params;
  const supabase = await crearClienteServidor();
  const { data: b } = await supabase.from("bonos_tipos").select("*").eq("id", id).maybeSingle();
  if (!b) notFound();
  const { data } = await supabase.from("servicios").select("id, nombre, precio").order("nombre");
  return (
    <>
      <Encabezado etiqueta="Servicios" titulo={`Editar · ${b.nombre}`} />
      <FormBonoTipo b={{ ...b, precio: Number(b.precio) }} servicios={(data ?? []).map((s) => ({ ...s, precio: Number(s.precio) }))} />
    </>
  );
}
