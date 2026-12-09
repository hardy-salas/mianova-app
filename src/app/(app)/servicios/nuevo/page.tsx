import { exigirAdmin } from "@/lib/auth";
import { Encabezado } from "@/components/Encabezado";
import { FormServicio } from "../FormServicio";

export const metadata = { title: "Nuevo servicio · Mía Nova" };

export default async function NuevoServicio() {
  await exigirAdmin();
  return (
    <>
      <Encabezado etiqueta="Servicios" titulo="Nuevo servicio" />
      <FormServicio />
    </>
  );
}
