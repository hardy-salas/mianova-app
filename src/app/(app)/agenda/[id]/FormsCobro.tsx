"use client";

import { useActionState } from "react";
import { asignarBono, cambiarPrecioCita, type Resultado } from "@/app/(app)/cobros/acciones";
import { Mensaje } from "@/components/ui";

export function FormUsarBono({
  citaId,
  actual,
  bonos,
}: {
  citaId: string;
  actual: string | null;
  bonos: { id: string; texto: string }[];
}) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(asignarBono, {});
  return (
    <form action={accion} className="flex flex-col gap-3">
      <input type="hidden" name="cita_id" value={citaId} />
      <div className="flex flex-wrap gap-3">
        <select name="bono_id" defaultValue={actual ?? ""} className="campo min-w-0 flex-1">
          <option value="">No usar bono (se cobra aparte)</option>
          {bonos.map((b) => <option key={b.id} value={b.id}>{b.texto}</option>)}
        </select>
        <button className="boton-secundario" disabled={enviando}>{enviando ? "…" : "Aplicar"}</button>
      </div>
      <Mensaje r={r} />
    </form>
  );
}

export function FormPrecioCita({ citaId, precio }: { citaId: string; precio: number | null }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(cambiarPrecioCita, {});
  return (
    <form action={accion} className="flex flex-col gap-3">
      <input type="hidden" name="cita_id" value={citaId} />
      <div className="flex flex-wrap items-center gap-3">
        <input name="precio" type="number" step="0.01" min="0" className="campo w-36" defaultValue={precio ?? ""} placeholder="Precio del servicio" />
        <button className="boton-secundario" disabled={enviando}>{enviando ? "…" : "Cambiar precio"}</button>
      </div>
      <p className="text-xs text-taupe">Solo tú lo ves. Déjalo vacío para usar el precio del servicio.</p>
      <Mensaje r={r} />
    </form>
  );
}
