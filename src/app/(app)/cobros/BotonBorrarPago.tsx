"use client";

import { useTransition } from "react";
import { borrarPago } from "./acciones";

export function BotonBorrarPago({ id, texto }: { id: string; texto: string }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <button
      type="button"
      className="text-xs text-alerta underline"
      disabled={pendiente}
      onClick={() => {
        if (!window.confirm(`¿Borrar el cobro de ${texto}? Esto no se puede deshacer.`)) return;
        iniciar(async () => { await borrarPago(id); });
      }}
    >
      {pendiente ? "…" : "Borrar"}
    </button>
  );
}
