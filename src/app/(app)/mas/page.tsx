import Link from "next/link";
import { exigirSesion } from "@/lib/auth";
import { Encabezado } from "@/components/Encabezado";
import { ENLACES } from "@/components/enlaces";

export const metadata = { title: "Más · Mía Nova" };

export default async function Mas() {
  const perfil = await exigirSesion();
  const esAdmin = perfil.rol === "admin";
  return (
    <>
      <Encabezado titulo="Más" />
      <ul className="grid gap-4 sm:grid-cols-2">
        {ENLACES.filter((e) => !e.principal && (esAdmin || !e.soloAdmin)).map(({ href, texto, Icono }) => (
          <li key={href}>
            <Link href={href} className="tarjeta flex items-center gap-4 p-5">
              <Icono className="h-8 w-8 text-bronce" />
              <span className="titulo text-2xl">{texto}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
