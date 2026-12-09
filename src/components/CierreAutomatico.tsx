"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const CLAVE_ACTIVIDAD = "mianova:ultima-actividad";
const AVISO_SEGUNDOS = 60;

function cerrarSesion() {
  localStorage.removeItem(CLAVE_ACTIVIDAD);
  const form = document.createElement("form");
  form.method = "post";
  form.action = "/salir?motivo=inactividad";
  document.body.appendChild(form);
  form.submit();
}

/**
 * Cierra la sesión tras X minutos sin tocar la pantalla (Hardy lo elige en
 * Ajustes). Un minuto antes avisa con "¿Sigues ahí?". También funciona si se
 * cierra la app y se vuelve a abrir más tarde.
 */
export function CierreAutomatico({ minutos }: { minutos: number }) {
  const limite = minutos * 60 * 1000;
  const [segundosRestantes, setSegundosRestantes] = useState<number | null>(null);
  const ultimoGuardado = useRef(0);

  const registrarActividad = useCallback((forzar = false) => {
    const ahora = Date.now();
    if (!forzar && ahora - ultimoGuardado.current < 5000) return;
    ultimoGuardado.current = ahora;
    localStorage.setItem(CLAVE_ACTIVIDAD, String(ahora));
    setSegundosRestantes(null);
  }, []);

  const comprobar = useCallback(() => {
    const ultima = Number(localStorage.getItem(CLAVE_ACTIVIDAD) ?? 0);
    if (!ultima) return;
    const restante = limite - (Date.now() - ultima);
    if (restante <= 0) cerrarSesion();
    else if (restante <= AVISO_SEGUNDOS * 1000) setSegundosRestantes(Math.ceil(restante / 1000));
    else setSegundosRestantes(null);
  }, [limite]);

  useEffect(() => {
    const ultima = Number(localStorage.getItem(CLAVE_ACTIVIDAD) ?? 0);
    if (ultima && Date.now() - ultima > limite) {
      cerrarSesion();
      return;
    }
    registrarActividad(true);

    const alActuar = () => registrarActividad();
    const eventos = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    eventos.forEach((e) => window.addEventListener(e, alActuar, { passive: true }));
    const alVolver = () => document.visibilityState === "visible" && comprobar();
    document.addEventListener("visibilitychange", alVolver);
    const intervalo = window.setInterval(comprobar, 1000);

    return () => {
      eventos.forEach((e) => window.removeEventListener(e, alActuar));
      document.removeEventListener("visibilitychange", alVolver);
      window.clearInterval(intervalo);
    };
  }, [limite, registrarActividad, comprobar]);

  if (segundosRestantes === null) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-cacao/30 p-6 backdrop-blur-sm">
      <div className="tarjeta w-full max-w-sm p-8 text-center">
        <p className="titulo text-3xl">¿Sigues ahí?</p>
        <p className="mt-3 text-taupe">
          Por seguridad cerraremos la sesión en {segundosRestantes} segundos.
        </p>
        <button className="boton-principal mt-6 w-full" onClick={() => registrarActividad(true)}>
          Sigo aquí
        </button>
      </div>
    </div>
  );
}
