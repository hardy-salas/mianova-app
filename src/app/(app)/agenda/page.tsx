import Link from "next/link";
import { exigirSesion } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { obtenerBloqueados, obtenerHorario } from "@/lib/agenda";
import {
  diaISO, diaSemana, etiquetaDia, fechaLarga, horaAMinutos, horaCorta, limaADate, lunesDe, minutosAHora, nombreMes, sumarDias,
} from "@/lib/fechas";
import { ESTADOS_CITA, type EstadoCita } from "@/lib/formato";

export const metadata = { title: "Agenda · Mía Nova" };

type Cita = {
  id: string;
  inicio: string;
  fin: string;
  estado: EstadoCita;
  clientas: { nombre: string; contraindicaciones: string[] } | null;
  servicios: { nombre: string } | null;
};

const VISTAS = { dia: "Día", semana: "Semana", mes: "Mes" } as const;
type Vista = keyof typeof VISTAS;

function TarjetaCita({ c, compacta = false }: { c: Cita; compacta?: boolean }) {
  const ini = new Date(c.inicio);
  const fin = new Date(c.fin);
  const inactiva = c.estado === "cancelada" || c.estado === "no_asistio";
  const alerta = !!c.clientas?.contraindicaciones?.length;
  return (
    <Link
      href={`/agenda/${c.id}`}
      className={`block rounded-2xl border-l-4 p-3 transition hover:shadow-[0_0_18px_-6px_rgb(233_211_168)] ${
        inactiva ? "border-topo bg-beige/30 opacity-60" : "border-bronce bg-[#fbf8f3]"
      }`}
    >
      <p className={`text-sm ${inactiva ? "line-through" : ""}`}>
        <span className="font-medium">{horaCorta(ini)}</span>
        {!compacta && <span className="text-taupe"> – {horaCorta(fin)}</span>}
        {alerta && <span className="ml-1 text-alerta" title="Contraindicaciones">⚠</span>}
      </p>
      <p className={`${compacta ? "text-sm" : "titulo text-lg"} leading-tight`}>{c.clientas?.nombre ?? "—"}</p>
      {!compacta && (
        <p className="text-sm text-taupe">
          {c.servicios?.nombre ?? "Sin servicio"} · {ESTADOS_CITA[c.estado].texto}
        </p>
      )}
    </Link>
  );
}

