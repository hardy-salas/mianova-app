"use client";

import { useEffect } from "react";

/** Activa el modo "app instalable" (añadir a pantalla de inicio). */
export function RegistrarServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
