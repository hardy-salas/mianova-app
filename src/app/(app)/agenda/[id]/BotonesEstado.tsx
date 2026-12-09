"use client";

import { useState, useTransition } from "react";
import { ESTADOS_CITA, type EstadoCita } from "@/lib/formato";
import { Mensaje } from "@/components/ui";
import { cambiarEstadoCita, type Resultado } from "../acciones";

const ACCIONES: { estado: EstadoCita; texto: string; confirmar?: string }[] = [
  { estado: "confirmada", texto: "Confirmada" },
  { estado: "realizada", texto: "Realizada" },
  { estado: "no_asistio", texto: "No asistió", confirmar: "¿Marcar que la clienta no asistió?" },
  { estado: "cancelada", texto: "Cancelar cita", confirmar: "¿Seguro que quieres cancelar esta cita? El hueco quedará libre." },
  { estado: "reservada", texto: "Volver a reservada" },
];

export function BotonesEstado({ id, actual }: { id: string; actual: EstadoCita }) {
  const [r, setR] = useState<Resultado>({});
  const [pendiente, iniciar] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {ACCIONES.filter((a) => a.estado !== actual).map((a) => (
          <button
            key={a.estado}
            disabled={pendiente}
            className={a.estado === "cancelada" ? "boton-secundario !border-alerta/50 !text-alerta" : "boton-secundario"}
            onClick={() => {
              if (a.confirmar && !window.confirm(a.confirmar)) return;
              iniciar(async () => setR(await cambiarEstadoCita(id, a.estado)));
            }}
          >
            {a.texto}
          </button>
        ))}
      </div>
      <p className="text-sm text-taupe">Estado actual: {ESTADOS_CITA[actual].texto}</p>
      <Mensaje r={r} />
    </div>
  );
}
