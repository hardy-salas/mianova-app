import { exigirSesion } from "@/lib/auth";
import { Encabezado, ProximaFase } from "@/components/Encabezado";

export const metadata = { title: "Agenda y calendario · Mía Nova" };

export default async function Pagina() {
  await exigirSesion();
  return (
    <>
      <Encabezado titulo="Agenda y calendario" />
      <ProximaFase fase={2} que="Vista de día, semana y mes, citas sin solapes y recordatorios por WhatsApp." />
    </>
  );
}
