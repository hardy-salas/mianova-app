"use client";

import { useActionState } from "react";
import { entrar, type EstadoEntrar } from "./acciones";
import { CLAVE_ACTIVIDAD } from "@/components/CierreAutomatico";

export function FormularioEntrar() {
  const [estado, accion, enviando] = useActionState<EstadoEntrar, FormData>(
    entrar,
    {},
  );

  return (
    <form
      action={accion}
      onSubmit={() => localStorage.setItem(CLAVE_ACTIVIDAD, String(Date.now()))}
      className="flex w-full flex-col gap-4"
    >
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Usuario</span>
        <input
          name="usuario"
          className="campo"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Contraseña</span>
        <input
          name="contrasena"
          type="password"
          className="campo"
          autoComplete="current-password"
          required
        />
      </label>
      {estado.error && (
        <p role="alert" className="rounded-2xl bg-alerta/10 px-4 py-3 text-alerta">
          {estado.error}
        </p>
      )}
      <button type="submit" className="boton-principal mt-2" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
