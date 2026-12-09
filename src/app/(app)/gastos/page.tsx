import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO, isoADmy, nombreMes, sumarMeses } from "@/lib/fechas";
import { soles } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";
import { Vacio } from "@/components/ui";

export const metadata = { title: "Gastos · Mía Nova" };

type Gasto = {
  id: string;
  fecha: string;
  concepto: string;
  importe: number;
  metodo: string | null;
  comprobante: string | null;
  categorias_gasto: { nombre: string; tipo: "fijo" | "variable" } | null;
};

export default async function Gastos({ searchParams }: PageProps<"/gastos">) {
  await exigirAdmin();
  const sp = await searchParams;
  const mes = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : diaISO(new Date()).slice(0, 7);
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("gastos")
    .select("id, fecha, concepto, importe, metodo, comprobante, categorias_gasto(nombre, tipo)")
    .gte("fecha", `${mes}-01`)
    .lt("fecha", `${sumarMeses(mes, 1)}-01`)
    .order("fecha", { ascending: false });
  const gastos = (data ?? []) as unknown as Gasto[];
  const total = gastos.reduce((s, g) => s + Number(g.importe), 0);
  const fijos = gastos.filter((g) => g.categorias_gasto?.tipo === "fijo").reduce((s, g) => s + Number(g.importe), 0);
  const porCategoria = new Map<string, number>();
  gastos.forEach((g) => {
    const k = g.categorias_gasto?.nombre ?? "Sin categoría";
    porCategoria.set(k, (porCategoria.get(k) ?? 0) + Number(g.importe));
  });

  return (
    <>
      <Encabezado etiqueta="Solo tú ves esta sección" titulo="Gastos" />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href={`/gastos?mes=${sumarMeses(mes, -1)}`} className="boton-secundario !px-4" aria-label="Mes anterior">‹</Link>
        <p className="titulo min-w-48 text-center text-2xl">{nombreMes(`${mes}-01`)}</p>
        <Link href={`/gastos?mes=${sumarMeses(mes, 1)}`} className="boton-secundario !px-4" aria-label="Mes siguiente">›</Link>
        <Link href="/gastos/nuevo" className="boton-principal md:ml-auto">+ Añadir gasto</Link>
      </div>

      <div className="mb-6 grid gap-5 md:grid-cols-3">
        <section className="rounded-[1.5rem] bg-taupe p-6 text-marfil">
          <p className="etiqueta text-brillo">Total del mes</p>
          <p className="titulo mt-2 text-4xl">{soles(total)}</p>
        </section>
        <section className="tarjeta p-6">
          <p className="etiqueta text-bronce">Fijos</p>
          <p className="titulo mt-2 text-3xl">{soles(fijos)}</p>
        </section>
        <section className="tarjeta p-6">
          <p className="etiqueta text-bronce">Variables</p>
          <p className="titulo mt-2 text-3xl">{soles(total - fijos)}</p>
        </section>
      </div>

      {porCategoria.size > 0 && (
        <section className="tarjeta mb-6 p-6">
          <h2 className="etiqueta mb-3 text-bronce">Por categoría</h2>
          <ul className="space-y-1">
            {[...porCategoria.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => (
              <li key={k} className="flex justify-between"><span>{k}</span><span>{soles(v)}</span></li>
            ))}
          </ul>
        </section>
      )}

      {gastos.length === 0 ? (
        <Vacio>No hay gastos anotados en {nombreMes(`${mes}-01`).toLowerCase()}.</Vacio>
      ) : (
        <ul className="tarjeta divide-y divide-beige px-6">
          {gastos.map((g) => (
            <li key={g.id}>
              <Link href={`/gastos/${g.id}`} className="flex items-center justify-between gap-3 py-4">
                <span>
                  {g.concepto}
                  <span className="block text-sm text-taupe">
                    {isoADmy(g.fecha)} · {g.categorias_gasto?.nombre ?? "Sin categoría"}
                    {g.metodo ? ` · ${g.metodo}` : ""}{g.comprobante ? " · 📎 comprobante" : ""}
                  </span>
                </span>
                <span className="titulo whitespace-nowrap text-xl">{soles(g.importe)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
