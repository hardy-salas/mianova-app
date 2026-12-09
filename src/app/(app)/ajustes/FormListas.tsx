"use client";

import { useActionState, useTransition } from "react";
import { Mensaje } from "@/components/ui";
import {
  alternarCategoria,
  alternarMetodo,
  anadirCategoria,
  anadirMetodo,
  guardarMesesInactiva,
  type Resultado,
} from "./acciones";

function Interruptor({ activo, alCambiar }: { activo: boolean; alCambiar: (v: boolean) => Promise<unknown> }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <button
      type="button"
      className={`rounded-full px-3 py-1 text-xs uppercase tracking-widest ${activo ? "bg-salvia/20 text-[#4f5d43]" : "bg-beige text-taupe"}`}
      disabled={pendiente}
      onClick={() => iniciar(async () => { await alCambiar(!activo); })}
    >
      {pendiente ? "…" : activo ? "En uso" : "Oculto"}
    </button>
  );
}

export function ListaMetodos({ metodos }: { metodos: { id: number; nombre: string; activo: boolean }[] }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(anadirMetodo, {});
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-3">
        {metodos.map((m) => (
          <li key={m.id} className="flex items-center gap-2 rounded-full border border-beige py-1 pl-4 pr-1">
            {m.nombre} <Interruptor activo={m.activo} alCambiar={(v) => alternarMetodo(m.id, v)} />
          </li>
        ))}
      </ul>
      <form action={accion} className="flex flex-wrap gap-3">
        <input name="nombre" className="campo max-w-xs" placeholder="Nuevo método" />
        <button className="boton-secundario" disabled={enviando}>Añadir</button>
      </form>
      <Mensaje r={r} />
    </div>
  );
}

export function ListaCategorias({ categorias }: { categorias: { id: number; nombre: string; tipo: string; activo: boolean }[] }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(anadirCategoria, {});
  return (
    <div className="flex flex-col gap-4">
      {(["fijo", "variable"] as const).map((t) => (
        <div key={t}>
          <p className="etiqueta mb-2 text-taupe">{t === "fijo" ? "Fijos" : "Variables"}</p>
          <ul className="flex flex-wrap gap-3">
            {categorias.filter((c) => c.tipo === t).map((c) => (
              <li key={c.id} className="flex items-center gap-2 rounded-full border border-beige py-1 pl-4 pr-1">
                {c.nombre} <Interruptor activo={c.activo} alCambiar={(v) => alternarCategoria(c.id, v)} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <form action={accion} className="flex flex-wrap gap-3">
        <input name="nombre" className="campo max-w-xs" placeholder="Nueva categoría" />
        <select name="tipo" className="campo max-w-40" defaultValue="variable">
          <option value="fijo">Fijo</option>
          <option value="variable">Variable</option>
        </select>
        <button className="boton-secundario" disabled={enviando}>Añadir</button>
      </form>
      <Mensaje r={r} />
    </div>
  );
}

export function FormMesesInactiva({ meses }: { meses: number }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(guardarMesesInactiva, {});
  return (
    <form action={accion} className="flex flex-col gap-3">
      <label className="flex items-center gap-3">
        <input type="number" name="meses" min={1} max={24} defaultValue={meses} className="campo w-28" />
        <span className="text-taupe">meses sin venir</span>
      </label>
      <Mensaje r={r} />
      <button className="boton-principal self-start" disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}
