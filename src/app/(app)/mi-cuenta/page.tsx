import { exigirSesion } from "@/lib/auth";
import { Encabezado } from "@/components/Encabezado";
import { FormContrasena } from "./FormContrasena";

export const metadata = { title: "Mi cuenta · Mía Nova" };

export default async function MiCuenta() {
  const perfil = await exigirSesion();
  return (
    <>
      <Encabezado etiqueta={`Usuario: ${perfil.usuario}`} titulo="Mi cuenta" />
      <section className="tarjeta p-6">
        <h2 className="titulo mb-5 text-2xl">Cambiar mi contraseña</h2>
        <FormContrasena />
      </section>
    </>
  );
}
