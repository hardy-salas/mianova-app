"use client";

import { useActionState, useState, useTransition } from "react";
import {
  cambiarContrasena,
  cambiarEstado,
  crearEmpleada,
  guardarInactividad,
  type Resultado,
} from "./acciones";

function Mensaje({ r }: { r: Resultado }) {
  if (r.error) return <p role="alert" className="rounded-2xl bg-alerta/10 px-4 py-3 text-alerta">{r.error}</p>;
  if (r.ok) return <p className="rounded-2xl bg-salvia/15 px-4 py-3 text-[#5d6b4f]">{r.ok}</p>;
  return null;
}

export function FormularioEmpleada() {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(crearEmpleada, {});
  return (
    <form action={accion} className="grid gap-4 md:grid-cols-3">
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Nombre</span>
        <input name="nombre" className="campo" required />
      </label>
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Usuario</span>
        <input name="usuario" className="campo" autoCapitalize="none" required />
      </label>
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Contraseña</span>
        <input name="contrasena" type="text" className="campo" autoComplete="off" required />
      </label>
      <div className="md:col-span-3 flex flex-col gap-3">
        <Mensaje r={r} />
        <button className="boton-principal self-start" disabled={enviando}>
          {enviando ? "Creando…" : "Crear empleada"}
        </button>
      </div>
    </form>
  );
}

export function AccionesUsuaria({ id, nombre, activa }: { id: string; nombre: string; activa: boolean }) {
  const [r, setR] = useState<Resultado>({});
  const [pendiente, iniciar] = useTransition();
  const [abierto, setAbierto] = useState(false);
  const [rc, accionClave, cambiando] = useActionState<Resultado, FormData>(cambiarContrasena, {});

  const alternar = () => {
    const pregunta = activa
      ? `¿Seguro que quieres desactivar a ${nombre}? No podrá entrar hasta que la vuelvas a activar.`
      : `¿Activar de nuevo a ${nombre}?`;
    if (!window.confirm(pregunta)) return;
    iniciar(async () => setR(await cambiarEstado(id, !activa)));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <button className="boton-secundario" onClick={() => setAbierto((v) => !v)}>
          Cambiar contraseña
        </button>
        <button className="boton-secundario" onClick={alternar} disabled={pendiente}>
          {activa ? "Desactivar" : "Activar"}
        </button>
      </div>
      {abierto && (
        <form action={accionClave} className="flex flex-col gap-3 md:flex-row">
          <input type="hidden" name="id" value={id} />
          <input name="contrasena" className="campo" placeholder="Nueva contraseña" autoComplete="off" required />
          <button className="boton-principal" disabled={cambiando}>Guardar</button>
        </form>
      )}
      <Mensaje r={rc} />
      <Mensaje r={r} />
    </div>
  );
}

export function FormularioInactividad({ minutos }: { minutos: number }) {
  const [r, accion, enviando] = useActionState<Resultado, FormData>(guardarInactividad, {});
  return (
    <form action={accion} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="etiqueta text-taupe">Minutos sin uso antes de cerrar la sesión</span>
        <input name="minutos" type="number" min={1} max={240} defaultValue={minutos} className="campo max-w-40" />
      </label>
      <Mensaje r={r} />
      <button className="boton-principal self-start" disabled={enviando}>Guardar</button>
    </form>
  );
}
