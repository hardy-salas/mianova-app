import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO, limaADate, nombreMes } from "@/lib/fechas";
import { soles } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";

export const metadata = { title: "Balances · Mía Nova" };

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function Cifra({ titulo, valor, oscura = false, nota }: { titulo: string; valor: string; oscura?: boolean; nota?: string }) {
  return (
    <section className={oscura ? "rounded-[1.5rem] bg-taupe p-6 text-marfil" : "tarjeta p-6"}>
      <p className={`etiqueta ${oscura ? "text-brillo" : "text-bronce"}`}>{titulo}</p>
      <p className="titulo mt-2 text-3xl md:text-4xl">{valor}</p>
      {nota && <p className={`mt-1 text-sm ${oscura ? "text-marfil/80" : "text-taupe"}`}>{nota}</p>}
    </section>
  );
}

/** Barras sencillas del beneficio de cada mes (una sola serie, con su tabla debajo). */
function GraficoBeneficio({ valores }: { valores: number[] }) {
  const max = Math.max(1, ...valores.map(Math.abs));
  const hayNegativos = valores.some((v) => v < 0);
  const alto = 160;
  const cero = hayNegativos ? alto / 2 : alto;
  const escala = (hayNegativos ? alto / 2 : alto) / max;
  return (
    <svg viewBox={`0 0 ${12 * 40} ${alto + 24}`} className="w-full" role="img" aria-label="Beneficio por mes">
      <line x1="0" x2={12 * 40} y1={cero} y2={cero} stroke="#B3A89A" strokeWidth="1" />
      {valores.map((v, i) => {
        const h = Math.abs(v) * escala;
        const y = v >= 0 ? cero - h : cero;
        return (
          <g key={i}>
            <title>{`${MESES[i]}: ${soles(v)}`}</title>
            <rect x={i * 40} y={0} width={40} height={alto} fill="transparent" />
            {v !== 0 && <rect x={i * 40 + 10} y={y} width={20} height={Math.max(h, 1)} rx={4} fill={v >= 0 ? "#A8844F" : "#8B7B68"} />}
            <text x={i * 40 + 20} y={alto + 18} textAnchor="middle" fontSize="11" fill="#8B7B68">{MESES[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default async function Balances({ searchParams }: PageProps<"/balances">) {
  await exigirAdmin();
  const sp = await searchParams;
  const hoy = diaISO(new Date());
  const anio = typeof sp.anio === "string" && /^\d{4}$/.test(sp.anio) ? Number(sp.anio) : Number(hoy.slice(0, 4));
  const desde = limaADate(`${anio}-01-01`).toISOString();
  const hasta = limaADate(`${anio + 1}-01-01`).toISOString();
  const supabase = await crearClienteServidor();

  const [{ data: pagos }, { data: gastos }, { data: citas }, { data: bonos }, { data: primeras }] = await Promise.all([
    supabase.from("pagos").select("importe, fecha").gte("fecha", desde).lt("fecha", hasta),
    supabase.from("gastos").select("importe, fecha").gte("fecha", `${anio}-01-01`).lt("fecha", `${anio + 1}-01-01`),
    supabase
      .from("citas")
      .select("clienta_id, inicio, precio, bono_id, servicios(nombre, precio)")
      .eq("estado", "realizada")
      .gte("inicio", desde)
      .lt("inicio", hasta),
    supabase.from("bonos").select("nombre, precio, fecha_compra").gte("fecha_compra", `${anio}-01-01`).lt("fecha_compra", `${anio + 1}-01-01`),
    supabase.from("citas").select("clienta_id, inicio").eq("estado", "realizada").order("inicio"),
  ]);

  const ingresos = Array(12).fill(0);
  const gastosMes = Array(12).fill(0);
  (pagos ?? []).forEach((p) => (ingresos[Number(diaISO(new Date(p.fecha)).slice(5, 7)) - 1] += Number(p.importe)));
  (gastos ?? []).forEach((g) => (gastosMes[Number(g.fecha.slice(5, 7)) - 1] += Number(g.importe)));
  const beneficio = ingresos.map((v, i) => v - gastosMes[i]);
  const tIngresos = ingresos.reduce((a, b) => a + b, 0);
  const tGastos = gastosMes.reduce((a, b) => a + b, 0);

  // Servicios más hechos
  const conteo = new Map<string, number>();
  let ventas = 0;
  let nVentas = 0;
  (citas ?? []).forEach((c) => {
    const s = c.servicios as unknown as { nombre: string; precio: number } | null;
    const k = s?.nombre ?? "Sin servicio";
    conteo.set(k, (conteo.get(k) ?? 0) + 1);
    if (!c.bono_id) {
      ventas += c.precio !== null ? Number(c.precio) : Number(s?.precio ?? 0);
      nVentas++;
    }
  });
  (bonos ?? []).forEach((b) => {
    ventas += Number(b.precio);
    nVentas++;
  });
  const top = [...conteo.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const ticket = nVentas ? ventas / nVentas : 0;

  // Clientas nuevas frente a las que repiten (según su primera cita realizada)
  const primera = new Map<string, string>();
  (primeras ?? []).forEach((c) => { if (!primera.has(c.clienta_id)) primera.set(c.clienta_id, c.inicio); });
  const delAnio = new Set((citas ?? []).map((c) => c.clienta_id));
  let nuevas = 0;
  delAnio.forEach((id) => { const p = primera.get(id); if (p && p >= desde) nuevas++; });
  const repiten = delAnio.size - nuevas;

  const mesActual = Number(hoy.slice(5, 7)) - 1;
  const esEsteAnio = anio === Number(hoy.slice(0, 4));

  return (
    <>
      <Encabezado etiqueta="Solo tú ves esta sección" titulo="Balances" />
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/balances?anio=${anio - 1}`} className="boton-secundario !px-4" aria-label="Año anterior">‹</Link>
        <p className="titulo min-w-24 text-center text-2xl">{anio}</p>
        <Link href={`/balances?anio=${anio + 1}`} className="boton-secundario !px-4" aria-label="Año siguiente">›</Link>
      </div>

      {esEsteAnio && (
        <>
          <h2 className="etiqueta mb-3 text-bronce">{nombreMes(hoy)}</h2>
          <div className="mb-8 grid gap-5 md:grid-cols-3">
            <Cifra titulo="Ingresos" valor={soles(ingresos[mesActual])} />
            <Cifra titulo="Gastos" valor={soles(gastosMes[mesActual])} />
            <Cifra titulo="Beneficio" valor={soles(beneficio[mesActual])} oscura />
          </div>
        </>
      )}

      <h2 className="etiqueta mb-3 text-bronce">Todo {anio}</h2>
      <div className="mb-6 grid gap-5 md:grid-cols-3">
        <Cifra titulo="Ingresos" valor={soles(tIngresos)} />
        <Cifra titulo="Gastos" valor={soles(tGastos)} />
        <Cifra titulo="Beneficio" valor={soles(tIngresos - tGastos)} oscura nota="Ingresos cobrados menos gastos anotados" />
      </div>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo mb-4 text-2xl">Beneficio de cada mes</h2>
        <GraficoBeneficio valores={beneficio} />
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-right text-sm">
            <thead className="text-taupe">
              <tr><th className="py-2 text-left font-normal">Mes</th><th className="font-normal">Ingresos</th><th className="font-normal">Gastos</th><th className="font-normal">Beneficio</th></tr>
            </thead>
            <tbody className="divide-y divide-beige">
              {MESES.map((m, i) => (
                <tr key={m}>
                  <td className="py-2 text-left">{m}</td>
                  <td>{soles(ingresos[i])}</td>
                  <td>{soles(gastosMes[i])}</td>
                  <td className={beneficio[i] < 0 ? "text-alerta" : ""}>{soles(beneficio[i])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-3">
        <section className="tarjeta p-6">
          <p className="etiqueta mb-3 text-bronce">Lo más hecho</p>
          {top.length === 0 ? <p className="text-taupe">Aún no hay citas realizadas.</p> : (
            <ol className="space-y-1">
              {top.map(([k, v]) => <li key={k} className="flex justify-between gap-3"><span>{k}</span><span className="text-taupe">{v}</span></li>)}
            </ol>
          )}
        </section>
        <Cifra titulo="Ticket medio" valor={soles(ticket)} nota="Lo que se vende de media por cita o bono" />
        <section className="tarjeta p-6">
          <p className="etiqueta mb-3 text-bronce">Clientas atendidas</p>
          <p className="text-lg"><span className="titulo text-3xl">{nuevas}</span> nuevas</p>
          <p className="text-lg"><span className="titulo text-3xl">{repiten}</span> que repiten</p>
        </section>
      </div>
    </>
  );
}
