import { redirect } from "next/navigation";
import { LogoCompleto } from "@/components/Logo";
import { connection } from "next/server";
import { hayUsuarias } from "@/lib/configuracion";
import { FormularioConfiguracion } from "./Formulario";

export const metadata = { title: "Bienvenida · Mía Nova" };

/** Pantalla que solo aparece una vez: crear la cuenta de Hardy. */
export default async function ConfiguracionInicial() {
  await connection();
  if (await hayUsuarias()) redirect("/entrar");
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12">
      <div className="flex w-full max-w-sm flex-col items-center gap-8">
        <LogoCompleto />
        <div className="text-center">
          <h1 className="titulo text-3xl">Bienvenida, Hardy</h1>
          <p className="mt-2 text-taupe">
            Vamos a crear tu cuenta de administradora. Esta pantalla solo aparece esta vez.
          </p>
        </div>
        <FormularioConfiguracion />
      </div>
    </main>
  );
}
