/**
 * Supabase identifica a cada persona por un correo. Para que Hardy y la
 * empleada entren solo con "usuario y contraseña", convertimos el usuario en
 * un correo interno que nunca recibe mensajes.
 */
export const DOMINIO_INTERNO = "usuarias.mianova.app";

export function normalizarUsuario(texto: string) {
  return texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9._-]/g, "");
}

export function usuarioACorreo(texto: string) {
  const limpio = texto.trim().toLowerCase();
  if (limpio.includes("@")) return limpio;
  return `${normalizarUsuario(limpio)}@${DOMINIO_INTERNO}`;
}

export function usuarioValido(usuario: string) {
  return /^[a-z0-9._-]{3,30}$/.test(usuario);
}
