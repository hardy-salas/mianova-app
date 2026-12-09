import Link from "next/link";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { soles } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";
import { Vacio } from "@/components/ui";

export const metadata = { title: "Servicios · Mía Nova" };

type Servicio = { id: string; nombre: string; area: "facial" | "corporal"; duracion_min: number; precio: number; descripcion: string | null; activo: boolean };

export default async function Servicios() {
  const perfil = await exigirSesion();
  const esAdmin = perfil.rol === "admin";
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("servicios")
    .select("id, nombre, area, duracion_min, precio, descripcion, activo")
    .order("nombre");
  const servicios = (data ?? []) as Servicio[];

  // Los costes solo se piden si es Hardy (y la base de datos tampoco se los daría a la empleada)
  const costes = new Map<string, number>();
  if (esAdmin) {
    const { data: c } = await supabase.from("servicios_costes").select("servicio_id, coste_productos");
    c?.forEach((x) => costes.set(x.servicio_id, Number(x.coste_productos)));
  }

  return (
    <>
      <Encabezado etiqueta="Catálogo" titulo="Servicios" texto="Tratamientos faciales y corporales con su duración y precio." />
      {esAdmin && (
        <Link href="/servicios/nuevo" className="boton-principal mb-8">+ Añadir servicio</Link>
      )}
      {servicios.length === 0 && (
        <Vacio>
          Todavía no hay servicios.{" "}
          {esAdmin ? "Añade el primero, por ejemplo «HIFU facial»." : "Hardy los añadirá pronto."}
        </Vacio>
      )}
      {(["facial", "corporal"] as const).map((area) => {
        const lista = servicios.filter((s) => s.area === area);
        if (!lista.length) return null;
        return (
          <section key={area} className="mb-8">
            <h2 className="etiqueta mb-3 text-bronce">{area === "facial" ? "Faciales" : "Corporales"}</h2>
            <ul className="grid gap-4 md:grid-cols-2">
              {lista.map((s) => {
                const coste = costes.get(s.id) ?? 0;
                return (
                  <li key={s.id} className={`tarjeta p-5 ${s.activo ? "" : "opacity-60"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="titulo text-2xl">{s.nombre}</p>
                        <p className="text-sm text-taupe">{s.duracion_min} min{s.activo ? "" : " · no disponible"}</p>
                      </div>
                      <p className="titulo whitespace-nowrap text-2xl text-bronce">{soles(s.precio)}</p>
                    </div>
                    {s.descripcion && <p className="mt-2 text-taupe">{s.descripcion}</p>}
                    {esAdmin && (
                      <div className="mt-4 flex items-center justify-between border-t border-beige pt-3 text-sm">
                        <span className="text-taupe">
                          Coste productos {soles(coste)} · margen {soles(Number(s.precio) - coste)}
                        </span>
                        <Link href={`/servicios/${s.id}`} className="text-bronce underline">Editar</Link>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
