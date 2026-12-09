import { redirect } from "next/navigation";
import { LogoCompleto, Simbolo } from "@/components/Logo";
import { obtenerPerfil } from "@/lib/auth";
import { FormularioEntrar } from "./FormularioEntrar";

export const metadata = { title: "Entrar · Mía Nova" };

const MENSAJES: Record<string, string> = {
  inactividad: "Cerramos tu sesión por seguridad después de un rato sin uso. Vuelve a entrar cuando quieras.",
  salir: "Has salido. ¡Hasta pronto!",
};

export default async function PaginaEntrar({
  searchParams,
}: PageProps<"/entrar">) {
  if (await obtenerPerfil()) redirect("/");
  const { motivo } = await searchParams;
  const mensaje = typeof motivo === "string" ? MENSAJES[motivo] : undefined;

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-6 py-12">
      {/* La curva iluminada de la pared de la cabina */}
      <div
        aria-hidden="true"
        className="absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[#faf7f2]"
        style={{ boxShadow: "0 0 80px 10px rgb(233 211 168 / 0.75)" }}
      />
      <Simbolo className="marca-agua -bottom-24 -left-24 h-[28rem] w-[28rem]" trazo={0.8} />

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-10">
        <LogoCompleto />
        {mensaje && (
          <p className="w-full rounded-2xl bg-beige/60 px-4 py-3 text-center text-sm text-cacao">
            {mensaje}
          </p>
        )}
        <FormularioEntrar />
      </div>
    </main>
  );
}
