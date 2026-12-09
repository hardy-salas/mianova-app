import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Encabezado } from "@/components/Encabezado";
import { FormPresupuesto } from "./FormPresupuesto";

export const metadata = { title: "Nuevo presupuesto · Mía Nova" };

export default async function NuevoPresupuesto({ searchParams }: PageProps<"/presupuestos/nuevo">) {
  await exigirAdmin();
  const sp = await searchParams;
  const supabase = await crearClienteServidor();
  const [{ data: clientas }, { data: servicios }, { data: bonos }] = await Promise.all([
    supabase.from("clientas").select("id, nombre").order("nombre"),
    supabase.from("servicios").select("id, nombre, precio").eq("activo", true).order("nombre"),
    supabase.from("bonos_tipos").select("id, nombre, sesiones, precio, servicio_id").eq("activo", true).order("nombre"),
  ]);
  const opciones = [
    ...(servicios ?? []).map((s) => ({ clave: `s:${s.id}`, servicio_id: s.id, bono_tipo_id: null, texto: s.nombre, sesiones: 1, precio: Number(s.precio) })),
    ...(bonos ?? []).map((b) => ({ clave: `b:${b.id}`, servicio_id: b.servicio_id, bono_tipo_id: b.id, texto: b.nombre, sesiones: b.sesiones, precio: Number(b.precio) })),
  ];
  return (
    <>
      <Encabezado etiqueta="Presupuestos" titulo="Nuevo presupuesto" texto="Cuando la clienta lo acepte, con un clic se convierte en sus bonos o paquetes, listos para reservar y cobrar." />
      <FormPresupuesto clientas={clientas ?? []} opciones={opciones} clientaInicial={typeof sp.clienta === "string" ? sp.clienta : undefined} />
    </>
  );
}
