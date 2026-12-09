import Link from "next/link";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { edad } from "@/lib/fechas";
import { telefonoBonito } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";
import { Vacio } from "@/components/ui";

export const metadata = { title: "Clientas · Mía Nova" };

export default async function Clientas({ searchParams }: PageProps<"/clientas">) {
  await exigirSesion();
  const { q } = await searchParams;
  const busqueda = typeof q === "string" ? q.trim() : "";
  const supabase = await crearClienteServidor();
  let consulta = supabase
    .from("clientas")
    .select("id, nombre, telefono, fecha_nacimiento, contraindicaciones, contraindicaciones_detalle")
    .order("nombre")
    .limit(200);
  if (busqueda) {
    const limpio = busqueda.replace(/[%,()]/g, " ");
    consulta = consulta.or(`nombre.ilike.%${limpio}%,telefono.ilike.%${limpio}%,dni.ilike.%${limpio}%`);
  }
  const { data } = await consulta;
  const clientas = data ?? [];

  return (
    <>
      <Encabezado etiqueta="Fichas" titulo="Clientas" />
      <div className="mb-6 flex flex-col gap-3 md:flex-row">
        <form className="flex-1">
          <input name="q" defaultValue={busqueda} placeholder="Buscar por nombre, teléfono o DNI…" className="campo" />
        </form>
        <Link href="/clientas/nueva" className="boton-principal">+ Nueva clienta</Link>
      </div>
      {clientas.length === 0 ? (
        <Vacio>{busqueda ? "No encontramos a nadie con esa búsqueda." : "Aún no hay clientas. ¡Añade la primera!"}</Vacio>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {clientas.map((c) => {
            const alerta = c.contraindicaciones?.length || c.contraindicaciones_detalle;
            const e = edad(c.fecha_nacimiento);
            return (
              <li key={c.id}>
                <Link href={`/clientas/${c.id}`} className="tarjeta flex items-center justify-between gap-3 p-5 transition hover:border-bronce">
                  <div>
                    <p className="titulo text-xl">{c.nombre}</p>
                    <p className="text-sm text-taupe">
                      {telefonoBonito(c.telefono) || "Sin teléfono"}
                      {e !== null ? ` · ${e} años` : ""}
                    </p>
                  </div>
                  {alerta ? (
                    <span className="rounded-full bg-alerta px-3 py-1 text-xs text-white" title="Tiene contraindicaciones">⚠</span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
