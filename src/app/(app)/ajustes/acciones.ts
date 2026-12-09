"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/server";
import { normalizarUsuario, usuarioACorreo, usuarioValido } from "@/lib/usuario";

export type Resultado = { ok?: string; error?: string };

export async function crearEmpleada(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirAdmin();
  const nombre = String(formData.get("nombre") ?? "").trim();
  const usuario = normalizarUsuario(String(formData.get("usuario") ?? ""));
  const contrasena = String(formData.get("contrasena") ?? "");

  if (!nombre) return { error: "Escribe su nombre." };
  if (!usuarioValido(usuario))
    return { error: "El usuario debe tener de 3 a 30 letras o números, sin espacios." };
  if (contrasena.length < 8) return { error: "La contraseña necesita al menos 8 caracteres." };

  const admin = crearClienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: usuarioACorreo(usuario),
    password: contrasena,
    email_confirm: true,
    user_metadata: { nombre },
  });
  if (error || !data.user) {
    const existe = error?.code === "email_exists" || /already/i.test(error?.message ?? "");
    return { error: existe ? "Ese usuario ya existe. Prueba con otro." : `No se pudo crear: ${error?.message}` };
  }
  const { error: e2 } = await admin
    .from("perfiles")
    .insert({ id: data.user.id, usuario, nombre, rol: "empleada" });
  if (e2) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: `No se pudo guardar: ${e2.message}` };
  }
  revalidatePath("/ajustes");
  return { ok: `Listo. ${nombre} ya puede entrar con el usuario «${usuario}».` };
}

export async function cambiarEstado(id: string, activa: boolean): Promise<Resultado> {
  const yo = await exigirAdmin();
  if (id === yo.id) return { error: "No puedes desactivar tu propia cuenta." };
  const admin = crearClienteAdmin();
  const { error } = await admin.from("perfiles").update({ activa }).eq("id", id);
  if (error) return { error: error.message };
  // Bloquea (o desbloquea) también la cuenta en Supabase, y cierra sus sesiones
  await admin.auth.admin.updateUserById(id, { ban_duration: activa ? "none" : "876000h" });
  revalidatePath("/ajustes");
  return { ok: activa ? "Cuenta activada." : "Cuenta desactivada. Ya no puede entrar." };
}

export async function cambiarContrasena(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirAdmin();
  const id = String(formData.get("id") ?? "");
  const contrasena = String(formData.get("contrasena") ?? "");
  if (contrasena.length < 8) return { error: "La contraseña necesita al menos 8 caracteres." };
  const admin = crearClienteAdmin();
  const { error } = await admin.auth.admin.updateUserById(id, { password: contrasena });
  if (error) return { error: error.message };
  return { ok: "Contraseña cambiada." };
}

export async function guardarInactividad(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirAdmin();
  const minutos = Number(formData.get("minutos"));
  if (!Number.isInteger(minutos) || minutos < 1 || minutos > 240)
    return { error: "Elige un número de minutos entre 1 y 240." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase
    .from("ajustes")
    .update({ minutos_inactividad: minutos, actualizado_en: new Date().toISOString() })
    .eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: `Guardado. La sesión se cerrará tras ${minutos} minutos sin uso.` };
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function guardarHorario(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirAdmin();
  const filas = [];
  for (let d = 0; d < 7; d++) {
    const abierto = formData.get(`abierto_${d}`) === "on";
    const abre = String(formData.get(`abre_${d}`) ?? "09:00");
    const cierra = String(formData.get(`cierra_${d}`) ?? "19:00");
    const di = String(formData.get(`di_${d}`) ?? "");
    const df = String(formData.get(`df_${d}`) ?? "");
    if (!HORA.test(abre) || !HORA.test(cierra)) return { error: "Revisa las horas: deben ser como 09:00." };
    if (abierto && abre >= cierra) return { error: "La hora de cierre debe ser después de la de apertura." };
    const conDescanso = HORA.test(di) && HORA.test(df);
    if (conDescanso && di >= df) return { error: "El fin del descanso debe ser después del inicio." };
    filas.push({
      dia_semana: d,
      abierto,
      abre,
      cierra,
      descanso_inicio: conDescanso ? di : null,
      descanso_fin: conDescanso ? df : null,
    });
  }
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("horario").upsert(filas);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: "Horario guardado." };
}

export async function guardarLimpieza(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirAdmin();
  const minutos = Number(formData.get("minutos"));
  if (!Number.isInteger(minutos) || minutos < 0 || minutos > 120)
    return { error: "Elige un número de minutos entre 0 y 120." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("ajustes").update({ minutos_limpieza: minutos }).eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: `Guardado. Entre cita y cita se dejarán ${minutos} minutos.` };
}

export async function bloquearDia(_p: Resultado, formData: FormData): Promise<Resultado> {
  await exigirAdmin();
  const fecha = String(formData.get("fecha") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim() || null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { error: "Elige un día." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("dias_bloqueados").upsert({ fecha, motivo });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: "Día bloqueado." };
}

export async function desbloquearDia(fecha: string): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("dias_bloqueados").delete().eq("fecha", fecha);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: "Día desbloqueado." };
}

export async function anadirMetodo(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirAdmin();
  const nombre = String(f.get("nombre") ?? "").trim();
  if (!nombre) return { error: "Escribe el nombre." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("metodos_pago").insert({ nombre, orden: 99 });
  if (error) return { error: error.code === "23505" ? "Ese método ya existe." : error.message };
  revalidatePath("/ajustes");
  return { ok: "Método añadido." };
}

export async function alternarMetodo(id: number, activo: boolean): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("metodos_pago").update({ activo }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/ajustes");
  return { ok: "Guardado." };
}

export async function anadirCategoria(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirAdmin();
  const nombre = String(f.get("nombre") ?? "").trim();
  const tipo = String(f.get("tipo") ?? "");
  if (!nombre) return { error: "Escribe el nombre." };
  if (!["fijo", "variable"].includes(tipo)) return { error: "Elige si es fijo o variable." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("categorias_gasto").insert({ nombre, tipo });
  if (error) return { error: error.code === "23505" ? "Esa categoría ya existe." : error.message };
  revalidatePath("/ajustes");
  return { ok: "Categoría añadida." };
}

export async function alternarCategoria(id: number, activo: boolean): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("categorias_gasto").update({ activo }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/ajustes");
  return { ok: "Guardado." };
}

export async function guardarMesesInactiva(_p: Resultado, f: FormData): Promise<Resultado> {
  await exigirAdmin();
  const meses = Number(f.get("meses"));
  if (!Number.isInteger(meses) || meses < 1 || meses > 24) return { error: "Elige entre 1 y 24 meses." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("ajustes").update({ meses_inactiva: meses }).eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: `Guardado. Avisaremos de las clientas que lleven ${meses} meses sin venir.` };
}
