"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin, exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Resultado = { ok?: string; error?: string };

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;

export async function guardarClienta(_p: Resultado, f: FormData): Promise<Resultado> {
  const yo = await exigirSesion();
  const id = txt(f, "id");
  const nombre = txt(f, "nombre");
  if (!nombre) return { error: "Escribe el nombre de la clienta." };
  const telefono = txt(f, "telefono");
  if (telefono && telefono.replace(/\D/g, "").length < 9)
    return { error: "El teléfono parece incompleto (9 cifras en Perú)." };
  const email = txt(f, "email");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: "El correo no parece válido." };

  const datos = {
    nombre,
    dni: txt(f, "dni"),
    telefono,
    email,
    fecha_nacimiento: txt(f, "fecha_nacimiento"),
    como_nos_conocio: txt(f, "como_nos_conocio"),
    notas: txt(f, "notas"),
    tipo_piel: txt(f, "tipo_piel"),
    zonas: txt(f, "zonas"),
    objetivos: txt(f, "objetivos"),
    alergias: txt(f, "alergias"),
    contraindicaciones: f.getAll("contraindicaciones").map(String),
    contraindicaciones_detalle: txt(f, "contraindicaciones_detalle"),
    autoriza_datos: f.get("autoriza_datos") === "on",
    autoriza_fotos_redes: f.get("autoriza_fotos_redes") === "on",
  };

  const supabase = await crearClienteServidor();
  let clientaId = id;
  if (id) {
    const { error } = await supabase.from("clientas").update(datos).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase
      .from("clientas")
      .insert({ ...datos, creado_por: yo.id })
      .select("id")
      .single();
    if (error) return { error: error.message };
    clientaId = data.id;
  }
  revalidatePath("/clientas");
  redirect(`/clientas/${clientaId}`);
}

export async function borrarClienta(id: string): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { data: docs } = await supabase.from("documentos").select("ruta").eq("clienta_id", id);
  if (docs?.length) await supabase.storage.from("clientas").remove(docs.map((d) => d.ruta));
  const { error } = await supabase.from("clientas").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/clientas");
  redirect("/clientas");
}

export async function guardarSesion(_p: Resultado, f: FormData): Promise<Resultado> {
  const yo = await exigirSesion();
  const clienta_id = txt(f, "clienta_id");
  if (!clienta_id) return { error: "Falta la clienta." };
  const disparosTxt = txt(f, "disparos");
  const disparos = disparosTxt ? Number(disparosTxt) : null;
  if (disparos !== null && (!Number.isInteger(disparos) || disparos < 0))
    return { error: "El número de disparos debe ser un número entero." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("sesiones").insert({
    clienta_id,
    cita_id: txt(f, "cita_id"),
    servicio_id: txt(f, "servicio_id"),
    fecha: txt(f, "fecha") ?? undefined,
    zona: txt(f, "zona"),
    profundidad: txt(f, "profundidad"),
    disparos,
    cartucho_id: txt(f, "cartucho_id"),
    parametros: txt(f, "parametros"),
    observaciones: txt(f, "observaciones"),
    creado_por: yo.id,
  });
  if (error) return { error: error.message };
  revalidatePath(`/clientas/${clienta_id}`);
  revalidatePath("/inventario");
  return { ok: "Sesión guardada en el historial." };
}

export async function registrarDocumento(d: {
  clienta_id: string;
  tipo: "consentimiento" | "antes" | "despues" | "otro";
  ruta: string;
  nombre: string;
  sesion_id?: string | null;
}): Promise<Resultado> {
  const yo = await exigirSesion();
  if (!d.ruta.startsWith(`${d.clienta_id}/`)) return { error: "Ruta no válida." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("documentos").insert({ ...d, creado_por: yo.id });
  if (error) return { error: error.message };
  revalidatePath(`/clientas/${d.clienta_id}`);
  return { ok: "Archivo guardado." };
}
