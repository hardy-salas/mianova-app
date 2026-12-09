import Link from "next/link";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO } from "@/lib/fechas";
import { seguimientosPendientes, TITULOS, type TipoSeguimiento } from "@/lib/seguimiento";
import { Encabezado } from "@/components/Encabezado";
import { BotonWhatsApp } from "@/components/ui";
import { BotonHecho } from "./BotonHecho";

export const metadata = { title: "Seguimiento · Mía Nova" };

const ORDEN: TipoSeguimiento[] = ["dia7", "dia30", "hifu", "inactiva"];

function hace(dias: number) {
  if (dias < 60) return `hace ${dias} días`;
  return `hace ${Math.round(dias / 30)} meses`;
}

export default async function Seguimiento() {
  await exigirSesion();
  const pendientes = await seguimientosPendientes();
  const supabase = await crearClienteServidor();
  const { data: dk } = await supabase.from("clientas").select("id, nombre, telefono, fecha_nacimiento").not("fecha_nacimiento", "is", null);
  const hoy = diaISO(new Date());
  const cumples = (dk ?? [])
    .filter((c) => c.fecha_nacimiento.slice(5, 7) === hoy.slice(5, 7))
    .sort((a, b) => a.fecha_nacimiento.slice(8).localeCompare(b.fecha_nacimiento.slice(8)));

  return (
    <>
      <Encabezado
        etiqueta="Fidelización"
        titulo="Seguimiento"
        texto="Mensajes ya escritos para cuidar a cada clienta. Envía el WhatsApp y marca «Hecho»."
      />

      {ORDEN.map((tipo) => {
        const lista = pendientes.filter((p) => p.tipo === tipo);
        return (
          <section key={tipo} className="tarjeta mb-6 p-6">
            <h2 className="titulo text-2xl">{TITULOS[tipo].titulo} {lista.length > 0 && <span className="text-bronce">· {lista.length}</span>}</h2>
            <p className="mb-4 text-taupe">{TITULOS[tipo].texto}</p>
            {lista.length === 0 ? (
              <p className="text-[#4f5d43]">Nada pendiente ✓</p>
            ) : (
              <ul className="divide-y divide-beige">
                {lista.map((p) => (
                  <li key={p.clave} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <Link href={`/clientas/${p.clienta_id}`} className="min-w-0">
                      <p className="text-lg">{p.nombre}</p>
                      <p className="text-sm text-taupe">{p.servicio ?? "Tratamiento"} · {hace(p.dias)}</p>
                    </Link>
                    <div className="flex flex-wrap gap-2">
                      <BotonWhatsApp telefono={p.telefono} mensaje={p.mensaje} texto="Escribir" />
                      <BotonHecho clientaId={p.clienta_id} citaId={p.cita_id} tipo={p.tipo} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <section className="tarjeta p-6">
        <h2 className="titulo mb-4 text-2xl">Cumpleaños del mes</h2>
        {cumples.length === 0 ? (
          <p className="text-taupe">Ninguna clienta cumple años este mes.</p>
        ) : (
          <ul className="divide-y divide-beige">
            {cumples.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                <Link href={`/clientas/${c.id}`}>
                  {c.fecha_nacimiento.slice(5) === hoy.slice(5) && "🎂 "}{c.nombre}
                  <span className="block text-sm text-taupe">Día {Number(c.fecha_nacimiento.slice(8))}</span>
                </Link>
                <BotonWhatsApp
                  telefono={c.telefono}
                  mensaje={`¡Feliz cumpleaños, ${c.nombre.split(" ")[0]}! 🤍 Todo el equipo de Mía Nova te desea un día precioso, lleno de luz.\n\nMás libre. Más natural. Más tú.`}
                  texto="Felicitar"
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
