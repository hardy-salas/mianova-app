"use client";

import { useActionState, useTransition } from "react";
import { Mensaje } from "@/components/ui";
import { bloquearDia, desbloquearDia, guardarHorario, guardarLimpieza, type Resultado } from "./acciones";

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const ORDEN = [1, 2, 3, 4, 5, 6, 0];

type Dia = {
  dia_semana: number;
  abierto: boolean;
  abre: string;
  cierra: string;
  descanso_inicio: string | null;
  descanso_fin: string | null;
};

export function FormHorario({ dias }: { dias: Dia[] }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(guardarHorario, {});
  const porDia = new Map(dias.map((d) => [d.dia_semana, d]));
  return (
    <form action={accion} className="flex flex-col gap-3">
      <div className="hidden grid-cols-[8rem_1fr_1fr_1fr_1fr] gap-2 px-1 text-xs uppercase tracking-widest text-taupe md:grid">
        <span>Día</span><span>Abre</span><span>Cierra</span><span>Descanso desde</span><span>hasta</span>
      </div>
      {ORDEN.map((n) => {
        const d = porDia.get(n);
        return (
          <div key={n} className="grid grid-cols-2 items-center gap-2 rounded-2xl border border-beige p-3 md:grid-cols-[8rem_1fr_1fr_1fr_1fr] md:border-0 md:p-1">
            <label className="col-span-2 flex items-center gap-2 md:col-span-1">
              <input type="checkbox" name={`abierto_${n}`} defaultChecked={d?.abierto ?? false} className="h-5 w-5 accent-bronce" />
              <span>{DIAS[n]}</span>
            </label>
            <input type="time" name={`abre_${n}`} defaultValue={d?.abre ?? "09:00"} className="campo" aria-label={`${DIAS[n]} abre`} />
            <input type="time" name={`cierra_${n}`} defaultValue={d?.cierra ?? "19:00"} className="campo" aria-label={`${DIAS[n]} cierra`} />
            <input type="time" name={`di_${n}`} defaultValue={d?.descanso_inicio ?? ""} className="campo" aria-label={`${DIAS[n]} descanso desde`} />
            <input type="time" name={`df_${n}`} defaultValue={d?.descanso_fin ?? ""} className="campo" aria-label={`${DIAS[n]} descanso hasta`} />
          </div>
        );
      })}
      <p className="text-sm text-taupe">Marca los días que abres. Deja el descanso vacío si ese día no hay.</p>
      <Mensaje r={r} />
      <button className="boton-principal self-start" disabled={enviando}>
        {enviando ? "Guardando…" : "Guardar horario"}
      </button>
    </form>
  );
}

export function FormLimpieza({ minutos }: { minutos: number }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(guardarLimpieza, {});
  return (
    <form action={accion} className="flex flex-col gap-3">
      <label className="flex items-center gap-3">
        <input type="number" name="minutos" min={0} max={120} defaultValue={minutos} className="campo w-28" />
        <span className="text-taupe">minutos</span>
      </label>
      <Mensaje r={r} />
      <button className="boton-principal self-start" disabled={enviando}>
        {enviando ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}

export function FormBloquear() {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(bloquearDia, {});
  return (
    <form action={accion} className="grid gap-3 md:grid-cols-[1fr_2fr_auto] md:items-end">
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Día</span>
        <input type="date" name="fecha" className="campo" required />
      </label>
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Motivo (opcional)</span>
        <input name="motivo" className="campo" placeholder="Feriado, vacaciones…" />
      </label>
      <button className="boton-principal" disabled={enviando}>
        {enviando ? "Guardando…" : "Bloquear"}
      </button>
      <div className="md:col-span-3"><Mensaje r={r} /></div>
    </form>
  );
}

export function BotonDesbloquear({ fecha }: { fecha: string }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <button
      type="button"
      className="boton-secundario !px-4 !py-2 text-sm"
      disabled={pendiente}
      onClick={() => iniciar(async () => { await desbloquearDia(fecha); })}
    >
      {pendiente ? "…" : "Quitar"}
    </button>
  );
}
