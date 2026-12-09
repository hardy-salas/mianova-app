import { exigirSesion } from "@/lib/auth";
import { Encabezado, ProximaFase } from "@/components/Encabezado";

export const metadata = { title: "Servicios y bonos · Mía Nova" };

export default async function Pagina() {
  await exigirSesion();
  return (
    <>
      <Encabezado titulo="Servicios y bonos" />
      <ProximaFase fase={2} que="El catálogo de tratamientos faciales y corporales con su duración y precio." />
    </>
  );
}
