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
