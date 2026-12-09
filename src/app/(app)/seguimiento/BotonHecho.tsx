"use client";

import { useTransition } from "react";
import { marcarSeguimiento } from "./acciones";
import type { TipoSeguimiento } from "@/lib/seguimiento";

export function BotonHecho({ clientaId, citaId, tipo }: { clientaId: string; citaId: string | null; tipo: TipoSeguimiento }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <button
      type="button"
      className="boton-secundario"
      disabled={pendiente}
      onClick={() => iniciar(async () => { await marcarSeguimiento(clientaId, citaId, tipo); })}
    >
      {pendiente ? "…" : "✓ Hecho"}
    </button>
  );
}
