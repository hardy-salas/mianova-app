"use client";

import { useActionState, useState } from "react";
import { Campo, Mensaje } from "@/components/ui";
import { guardarSesion, type Resultado } from "../acciones";

export function FormSesion({
  clientaId,
  servicios,
  hoy,
  cartuchos = [],
}: {
  clientaId: string;
  servicios: { id: string; nombre: string }[];
  hoy: string;
  cartuchos?: { id: string; texto: string }[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [r, accion, enviando] = useActionState<Resultado, FormData>(async (previo, datos) => {
    const res = await guardarSesion(previo, datos);
    if (res.ok) setAbierto(false);
    return res;
  }, {});

  if (!abierto)
    return (
      <div className="flex flex-col gap-3">
        {r.ok && <Mensaje r={r} />}
        <button className="boton-secundario self-start" onClick={() => setAbierto(true)}>+ Anotar sesión</button>
      </div>
    );

  return (
    <form action={accion} className="grid gap-4 rounded-2xl border border-beige p-4 md:grid-cols-2">
      <input type="hidden" name="clienta_id" value={clientaId} />
      <Campo etiqueta="Fecha">
        <input name="fecha" type="date" defaultValue={hoy} className="campo" required />
      </Campo>
      <Campo etiqueta="Tratamiento">
        <select name="servicio_id" className="campo" defaultValue="">
          <option value="">—</option>
          {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select>
      </Campo>
      <Campo etiqueta="Zona"><input name="zona" className="campo" /></Campo>
      <Campo etiqueta="Profundidad (mm)"><input name="profundidad" className="campo" placeholder="1.5 / 3.0 / 4.5" /></Campo>
      <Campo etiqueta="Número de disparos"><input name="disparos" type="number" min={0} inputMode="numeric" className="campo" /></Campo>
      {cartuchos.length > 0 && (
        <Campo etiqueta="Cartucho HIFU usado (descuenta los disparos)">
          <select name="cartucho_id" className="campo" defaultValue="">
            <option value="">— Ninguno —</option>
            {cartuchos.map((c) => <option key={c.id} value={c.id}>{c.texto}</option>)}
          </select>
        </Campo>
      )}
      <Campo etiqueta="Otros parámetros"><input name="parametros" className="campo" placeholder="Energía, cartucho…" /></Campo>
      <Campo etiqueta="Observaciones" className="md:col-span-2">
        <textarea name="observaciones" rows={3} className="campo py-3" />
      </Campo>
      <div className="flex flex-col gap-3 md:col-span-2">
        <Mensaje r={r} />
        <div className="flex gap-3">
          <button className="boton-principal" disabled={enviando}>{enviando ? "Guardando…" : "Guardar sesión"}</button>
          <button type="button" className="boton-secundario" onClick={() => setAbierto(false)}>Cancelar</button>
        </div>
      </div>
    </form>
  );
}
