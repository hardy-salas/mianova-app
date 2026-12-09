"use client";

import { useActionState, useMemo, useState } from "react";
import { Campo, Mensaje } from "@/components/ui";
import { crearPresupuesto, type Resultado } from "../acciones";

type Opcion = { clave: string; servicio_id: string | null; bono_tipo_id: string | null; texto: string; sesiones: number; precio: number };
type Linea = { id: number; clave: string; descripcion: string; sesiones: number; precio: number };

const fmt = (n: number) => `S/ ${n.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function FormPresupuesto({
  clientas,
  opciones,
  clientaInicial,
}: {
  clientas: { id: string; nombre: string }[];
  opciones: Opcion[];
  clientaInicial?: string;
}) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(crearPresupuesto, {});
  const [lineas, setLineas] = useState<Linea[]>([{ id: 1, clave: "", descripcion: "", sesiones: 1, precio: 0 }]);
  const porClave = useMemo(() => new Map(opciones.map((o) => [o.clave, o])), [opciones]);
  const total = lineas.reduce((s, l) => s + (Number(l.precio) || 0), 0);

  const cambiar = (id: number, cambios: Partial<Linea>) =>
    setLineas((ls) => ls.map((l) => (l.id === id ? { ...l, ...cambios } : l)));

  const elegir = (id: number, clave: string) => {
    const o = porClave.get(clave);
    if (!o) return cambiar(id, { clave });
    cambiar(id, { clave, descripcion: o.texto, sesiones: o.sesiones, precio: o.precio });
  };

  const json = JSON.stringify(
    lineas.map((l) => {
      const o = porClave.get(l.clave);
      return {
        servicio_id: o?.servicio_id ?? null,
        bono_tipo_id: o?.bono_tipo_id ?? null,
        descripcion: l.descripcion,
        sesiones: Number(l.sesiones),
        precio: Number(l.precio),
      };
    }),
  );

  return (
    <form action={accion} className="tarjeta flex flex-col gap-5 p-6">
      <input type="hidden" name="lineas" value={json} />
      <div className="grid gap-4 md:grid-cols-2">
        <Campo etiqueta="Clienta">
          <select name="clienta_id" className="campo" defaultValue={clientaInicial ?? ""} required>
            <option value="" disabled>— Elige —</option>
            {clientas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Válido durante (días)">
          <input name="validez_dias" type="number" min={0} max={365} defaultValue={15} className="campo" />
        </Campo>
      </div>

      <div className="flex flex-col gap-4">
        {lineas.map((l, i) => (
          <div key={l.id} className="grid gap-3 rounded-2xl border border-beige p-4 md:grid-cols-[2fr_2fr_6rem_8rem_auto] md:items-end">
            <Campo etiqueta={`Línea ${i + 1}`}>
              <select className="campo" value={l.clave} onChange={(e) => elegir(l.id, e.target.value)}>
                <option value="">— Del catálogo (opcional) —</option>
                <optgroup label="Servicios">
                  {opciones.filter((o) => !o.bono_tipo_id).map((o) => <option key={o.clave} value={o.clave}>{o.texto}</option>)}
                </optgroup>
                <optgroup label="Bonos">
                  {opciones.filter((o) => o.bono_tipo_id).map((o) => <option key={o.clave} value={o.clave}>{o.texto}</option>)}
                </optgroup>
              </select>
            </Campo>
            <Campo etiqueta="Descripción">
              <input className="campo" value={l.descripcion} onChange={(e) => cambiar(l.id, { descripcion: e.target.value })} placeholder="HIFU facial completo" />
            </Campo>
            <Campo etiqueta="Sesiones">
              <input className="campo" type="number" min={1} max={100} value={l.sesiones} onChange={(e) => cambiar(l.id, { sesiones: Number(e.target.value) })} />
            </Campo>
            <Campo etiqueta="Precio total">
              <input className="campo" type="number" min={0} step="0.01" value={l.precio} onChange={(e) => cambiar(l.id, { precio: Number(e.target.value) })} />
            </Campo>
            <button
              type="button"
              className="pb-3 text-sm text-alerta underline disabled:opacity-40"
              disabled={lineas.length === 1}
              onClick={() => setLineas((ls) => ls.filter((x) => x.id !== l.id))}
            >
              Quitar
            </button>
          </div>
        ))}
        <button
          type="button"
          className="boton-secundario self-start"
          onClick={() => setLineas((ls) => [...ls, { id: Math.max(...ls.map((x) => x.id)) + 1, clave: "", descripcion: "", sesiones: 1, precio: 0 }])}
        >
          + Añadir línea
        </button>
      </div>

      <Campo etiqueta="Notas para la clienta (opcional)">
        <textarea name="notas" rows={2} className="campo" />
      </Campo>

      <p className="titulo text-3xl">Total: {fmt(total)}</p>
      <Mensaje r={r} />
      <button className="boton-principal self-start" disabled={enviando}>{enviando ? "Guardando…" : "Guardar presupuesto"}</button>
    </form>
  );
}
