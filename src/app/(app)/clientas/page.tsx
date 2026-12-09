import { exigirSesion } from "@/lib/auth";
import { Encabezado, ProximaFase } from "@/components/Encabezado";

export const metadata = { title: "Clientas · Mía Nova" };

export default async function Pagina() {
  await exigirSesion();
  return (
    <>
      <Encabezado titulo="Clientas" />
      <ProximaFase fase={2} que="Fichas, evaluación, contraindicaciones, consentimientos y fotos de antes y después." />
    </>
  );
}
