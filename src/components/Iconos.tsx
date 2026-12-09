/** Iconos de línea fina, en el estilo de la identidad de marca. */
type P = { className?: string };
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.3,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export const IconoInicio = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M14.5 3.6A8.5 8.5 0 1 0 20.4 14" />
    <circle cx="19" cy="5" r="1" fill="currentColor" stroke="none" />
  </svg>
);
export const IconoAgenda = ({ className }: P) => (
  <svg {...base} className={className}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);
export const IconoClientas = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M12 3.5c-2 2.5-2 5.5 0 8 2-2.5 2-5.5 0-8Z" />
    <path d="M12 11.5c-3-.8-5.6.2-7.5 2.5 3 1 5.6.3 7.5-2.5Zm0 0c3-.8 5.6.2 7.5 2.5-3 1-5.6.3-7.5-2.5Z" />
    <path d="M5 18.5c4 1.5 10 1.5 14 0" />
  </svg>
);
export const IconoServicios = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M12 7c.6 3 2 4.4 5 5-3 .6-4.4 2-5 5-.6-3-2-4.4-5-5 3-.6 4.4-2 5-5Z" />
  </svg>
);
export const IconoAjustes = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M5 20c0-7 4-13 14-15-1 9-6 14-14 15Z" />
    <path d="M5 20c3-4 6-7 10-10" />
  </svg>
);
export const IconoSalir = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14" />
    <path d="M10 8l-4 4 4 4M6 12h10" />
  </svg>
);
export const IconoCobros = ({ className }: P) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 1.9 0 2.7 5.2 1.4 5.2 4.2 0 1.1-1.1 1.9-2.7 1.9-1.2 0-2.2-.5-2.7-1.3M12 6.5V8M12 16v1.5" />
  </svg>
);
export const IconoPresupuestos = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M7 3.5h7l4 4v13H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5Z" />
    <path d="M14 3.5v4h4M9 12h6M9 15.5h6" />
  </svg>
);
export const IconoMas = ({ className }: P) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="8.5" cy="12" r=".9" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="12" r=".9" fill="currentColor" stroke="none" />
  </svg>
);
export const IconoGastos = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3Z" />
    <path d="M9 8.5h6M9 12h6M9 15.5h3" />
  </svg>
);
export const IconoBalances = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M4 20h16" />
    <path d="M7 16v-4M12 16V8M17 16v-6" />
  </svg>
);
export const IconoCalculadora = ({ className }: P) => (
  <svg {...base} className={className}>
    <rect x="5" y="3.5" width="14" height="17" rx="3" />
    <path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01" strokeWidth="2" />
  </svg>
);
export const IconoInventario = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M9 3.5h6v3l1.5 2v11a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-11L9 6.5Z" />
    <path d="M9 6.5h6M7.5 12h9" />
  </svg>
);
export const IconoSeguimiento = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
  </svg>
);
