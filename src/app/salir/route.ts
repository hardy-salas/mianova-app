import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@/lib/supabase/server";

/** Cierra la sesión. Se llama desde el botón "Salir" y desde el cierre automático. */
export async function POST(request: NextRequest) {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  const motivo = request.nextUrl.searchParams.get("motivo") === "inactividad" ? "inactividad" : "salir";
  return NextResponse.redirect(new URL(`/entrar?motivo=${motivo}`, request.url), { status: 303 });
}
