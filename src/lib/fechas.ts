export const ZONA = "America/Lima";

/** Fecha en formato dd/mm/aaaa, hora de Lima. */
export function fechaCorta(d: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: ZONA,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function fechaLarga(d: Date) {
  const texto = new Intl.DateTimeFormat("es-PE", {
    timeZone: ZONA,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(d);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function saludo(d: Date) {
  const hora = Number(
    new Intl.DateTimeFormat("es-PE", { timeZone: ZONA, hour: "numeric", hourCycle: "h23" }).format(d),
  );
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}
