export function soles(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return `S/ ${v.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Normaliza un teléfono peruano a formato internacional sin "+" (para wa.me). */
export function telefonoWhatsApp(tel: string | null | undefined) {
  if (!tel) return null;
  let d = tel.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 9) d = `51${d}`;
  return d.length >= 10 ? d : null;
}

export function telefonoBonito(tel: string | null | undefined) {
  const d = telefonoWhatsApp(tel);
  if (!d) return tel ?? "";
  if (d.startsWith("51") && d.length === 11) return `+51 ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
  return `+${d}`;
}

export function enlaceWhatsApp(tel: string | null | undefined, mensaje: string) {
  const d = telefonoWhatsApp(tel);
  if (!d) return null;
  return `https://wa.me/${d}?text=${encodeURIComponent(mensaje)}`;
}

export const CONTRAINDICACIONES: { clave: string; texto: string }[] = [
  { clave: "embarazo", texto: "Embarazo" },
  { clave: "lactancia", texto: "Lactancia" },
  { clave: "marcapasos", texto: "Marcapasos" },
  { clave: "implantes_metalicos", texto: "Implantes metálicos" },
  { clave: "medicacion", texto: "Medicación (anticoagulantes, isotretinoína, etc.)" },
  { clave: "enfermedades_piel", texto: "Enfermedades de la piel activas" },
  { clave: "heridas", texto: "Heridas o infecciones en la zona" },
  { clave: "cancer", texto: "Cáncer o tratamiento oncológico" },
  { clave: "epilepsia", texto: "Epilepsia" },
  { clave: "diabetes", texto: "Diabetes no controlada" },
  { clave: "rellenos", texto: "Rellenos o hilos recientes" },
  { clave: "otras", texto: "Otras (ver detalle)" },
];

export function textoContraindicacion(clave: string) {
  return CONTRAINDICACIONES.find((c) => c.clave === clave)?.texto ?? clave;
}

export const COMO_NOS_CONOCIO = ["Instagram", "Facebook", "TikTok", "Recomendación", "Google", "Pasaba por aquí", "Otro"];

export const ESTADOS_CITA = {
  reservada: { texto: "Reservada", clase: "bg-beige text-cacao" },
  confirmada: { texto: "Confirmada", clase: "bg-brillo/70 text-cacao" },
  realizada: { texto: "Realizada", clase: "bg-salvia/25 text-[#4f5d43]" },
  cancelada: { texto: "Cancelada", clase: "bg-topo/25 text-taupe line-through" },
  no_asistio: { texto: "No asistió", clase: "bg-alerta/15 text-alerta" },
} as const;
export type EstadoCita = keyof typeof ESTADOS_CITA;

export const ESTADOS_PRESUPUESTO: Record<string, { texto: string; clase: string }> = {
  pendiente: { texto: "Pendiente", clase: "bg-brillo/50 text-cacao" },
  aceptado: { texto: "Aceptado", clase: "bg-salvia/20 text-[#4f5d43]" },
  rechazado: { texto: "Rechazado", clase: "bg-beige text-taupe" },
};
