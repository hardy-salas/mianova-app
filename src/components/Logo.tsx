/**
 * Símbolo de Mía Nova: el círculo abierto (evolución, una nueva etapa) y el
 * punto (la esencia de cada clienta).
 */
export function Simbolo({
  className = "",
  trazo = 1.6,
}: {
  className?: string;
  trazo?: number;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M60.4 11.4 A40 40 0 1 0 63.7 87.6"
        stroke="currentColor"
        strokeWidth={trazo}
        strokeLinecap="round"
      />
      <circle cx="80" cy="20" r="3.4" fill="currentColor" />
    </svg>
  );
}

export function LogoCompleto({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <Simbolo className="h-28 w-28 text-bronce" trazo={1.3} />
      <p className="titulo mt-3 text-4xl tracking-[0.3em] text-cacao">
        MÍA NOVA
      </p>
      <p className="etiqueta mt-3 text-taupe">Estética avanzada</p>
      <p className="etiqueta mt-1 text-taupe">Facial y corporal</p>
      <span className="my-4 block h-px w-10 bg-topo" />
      <p className="titulo text-lg italic text-taupe">
        Más libre. Más natural. Más tú.
      </p>
    </div>
  );
}

export function Cargando({ texto = "Un momento…" }: { texto?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-taupe">
      <Simbolo className="cargando h-12 w-12 text-bronce" />
      <p className="etiqueta">{texto}</p>
    </div>
  );
}
