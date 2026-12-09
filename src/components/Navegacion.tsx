"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconoAgenda,
  IconoAjustes,
  IconoClientas,
  IconoInicio,
  IconoServicios,
} from "./Iconos";

const ENLACES = [
  { href: "/", texto: "Inicio", Icono: IconoInicio, soloAdmin: false },
  { href: "/agenda", texto: "Agenda", Icono: IconoAgenda, soloAdmin: false },
  { href: "/clientas", texto: "Clientas", Icono: IconoClientas, soloAdmin: false },
  { href: "/servicios", texto: "Servicios", Icono: IconoServicios, soloAdmin: false },
  { href: "/ajustes", texto: "Ajustes", Icono: IconoAjustes, soloAdmin: true },
];

function useEnlaces(esAdmin: boolean) {
  const ruta = usePathname();
  return ENLACES.filter((e) => esAdmin || !e.soloAdmin).map((e) => ({
    ...e,
    activo: e.href === "/" ? ruta === "/" : ruta.startsWith(e.href),
  }));
}

/** Menú lateral (tablet y ordenador). */
export function MenuLateral({ esAdmin }: { esAdmin: boolean }) {
  const enlaces = useEnlaces(esAdmin);
  return (
    <nav className="flex flex-col gap-1">
      {enlaces.map(({ href, texto, Icono, activo }) => (
        <Link
          key={href}
          href={href}
          className={`flex min-h-12 items-center gap-4 rounded-full px-5 transition ${
            activo
              ? "bg-marfil text-cacao shadow-[0_0_20px_-6px_rgb(233_211_168)]"
              : "text-marfil/85 hover:bg-marfil/10"
          }`}
        >
          <Icono className={`h-6 w-6 ${activo ? "text-bronce" : "text-brillo"}`} />
          <span className="etiqueta !text-[0.8rem]">{texto}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Menú inferior (móvil). */
export function MenuInferior({ esAdmin }: { esAdmin: boolean }) {
  const enlaces = useEnlaces(esAdmin);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-beige bg-marfil/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="flex justify-around">
        {enlaces.map(({ href, texto, Icono, activo }) => (
          <li key={href} className="flex-1">
            <Link
              href={href}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 ${
                activo ? "text-bronce" : "text-taupe"
              }`}
            >
              <Icono className="h-6 w-6" />
              <span className="text-[0.68rem] uppercase tracking-[0.12em]">{texto}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
