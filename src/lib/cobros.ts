import "server-only";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO } from "@/lib/fechas";

export async function obtenerMetodos() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("metodos_pago").select("id, nombre, activo").order("orden").order("nombre");
  return (data ?? []) as { id: number; nombre: string; activo: boolean }[];
}

/** Lo que falta por cobrar de una cita o un bono concreto (la base de datos no da más detalle a la empleada). */
export async function pendienteCita(id: string) {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.rpc("pendiente_cita", { p_cita: id });
  return Number(data ?? 0);
}
export async function pendienteBono(id: string) {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.rpc("pendiente_bono", { p_bono: id });
  return Number(data ?? 0);
}

export type BonoClienta = {
  id: string;
  nombre: string;
  sesiones: number;
  precio: number;
  fecha_compra: string;
  caduca: string | null;
  servicio_id: string | null;
  realizadas: number;
  reservadas: number;
  restantes: number;
  caducado: boolean;
  activo: boolean;
  pendiente: number;
};

/** Bonos de una clienta con sesiones usadas, reservadas y las que quedan. */
export async function bonosDeClienta(clientaId: string): Promise<BonoClienta[]> {
  const supabase = await crearClienteServidor();
  const { data: bonos } = await supabase
    .from("bonos")
    .select("id, nombre, sesiones, precio, fecha_compra, caduca, servicio_id")
    .eq("clienta_id", clientaId)
    .order("fecha_compra", { ascending: false });
  if (!bonos?.length) return [];
  const { data: citas } = await supabase
    .from("citas")
    .select("bono_id, estado")
    .in("bono_id", bonos.map((b) => b.id))
    .in("estado", ["reservada", "confirmada", "realizada"]);
  const hoy = diaISO(new Date());
  return Promise.all(
    bonos.map(async (b) => {
      const usadas = (citas ?? []).filter((c) => c.bono_id === b.id);
      const realizadas = usadas.filter((c) => c.estado === "realizada").length;
      const reservadas = usadas.length - realizadas;
      const restantes = Math.max(b.sesiones - usadas.length, 0);
      const caducado = !!b.caduca && b.caduca < hoy;
      return {
        ...b,
        precio: Number(b.precio),
        realizadas,
        reservadas,
        restantes,
        caducado,
        activo: !caducado && restantes > 0,
        pendiente: await pendienteBono(b.id),
      };
    }),
  );
}
