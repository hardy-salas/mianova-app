import { exigirSesion } from "@/lib/auth";
import { fechaCorta, fechaLarga, saludo } from "@/lib/fechas";
import { Encabezado } from "@/components/Encabezado";

export const metadata = { title: "Inicio · Mía Nova" };

function Tarjeta({ titulo, children, oscura = false }: { titulo: string; children: React.ReactNode; oscura?: boolean }) {
  return (
    <section
      className={
        oscura
          ? "rounded-[1.5rem] bg-taupe p-6 text-marfil shadow-[0_10px_40px_-12px_rgb(233_211_168)]"
          : "tarjeta p-6"
      }
    >
      <h2 className={`etiqueta mb-4 ${oscura ? "text-brillo" : "text-bronce"}`}>{titulo}</h2>
      {children}
    </section>
  );
}

export default async function Inicio() {
  const perfil = await exigirSesion();
  const ahora = new Date();
  const manana = new Date(ahora.getTime() + 24 * 60 * 60 * 1000);
  const nombre = perfil.nombre.split(" ")[0];

  return (
    <>
      <Encabezado
        etiqueta={`${fechaLarga(ahora)} · ${fechaCorta(ahora)}`}
        titulo={`${saludo(ahora)}, ${nombre}`}
        texto="Este es el resumen de tu día en Mía Nova."
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Tarjeta titulo={`Citas de hoy · ${fechaCorta(ahora)}`}>
          <p className="text-taupe">Aquí verás las citas del día cuando activemos la agenda (Fase 2).</p>
        </Tarjeta>
        <Tarjeta titulo={`Citas de mañana · ${fechaCorta(manana)}`}>
          <p className="text-taupe">Aquí verás las citas de mañana, con su botón de WhatsApp para recordarlas.</p>
        </Tarjeta>
        <Tarjeta titulo="Avisos">
          <ul className="space-y-2 text-taupe">
            <li>Stock bajo de productos</li>
            <li>Seguimientos pendientes</li>
            <li>Cumpleaños de clientas</li>
          </ul>
        </Tarjeta>

        {/* Solo se genera en el servidor para Hardy: la empleada nunca recibe este bloque */}
        {perfil.rol === "admin" && (
          <Tarjeta titulo="Resumen del mes · solo tú lo ves" oscura>
            <p className="titulo text-2xl">Ingresos, gastos y beneficio</p>
            <p className="mt-2 text-marfil/80">Llegará en la Fase 4, con los cobros y los gastos.</p>
          </Tarjeta>
        )}
      </div>
    </>
  );
}
