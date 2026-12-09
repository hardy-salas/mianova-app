"use client";

import { useState, useTransition } from "react";
import { borrarClienta } from "../acciones";

export function BotonBorrarClienta({ id, nombre }: { id: string; nombre: string }) {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        className="text-sm text-alerta underline"
        disabled={pendiente}
        onClick={() => {
          if (!window.confirm(`¿Seguro que quieres borrar a ${nombre}? Se borrarán también su historial, citas y fotos. No se puede deshacer.`)) return;
          iniciar(async () => {
            const r = await borrarClienta(id);
            if (r?.error) setError(r.error);
          });
        }}
      >
        {pendiente ? "Borrando…" : "Borrar clienta"}
      </button>
      {error && <p className="text-sm text-alerta">{error}</p>}
    </div>
  );
}
