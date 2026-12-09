import "server-only";
import { crearClienteServidor } from "@/lib/supabase/server";

export type TipoSeguimiento = "dia7" | "dia30" | "hifu" | "inactiva";
export type Pendiente = {
  clave: string;
  tipo: TipoSeguimiento;
  clienta_id: string;
  cita_id: string | null;
  nombre: string;
  telefono: string | null;
  servicio: string | null;
  dias: number;
  mensaje: string;
};

const DIA = 86400000;

function mensaje(tipo: TipoSeguimiento, nombre: string, servicio: string | null) {
  const n = nombre.split(" ")[0];
  const s = servicio ? `tu ${servicio}` : "tu tratamiento";
  switch (tipo) {
    case "dia7":
      return `Hola ${n} 🤍 Ha pasado una semana desde ${s} en Mía Nova. ¿Cómo te has sentido? ¿Qué tal va tu piel? Cualquier duda, aquí estamos para ti.`;
    case "dia30":
      return `Hola ${n} ✨ Ya ha pasado un mes desde ${s}. ¿Cómo ves los resultados? Nos encantaría saber de ti y seguir acompañándote.\n\nMás libre. Más natural. Más tú.`;
    case "hifu":
      return `Hola ${n} ✨ Han pasado unos meses desde tu HIFU y es un buen momento para repetirlo y mantener esos resultados tan naturales. ¿Te reservamos un momento para ti?`;
    case "inactiva":
      return `Hola ${n} 🤍 ¡Te echamos de menos en Mía Nova! Cuando quieras, te reservamos un momento para ti y para tu piel.\n\nMás libre. Más natural. Más tú.`;
  }
}

export const TITULOS: Record<TipoSeguimiento, { titulo: string; texto: string }> = {
  dia7: { titulo: "Seguimiento a los 7 días", texto: "Preguntar cómo se siente tras el tratamiento." },
  dia30: { titulo: "Seguimiento a los 30 días", texto: "Ver resultados e invitar a seguir." },
  hifu: { titulo: "Toca repetir HIFU", texto: "Su último HIFU fue hace 6 meses o más." },
  inactiva: { titulo: "Hace tiempo que no vienen", texto: "Clientas sin citas recientes ni próximas." },
};

export async function seguimientosPendientes(): Promise<Pendiente[]> {
  const supabase = await crearClienteServidor();
  const ahora = Date.now();
  const [{ data: realizadas }, { data: futuras }, { data: hechos }, { data: aj }] = await Promise.all([
    supabase
      .from("citas")
      .select("id, inicio, clienta_id, clientas(nombre, telefono), servicios(nombre)")
      .eq("estado", "realizada")
      .order("inicio", { ascending: false }),
    supabase.from("citas").select("clienta_id").in("estado", ["reservada", "confirmada"]).gte("inicio", new Date().toISOString()),
    supabase.from("seguimientos").select("clienta_id, cita_id, tipo, creado_en"),
    supabase.from("ajustes").select("meses_inactiva").eq("id", 1).maybeSingle(),
  ]);
  const mesesInactiva = aj?.meses_inactiva ?? 4;
  const conCita = new Set((futuras ?? []).map((c) => c.clienta_id));
  const hechoCita = new Set((hechos ?? []).filter((h) => h.cita_id).map((h) => `${h.cita_id}:${h.tipo}`));
  const hechoReciente = new Set(
    (hechos ?? []).filter((h) => !h.cita_id && ahora - new Date(h.creado_en).getTime() < 60 * DIA).map((h) => `${h.clienta_id}:${h.tipo}`),
  );

  type C = { id: string; inicio: string; clienta_id: string; clientas: { nombre: string; telefono: string | null } | null; servicios: { nombre: string } | null };
  const citas = (realizadas ?? []) as unknown as C[];
  const lista: Pendiente[] = [];
  const add = (tipo: TipoSeguimiento, c: C, dias: number, porCita: boolean) =>
    lista.push({
      clave: `${tipo}:${porCita ? c.id : c.clienta_id}`,
      tipo,
      clienta_id: c.clienta_id,
      cita_id: porCita ? c.id : null,
      nombre: c.clientas?.nombre ?? "",
      telefono: c.clientas?.telefono ?? null,
      servicio: c.servicios?.nombre ?? null,
      dias,
      mensaje: mensaje(tipo, c.clientas?.nombre ?? "", c.servicios?.nombre ?? null),
    });

  for (const c of citas) {
    const dias = Math.floor((ahora - new Date(c.inicio).getTime()) / DIA);
    if (dias >= 7 && dias < 30 && !hechoCita.has(`${c.id}:dia7`)) add("dia7", c, dias, true);
    if (dias >= 30 && dias < 60 && !hechoCita.has(`${c.id}:dia30`)) add("dia30", c, dias, true);
  }

  // Última cita realizada (y último HIFU) de cada clienta
  const ultima = new Map<string, C>();
  const ultimoHifu = new Map<string, C>();
  for (const c of citas) {
    if (!ultima.has(c.clienta_id)) ultima.set(c.clienta_id, c);
    if (/hifu/i.test(c.servicios?.nombre ?? "") && !ultimoHifu.has(c.clienta_id)) ultimoHifu.set(c.clienta_id, c);
  }
  const enHifu = new Set<string>();
  for (const [id, c] of ultimoHifu) {
    const dias = Math.floor((ahora - new Date(c.inicio).getTime()) / DIA);
    if (dias >= 182 && !conCita.has(id) && !hechoReciente.has(`${id}:hifu`)) {
      add("hifu", c, dias, false);
      enHifu.add(id);
    }
  }
  for (const [id, c] of ultima) {
    const dias = Math.floor((ahora - new Date(c.inicio).getTime()) / DIA);
    if (dias >= mesesInactiva * 30 && !conCita.has(id) && !enHifu.has(id) && !hechoReciente.has(`${id}:inactiva`))
      add("inactiva", c, dias, false);
  }
  return lista;
}
