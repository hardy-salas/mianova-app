import Link from "next/link";
import { ESTADOS_CITA, type EstadoCita, enlaceWhatsApp, textoContraindicacion } from "@/lib/formato";

export function Etiqueta({ children }: { children: React.ReactNode }) {
  return <span className="etiqueta text-taupe">{children}</span>;
}

export function Campo({
  etiqueta,
  children,
  className = "",
}: {
  etiqueta: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-2 ${className}`}>
      <Etiqueta>{etiqueta}</Etiqueta>
      {children}
    </label>
  );
}

export function Mensaje({ r }: { r: { ok?: string; error?: string } }) {
  if (r.error)
    return <p role="alert" className="rounded-2xl bg-alerta/10 px-4 py-3 text-alerta">{r.error}</p>;
  if (r.ok) return <p className="rounded-2xl bg-salvia/15 px-4 py-3 text-[#4f5d43]">{r.ok}</p>;
  return null;
}

export function Insignia({ estado }: { estado: EstadoCita }) {
  const e = ESTADOS_CITA[estado];
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs uppercase tracking-widest ${e.clase}`}>
      {e.texto}
    </span>
  );
}

export function IconoWhatsApp({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.4} aria-hidden="true">
      <path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z" strokeLinejoin="round" />
      <path d="M9 9.5c.3 2 2.5 4.3 5 5l1.2-1.2 1.8.9c-.3 1.3-1.4 1.8-2.4 1.6-3.3-.6-6-3.4-6.5-6.4-.2-1 .4-2.1 1.6-2.3l.9 1.8z" strokeLinejoin="round" />
    </svg>
  );
}

export function BotonWhatsApp({
  telefono,
  mensaje,
  texto = "WhatsApp",
  className = "",
}: {
  telefono: string | null | undefined;
  mensaje: string;
  texto?: string;
  className?: string;
}) {
  const url = enlaceWhatsApp(telefono, mensaje);
  if (!url)
    return (
      <span className={`boton-secundario cursor-not-allowed opacity-50 ${className}`} title="Falta un teléfono válido">
        <IconoWhatsApp /> Sin teléfono
      </span>
    );
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-salvia px-5 text-marfil transition hover:bg-[#7a8a6b] ${className}`}
    >
      <IconoWhatsApp /> {texto}
    </a>
  );
}

/** Aviso rojo bien visible si la clienta tiene contraindicaciones. */
export function AvisoContraindicaciones({
  claves,
  detalle,
  enlace,
}: {
  claves: string[] | null | undefined;
  detalle?: string | null;
  enlace?: string;
}) {
  if (!claves?.length && !detalle) return null;
  return (
    <div role="alert" className="mb-6 rounded-[1.25rem] border-2 border-alerta bg-alerta/10 p-5 text-alerta">
      <p className="etiqueta !text-alerta">⚠ Atención: contraindicaciones</p>
      {!!claves?.length && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {claves.map((c) => (
            <li key={c} className="rounded-full bg-alerta px-3 py-1 text-sm text-white">
              {textoContraindicacion(c)}
            </li>
          ))}
        </ul>
      )}
      {detalle && <p className="mt-3 text-cacao">{detalle}</p>}
      {enlace && (
        <Link href={enlace} className="mt-3 inline-block underline">
          Ver la ficha completa
        </Link>
      )}
    </div>
  );
}

export function Vacio({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl bg-beige/40 px-5 py-6 text-center text-taupe">{children}</p>;
}
