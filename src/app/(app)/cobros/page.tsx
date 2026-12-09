import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO, fechaCorta, horaCorta, nombreMes, rangoMes, sumarMeses } from "@/lib/fechas";
import { soles } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";
import { BotonBorrarPago } from "./BotonBorrarPago";

export const metadata = { title: "Cobros · Mía Nova" };

type Pago = {
  id: string;
  importe: number;
  metodo: string;
  recibo: string | null;
  adelanto: boolean;
  fecha: string;
  cita_id: string | null;
  bono_id: string | null;
  clientas: { id: string; nombre: string } | null;
  citas: { servicios: { nombre: string } | null } | null;
  bonos: { nombre: string } | null;
};

export default async function Cobros({ searchParams }: PageProps<"/cobros">) {
  await exigirAdmin();
  const sp = await searchParams;
  const mes = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : diaISO(new Date()).slice(0, 7);
  const { desde, hasta } = rangoMes(mes);
  const supabase = await crearClienteServidor();

  const [{ data: dp }, { data: todos }, { data: citas }, { data: bonos }] = await Promise.all([
    supabase
      .from("pagos")
      .select("id, importe, metodo, recibo, adelanto, fecha, cita_id, bono_id, clientas(id, nombre), citas(servicios(nombre)), bonos(nombre)")
      .gte("fecha", desde.toISOString())
      .lt("fecha", hasta.toISOString())
      .order("fecha", { ascending: false }),
    supabase.from("pagos").select("cita_id, bono_id, importe"),
    supabase
      .from("citas")
      .select("id, inicio, precio, clientas(id, nombre), servicios(nombre, precio)")
      .eq("estado", "realizada")
      .is("bono_id", null)
      .order("inicio", { ascending: false }),
    supabase.from("bonos").select("id, nombre, precio, fecha_compra, clientas(id, nombre)"),
  ]);
  const pagos = (dp ?? []) as unknown as Pago[];
  const total = pagos.reduce((s, p) => s + Number(p.importe), 0);
  const porMetodo = new Map<string, number>();
  pagos.forEach((p) => porMetodo.set(p.metodo, (porMetodo.get(p.metodo) ?? 0) + Number(p.importe)));

  const pagadoCita = new Map<string, number>();
  const pagadoBono = new Map<string, number>();
  (todos ?? []).forEach((p) => {
    if (p.cita_id) pagadoCita.set(p.cita_id, (pagadoCita.get(p.cita_id) ?? 0) + Number(p.importe));
    if (p.bono_id) pagadoBono.set(p.bono_id, (pagadoBono.get(p.bono_id) ?? 0) + Number(p.importe));
  });
  type Pend = { clave: string; enlace: string; clienta: string; concepto: string; fecha: string; falta: number };
  const pendientes: Pend[] = [];
  (citas ?? []).forEach((c) => {
    const serv = c.servicios as unknown as { nombre: string; precio: number } | null;
    const cl = c.clientas as unknown as { id: string; nombre: string };
    const precio = c.precio !== null ? Number(c.precio) : Number(serv?.precio ?? 0);
    const falta = precio - (pagadoCita.get(c.id) ?? 0);
    if (falta > 0.009)
      pendientes.push({ clave: c.id, enlace: `/agenda/${c.id}`, clienta: cl.nombre, concepto: serv?.nombre ?? "Cita", fecha: fechaCorta(new Date(c.inicio)), falta });
  });
  (bonos ?? []).forEach((b) => {
    const cl = b.clientas as unknown as { id: string; nombre: string };
    const falta = Number(b.precio) - (pagadoBono.get(b.id) ?? 0);
    if (falta > 0.009)
      pendientes.push({ clave: b.id, enlace: `/clientas/${cl.id}`, clienta: cl.nombre, concepto: `Bono ${b.nombre}`, fecha: b.fecha_compra.split("-").reverse().join("/"), falta });
  });
  const totalPendiente = pendientes.reduce((s, p) => s + p.falta, 0);

  return (
    <>
      <Encabezado etiqueta="Solo tú ves esta sección" titulo="Cobros" />

      <div className="mb-6 flex items-center gap-3">
        <Link href={`/cobros?mes=${sumarMeses(mes, -1)}`} className="boton-secundario !px-4" aria-label="Mes anterior">‹</Link>
        <p className="titulo min-w-48 text-center text-2xl">{nombreMes(`${mes}-01`)}</p>
        <Link href={`/cobros?mes=${sumarMeses(mes, 1)}`} className="boton-secundario !px-4" aria-label="Mes siguiente">›</Link>
      </div>

      <div className="mb-6 grid gap-5 md:grid-cols-2">
        <section className="rounded-[1.5rem] bg-taupe p-6 text-marfil">
          <p className="etiqueta text-brillo">Cobrado en el mes</p>
          <p className="titulo mt-2 text-4xl">{soles(total)}</p>
          <p className="mt-1 text-marfil/80">{pagos.length} cobros</p>
        </section>
        <section className="tarjeta p-6">
          <p className="etiqueta mb-3 text-bronce">Por método de pago</p>
          {porMetodo.size === 0 ? (
            <p className="text-taupe">Sin cobros este mes.</p>
          ) : (
            <ul className="space-y-1">
              {[...porMetodo.entries()].sort((a, b) => b[1] - a[1]).map(([m, v]) => (
                <li key={m} className="flex justify-between"><span>{m}</span><span>{soles(v)}</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo mb-1 text-2xl">Falta por cobrar</h2>
        <p className="mb-4 text-taupe">Citas realizadas y bonos que aún no están pagados del todo. Total: <strong>{soles(totalPendiente)}</strong></p>
        {pendientes.length === 0 ? (
          <p className="text-[#4f5d43]">Todo cobrado ✓</p>
        ) : (
          <ul className="divide-y divide-beige">
            {pendientes.map((p) => (
              <li key={p.clave}>
                <Link href={p.enlace} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    {p.clienta}
                    <span className="block text-sm text-taupe">{p.concepto} · {p.fecha}</span>
                  </span>
                  <span className="whitespace-nowrap text-alerta">{soles(p.falta)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta p-6">
        <h2 className="titulo mb-4 text-2xl">Cobros del mes</h2>
        {pagos.length === 0 ? (
          <p className="text-taupe">Todavía no hay cobros en {nombreMes(`${mes}-01`).toLowerCase()}.</p>
        ) : (
          <ul className="divide-y divide-beige">
            {pagos.map((p) => {
              const d = new Date(p.fecha);
              const concepto = p.bonos ? `Bono ${p.bonos.nombre}` : p.citas?.servicios?.nombre ?? "Cita";
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link href={p.cita_id ? `/agenda/${p.cita_id}` : `/clientas/${p.clientas?.id}`} className="underline decoration-beige">
                      {p.clientas?.nombre ?? "—"}
                    </Link>
                    <p className="text-sm text-taupe">
                      {fechaCorta(d)} {horaCorta(d)} · {concepto} · {p.metodo}
                      {p.adelanto ? " · adelanto" : ""}{p.recibo ? ` · recibo ${p.recibo}` : " · sin recibo"}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="titulo text-xl">{soles(p.importe)}</span>
                    <BotonBorrarPago id={p.id} texto={`${soles(p.importe)} de ${p.clientas?.nombre ?? ""}`} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
