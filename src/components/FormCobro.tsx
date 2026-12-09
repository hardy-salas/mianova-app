"use client";

import { useActionState, useState } from "react";
import { registrarPago, type Resultado } from "@/app/(app)/cobros/acciones";
import { Campo, Mensaje } from "./ui";

export function FormCobro({
  clientaId,
  citaId,
  bonoId,
  pendiente,
  metodos,
  sugerirAdelanto = false,
}: {
  clientaId: string;
  citaId?: string;
  bonoId?: string;
  pendiente: number;
  metodos: string[];
  sugerirAdelanto?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [r, accion, enviando] = useActionState<Resultado, FormData>(async (p, f) => {
    const res = await registrarPago(p, f);
    if (res.ok) setAbierto(false);
    return res;
  }, {});

  if (!abierto)
    return (
      <div className="flex flex-col gap-3">
        <Mensaje r={r} />
        <button type="button" className="boton-principal self-start" onClick={() => setAbierto(true)}>
          {sugerirAdelanto ? "Registrar adelanto o cobro" : "Registrar cobro"}
        </button>
      </div>
    );

  return (
    <form action={accion} className="grid gap-4 rounded-2xl border border-beige p-4 md:grid-cols-2">
      <input type="hidden" name="clienta_id" value={clientaId} />
      {citaId && <input type="hidden" name="cita_id" value={citaId} />}
      {bonoId && <input type="hidden" name="bono_id" value={bonoId} />}
      <Campo etiqueta="Importe (S/)">
        <input name="importe" type="number" step="0.01" min="0.01" inputMode="decimal" className="campo" defaultValue={pendiente > 0 ? pendiente : ""} required />
      </Campo>
      <Campo etiqueta="Método de pago">
        <select name="metodo" className="campo" required defaultValue="">
          <option value="" disabled>— Elige —</option>
          {metodos.map((m) => <option key={m}>{m}</option>)}
        </select>
      </Campo>
      <Campo etiqueta="Nº de recibo por honorarios (opcional)">
        <input name="recibo" className="campo" placeholder="E001-123" />
      </Campo>
      <label className="flex items-center gap-3 self-end pb-3">
        <input type="checkbox" name="adelanto" defaultChecked={sugerirAdelanto} className="h-5 w-5 accent-bronce" />
        <span>Es un adelanto o reserva</span>
      </label>
      <div className="flex flex-wrap gap-3 md:col-span-2">
        <button className="boton-principal" disabled={enviando}>{enviando ? "Guardando…" : "Guardar cobro"}</button>
        <button type="button" className="boton-secundario" onClick={() => setAbierto(false)}>Cancelar</button>
      </div>
      <div className="md:col-span-2"><Mensaje r={r} /></div>
    </form>
  );
}
