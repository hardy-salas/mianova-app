import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirSesion } from "@/lib/auth";
import { bonosDeClienta, obtenerMetodos, pendienteCita } from "@/lib/cobros";
import { FormCobro } from "@/components/FormCobro";
import { FormPrecioCita, FormUsarBono } from "./FormsCobro";
import { crearClienteServidor } from "@/lib/supabase/server";
import { mensajeRecordatorio } from "@/lib/agenda";
import { diaISO, fechaCorta, fechaLarga, horaCorta } from "@/lib/fechas";
import { type EstadoCita, soles, telefonoBonito } from "@/lib/formato";
import { AvisoContraindicaciones, BotonWhatsApp, Insignia } from "@/components/ui";
import { FormCita } from "../FormCita";
import { BotonesEstado } from "./BotonesEstado";

export const metadata = { title: "Cita · Mía Nova" };

export default async function DetalleCita({ params }: PageProps<"/agenda/[id]">) {
  const perfil = await exigirSesion();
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

  const [pendiente, bonos, metodos] = await Promise.all([pendienteCita(cita.id), bonosDeClienta(clienta.id), obtenerMetodos()]);
  const bonoActual = bonos.find((b) => b.id === cita.bono_id);
  const bonosUsables = bonos.filter((b) => b.activo || b.id === cita.bono_id);
  const precio = cita.precio !== null ? Number(cita.precio) : servicio ? Number(servicio.precio) : 0;
  const cerrada = cita.estado === "cancelada" || cita.estado === "no_asistio";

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

      <section className="tarjeta mt-6 p-6">
        <h2 className="titulo mb-4 text-2xl">Cobro</h2>
        {bonoActual ? (
          <p className="mb-4 text-lg">
            Se descuenta del bono <strong>{bonoActual.nombre}</strong> · quedan {bonoActual.restantes} de {bonoActual.sesiones} sesiones.
          </p>
        ) : (
          <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <p className="text-lg">Precio: <span className="titulo text-2xl">{soles(precio)}</span></p>
            {pendiente > 0 ? (
              <p className="text-lg text-alerta">Falta por cobrar: <span className="titulo text-2xl">{soles(pendiente)}</span></p>
            ) : precio > 0 ? (
              <p className="rounded-full bg-salvia/20 px-4 py-1 text-[#4f5d43]">Pagado ✓</p>
            ) : null}
          </div>
        )}
        {!bonoActual && pendiente > 0 && !cerrada && (
          <FormCobro
            clientaId={clienta.id}
            citaId={cita.id}
            pendiente={pendiente}
            metodos={metodos.filter((m) => m.activo).map((m) => m.nombre)}
            sugerirAdelanto={cita.estado === "reservada" || cita.estado === "confirmada"}
          />
        )}
        {bonosUsables.length > 0 && (
          <div className="mt-5 border-t border-beige pt-5">
            <p className="etiqueta mb-2 text-taupe">Usar un bono de la clienta</p>
            <FormUsarBono
              citaId={cita.id}
              actual={cita.bono_id}
              bonos={bonosUsables.map((b) => ({ id: b.id, texto: `${b.nombre} · quedan ${b.restantes}` }))}
            />
          </div>
        )}
        {perfil.rol === "admin" && !bonoActual && (
          <div className="mt-5 border-t border-beige pt-5">
            <FormPrecioCita citaId={cita.id} precio={cita.precio !== null ? Number(cita.precio) : null} />
          </div>
        )}
      </section>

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