export default async function Agenda({ searchParams }: PageProps<"/agenda">) {
  await exigirSesion();
  const sp = await searchParams;
  const hoy = diaISO(new Date());
  const vista: Vista = (typeof sp.vista === "string" && sp.vista in VISTAS ? sp.vista : "dia") as Vista;
  const fecha = typeof sp.fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha) ? sp.fecha : hoy;

  let desde: string, hasta: string, anterior: string, siguiente: string, titulo: string;
  if (vista === "dia") {
    desde = hasta = fecha;
    anterior = sumarDias(fecha, -1);
    siguiente = sumarDias(fecha, 1);
    titulo = fechaLarga(limaADate(fecha, "12:00"));
  } else if (vista === "semana") {
    desde = lunesDe(fecha);
    hasta = sumarDias(desde, 6);
    anterior = sumarDias(desde, -7);
    siguiente = sumarDias(desde, 7);
    titulo = `Semana del ${etiquetaDia(desde, { day: "numeric", month: "long" })}`;
  } else {
    desde = `${fecha.slice(0, 7)}-01`;
    const sig = new Date(`${desde}T12:00:00Z`);
    sig.setUTCMonth(sig.getUTCMonth() + 1);
    siguiente = sig.toISOString().slice(0, 10);
    hasta = sumarDias(siguiente, -1);
    const ant = new Date(`${desde}T12:00:00Z`);
    ant.setUTCMonth(ant.getUTCMonth() - 1);
    anterior = ant.toISOString().slice(0, 10);
    titulo = nombreMes(desde);
  }

  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("citas")
    .select("id, inicio, fin, estado, clientas(nombre, contraindicaciones), servicios(nombre)")
    .gte("inicio", limaADate(desde).toISOString())
    .lt("inicio", limaADate(sumarDias(hasta, 1)).toISOString())
    .order("inicio");
  const citas = (data ?? []) as unknown as Cita[];
  const porDia = new Map<string, Cita[]>();
  citas.forEach((c) => {
    const d = diaISO(new Date(c.inicio));
    porDia.set(d, [...(porDia.get(d) ?? []), c]);
  });
  const horario = await obtenerHorario();
  const bloqueados = await obtenerBloqueados(desde, hasta);

  const url = (v: Vista, f: string) => `/agenda?vista=${v}&fecha=${f}`;

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="etiqueta text-bronce">Agenda · una cabina</p>
          <h1 className="titulo mt-1 text-4xl md:text-5xl">{titulo}</h1>
        </div>
        <Link href={`/agenda/nueva?fecha=${vista === "dia" ? fecha : hoy}`} className="boton-principal">+ Nueva cita</Link>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex rounded-full border border-beige bg-[#fbf8f3] p-1">
          {(Object.keys(VISTAS) as Vista[]).map((v) => (
            <Link
              key={v}
              href={url(v, fecha)}
              className={`rounded-full px-4 py-2 text-sm uppercase tracking-widest ${vista === v ? "bg-bronce text-marfil" : "text-taupe"}`}
            >
              {VISTAS[v]}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Link href={url(vista, anterior)} className="boton-secundario !min-h-10 !px-4" aria-label="Anterior">‹</Link>
          <Link href={url(vista, hoy)} className="boton-secundario !min-h-10">Hoy</Link>
          <Link href={url(vista, siguiente)} className="boton-secundario !min-h-10 !px-4" aria-label="Siguiente">›</Link>
        </div>
      </div>

      {vista === "dia" && (() => {
        const h = horario.get(diaSemana(fecha));
        const lista = porDia.get(fecha) ?? [];
        const cerrado = bloqueados.get(fecha) ?? (!h?.abierto ? "Cerrado según el horario" : null);
        if (cerrado && !lista.length)
          return <p className="tarjeta p-8 text-center text-taupe">{cerrado}. ¡Día de descanso! 🌿</p>;
        const abre = horaAMinutos(h?.abre ?? "09:00");
        const cierra = horaAMinutos(h?.cierra ?? "19:00");
        const di = h?.descanso_inicio ? horaAMinutos(h.descanso_inicio) : null;
        const df = h?.descanso_fin ? horaAMinutos(h.descanso_fin) : null;
        const activas = lista.filter((c) => c.estado !== "cancelada" && c.estado !== "no_asistio");
        const minutosDe = (iso: string) => horaAMinutos(horaCorta(new Date(iso)));
        const filas: React.ReactNode[] = [];
        const mostradas = new Set<string>();
        // Citas antes de la apertura
        lista.filter((c) => minutosDe(c.inicio) < abre).forEach((c) => { mostradas.add(c.id); filas.push(<TarjetaCita key={c.id} c={c} />); });
        for (let m = abre; m < cierra; m += 30) {
          const enHueco = lista.filter((c) => !mostradas.has(c.id) && minutosDe(c.inicio) < m + 30 && minutosDe(c.inicio) >= m);
          enHueco.forEach((c) => { mostradas.add(c.id); filas.push(<TarjetaCita key={c.id} c={c} />); });
          const ocupado = activas.some((c) => minutosDe(c.inicio) <= m && minutosDe(c.fin) > m);
          const descanso = di !== null && df !== null && m >= di && m < df;
          if (descanso) {
            if (m === di) filas.push(<p key={`d${m}`} className="rounded-2xl bg-beige/40 px-4 py-3 text-sm text-taupe">{minutosAHora(di)} – {minutosAHora(df!)} · Descanso</p>);
          } else if (!ocupado && !enHueco.some((c) => c.estado !== "cancelada" && c.estado !== "no_asistio")) {
            filas.push(
              <Link key={`l${m}`} href={`/agenda/nueva?fecha=${fecha}&hora=${minutosAHora(m)}`}
                className="flex items-center justify-between rounded-2xl border border-dashed border-beige px-4 py-3 text-sm text-taupe transition hover:border-bronce hover:text-bronce">
                <span>{minutosAHora(m)}</span><span>+ Reservar</span>
              </Link>,
            );
          }
        }
        lista.filter((c) => !mostradas.has(c.id)).forEach((c) => filas.push(<TarjetaCita key={c.id} c={c} />));
        return (
          <div className="flex flex-col gap-2">
            {cerrado && <p className="rounded-2xl bg-alerta/10 px-4 py-3 text-alerta">{cerrado}</p>}
            {filas}
          </div>
        );
      })()}

      {vista === "semana" && (
        <div className="-mx-5 overflow-x-auto px-5">
          <div className="grid min-w-[56rem] grid-cols-7 gap-3">
            {Array.from({ length: 7 }, (_, i) => sumarDias(desde, i)).map((d) => {
              const h = horario.get(diaSemana(d));
              const cerrado = bloqueados.has(d) || !h?.abierto;
              return (
                <div key={d} className={`flex min-h-48 flex-col gap-2 rounded-2xl p-2 ${d === hoy ? "bg-brillo/30" : cerrado ? "bg-beige/30" : "bg-[#fbf8f3]"}`}>
                  <Link href={url("dia", d)} className="px-1 text-center">
                    <span className="etiqueta block text-taupe">{etiquetaDia(d, { weekday: "short" })}</span>
                    <span className="titulo text-2xl">{Number(d.slice(8))}</span>
                  </Link>
                  {(porDia.get(d) ?? []).map((c) => <TarjetaCita key={c.id} c={c} compacta />)}
                  {cerrado && !(porDia.get(d) ?? []).length && <p className="text-center text-xs text-taupe">Cerrado</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {vista === "mes" && (() => {
        const inicioCuadricula = lunesDe(desde);
        const dias: string[] = [];
        for (let d = inicioCuadricula; d <= hasta || diaSemana(d) !== 1; d = sumarDias(d, 1)) dias.push(d);
        return (
          <div className="tarjeta p-3 md:p-5">
            <div className="mb-2 grid grid-cols-7 text-center">
              {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((n) => <span key={n} className="etiqueta text-taupe">{n}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {dias.map((d) => {
                const delMes = d.slice(0, 7) === desde.slice(0, 7);
                const n = (porDia.get(d) ?? []).filter((c) => c.estado !== "cancelada").length;
                const cerrado = bloqueados.has(d) || !horario.get(diaSemana(d))?.abierto;
                return (
                  <Link key={d} href={url("dia", d)}
                    className={`flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition hover:bg-brillo/40 ${
                      !delMes ? "opacity-30" : ""} ${d === hoy ? "ring-2 ring-bronce" : ""} ${cerrado ? "bg-beige/40 text-taupe" : ""}`}>
                    <span>{Number(d.slice(8))}</span>
                    {n > 0 && <span className="mt-1 rounded-full bg-bronce px-2 text-xs text-marfil">{n}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })()}
    </>
  );
}
