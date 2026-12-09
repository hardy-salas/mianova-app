import "server-only";
import { crearClienteAdmin } from "@/lib/supabase/admin";

/** ¿Existe ya alguna cuenta? Si no, se muestra la configuración inicial. */
export async function hayUsuarias() {
  const admin = crearClienteAdmin();
  const { count, error } = await admin
    .from("perfiles")
    .select("id", { count: "exact", head: true });
  if (error) throw new Error(`No se pudo leer la base de datos: ${error.message}`);
  return (count ?? 0) > 0;
}
