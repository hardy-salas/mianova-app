import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO, edad, fechaCorta, horaCorta, isoADmy } from "@/lib/fechas";
import { type EstadoCita, telefonoBonito } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";
import { AvisoContraindicaciones, BotonWhatsApp, Insignia, Vacio } from "@/components/ui";
import { SubirArchivo } from "@/components/SubirArchivo";
import { FormSesion } from "./FormSesion";
import { FormVenderBono } from "./FormVenderBono";
import { FormCobro } from "@/components/FormCobro";
import { bonosDeClienta, obtenerMetodos } from "@/lib/cobros";
import { soles } from "@/lib/formato";
import { BotonBorrarClienta } from "./BotonBorrar";

export const metadata = { title: "Ficha · Mía Nova" };

function Dato({ k, v }: { k: string; v: React.ReactNode }) {
  if (v === null || v === undefined || v === "") return null;
  return (
    <div>
      <dt className="etiqueta text-taupe">{k}</dt>
      <dd className="mt-1">{v}</dd>
    </div>
  );
}

type Doc = { id: string; tipo: string; ruta: string; nombre: string | null; sesion_id: string | null; creado_en: string };

export default async function FichaClienta({ params }: PageProps<"/clientas/[id]">) {
  const perfil = await exigirSesion();
  const { id } = await params;
  const supabase = await crearClienteServidor();
  const { data: c } = await supabase.from("clientas").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();

  const [{ data: sesiones }, { data: docs }, { data: citas }, { data: servicios }] = await Promise.all([
    supabase.from("sesiones").select("*, servicios(nombre)").eq("clienta_id", id).order("fecha", { ascending: false }),
    supabase.from("documentos").select("id, tipo, ruta, nombre, sesion_id, creado_en").eq("clienta_id", id).order("creado_en"),
    supabase.from("citas").select("id, inicio, estado, servicios(nombre)").eq("clienta_id", id).order("inicio", { ascending: false }).limit(20),
    supabase.from("servicios").select("id, nombre").eq("activo", true).order("nombre"),
  ]);
  const [bonos, metodos, { data: tipos }, { data: cartuchos }] = await Promise.all([
    bonosDeClienta(id),
    obtenerMetodos(),
    supabase.from("bonos_tipos").select("id, nombre, sesiones, precio").eq("activo", true).order("nombre"),
    supabase.from("cartuchos").select("id, nombre, disparos_totales, disparos_usados").eq("activo", true).order("fecha_alta"),
  ]);
  const nombresMetodos = metodos.filter((m) => m.activo).map((m) => m.nombre);

  const documentos = (docs ?? []) as Doc[];
  const urls = new Map<string, string>();
  if (documentos.length) {
    const { data: firmadas } = await supabase.storage.from("clientas").createSignedUrls(documentos.map((d) => d.ruta), 3600);
    firmadas?.forEach((f) => f.path && f.signedUrl && urls.set(f.path, f.signedUrl));
  }
  const consentimientos = documentos.filter((d) => d.tipo === "consentimiento");
  const fotosDe = (sesionId: string | null, tipo: string) => documentos.filter((d) => d.sesion_id === sesionId && d.tipo === tipo);

  const nombre = c.nombre.split(" ")[0];
  const e = edad(c.fecha_nacimiento);
  const ahora = new Date().toISOString();

  return (
    <>
      <Encabezado etiqueta="Ficha de clienta" titulo={c.nombre} />
      <AvisoContraindicaciones claves={c.contraindicaciones} detalle={c.contraindicaciones_detalle} />

      <div className="mb-6 flex flex-wrap gap-3">
        <BotonWhatsApp telefono={c.telefono} mensaje={`Hola ${nombre} ✨ Te escribimos de Mía Nova. `} />
        <Link href={`/agenda/nueva?clienta=${c.id}`} className="boton-principal">+ Nueva cita</Link>
        <Link href={`/clientas/${c.id}/editar`} className="boton-secundario">Editar ficha</Link>
        {perfil.rol === "admin" && (
          <Link href={`/presupuestos/nuevo?clienta=${c.id}`} className="boton-secundario">Presupuesto</Link>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="tarjeta p-6">
          <h2 className="titulo mb-4 text-2xl">Datos</h2>
          <dl className="grid grid-cols-2 gap-4">
            <Dato k="Teléfono" v={telefonoBonito(c.telefono)} />
            <Dato k="Correo" v={c.email} />
            <Dato k="DNI" v={c.dni} />
            <Dato k="Nacimiento" v={c.fecha_nacimiento ? `${isoADmy(c.fecha_nacimiento)}${e !== null ? ` (${e} años)` : ""}` : null} />
            <Dato k="Nos conoció por" v={c.como_nos_conocio} />
            <Dato k="Autorizaciones" v={`${c.autoriza_datos ? "Datos ✓" : "Datos ✗"} · ${c.autoriza_fotos_redes ? "Fotos en redes ✓" : "Fotos en redes ✗"}`} />
          </dl>
          {c.notas && <p className="mt-4 text-taupe">{c.notas}</p>}
        </section>

        <section className="tarjeta p-6">
          <h2 className="titulo mb-4 text-2xl">Evaluación</h2>
          <dl className="grid grid-cols-2 gap-4">
            <Dato k="Tipo de piel" v={c.tipo_piel} />
            <Dato k="Zonas" v={c.zonas} />
            <Dato k="Alergias" v={c.alergias} />
          </dl>
          {c.objetivos && (
            <div className="mt-4"><dt className="etiqueta text-taupe">Objetivos</dt><dd className="mt-1">{c.objetivos}</dd></div>
          )}
          {!c.tipo_piel && !c.zonas && !c.objetivos && !c.alergias && <p className="text-taupe">Sin rellenar todavía.</p>}
        </section>

        <section className="tarjeta p-6">
          <h2 className="titulo mb-4 text-2xl">Consentimiento informado</h2>
          {consentimientos.length === 0 ? (
            <p className="mb-4 text-alerta">Falta subir el consentimiento firmado.</p>
          ) : (
            <ul className="mb-4 space-y-2">
              {consentimientos.map((d) => (
                <li key={d.id}>
                  <a href={urls.get(d.ruta)} target="_blank" rel="noopener noreferrer" className="text-bronce underline">
                    {d.nombre ?? "Consentimiento"} · {fechaCorta(new Date(d.creado_en))}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <SubirArchivo clientaId={c.id} tipo="consentimiento" texto="Subir foto o PDF firmado" aceptar="image/*,application/pdf" />
        </section>

        <section className="tarjeta p-6">
          <h2 className="titulo mb-4 text-2xl">Citas</h2>
          {!citas?.length ? (
            <p className="text-taupe">Sin citas todavía.</p>
          ) : (
            <ul className="divide-y divide-beige">
              {citas.map((ci) => {
                const d = new Date(ci.inicio);
                const servicio = (ci.servicios as unknown as { nombre: string } | null)?.nombre;
                return (
                  <li key={ci.id}>
                    <Link href={`/agenda/${ci.id}`} className="flex items-center justify-between gap-3 py-3">
                      <span>
                        {fechaCorta(d)} · {horaCorta(d)} {servicio ? `· ${servicio}` : ""}
                        {ci.inicio > ahora && <span className="ml-2 text-xs text-bronce">PRÓXIMA</span>}
                      </span>
                      <Insignia estado={ci.estado as EstadoCita} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="tarjeta mt-6 p-6">
        <h2 className="titulo mb-4 text-2xl">Bonos</h2>
        {bonos.length === 0 && <p className="mb-4 text-taupe">No tiene bonos.</p>}
        <div className="mb-4 space-y-4">
          {bonos.map((b) => (
            <article key={b.id} className={`rounded-2xl border p-4 ${b.activo ? "border-bronce/40" : "border-beige opacity-70"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="titulo text-xl">{b.nombre}</p>
                <p className="text-sm text-taupe">
                  Comprado el {isoADmy(b.fecha_compra)}{b.caduca ? ` · ${b.caducado ? "caducó" : "caduca"} el ${isoADmy(b.caduca)}` : ""}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5" aria-label={`${b.realizadas} realizadas, ${b.reservadas} reservadas, ${b.restantes} libres`}>
                {Array.from({ length: b.sesiones }, (_, i) => (
                  <span
                    key={i}
                    className={`h-4 w-4 rounded-full border ${
                      i < b.realizadas ? "border-bronce bg-bronce" : i < b.realizadas + b.reservadas ? "border-bronce bg-brillo" : "border-topo"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-sm">
                {b.realizadas} hechas · {b.reservadas} reservadas · <strong>quedan {b.restantes}</strong>
              </p>
              {b.pendiente > 0 ? (
                <div className="mt-3">
                  <p className="mb-2 text-alerta">Falta por cobrar: {soles(b.pendiente)}</p>
                  <FormCobro clientaId={c.id} bonoId={b.id} pendiente={b.pendiente} metodos={nombresMetodos} />
                </div>
              ) : (
                <p className="mt-2 text-sm text-[#4f5d43]">Pagado ✓</p>
              )}
            </article>
          ))}
        </div>
        <FormVenderBono
          clientaId={c.id}
          tipos={(tipos ?? []).map((t) => ({ id: t.id, texto: `${t.nombre} · ${t.sesiones} sesiones · ${soles(t.precio)}` }))}
        />
      </section>

      <section className="tarjeta mt-6 p-6">
        <h2 className="titulo mb-1 text-2xl">Historial de sesiones</h2>
        <p className="mb-4 text-taupe">Zona, profundidad, disparos y observaciones de cada sesión, con sus fotos de antes y después.</p>
        <FormSesion
          clientaId={c.id}
          servicios={servicios ?? []}
          hoy={diaISO(new Date())}
          cartuchos={(cartuchos ?? []).map((k) => ({ id: k.id, texto: `${k.nombre} · quedan ${k.disparos_totales - k.disparos_usados} disparos` }))}
        />
        <div className="mt-6 space-y-5">
          {!sesiones?.length && <Vacio>Aún no hay sesiones anotadas.</Vacio>}
          {sesiones?.map((s) => {
            const servicio = (s.servicios as unknown as { nombre: string } | null)?.nombre;
            return (
              <article key={s.id} className="rounded-2xl border border-beige p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="titulo text-xl">{isoADmy(s.fecha)}{servicio ? ` · ${servicio}` : ""}</p>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
                  <Dato k="Zona" v={s.zona} />
                  <Dato k="Profundidad" v={s.profundidad} />
                  <Dato k="Disparos" v={s.disparos} />
                  <Dato k="Parámetros" v={s.parametros} />
                </dl>
                {s.observaciones && <p className="mt-3 text-taupe">{s.observaciones}</p>}
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {(["antes", "despues"] as const).map((tipo) => (
                    <div key={tipo}>
                      <p className="etiqueta mb-2 text-taupe">{tipo === "antes" ? "Antes" : "Después"}</p>
                      <div className="mb-2 flex flex-wrap gap-2">
                        {fotosDe(s.id, tipo).map((d) => (
                          <a key={d.id} href={urls.get(d.ruta)} target="_blank" rel="noopener noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={urls.get(d.ruta)} alt={`Foto ${tipo}`} className="h-24 w-24 rounded-xl object-cover" />
                          </a>
                        ))}
                      </div>
                      <SubirArchivo clientaId={c.id} sesionId={s.id} tipo={tipo} texto={`+ Foto ${tipo === "antes" ? "de antes" : "de después"}`} />
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {perfil.rol === "admin" && (
        <div className="mt-8"><BotonBorrarClienta id={c.id} nombre={c.nombre} /></div>
      )}
    </>
  );
}
