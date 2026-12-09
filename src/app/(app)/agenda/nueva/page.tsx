import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO } from "@/lib/fechas";
import { Encabezado } from "@/components/Encabezado";
import { FormCita } from "../FormCita";

export const metadata = { title: "Nueva cita · Mía Nova" };

export default async function NuevaCita({ searchParams }: PageProps<"/agenda/nueva">) {
  await exigirSesion();
  const sp = await searchParams;
  const supabase = await crearClienteServidor();
  const [{ data: clientas }, { data: servicios }] = await Promise.all([
    supabase.from("clientas").select("id, nombre").order("nombre"),
    supabase.from("servicios").select("id, nombre, duracion_min, precio").eq("activo", true).order("nombre"),
  ]);
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  return (
    <>
      <Encabezado etiqueta="Agenda" titulo="Nueva cita" />
      <FormCita
        modo="nueva"
        clientas={clientas ?? []}
        servicios={servicios ?? []}
        valores={{ clienta_id: s("clienta"), fecha: s("fecha") ?? diaISO(new Date()), hora: s("hora") }}
      />
    </>
  );
}
