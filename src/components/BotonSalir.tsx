"use client";

import { IconoSalir } from "./Iconos";
import { CLAVE_ACTIVIDAD } from "./CierreAutomatico";

/** Botón "Salir", siempre visible arriba a la derecha. */
export function BotonSalir() {
  return (
    <form
      action="/salir"
      method="post"
      onSubmit={() => localStorage.removeItem(CLAVE_ACTIVIDAD)}
    >
      <button
        type="submit"
        className="flex min-h-12 items-center gap-2 rounded-full border border-brillo/70 bg-marfil px-5 text-cacao shadow-[0_0_18px_-4px_rgb(233_211_168)] transition hover:bg-brillo/40"
      >
        <IconoSalir className="h-5 w-5 text-bronce" />
        <span className="etiqueta !text-[0.8rem] !tracking-[0.18em]">Salir</span>
      </button>
    </form>
  );
}
