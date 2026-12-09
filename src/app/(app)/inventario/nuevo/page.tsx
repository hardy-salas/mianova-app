import { exigirAdmin } from "@/lib/auth";
import { Encabezado } from "@/components/Encabezado";
import { FormProducto } from "../FormProducto";

export const metadata = { title: "Nuevo producto · Mía Nova" };

export default async function NuevoProducto() {
  await exigirAdmin();
  return (
    <>
      <Encabezado etiqueta="Inventario" titulo="Nuevo producto" />
      <FormProducto />
    </>
  );
}
