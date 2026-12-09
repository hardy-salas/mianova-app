"use client";

import { useActionState } from "react";
import { crearAdministradora, type EstadoConfig } from "./acciones";

export function FormularioConfiguracion() {
  const [estado, accion, enviando] = useActionState<EstadoConfig, FormData>(
    crearAdministradora,
    {},
  );
  return (
    <form action={accion} className="flex w-full flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Tu nombre</span>
        <input name="nombre" className="campo" defaultValue="Hardy Salas" required />
      </label>
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Usuario para entrar</span>
        <input name="usuario" className="campo" defaultValue="hardy" autoCapitalize="none" required />
      </label>
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Contraseña (mínimo 10 caracteres)</span>
        <input name="contrasena" type="password" className="campo" autoComplete="new-password" required />
      </label>
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Repite la contraseña</span>
        <input name="repetir" type="password" className="campo" autoComplete="new-password" required />
      </label>
      {estado.error && (
        <p role="alert" className="rounded-2xl bg-alerta/10 px-4 py-3 text-alerta">{estado.error}</p>
      )}
      <button type="submit" className="boton-principal mt-2" disabled={enviando}>
        {enviando ? "Creando…" : "Crear mi cuenta"}
      </button>
    </form>
  );
}
