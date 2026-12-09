import { exigirSesion, obtenerMinutosInactividad } from "@/lib/auth";
import Link from "next/link";
import { Simbolo } from "@/components/Logo";
import { BotonSalir } from "@/components/BotonSalir";
import { CierreAutomatico } from "@/components/CierreAutomatico";
import { MenuInferior, MenuLateral } from "@/components/Navegacion";

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const perfil = await exigirSesion();
  const minutos = await obtenerMinutosInactividad();
  const esAdmin = perfil.rol === "admin";

  return (
    <div className="min-h-dvh md:flex">
      {/* Menú lateral en tablet: marrón taupe, como la tarjeta de visita oscura */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-taupe px-4 py-8 md:flex">
        <div className="mb-10 flex flex-col items-center text-marfil">
          <Simbolo className="h-14 w-14 text-brillo" />
          <p className="titulo mt-2 text-2xl tracking-[0.25em]">MÍA NOVA</p>
          <p className="etiqueta mt-1 !text-[0.6rem] text-brillo/80">Estética avanzada</p>
        </div>
        <MenuLateral esAdmin={esAdmin} />
        <p className="titulo mt-auto text-center italic text-marfil/70">
          Más libre. Más natural. Más tú.
        </p>
      </aside>

      <div className="relative flex min-h-dvh flex-1 flex-col">
        <Simbolo className="marca-agua -right-32 top-24 h-[26rem] w-[26rem]" trazo={0.7} />

        {/* Cabecera con el botón Salir fijo arriba a la derecha */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-beige/70 bg-marfil/90 px-5 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
          <div className="flex items-center gap-3">
            <Simbolo className="h-9 w-9 text-bronce md:hidden" />
            <Link href="/mi-cuenta" title="Mi cuenta">
              <p className="etiqueta !text-[0.65rem] text-taupe">
                {esAdmin ? "Administradora" : "Equipo"}
              </p>
              <p className="titulo text-xl leading-tight">{perfil.nombre}</p>
            </Link>
          </div>
          <BotonSalir />
        </header>

        <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-5 pb-28 pt-6 md:pb-10">
          {children}
        </main>
      </div>

      <MenuInferior esAdmin={esAdmin} />
      <CierreAutomatico minutos={minutos} />
    </div>
  );
}
