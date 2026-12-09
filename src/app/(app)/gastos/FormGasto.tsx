"use client";

import Link from "next/link";
import { useActionState, useRef, useState, useTransition } from "react";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { comprimir } from "@/components/SubirArchivo";
import { Campo, Mensaje } from "@/components/ui";
import { borrarGasto, guardarGasto, type Resultado } from "./acciones";

export type Gasto = {
  id?: string;
  fecha?: string;
  categoria_id?: number | null;
  concepto?: string;
  importe?: number;
  metodo?: string | null;
  notas?: string | null;
  comprobante?: string | null;
};

export function FormGasto({
  g = {},
  categorias,
  metodos,
  hoy,
  urlComprobante,
}: {
  g?: Gasto;
  categorias: { id: number; nombre: string; tipo: string }[];
  metodos: string[];
  hoy: string;
  urlComprobante?: string | null;
}) {
  const [subiendo, setSubiendo] = useState<string | null>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const [borrando, iniciar] = useTransition();
  const [r, accion, enviando] = useActionState<Resultado, FormData>(async (p, f) => {
    const fichero = archivo.current?.files?.[0];
    if (fichero) {
      setSubiendo("Subiendo comprobante…");
      const blob = await comprimir(fichero);
      const esPdf = fichero.type === "application/pdf";
      const ruta = `${String(f.get("fecha")).slice(0, 7)}/${crypto.randomUUID()}.${esPdf ? "pdf" : "jpg"}`;
      const { error } = await crearClienteNavegador().storage
        .from("gastos")
        .upload(ruta, blob, { contentType: esPdf ? "application/pdf" : "image/jpeg" });
      setSubiendo(null);
      if (error) return { error: `No se pudo subir el comprobante: ${error.message}` };
      f.set("comprobante", ruta);
    }
    return guardarGasto(p, f);
  }, {});

  const fijos = categorias.filter((c) => c.tipo === "fijo");
  const variables = categorias.filter((c) => c.tipo === "variable");

  return (
    <form action={accion} className="tarjeta grid gap-5 p-6 md:grid-cols-2">
      {g.id && <input type="hidden" name="id" value={g.id} />}
      <Campo etiqueta="Fecha">
        <input name="fecha" type="date" className="campo" defaultValue={g.fecha ?? hoy} required />
      </Campo>
      <Campo etiqueta="Categoría">
        <select name="categoria_id" className="campo" defaultValue={g.categoria_id ?? ""} required>
          <option value="" disabled>— Elige —</option>
          <optgroup label="Gastos fijos">{fijos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</optgroup>
          <optgroup label="Gastos variables">{variables.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</optgroup>
        </select>
      </Campo>
      <Campo etiqueta="Concepto" className="md:col-span-2">
        <input name="concepto" className="campo" defaultValue={g.concepto} placeholder="Alquiler de diciembre" required />
      </Campo>
      <Campo etiqueta="Importe (S/)">
        <input name="importe" type="number" step="0.01" min="0.01" inputMode="decimal" className="campo" defaultValue={g.importe} required />
      </Campo>
      <Campo etiqueta="Pagado con (opcional)">
        <select name="metodo" className="campo" defaultValue={g.metodo ?? ""}>
          <option value="">—</option>
          {metodos.map((m) => <option key={m}>{m}</option>)}
        </select>
      </Campo>
      <Campo etiqueta="Foto del comprobante (opcional)">
        <input ref={archivo} type="file" accept="image/*,application/pdf" className="campo" />
      </Campo>
      <div className="flex items-end pb-3">
        {urlComprobante && (
          <a href={urlComprobante} target="_blank" rel="noopener noreferrer" className="text-bronce underline">Ver comprobante actual</a>
        )}
      </div>
      <Campo etiqueta="Notas (opcional)" className="md:col-span-2">
        <textarea name="notas" rows={2} className="campo" defaultValue={g.notas ?? ""} />
      </Campo>
      <div className="flex flex-col gap-3 md:col-span-2">
        {subiendo && <p className="text-taupe">{subiendo}</p>}
        <Mensaje r={r} />
        <div className="flex flex-wrap items-center gap-3">
          <button className="boton-principal" disabled={enviando}>{enviando ? "Guardando…" : "Guardar gasto"}</button>
          <Link href="/gastos" className="boton-secundario">Volver</Link>
          {g.id && (
            <button
              type="button"
              className="ml-auto text-sm text-alerta underline"
              disabled={borrando}
              onClick={() => {
                if (window.confirm("¿Borrar este gasto? Esto no se puede deshacer.")) iniciar(async () => { await borrarGasto(g.id!); });
              }}
            >
              Borrar gasto
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
