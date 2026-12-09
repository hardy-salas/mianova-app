import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Cliente con la clave secreta. Se salta las reglas RLS, así que SOLO se usa
 * en el servidor y después de comprobar que quien lo pide es administradora.
 */
export function crearClienteAdmin() {
  const secreta = process.env.SUPABASE_SECRET_KEY;
  if (!secreta) {
    throw new Error("Falta la variable SUPABASE_SECRET_KEY en Vercel.");
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secreta, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
