"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Campo, Mensaje } from "@/components/ui";
import { guardarServicio, type Resultado } from "./acciones";

export type ServicioForm = {
  id?: string;
  nombre?: string;
  area?: string;
  duracion_min?: number;
  precio?: number;
  descripcion?: string | null;
  activo?: boolean;
  coste_productos?: number;
};

export function FormServicio({ s = {} }: { s?: ServicioForm }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(guardarServicio, {});
  return (
    <form action={accion} className="tarjeta grid gap-5 p-6 md:grid-cols-2">
      {s.id && <input type="hidden" name="id" value={s.id} />}
      <Campo etiqueta="Nombre" className="md:col-span-2">
        <input name="nombre" className="campo" defaultValue={s.nombre} placeholder="HIFU facial completo" required />
      </Campo>
      <Campo etiqueta="Área">
        <select name="area" className="campo" defaultValue={s.area ?? "facial"}>
          <option value="facial">Facial</option>
          <option value="corporal">Corporal</option>
        </select>
      </Campo>
      <Campo etiqueta="Duración (minutos)">
        <input name="duracion_min" type="number" min={15} max={300} step={5} className="campo" defaultValue={s.duracion_min ?? 60} required />
      </Campo>
      <Campo etiqueta="Precio (S/)">
        <input name="precio" type="number" min={0} step="0.01" inputMode="decimal" className="campo" defaultValue={s.precio} required />
      </Campo>
      <Campo etiqueta="Coste de productos por sesión (S/) · solo tú lo ves">
        <input name="coste_productos" type="number" min={0} step="0.01" inputMode="decimal" className="campo" defaultValue={s.coste_productos ?? 0} />
      </Campo>
      <Campo etiqueta="Descripción (opcional)" className="md:col-span-2">
        <textarea name="descripcion" rows={3} className="campo py-3" defaultValue={s.descripcion ?? ""} />
      </Campo>
      <label className="flex items-center gap-3 md:col-span-2">
        <input type="checkbox" name="activo" defaultChecked={s.activo ?? true} className="h-5 w-5 accent-bronce" />
        <span>Disponible para reservar</span>
      </label>
      <div className="flex flex-col gap-3 md:col-span-2">
        <Mensaje r={r} />
        <div className="flex flex-wrap gap-3">
          <button className="boton-principal" disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
          <Link href="/servicios" className="boton-secundario">Volver</Link>
        </div>
      </div>
    </form>
  );
}
