"use client";

import Link from "next/link";
import { useActionState, useTransition } from "react";
import { Campo, Mensaje } from "@/components/ui";
import { borrarProducto, guardarProducto, type Resultado } from "./acciones";

export type Producto = {
  id?: string;
  nombre?: string;
  categoria?: string | null;
  unidad?: string;
  cantidad?: number;
  stock_minimo?: number;
  activo?: boolean;
  notas?: string | null;
  precio_compra?: number;
  proveedor?: string | null;
};

export const CATEGORIAS_PRODUCTO = ["Cremas y sérums", "Mascarillas", "Desechables", "Higiene", "Utensilios", "Otros"];

export function FormProducto({ p = {} }: { p?: Producto }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(guardarProducto, {});
  const [borrando, iniciar] = useTransition();
  return (
    <form action={accion} className="tarjeta grid gap-5 p-6 md:grid-cols-2">
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <Campo etiqueta="Producto" className="md:col-span-2">
        <input name="nombre" className="campo" defaultValue={p.nombre} placeholder="Guantes de látex talla M" required />
      </Campo>
      <Campo etiqueta="Categoría">
        <input name="categoria" className="campo" list="categorias-producto" defaultValue={p.categoria ?? ""} />
        <datalist id="categorias-producto">{CATEGORIAS_PRODUCTO.map((c) => <option key={c} value={c} />)}</datalist>
      </Campo>
      <Campo etiqueta="Se cuenta en">
        <input name="unidad" className="campo" defaultValue={p.unidad ?? "unidades"} placeholder="unidades, cajas, frascos…" />
      </Campo>
      <Campo etiqueta="Cantidad actual">
        <input name="cantidad" type="number" min={0} step="any" className="campo" defaultValue={p.cantidad ?? 0} />
      </Campo>
      <Campo etiqueta="Avisar cuando queden (stock mínimo)">
        <input name="stock_minimo" type="number" min={0} step="any" className="campo" defaultValue={p.stock_minimo ?? 0} />
      </Campo>
      <Campo etiqueta="Precio de compra (S/) · solo tú lo ves">
        <input name="precio_compra" type="number" min={0} step="0.01" className="campo" defaultValue={p.precio_compra ?? ""} />
      </Campo>
      <Campo etiqueta="Proveedor · solo tú lo ves">
        <input name="proveedor" className="campo" defaultValue={p.proveedor ?? ""} />
      </Campo>
      <Campo etiqueta="Notas" className="md:col-span-2">
        <textarea name="notas" rows={2} className="campo" defaultValue={p.notas ?? ""} />
      </Campo>
      <label className="flex items-center gap-3">
        <input type="checkbox" name="activo" defaultChecked={p.activo ?? true} className="h-5 w-5 accent-bronce" />
        <span>Se sigue usando</span>
      </label>
      <div className="flex flex-col gap-3 md:col-span-2">
        <Mensaje r={r} />
        <div className="flex flex-wrap items-center gap-3">
          <button className="boton-principal" disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
          <Link href="/inventario" className="boton-secundario">Volver</Link>
          {p.id && (
            <button
              type="button"
              className="ml-auto text-sm text-alerta underline"
              disabled={borrando}
              onClick={() => {
                if (window.confirm("¿Borrar este producto? Esto no se puede deshacer.")) iniciar(async () => { await borrarProducto(p.id!); });
              }}
            >
              Borrar producto
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
