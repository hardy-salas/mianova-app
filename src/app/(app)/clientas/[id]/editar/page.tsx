import { notFound } from "next/navigation";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Encabezado } from "@/components/Encabezado";
import { FormClienta } from "../../FormClienta";

export const metadata = { title: "Editar clienta · Mía Nova" };

export default async function EditarClienta({ params }: PageProps<"/clientas/[id]/editar">) {
  await exigirSesion();
  const { id } = await params;
  const supabase = await crearClienteServidor();
  const { data: c } = await supabase.from("clientas").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  return (
    <>
      <Encabezado etiqueta="Clientas" titulo={`Editar · ${c.nombre}`} />
      <FormClienta c={c} />
    </>
  );
}
