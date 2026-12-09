import "server-only";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaSemana, fechaLarga, horaAMinutos, horaCorta, limaADate } from "@/lib/fechas";

export type DiaHorario = {
  dia_semana: number;
  abierto: boolean;
  abre: string;
  cierra: string;
  descanso_inicio: string | null;
  descanso_fin: string | null;
};

export async function obtenerHorario() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("horario").select("*").order("dia_semana");
  const lista = ((data ?? []) as DiaHorario[]).map((h) => ({
    ...h,
    abre: h.abre.slice(0, 5),
    cierra: h.cierra.slice(0, 5),
    descanso_inicio: h.descanso_inicio?.slice(0, 5) ?? null,
    descanso_fin: h.descanso_fin?.slice(0, 5) ?? null,
  }));
  return new Map(lista.map((h) => [h.dia_semana, h]));
}

export async function obtenerBloqueados(desde: string, hasta: string) {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("dias_bloqueados").select("fecha, motivo").gte("fecha", desde).lte("fecha", hasta);
  return new Map((data ?? []).map((d) => [d.fecha as string, (d.motivo as string | null) ?? "Cerrado"]));
}

export async function obtenerMinutosLimpieza() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("ajustes").select("minutos_limpieza").eq("id", 1).maybeSingle();
  return data?.minutos_limpieza ?? 15;
}

/** Comprueba que la cita cae dentro del horario de atención. Devuelve un mensaje si no. */
export async function comprobarHorario(dia: string, hora: string, duracion: number) {
  const horario = await obtenerHorario();
  const h = horario.get(diaSemana(dia));
  const bloqueados = await obtenerBloqueados(dia, dia);
  if (bloqueados.has(dia)) return `Ese día está bloqueado (${bloqueados.get(dia)}).`;
  if (!h || !h.abierto) return "Ese día Mía Nova está cerrado según el horario.";
  const ini = horaAMinutos(hora);
  const fin = ini + duracion;
  if (ini < horaAMinutos(h.abre) || fin > horaAMinutos(h.cierra))
    return `Fuera del horario de atención (${h.abre} a ${h.cierra}).`;
  if (h.descanso_inicio && h.descanso_fin) {
    const di = horaAMinutos(h.descanso_inicio);
    const df = horaAMinutos(h.descanso_fin);
    if (ini < df && fin > di) return `Se cruza con el descanso (${h.descanso_inicio} a ${h.descanso_fin}).`;
  }
  return null;
}

export function calcularTiempos(dia: string, hora: string, duracion: number, limpieza: number) {
  const inicio = limaADate(dia, hora);
  const fin = new Date(inicio.getTime() + duracion * 60000);
  const ocupado = new Date(fin.getTime() + limpieza * 60000);
  return { inicio: inicio.toISOString(), fin: fin.toISOString(), ocupado_hasta: ocupado.toISOString() };
}

export function mensajeRecordatorio(nombre: string, inicio: Date, servicio?: string | null) {
  const primer = nombre.split(" ")[0];
  return (
    `Hola ${primer} ✨ Te recordamos tu cita en Mía Nova el ${fechaLarga(inicio).toLowerCase()} a las ${horaCorta(inicio)}` +
    `${servicio ? ` para tu ${servicio}` : ""}. Si necesitas cambiarla, escríbenos por aquí. ¡Te esperamos! 🤍\n\nMás libre. Más natural. Más tú.`
  );
}
