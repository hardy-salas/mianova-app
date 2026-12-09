"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin, exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { sumarDias, diaISO } from "@/lib/fechas";

export type Resultado = { ok?: string; error?: string };

function refrescar(clientaId?: string, citaId?: string) {
  revalidatePath("/");
  revalidatePath("/cobros");
  if (clientaId) revalidatePath(`/clientas/${clientaId}`);
  if (citaId) revalidatePath(`/agenda/${citaId}`);
}

/** Registrar un cobro (lo pueden hacer Hardy y la empleada). */
export async function registrarPago(_p: Resultado, f: FormData): Promise<Resultado> {
  const yo = await exigirSesion();
  const clienta_id = String(f.get("clienta_id") ?? "");
  const cita_id = String(f.get("cita_id") ?? "") || null;
  const bono_id = String(f.get("bono_id") ?? "") || null;
  const importe = Number(String(f.get("importe") ?? "").replace(",", "."));
  const metodo = String(f.get("metodo") ?? "");
  const recibo = String(f.get("recibo") ?? "").trim() || null;
  const adelanto = f.get("adelanto") === "on";
  if (!clienta_id || (!cita_id && !bono_id)) return { error: "Falta saber qué se está cobrando." };
  if (!(importe > 0)) return { error: "Escribe el importe cobrado." };
  if (!metodo) return { error: "Elige el método de pago." };
  const supabase = await crearClienteServidor();
  // Sin .select(): la empleada puede registrar el cobro pero no leerlo después
  const { error } = await supabase
    .from("pagos")
    .insert({ clienta_id, cita_id, bono_id, importe, metodo, recibo, adelanto, creado_por: yo.id });
  if (error) return { error: `No se pudo guardar el cobro: ${error.message}` };
  refrescar(clienta_id, cita_id ?? undefined);
  return { ok: `Cobro de S/ ${importe.toFixed(2)} registrado. ¡Gracias!` };
}

/** Vender un bono a una clienta (Hardy y la empleada). */
export async function venderBono(_p: Resultado, f: FormData): Promise<Resultado> {
  const yo = await exigirSesion();
  const clienta_id = String(f.get("clienta_id") ?? "");
  const tipo_id = String(f.get("tipo_id") ?? "");
  const supabase = await crearClienteServidor();
  const { data: t } = await supabase.from("bonos_tipos").select("*").eq("id", tipo_id).maybeSingle();
  if (!t) return { error: "Elige un bono del catálogo." };
  const hoy = diaISO(new Date());
  const { error } = await supabase.from("bonos").insert({
    clienta_id,
    tipo_id: t.id,
    servicio_id: t.servicio_id,
    nombre: t.nombre,
    sesiones: t.sesiones,
    precio: t.precio,
    fecha_compra: hoy,
    caduca: t.validez_dias ? sumarDias(hoy, t.validez_dias) : null,
    creado_por: yo.id,
  });
  if (error) return { error: error.message };
  refrescar(clienta_id);
  return { ok: `Bono «${t.nombre}» añadido. Ahora puedes registrar su cobro.` };
}

/** Usar (o dejar de usar) un bono en una cita. */
export async function asignarBono(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirSesion();
  const cita_id = String(f.get("cita_id") ?? "");
  const bono_id = String(f.get("bono_id") ?? "") || null;
  const supabase = await crearClienteServidor();
  const { data: cita, error } = await supabase.from("citas").update({ bono_id }).eq("id", cita_id).select("clienta_id").single();
  if (error) return { error: error.message };
  refrescar(cita.clienta_id, cita_id);
  return { ok: bono_id ? "Esta cita se descuenta del bono." : "La cita ya no usa bono." };
}

/** Cambiar el precio de una cita (descuento). Solo Hardy. */
export async function cambiarPrecioCita(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirAdmin();
  const cita_id = String(f.get("cita_id") ?? "");
  const texto = String(f.get("precio") ?? "").trim();
  const precio = texto === "" ? null : Number(texto.replace(",", "."));
  if (precio !== null && !(precio >= 0)) return { error: "Precio no válido." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("citas").update({ precio }).eq("id", cita_id);
  if (error) return { error: error.message };
  refrescar(undefined, cita_id);
  return { ok: "Precio actualizado." };
}

/** Borrar un cobro mal anotado. Solo Hardy. */
export async function borrarPago(id: string): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("pagos").delete().eq("id", id);
  if (error) return { error: error.message };
  refrescar();
  return { ok: "Cobro borrado." };
}
