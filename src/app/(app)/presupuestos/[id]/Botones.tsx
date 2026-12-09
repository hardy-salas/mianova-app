"use client";

import { useState, useTransition } from "react";
import { Mensaje } from "@/components/ui";
import { aceptarPresupuesto, borrarPresupuesto, rechazarPresupuesto, type Resultado } from "../acciones";

export function BotonesPresupuesto({ id, estado }: { id: string; estado: string }) {
  const [r, setR] = useState<Resultado>({});
  const [pendiente, iniciar] = useTransition();
  const hacer = (fn: () => Promise<Resultado>) => iniciar(async () => setR((await fn()) ?? {}));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {estado !== "aceptado" && (
          <button
            className="boton-principal"
            disabled={pendiente}
            onClick={() => {
              if (window.confirm("¿La clienta lo acepta? Se crearán sus bonos/paquetes, listos para reservar y cobrar."))
                hacer(() => aceptarPresupuesto(id));
            }}
          >
            Aceptado · crear sus bonos
          </button>
        )}
        {estado === "pendiente" && (
          <button className="boton-secundario" disabled={pendiente} onClick={() => hacer(() => rechazarPresupuesto(id))}>
            No lo acepta
          </button>
        )}
        <button
          className="text-sm text-alerta underline"
          disabled={pendiente}
          onClick={() => {
            if (window.confirm("¿Borrar este presupuesto? Esto no se puede deshacer.")) hacer(() => borrarPresupuesto(id));
          }}
        >
          Borrar
        </button>
      </div>
      <Mensaje r={r} />
    </div>
  );
}
