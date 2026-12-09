"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Campo, Mensaje } from "@/components/ui";
import { COMO_NOS_CONOCIO, CONTRAINDICACIONES } from "@/lib/formato";
import { guardarClienta, type Resultado } from "./acciones";

export type ClientaForm = Partial<{
  id: string;
  nombre: string;
  dni: string | null;
  telefono: string | null;
  email: string | null;
  fecha_nacimiento: string | null;
  como_nos_conocio: string | null;
  notas: string | null;
  tipo_piel: string | null;
  zonas: string | null;
  objetivos: string | null;
  alergias: string | null;
  contraindicaciones: string[];
  contraindicaciones_detalle: string | null;
  autoriza_datos: boolean;
  autoriza_fotos_redes: boolean;
}>;

export function FormClienta({ c = {} }: { c?: ClientaForm }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(guardarClienta, {});
  const marcadas = new Set(c.contraindicaciones ?? []);
  return (
    <form action={accion} className="flex flex-col gap-6">
      {c.id && <input type="hidden" name="id" value={c.id} />}

      <section className="tarjeta grid gap-5 p-6 md:grid-cols-2">
        <h2 className="titulo text-2xl md:col-span-2">Datos personales</h2>
        <Campo etiqueta="Nombre y apellidos" className="md:col-span-2">
          <input name="nombre" className="campo" defaultValue={c.nombre} required />
        </Campo>
        <Campo etiqueta="Teléfono (WhatsApp)">
          <input name="telefono" type="tel" inputMode="tel" className="campo" defaultValue={c.telefono ?? ""} placeholder="+51 987 654 321" />
        </Campo>
        <Campo etiqueta="Correo (opcional)">
          <input name="email" type="email" className="campo" defaultValue={c.email ?? ""} />
        </Campo>
        <Campo etiqueta="DNI (opcional)">
          <input name="dni" inputMode="numeric" className="campo" defaultValue={c.dni ?? ""} />
        </Campo>
        <Campo etiqueta="Fecha de nacimiento">
          <input name="fecha_nacimiento" type="date" className="campo" defaultValue={c.fecha_nacimiento ?? ""} />
        </Campo>
        <Campo etiqueta="¿Cómo nos conoció?">
          <select name="como_nos_conocio" className="campo" defaultValue={c.como_nos_conocio ?? ""}>
            <option value="">—</option>
            {COMO_NOS_CONOCIO.map((o) => <option key={o}>{o}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Notas" className="md:col-span-2">
          <textarea name="notas" rows={2} className="campo py-3" defaultValue={c.notas ?? ""} />
        </Campo>
      </section>

      <section className="tarjeta grid gap-5 p-6 md:grid-cols-2">
        <h2 className="titulo text-2xl md:col-span-2">Ficha de evaluación</h2>
        <Campo etiqueta="Tipo de piel">
          <select name="tipo_piel" className="campo" defaultValue={c.tipo_piel ?? ""}>
            <option value="">—</option>
            {["Normal", "Seca", "Grasa", "Mixta", "Sensible"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Zonas a tratar">
          <input name="zonas" className="campo" defaultValue={c.zonas ?? ""} placeholder="Óvalo facial, papada…" />
        </Campo>
        <Campo etiqueta="Objetivos" className="md:col-span-2">
          <textarea name="objetivos" rows={2} className="campo py-3" defaultValue={c.objetivos ?? ""} />
        </Campo>
        <Campo etiqueta="Alergias" className="md:col-span-2">
          <input name="alergias" className="campo" defaultValue={c.alergias ?? ""} />
        </Campo>
      </section>

      <section className="tarjeta p-6">
        <h2 className="titulo text-2xl">Contraindicaciones</h2>
        <p className="mt-1 text-taupe">Si marcas alguna, saldrá un aviso rojo al abrir su ficha y sus citas.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {CONTRAINDICACIONES.map((x) => (
            <label key={x.clave} className="flex min-h-12 items-center gap-3 rounded-2xl border border-beige px-4">
              <input type="checkbox" name="contraindicaciones" value={x.clave} defaultChecked={marcadas.has(x.clave)} className="h-5 w-5 accent-alerta" />
              <span>{x.texto}</span>
            </label>
          ))}
        </div>
        <Campo etiqueta="Detalle (medicación, fechas…)" className="mt-4">
          <textarea name="contraindicaciones_detalle" rows={2} className="campo py-3" defaultValue={c.contraindicaciones_detalle ?? ""} />
        </Campo>
      </section>

      <section className="tarjeta flex flex-col gap-3 p-6">
        <h2 className="titulo text-2xl">Autorizaciones</h2>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="autoriza_datos" defaultChecked={c.autoriza_datos} className="mt-1 h-5 w-5 accent-bronce" />
          <span>Autoriza a Mía Nova a guardar y tratar sus datos personales y de salud para su atención (Ley 29733).</span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="autoriza_fotos_redes" defaultChecked={c.autoriza_fotos_redes} className="mt-1 h-5 w-5 accent-bronce" />
          <span>Autoriza usar sus fotos de antes y después en redes sociales.</span>
        </label>
      </section>

      <Mensaje r={r} />
      <div className="flex flex-wrap gap-3">
        <button className="boton-principal" disabled={enviando}>{enviando ? "Guardando…" : "Guardar clienta"}</button>
        <Link href={c.id ? `/clientas/${c.id}` : "/clientas"} className="boton-secundario">Cancelar</Link>
      </div>
    </form>
  );
}
