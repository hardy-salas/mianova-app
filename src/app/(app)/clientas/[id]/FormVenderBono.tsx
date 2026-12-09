"use client";

import { useActionState, useState } from "react";
import { venderBono, type Resultado } from "@/app/(app)/cobros/acciones";
import { Mensaje } from "@/components/ui";

export function FormVenderBono({ clientaId, tipos }: { clientaId: string; tipos: { id: string; texto: string }[] }) {
  const [abierto, setAbierto] = useState(false);
  const [r, accion, enviando] = useActionState<Resultado, FormData>(async (p, f) => {
    const res = await venderBono(p, f);
    if (res.ok) setAbierto(false);
    return res;
  }, {});
  if (tipos.length === 0) return <p className="text-sm text-taupe">Aún no hay bonos en el catálogo (se crean en Servicios).</p>;
  if (!abierto)
    return (
      <div className="flex flex-col gap-3">
        <Mensaje r={r} />
        <button type="button" className="boton-secundario self-start" onClick={() => setAbierto(true)}>+ Vender un bono</button>
      </div>
    );
  return (
    <form action={accion} className="flex flex-col gap-3 rounded-2xl border border-beige p-4">
      <input type="hidden" name="clienta_id" value={clientaId} />
      <select name="tipo_id" className="campo" required defaultValue="">
        <option value="" disabled>— Elige el bono —</option>
        {tipos.map((t) => <option key={t.id} value={t.id}>{t.texto}</option>)}
      </select>
      <div className="flex flex-wrap gap-3">
        <button className="boton-principal" disabled={enviando}>{enviando ? "Guardando…" : "Añadir bono"}</button>
        <button type="button" className="boton-secundario" onClick={() => setAbierto(false)}>Cancelar</button>
      </div>
      <Mensaje r={r} />
    </form>
  );
}
