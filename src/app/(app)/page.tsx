import Link from "next/link";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO, fechaCorta, fechaLarga, horaCorta, isoADmy, limaADate, saludo, sumarDias } from "@/lib/fechas";
import { mensajeRecordatorio } from "@/lib/agenda";
import type { EstadoCita } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";
import { BotonWhatsApp, Insignia } from "@/components/ui";

export const metadata = { title: "Inicio · Mía Nova" };

type Cita = {
  id: string;
  inicio: string;
  estado: EstadoCita;
  clientas: { id: string; nombre: string; telefono: string | null; contraindicaciones: string[] | null } | null;
  servicios: { nombre: string } | null;
};

function Tarjeta({ titulo, children, oscura = false }: { titulo: string; children: React.ReactNode; oscura?: boolean }) {
  return (
    <section
      className={
        oscura
          ? "rounded-[1.5rem] bg-taupe p-6 text-marfil shadow-[0_10px_40px_-12px_rgb(233_211_168)]"
          : "tarjeta p-6"
      }
    >
      <h2 className={`etiqueta mb-4 ${oscura ? "text-brillo" : "text-bronce"}`}>{titulo}</h2>
      {children}
    </section>
  );
}

function ListaCitas({ citas, recordar }: { citas: Cita[]; recordar?: boolean }) {
  if (citas.length === 0) return <p className="text-taupe">No hay citas.</p>;
  return (
    <ul className="divide-y divide-beige">
      {citas.map((c) => {
        const inicio = new Date(c.inicio);
        const aviso = (c.clientas?.contraindicaciones?.length ?? 0) > 0;
        return (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <Link href={`/agenda/${c.id}`} className="min-w-0 flex-1">
              <p className="text-lg">
                <span className="titulo mr-2 text-bronce-oscuro">{horaCorta(inicio)}</span>
                {c.clientas?.nombre ?? "—"}
                {aviso && <span className="ml-2 text-alerta" title="Tiene contraindicaciones">⚠</span>}
              </p>
              <p className="text-sm text-taupe">{c.servicios?.nombre ?? "Sin servicio"}</p>
            </Link>
            <div className="flex items-center gap-2">
              <Insignia estado={c.estado} />
              {recordar && c.estado === "reservada" && (
                <BotonWhatsApp
                  telefono={c.clientas?.telefono}
                  mensaje={mensajeRecordatorio(c.clientas?.nombre ?? "", inicio, c.servicios?.nombre)}
                  texto="Recordar"
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default async function Inicio() {
  const perfil = await exigirSesion();
  const ahora = new Date();
  const hoy = diaISO(ahora);
  const manana = sumarDias(hoy, 1);
  const nombre = perfil.nombre.split(" ")[0];
  const supabase = await crearClienteServidor();

  const [{ data: dc }, { data: dk }] = await Promise.all([
    supabase
      .from("citas")
      .select("id, inicio, estado, clientas(id, nombre, telefono, contraindicaciones), servicios(nombre)")
      .gte("inicio", limaADate(hoy).toISOString())
      .lt("inicio", limaADate(sumarDias(hoy, 2)).toISOString())
      .neq("estado", "cancelada")
      .order("inicio"),
    supabase.from("clientas").select("id, nombre, telefono, fecha_nacimiento").not("fecha_nacimiento", "is", null),
  ]);
  const citas = (dc ?? []) as unknown as Cita[];
  const deHoy = citas.filter((c) => diaISO(new Date(c.inicio)) === hoy);
  const deManana = citas.filter((c) => diaISO(new Date(c.inicio)) === manana);

  const mes = hoy.slice(5, 7);
  const cumples = ((dk ?? []) as { id: string; nombre: string; telefono: string | null; fecha_nacimiento: string }[])
    .filter((c) => c.fecha_nacimiento.slice(5, 7) === mes)
    .sort((a, b) => a.fecha_nacimiento.slice(8).localeCompare(b.fecha_nacimiento.slice(8)));

  return (
    <>
      <Encabezado
        etiqueta={`${fechaLarga(ahora)} · ${fechaCorta(ahora)}`}
        titulo={`${saludo(ahora)}, ${nombre}`}
        texto="Este es el resumen de tu día en Mía Nova."
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Tarjeta titulo={`Citas de hoy · ${isoADmy(hoy)}`}>
          <ListaCitas citas={deHoy} />
          <Link href={`/agenda/nueva?fecha=${hoy}`} className="boton-secundario mt-4 inline-block">+ Nueva cita</Link>
        </Tarjeta>
        <Tarjeta titulo={`Citas de mañana · ${isoADmy(manana)}`}>
          <ListaCitas citas={deManana} recordar />
        </Tarjeta>
        <Tarjeta titulo="Cumpleaños de este mes">
          {cumples.length === 0 ? (
            <p className="text-taupe">Ninguna clienta cumple años este mes.</p>
          ) : (
            <ul className="divide-y divide-beige">
              {cumples.map((c) => {
                const esHoy = c.fecha_nacimiento.slice(5) === hoy.slice(5);
                return (
                  <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                    <Link href={`/clientas/${c.id}`}>
                      <p className={esHoy ? "text-bronce-oscuro" : ""}>
                        {esHoy && "🎂 "}{c.nombre}
                      </p>
                      <p className="text-sm text-taupe">Día {Number(c.fecha_nacimiento.slice(8))}{esHoy ? " · ¡hoy!" : ""}</p>
                    </Link>
                    <BotonWhatsApp
                      telefono={c.telefono}
                      mensaje={`¡Feliz cumpleaños, ${c.nombre.split(" ")[0]}! 🤍 Todo el equipo de Mía Nova te desea un día precioso.`}
                      texto="Felicitar"
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </Tarjeta>
        <Tarjeta titulo="Próximamente">
          <ul className="space-y-2 text-taupe">
            <li>Stock bajo de productos</li>
            <li>Seguimientos pendientes</li>
          </ul>
        </Tarjeta>

        {/* Solo se genera en el servidor para Hardy: la empleada nunca recibe este bloque */}
        {perfil.rol === "admin" && (
          <Tarjeta titulo="Resumen del mes · solo tú lo ves" oscura>
            <p className="titulo text-2xl">Ingresos, gastos y beneficio</p>
            <p className="mt-2 text-marfil/80">Llegará con los cobros y los gastos.</p>
          </Tarjeta>
        )}
      </div>
    </>
  );
}
