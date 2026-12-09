import "server-only";
import { crearClienteAdmin } from "@/lib/supabase/admin";

/** ¿Existe ya alguna cuenta? Si no, se muestra la configuración inicial. */
export async function hayUsuarias() {
  const admin = crearClienteAdmin();
  const { data, error } = await admin.from("perfiles").select("id").limit(1);
  if (error) {
    const pista =
      error.code === "42501" || /permission|api key|jwt/i.test(error.message)
        ? " Revisa que SUPABASE_SECRET_KEY en Vercel sea la Secret key (sb_secret_...)."
        : "";
    throw new Error(
      `No se pudo leer la base de datos [${error.code ?? "?"}]: ${error.message}.${pista}`,
    );
  }
  return (data ?? []).length > 0;
}
