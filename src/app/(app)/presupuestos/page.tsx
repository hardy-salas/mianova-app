import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { isoADmy } from "@/lib/fechas";
import { ESTADOS_PRESUPUESTO, soles } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";
import { Vacio } from "@/components/ui";

export const metadata = { title: "Presupuestos · Mía Nova" };


export default async function Presupuestos() {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("presupuestos")
    .select("id, fecha, valido_hasta, estado, clientas(nombre), presupuestos_lineas(precio)")
    .order("creado_en", { ascending: false });
  return (
    <>
      <Encabezado etiqueta="Solo tú ves esta sección" titulo="Presupuestos" />
      <Link href="/presupuestos/nuevo" className="boton-principal mb-8 inline-block">+ Nuevo presupuesto</Link>
      {!data?.length ? (
        <Vacio>Aún no hay presupuestos.</Vacio>
      ) : (
        <ul className="tarjeta divide-y divide-beige px-6">
          {data.map((p) => {
            const total = (p.presupuestos_lineas as { precio: number }[]).reduce((s, l) => s + Number(l.precio), 0);
            const e = ESTADOS_PRESUPUESTO[p.estado];
            return (
              <li key={p.id}>
                <Link href={`/presupuestos/${p.id}`} className="flex items-center justify-between gap-3 py-4">
                  <span>
                    {(p.clientas as unknown as { nombre: string } | null)?.nombre}
                    <span className="block text-sm text-taupe">{isoADmy(p.fecha)}{p.valido_hasta ? ` · válido hasta ${isoADmy(p.valido_hasta)}` : ""}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="titulo text-xl">{soles(total)}</span>
                    <span className={`rounded-full px-3 py-1 text-xs uppercase tracking-widest ${e.clase}`}>{e.texto}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
