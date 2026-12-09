"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Campo, Mensaje } from "@/components/ui";
import { guardarBonoTipo, type Resultado } from "../acciones";

export type BonoTipo = {
  id?: string;
  nombre?: string;
  servicio_id?: string | null;
  sesiones?: number;
  precio?: number;
  validez_dias?: number | null;
  activo?: boolean;
};

export function FormBonoTipo({ b = {}, servicios }: { b?: BonoTipo; servicios: { id: string; nombre: string; precio: number }[] }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(guardarBonoTipo, {});
  return (
    <form action={accion} className="tarjeta grid gap-5 p-6 md:grid-cols-2">
      {b.id && <input type="hidden" name="id" value={b.id} />}
      <Campo etiqueta="Nombre del bono" className="md:col-span-2">
        <input name="nombre" className="campo" defaultValue={b.nombre} placeholder="Bono 3 sesiones HIFU facial" required />
      </Campo>
      <Campo etiqueta="Servicio incluido (opcional)">
        <select name="servicio_id" className="campo" defaultValue={b.servicio_id ?? ""}>
          <option value="">— Varios / cualquiera —</option>
          {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select>
      </Campo>
      <Campo etiqueta="Número de sesiones">
        <input name="sesiones" type="number" min={1} max={100} className="campo" defaultValue={b.sesiones ?? 3} required />
      </Campo>
      <Campo etiqueta="Precio del bono (S/)">
        <input name="precio" type="number" step="0.01" min={0} className="campo" defaultValue={b.precio} required />
      </Campo>
      <Campo etiqueta="Caduca a los … meses (vacío = no caduca)">
        <input name="validez_meses" type="number" min={1} max={60} className="campo" defaultValue={b.validez_dias ? Math.round(b.validez_dias / 30) : ""} />
      </Campo>
      <label className="flex items-center gap-3">
        <input type="checkbox" name="activo" defaultChecked={b.activo ?? true} className="h-5 w-5 accent-bronce" />
        <span>Disponible para vender</span>
      </label>
      <div className="flex flex-col gap-3 md:col-span-2">
        <Mensaje r={r} />
        <div className="flex gap-3">
          <button className="boton-principal" disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
          <Link href="/servicios" className="boton-secundario">Volver</Link>
        </div>
      </div>
    </form>
  );
}
