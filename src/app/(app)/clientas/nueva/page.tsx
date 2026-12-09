import { exigirSesion } from "@/lib/auth";
import { Encabezado } from "@/components/Encabezado";
import { FormClienta } from "../FormClienta";

export const metadata = { title: "Nueva clienta · Mía Nova" };

export default async function NuevaClienta() {
  await exigirSesion();
  return (
    <>
      <Encabezado etiqueta="Clientas" titulo="Nueva clienta" />
      <FormClienta />
    </>
  );
}
