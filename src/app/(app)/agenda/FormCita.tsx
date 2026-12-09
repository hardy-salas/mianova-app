"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { Campo, Mensaje } from "@/components/ui";
import { crearCita, moverCita, type Resultado } from "./acciones";

type Servicio = { id: string; nombre: string; duracion_min: number; precio: number };

export function FormCita({
  modo,
  clientas,
  servicios,
  valores,
}: {
  modo: "nueva" | "mover";
  clientas?: { id: string; nombre: string }[];
  servicios: Servicio[];
  valores: { id?: string; clienta_id?: string; servicio_id?: string | null; fecha?: string; hora?: string; notas?: string | null; duracion_min?: number };
}) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(modo === "nueva" ? crearCita : moverCita, {});
  const [filtro, setFiltro] = useState("");
  const [servicioId, setServicioId] = useState(valores.servicio_id ?? "");
  const servicio = servicios.find((s) => s.id === servicioId);
  const lista = useMemo(
    () => (clientas ?? []).filter((c) => c.nombre.toLowerCase().includes(filtro.toLowerCase())),
    [clientas, filtro],
  );

  return (
    <form action={accion} className="tarjeta grid gap-5 p-6 md:grid-cols-2">
      {valores.id && <input type="hidden" name="id" value={valores.id} />}
      {modo === "nueva" ? (
        <div className="flex flex-col gap-2 md:col-span-2">
          <span className="etiqueta text-taupe">Clienta</span>
          <input className="campo" placeholder="Escribe para buscar…" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
          <select name="clienta_id" className="campo" defaultValue={valores.clienta_id ?? ""} required size={Math.min(6, Math.max(2, lista.length + 1))}>
            <option value="" disabled>— Elige una clienta —</option>
            {lista.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
          <Link href="/clientas/nueva" className="text-sm text-bronce underline">¿Es nueva? Crear su ficha primero</Link>
        </div>
      ) : (
        <input type="hidden" name="clienta_id" value={valores.clienta_id} />
      )}
      <Campo etiqueta="Servicio" className="md:col-span-2">
        <select name="servicio_id" className="campo" value={servicioId} onChange={(e) => setServicioId(e.target.value)}>
          <option value="">— Sin servicio concreto —</option>
          {servicios.map((s) => (
            <option key={s.id} value={s.id}>{s.nombre} · {s.duracion_min} min · S/ {Number(s.precio).toFixed(2)}</option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Día">
        <input name="fecha" type="date" className="campo" defaultValue={valores.fecha} required />
      </Campo>
      <Campo etiqueta="Hora">
        <input name="hora" type="time" step={900} className="campo" defaultValue={valores.hora ?? "10:00"} required />
      </Campo>
      <Campo etiqueta="Duración (minutos)">
        <input
          key={servicioId}
          name="duracion_min"
          type="number"
          min={15}
          max={300}
          step={5}
          className="campo"
          defaultValue={servicio?.duracion_min ?? valores.duracion_min ?? 60}
        />
      </Campo>
      <Campo etiqueta="Notas">
        <input name="notas" className="campo" defaultValue={valores.notas ?? ""} />
      </Campo>
      <label className="flex items-center gap-3 text-sm text-taupe md:col-span-2">
        <input type="checkbox" name="forzar" className="h-5 w-5 accent-bronce" />
        Reservar fuera de horario (solo si de verdad hace falta)
      </label>
      <div className="flex flex-col gap-3 md:col-span-2">
        <Mensaje r={r} />
        <button className="boton-principal self-start" disabled={enviando}>
          {enviando ? "Guardando…" : modo === "nueva" ? "Reservar cita" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
