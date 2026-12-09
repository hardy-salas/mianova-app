// Perú no tiene horario de verano: Lima es siempre UTC-5.
export const ZONA = "America/Lima";
const OFFSET = "-05:00";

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

export function horaCorta(d: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: ZONA,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);
}

export function saludo(d: Date) {
  const hora = Number(
    new Intl.DateTimeFormat("es-PE", { timeZone: ZONA, hour: "numeric", hourCycle: "h23" }).format(d),
  );
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}

/** "2026-12-09" (día en Lima) para una fecha. */
export function diaISO(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(d);
}

/** Convierte día "aaaa-mm-dd" + hora "hh:mm" de Lima a Date. */
export function limaADate(dia: string, hora = "00:00") {
  return new Date(`${dia}T${hora}:00${OFFSET}`);
}

/** Suma días a un "aaaa-mm-dd". */
export function sumarDias(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = domingo … 6 = sábado, para un "aaaa-mm-dd". */
export function diaSemana(dia: string) {
  return new Date(`${dia}T12:00:00Z`).getUTCDay();
}

/** Lunes de la semana del día dado. */
export function lunesDe(dia: string) {
  const ds = diaSemana(dia);
  return sumarDias(dia, ds === 0 ? -6 : 1 - ds);
}

export function nombreMes(dia: string) {
  const t = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${dia}T12:00:00Z`),
  );
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function etiquetaDia(dia: string, opciones: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric" }) {
  const t = new Intl.DateTimeFormat("es-PE", { ...opciones, timeZone: "UTC" }).format(new Date(`${dia}T12:00:00Z`));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** "aaaa-mm-dd" → "dd/mm/aaaa" sin cambiar de día. */
export function isoADmy(dia: string | null | undefined) {
  if (!dia) return "";
  const [a, m, d] = dia.split("-");
  return `${d}/${m}/${a}`;
}

export function edad(nacimiento: string | null | undefined, hoy = diaISO(new Date())) {
  if (!nacimiento) return null;
  const [a, m, d] = nacimiento.split("-").map(Number);
  const [ha, hm, hd] = hoy.split("-").map(Number);
  let e = ha - a;
  if (hm < m || (hm === m && hd < d)) e--;
  return e;
}

export function minutosAHora(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function horaAMinutos(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** "aaaa-mm" + n meses. */
export function sumarMeses(mes: string, n: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** Rango [inicio, fin) en Date para un mes "aaaa-mm" de Lima. */
export function rangoMes(mes: string) {
  return { desde: limaADate(`${mes}-01`), hasta: limaADate(`${sumarMeses(mes, 1)}-01`) };
}
