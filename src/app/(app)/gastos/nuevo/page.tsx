import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { obtenerMetodos } from "@/lib/cobros";
import { diaISO } from "@/lib/fechas";
import { Encabezado } from "@/components/Encabezado";
import { FormGasto } from "../FormGasto";

export const metadata = { title: "Nuevo gasto · Mía Nova" };

export default async function NuevoGasto() {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const [{ data: categorias }, metodos] = await Promise.all([
    supabase.from("categorias_gasto").select("id, nombre, tipo").eq("activo", true).order("nombre"),
    obtenerMetodos(),
  ]);
  return (
    <>
      <Encabezado etiqueta="Gastos" titulo="Nuevo gasto" />
      <FormGasto categorias={categorias ?? []} metodos={metodos.map((m) => m.nombre)} hoy={diaISO(new Date())} />
    </>
  );
}
