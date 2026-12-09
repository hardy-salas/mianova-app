import { exigirAdmin } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO, sumarMeses } from "@/lib/fechas";
import { Encabezado } from "@/components/Encabezado";
import { Calculadora } from "./Calculadora";
import type { Valores } from "./acciones";

export const metadata = { title: "Calculadora de precios · Mía Nova" };

export default async function PaginaCalculadora() {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const mes = diaISO(new Date()).slice(0, 7);
  const desde = `${sumarMeses(mes, -3)}-01`;
  const [{ data: guardado }, { data: fijos }, { data: costes }, { data: servicios }] = await Promise.all([
    supabase.rpc("leer_calculadora"),
    supabase.from("gastos").select("importe, fecha, categorias_gasto!inner(tipo)").eq("categorias_gasto.tipo", "fijo").gte("fecha", desde).lt("fecha", `${mes}-01`),
    supabase.from("servicios_costes").select("coste_productos"),
    supabase.from("servicios").select("precio").eq("activo", true),
  ]);

  // Media mensual de los gastos fijos de los últimos 3 meses completos (o del mes en curso si aún no hay)
  let fijosDeGastos = 0;
  if (fijos?.length) {
    const meses = new Set(fijos.map((g) => g.fecha.slice(0, 7))).size || 1;
    fijosDeGastos = fijos.reduce((s, g) => s + Number(g.importe), 0) / meses;
  } else {
    const { data: actual } = await supabase.from("gastos").select("importe, categorias_gasto!inner(tipo)").eq("categorias_gasto.tipo", "fijo").gte("fecha", `${mes}-01`);
    fijosDeGastos = (actual ?? []).reduce((s, g) => s + Number(g.importe), 0);
  }
  const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const costeMedio = media((costes ?? []).map((c) => Number(c.coste_productos)).filter((n) => n > 0));
  const precioMedio = media((servicios ?? []).map((x) => Number(x.precio)).filter((n) => n > 0));

  const g = (guardado ?? {}) as Partial<Valores>;
  const inicial: Valores = {
    inversion: g.inversion ?? 23000,
    meses: g.meses ?? 36,
    fijos: g.fijos ?? Math.round(fijosDeGastos * 100) / 100,
    coste: g.coste ?? Math.round(costeMedio * 100) / 100,
    sesiones: g.sesiones ?? 40,
    margen: g.margen ?? 30,
    precio: g.precio ?? (Math.round(precioMedio) || 750),
  };

  return (
    <>
      <Encabezado
        etiqueta="Solo tú ves esta sección"
        titulo="Calculadora de precio"
        texto="Cambia cualquier número y el resultado se actualiza al momento."
      />
      <Calculadora inicial={inicial} fijosDeGastos={Math.round(fijosDeGastos * 100) / 100} />
    </>
  );
}
