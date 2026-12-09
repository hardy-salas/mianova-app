"use client";

import { useActionState, useState, useTransition } from "react";
import { Mensaje } from "@/components/ui";
import { ajustarStock, nuevoCartucho, retirarCartucho, type Resultado } from "./acciones";

export function CambiarCantidad({ id, cantidad, unidad }: { id: string; cantidad: number; unidad: string }) {
  const [valor, setValor] = useState(cantidad);
  const [pendiente, iniciar] = useTransition();
  const [r, setR] = useState<Resultado>({});
  const guardar = (n: number) => {
    const v = Math.max(0, Math.round(n * 100) / 100);
    setValor(v);
    iniciar(async () => setR(await ajustarStock(id, v)));
  };
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <button type="button" className="boton-secundario !h-11 !w-11 !p-0 text-xl" aria-label="Quitar uno" disabled={pendiente || valor <= 0} onClick={() => guardar(valor - 1)}>−</button>
        <input
          type="number"
          min={0}
          step="any"
          className="campo !w-20 text-center"
          value={valor}
          aria-label={`Cantidad en ${unidad}`}
          onChange={(e) => setValor(Number(e.target.value))}
          onBlur={(e) => Number(e.target.value) !== cantidad && guardar(Number(e.target.value))}
        />
        <button type="button" className="boton-secundario !h-11 !w-11 !p-0 text-xl" aria-label="Añadir uno" disabled={pendiente} onClick={() => guardar(valor + 1)}>+</button>
      </div>
      {r.error && <p className="text-sm text-alerta">{r.error}</p>}
    </div>
  );
}

export function FormCartucho() {
  const [abierto, setAbierto] = useState(false);
  const [r, accion, enviando] = useActionState<Resultado, FormData>(async (p, f) => {
    const res = await nuevoCartucho(p, f);
    if (res.ok) setAbierto(false);
    return res;
  }, {});
  if (!abierto)
    return (
      <div className="flex flex-col gap-3">
        <Mensaje r={r} />
        <button type="button" className="boton-secundario self-start" onClick={() => setAbierto(true)}>+ Cartucho nuevo</button>
      </div>
    );
  return (
    <form action={accion} className="grid gap-3 rounded-2xl border border-beige p-4 md:grid-cols-3">
      <label className="flex flex-col gap-2"><span className="etiqueta text-taupe">Cartucho</span><input name="nombre" className="campo" placeholder="4.5 mm facial" required /></label>
      <label className="flex flex-col gap-2"><span className="etiqueta text-taupe">Disparos que trae</span><input name="disparos_totales" type="number" min={1} className="campo" placeholder="10000" required /></label>
      <label className="flex flex-col gap-2"><span className="etiqueta text-taupe">Avisar cuando queden</span><input name="aviso_quedan" type="number" min={0} className="campo" defaultValue={1000} /></label>
      <div className="flex gap-3 md:col-span-3">
        <button className="boton-principal" disabled={enviando}>{enviando ? "Guardando…" : "Añadir"}</button>
        <button type="button" className="boton-secundario" onClick={() => setAbierto(false)}>Cancelar</button>
      </div>
      <div className="md:col-span-3"><Mensaje r={r} /></div>
    </form>
  );
}

export function BotonRetirar({ id, nombre }: { id: string; nombre: string }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <button
      type="button"
      className="text-sm text-taupe underline"
      disabled={pendiente}
      onClick={() => {
        if (window.confirm(`¿Retirar el cartucho «${nombre}»? Dejará de aparecer para anotar sesiones.`)) iniciar(async () => { await retirarCartucho(id); });
      }}
    >
      Retirar
    </button>
  );
}
