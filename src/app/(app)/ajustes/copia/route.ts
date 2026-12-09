import { NextResponse } from "next/server";
import { obtenerPerfil } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO } from "@/lib/fechas";

const TABLAS = [
  "perfiles",
  "ajustes",
  "servicios",
  "servicios_costes",
  "bonos_tipos",
  "clientas",
  "citas",
  "sesiones",
  "documentos",
  "bonos",
  "pagos",
  "presupuestos",
  "presupuestos_lineas",
  "metodos_pago",
  "categorias_gasto",
  "gastos",
  "productos",
  "productos_costes",
  "cartuchos",
  "seguimientos",
  "horario",
  "dias_bloqueados",
];

/** Copia de seguridad de todos los datos en un archivo JSON. Solo Hardy. */
export async function GET() {
  const perfil = await obtenerPerfil();
  if (!perfil || perfil.rol !== "admin") return new NextResponse("Solo la administradora puede descargar la copia.", { status: 403 });
  const supabase = await crearClienteServidor();
  const datos: Record<string, unknown> = {};
  for (const t of TABLAS) {
    const filas: unknown[] = [];
    for (let desde = 0; ; desde += 1000) {
      const { data, error } = await supabase.from(t).select(t === "ajustes" ? "id, minutos_inactividad, minutos_limpieza, meses_inactiva, actualizado_en" : "*").range(desde, desde + 999);
      if (error) return new NextResponse(`No se pudo leer ${t}: ${error.message}`, { status: 500 });
      filas.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    datos[t] = filas;
  }
  const { data: calc } = await supabase.rpc("leer_calculadora");
  datos.calculadora = calc;
  const cuerpo = JSON.stringify({ app: "Mía Nova", creada: new Date().toISOString(), datos }, null, 2);
  return new NextResponse(cuerpo, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="mianova-copia-${diaISO(new Date())}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
