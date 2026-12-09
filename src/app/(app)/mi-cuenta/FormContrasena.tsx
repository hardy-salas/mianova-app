"use client";

import { useActionState } from "react";
import { Mensaje } from "@/components/ui";
import { cambiarMiContrasena, type Resultado } from "./acciones";

export function FormContrasena() {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(cambiarMiContrasena, {});
  return (
    <form action={accion} className="flex max-w-md flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Nueva contraseña</span>
        <input name="nueva" type="password" className="campo" autoComplete="new-password" minLength={8} required />
      </label>
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Repite la nueva contraseña</span>
        <input name="repetir" type="password" className="campo" autoComplete="new-password" minLength={8} required />
      </label>
      <Mensaje r={r} />
      <button className="boton-principal self-start" disabled={enviando}>
        {enviando ? "Cambiando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}
