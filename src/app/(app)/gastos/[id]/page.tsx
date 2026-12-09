import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { obtenerMetodos } from "@/lib/cobros";
import { diaISO } from "@/lib/fechas";
import { Encabezado } from "@/components/Encabezado";
import { FormGasto } from "../FormGasto";

export const metadata = { title: "Gasto · Mía Nova" };

export default async function EditarGasto({ params }: PageProps<"/gastos/[id]">) {
  await exigirAdmin();
  const { id } = await params;
  const supabase = await crearClienteServidor();
  const { data: g } = await supabase.from("gastos").select("*").eq("id", id).maybeSingle();
  if (!g) notFound();
  const [{ data: categorias }, metodos] = await Promise.all([
    supabase.from("categorias_gasto").select("id, nombre, tipo").order("nombre"),
    obtenerMetodos(),
  ]);
  let url: string | null = null;
  if (g.comprobante) {
    const { data } = await supabase.storage.from("gastos").createSignedUrl(g.comprobante, 3600);
    url = data?.signedUrl ?? null;
  }
  return (
    <>
      <Encabezado etiqueta="Gastos" titulo={g.concepto} />
      <FormGasto
        g={{ ...g, importe: Number(g.importe) }}
        categorias={categorias ?? []}
        metodos={metodos.map((m) => m.nombre)}
        hoy={diaISO(new Date())}
        urlComprobante={url}
      />
    </>
  );
}
