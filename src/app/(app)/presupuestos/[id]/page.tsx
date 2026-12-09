import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { isoADmy } from "@/lib/fechas";
import { ESTADOS_PRESUPUESTO, soles } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";
import { BotonWhatsApp } from "@/components/ui";
import { BotonesPresupuesto } from "./Botones";

export const metadata = { title: "Presupuesto · Mía Nova" };

export default async function DetallePresupuesto({ params }: PageProps<"/presupuestos/[id]">) {
  await exigirAdmin();
  const { id } = await params;
  const supabase = await crearClienteServidor();
  const { data: p } = await supabase
    .from("presupuestos")
    .select("*, clientas(id, nombre, telefono), presupuestos_lineas(descripcion, sesiones, precio, orden)")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();
  const clienta = p.clientas as { id: string; nombre: string; telefono: string | null };
  const lineas = ((p.presupuestos_lineas ?? []) as { descripcion: string; sesiones: number; precio: number; orden: number }[]).sort((a, b) => a.orden - b.orden);
  const total = lineas.reduce((s, l) => s + Number(l.precio), 0);
  const e = ESTADOS_PRESUPUESTO[p.estado];

  const mensaje =
    `Hola ${clienta.nombre.split(" ")[0]} ✨ Te comparto tu presupuesto personalizado de Mía Nova:\n\n` +
    lineas.map((l) => `• ${l.descripcion}${l.sesiones > 1 ? ` (${l.sesiones} sesiones)` : ""}: ${soles(l.precio)}`).join("\n") +
    `\n\nTotal: ${soles(total)}` +
    (p.valido_hasta ? `\nVálido hasta el ${isoADmy(p.valido_hasta)}.` : "") +
    (p.notas ? `\n\n${p.notas}` : "") +
    `\n\nCualquier duda, aquí estamos. 🤍\nMás libre. Más natural. Más tú.`;

  return (
    <>
      <Link href="/presupuestos" className="mb-4 inline-block text-sm text-bronce underline">‹ Presupuestos</Link>
      <Encabezado etiqueta={`Presupuesto · ${isoADmy(p.fecha)}`} titulo={clienta.nombre} />
      <p className="-mt-5 mb-6">
        <span className={`rounded-full px-3 py-1 text-xs uppercase tracking-widest ${e.clase}`}>{e.texto}</span>
        {p.valido_hasta && <span className="ml-3 text-sm text-taupe">Válido hasta {isoADmy(p.valido_hasta)}</span>}
      </p>

      <section className="tarjeta mb-6 p-6">
        <ul className="divide-y divide-beige">
          {lineas.map((l, i) => (
            <li key={i} className="flex justify-between gap-3 py-3">
              <span>{l.descripcion}{l.sesiones > 1 && <span className="text-taupe"> · {l.sesiones} sesiones</span>}</span>
              <span>{soles(l.precio)}</span>
            </li>
          ))}
        </ul>
        <p className="titulo mt-4 text-right text-3xl">Total {soles(total)}</p>
        {p.notas && <p className="mt-3 text-taupe">{p.notas}</p>}
      </section>

      <div className="mb-6 flex flex-wrap gap-3">
        <BotonWhatsApp telefono={clienta.telefono} mensaje={mensaje} texto="Enviar por WhatsApp" />
        <Link href={`/clientas/${clienta.id}`} className="boton-secundario">Ver su ficha</Link>
      </div>
      <BotonesPresupuesto id={p.id} estado={p.estado} />
    </>
  );
}
