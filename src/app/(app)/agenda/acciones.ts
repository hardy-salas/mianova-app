"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { calcularTiempos, comprobarHorario, obtenerMinutosLimpieza } from "@/lib/agenda";
import type { EstadoCita } from "@/lib/formato";

export type Resultado = { ok?: string; error?: string };

const SOLAPE = "Ese hueco ya está ocupado por otra cita (recuerda que hay una sola cabina y un tiempo de limpieza entre citas).";

async function datosCita(f: FormData) {
  const supabase = await crearClienteServidor();
  const clienta_id = String(f.get("clienta_id") ?? "");
  const servicio_id = String(f.get("servicio_id") ?? "") || null;
  const dia = String(f.get("fecha") ?? "");
  const hora = String(f.get("hora") ?? "");
  let duracion = Number(f.get("duracion_min") ?? 0);
  if (servicio_id && !duracion) {
    const { data } = await supabase.from("servicios").select("duracion_min").eq("id", servicio_id).maybeSingle();
    duracion = data?.duracion_min ?? 60;
  }
  if (!duracion) duracion = 60;
  return { supabase, clienta_id, servicio_id, dia, hora, duracion, notas: String(f.get("notas") ?? "").trim() || null };
}

export async function crearCita(_p: Resultado, f: FormData): Promise<Resultado> {
  const yo = await exigirSesion();
  const d = await datosCita(f);
  if (!d.clienta_id) return { error: "Elige la clienta." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.dia) || !/^\d{2}:\d{2}$/.test(d.hora)) return { error: "Elige el día y la hora." };
  const fuera = await comprobarHorario(d.dia, d.hora, d.duracion);
  if (fuera && f.get("forzar") !== "on") return { error: `${fuera} Si aun así quieres reservarla, marca «Reservar fuera de horario».` };
  const tiempos = calcularTiempos(d.dia, d.hora, d.duracion, await obtenerMinutosLimpieza());
  const { data, error } = await d.supabase
    .from("citas")
    .insert({ clienta_id: d.clienta_id, servicio_id: d.servicio_id, notas: d.notas, ...tiempos, creado_por: yo.id })
    .select("id")
    .single();
  if (error) return { error: error.code === "23P01" ? SOLAPE : error.message };
  revalidatePath("/agenda");
  revalidatePath("/");
  redirect(`/agenda/${data.id}`);
}

export async function moverCita(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirSesion();
  const id = String(f.get("id") ?? "");
  const d = await datosCita(f);
  const fuera = await comprobarHorario(d.dia, d.hora, d.duracion);
  if (fuera && f.get("forzar") !== "on") return { error: `${fuera} Si aun así quieres moverla, marca «Fuera de horario».` };
  const tiempos = calcularTiempos(d.dia, d.hora, d.duracion, await obtenerMinutosLimpieza());
  const { error } = await d.supabase
    .from("citas")
    .update({ servicio_id: d.servicio_id, notas: d.notas, ...tiempos })
    .eq("id", id);
  if (error) return { error: error.code === "23P01" ? SOLAPE : error.message };
  revalidatePath("/agenda");
  revalidatePath("/");
  return { ok: "Cita actualizada." };
}

export async function cambiarEstadoCita(id: string, estado: EstadoCita): Promise<Resultado> {
  await exigirSesion();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("citas").update({ estado }).eq("id", id);
  if (error) return { error: error.code === "23P01" ? SOLAPE : error.message };
  revalidatePath("/agenda");
  revalidatePath(`/agenda/${id}`);
  revalidatePath("/");
  return { ok: "Estado actualizado." };
}
