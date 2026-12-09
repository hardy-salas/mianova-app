import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Encabezado } from "@/components/Encabezado";
import { FormBonoTipo } from "../FormBonoTipo";

export const metadata = { title: "Nuevo bono · Mía Nova" };

export default async function NuevoBono() {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("servicios").select("id, nombre, precio").eq("activo", true).order("nombre");
  return (
    <>
      <Encabezado etiqueta="Servicios" titulo="Nuevo bono o paquete" />
      <FormBonoTipo servicios={(data ?? []).map((s) => ({ ...s, precio: Number(s.precio) }))} />
    </>
  );
}
