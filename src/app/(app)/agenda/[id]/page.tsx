import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { mensajeRecordatorio } from "@/lib/agenda";
import { diaISO, fechaCorta, fechaLarga, horaCorta } from "@/lib/fechas";
import { type EstadoCita, soles, telefonoBonito } from "@/lib/formato";
import { AvisoContraindicaciones, BotonWhatsApp, Insignia } from "@/components/ui";
import { FormCita } from "../FormCita";
import { BotonesEstado } from "./BotonesEstado";

export const metadata = { title: "Cita · Mía Nova" };

export default async function DetalleCita({ params }: PageProps<"/agenda/[id]">) {
  await exigirSesion();
  const { id } = await params;
  const supabase = await crearClienteServidor();
  const { data: cita } = await supabase
    .from("citas")
    .select("*, clientas(id, nombre, telefono, contraindicaciones, contraindicaciones_detalle), servicios(id, nombre, precio, duracion_min)")
    .eq("id", id)
    .maybeSingle();
  if (!cita) notFound();
  const { data: servicios } = await supabase.from("servicios").select("id, nombre, duracion_min, precio").eq("activo", true).order("nombre");

  const clienta = cita.clientas as { id: string; nombre: string; telefono: string | null; contraindicaciones: string[]; contraindicaciones_detalle: string | null };
  const servicio = cita.servicios as { id: string; nombre: string; precio: number; duracion_min: number } | null;
  const ini = new Date(cita.inicio);
  const fin = new Date(cita.fin);
  const duracion = Math.round((fin.getTime() - ini.getTime()) / 60000);

  return (
    <>
      <Link href={`/agenda?vista=dia&fecha=${diaISO(ini)}`} className="mb-4 inline-block text-sm text-bronce underline">‹ Volver a la agenda</Link>
      <div className="mb-6">
        <p className="etiqueta text-bronce">{fechaLarga(ini)} · {fechaCorta(ini)}</p>
        <h1 className="titulo mt-1 text-4xl md:text-5xl">{horaCorta(ini)} – {horaCorta(fin)}</h1>
        <div className="mt-2"><Insignia estado={cita.estado as EstadoCita} /></div>
      </div>

      <AvisoContraindicaciones claves={clienta.contraindicaciones} detalle={clienta.contraindicaciones_detalle} enlace={`/clientas/${clienta.id}`} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="tarjeta p-6">
          <p className="etiqueta text-taupe">Clienta</p>
          <Link href={`/clientas/${clienta.id}`} className="titulo text-3xl underline decoration-beige">{clienta.nombre}</Link>
          <p className="text-taupe">{telefonoBonito(clienta.telefono)}</p>
          <p className="etiqueta mt-4 text-taupe">Servicio</p>
          <p className="text-lg">{servicio ? `${servicio.nombre} · ${soles(servicio.precio)}` : "Sin servicio concreto"}</p>
          {cita.notas && <p className="mt-3 text-taupe">{cita.notas}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <BotonWhatsApp telefono={clienta.telefono} mensaje={mensajeRecordatorio(clienta.nombre, ini, servicio?.nombre)} texto="Enviar recordatorio" />
            <Link href={`/clientas/${clienta.id}`} className="boton-secundario">Anotar sesión en su ficha</Link>
          </div>
        </section>

        <section className="tarjeta p-6">
          <h2 className="titulo mb-4 text-2xl">Estado de la cita</h2>
          <BotonesEstado id={cita.id} actual={cita.estado as EstadoCita} />
        </section>
      </div>

      <section className="mt-6">
        <h2 className="titulo mb-3 text-2xl">Mover o cambiar la cita</h2>
        <FormCita
          modo="mover"
          servicios={servicios ?? []}
          valores={{
            id: cita.id,
            clienta_id: clienta.id,
            servicio_id: servicio?.id ?? null,
            fecha: diaISO(ini),
            hora: horaCorta(ini),
            notas: cita.notas,
            duracion_min: duracion,
          }}
        />
      </section>
    </>
  );
}
