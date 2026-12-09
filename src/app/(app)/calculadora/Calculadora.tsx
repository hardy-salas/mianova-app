"use client";

import { useState, useTransition } from "react";
import { Mensaje } from "@/components/ui";
import { guardarCalculadora, type Valores } from "./acciones";

const s = (n: number) =>
  Number.isFinite(n) ? `S/ ${n.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—";

function Numero({
  etiqueta,
  ayuda,
  valor,
  cambiar,
  paso = 1,
  extra,
}: {
  etiqueta: string;
  ayuda: string;
  valor: number;
  cambiar: (n: number) => void;
  paso?: number;
  extra?: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="etiqueta text-taupe">{etiqueta}</span>
      <input type="number" min={0} step={paso} inputMode="decimal" className="campo" value={Number.isFinite(valor) ? valor : ""} onChange={(e) => cambiar(Number(e.target.value))} />
      <span className="text-sm text-taupe">{ayuda}</span>
      {extra}
    </label>
  );
}

export function Calculadora({ inicial, fijosDeGastos }: { inicial: Valores; fijosDeGastos: number }) {
  const [v, setV] = useState<Valores>(inicial);
  const [r, setR] = useState<{ ok?: string; error?: string }>({});
  const [guardando, iniciar] = useTransition();
  const set = (k: keyof Valores) => (n: number) => setV((x) => ({ ...x, [k]: n }));

  const amortizacion = v.meses > 0 ? v.inversion / v.meses : 0;
  const estructura = v.fijos + amortizacion; // lo que cuesta abrir cada mes, se trabaje o no
  const minimo = v.sesiones > 0 ? estructura / v.sesiones + v.coste : NaN;
  const recomendado = minimo * (1 + v.margen / 100);
  const enRango = recomendado >= 500 && recomendado <= 1000;
  const necesarias = v.precio > v.coste ? Math.ceil(estructura / (v.precio - v.coste)) : NaN;
  const beneficioActual = v.sesiones * (v.precio - v.coste) - estructura;

  return (
    <div className="flex flex-col gap-6">
      <section className="tarjeta grid gap-5 p-6 md:grid-cols-2">
        <Numero etiqueta="Inversión inicial (S/)" ayuda="Lo que costó poner en marcha Mía Nova (equipos, obra, mobiliario…)." valor={v.inversion} cambiar={set("inversion")} paso={100} />
        <Numero etiqueta="Meses para recuperarla" ayuda="36 meses = unos 3 años." valor={v.meses} cambiar={set("meses")} />
        <Numero
          etiqueta="Gastos fijos al mes (S/)"
          ayuda="Alquiler, luz, internet, sueldos, publicidad…"
          valor={v.fijos}
          cambiar={set("fijos")}
          paso={10}
          extra={
            fijosDeGastos > 0 ? (
              <button type="button" className="self-start text-sm text-bronce underline" onClick={() => set("fijos")(Math.round(fijosDeGastos * 100) / 100)}>
                Usar lo anotado en Gastos ({s(fijosDeGastos)} al mes)
              </button>
            ) : (
              <span className="text-xs text-taupe">Cuando anotes gastos fijos, podrás traerlos de Gastos con un botón.</span>
            )
          }
        />
        <Numero etiqueta="Coste de productos por sesión (S/)" ayuda="Cremas, cartucho HIFU, material desechable… de una sesión." valor={v.coste} cambiar={set("coste")} />
        <Numero etiqueta="Sesiones que calculas hacer al mes" ayuda="Sé realista: con una sola cabina." valor={v.sesiones} cambiar={set("sesiones")} />
        <Numero etiqueta="Margen de ganancia (%)" ayuda="Lo que quieres ganar por encima de los costes." valor={v.margen} cambiar={set("margen")} />
        <Numero etiqueta="Precio actual por sesión (S/)" ayuda="Para ver cuántas sesiones necesitas con este precio." valor={v.precio} cambiar={set("precio")} paso={10} />
      </section>

      <section className="rounded-[1.5rem] bg-taupe p-6 text-marfil">
        <p className="etiqueta text-brillo">Resultado</p>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <p className="text-marfil/80">Precio mínimo por sesión para no perder dinero</p>
            <p className="titulo text-4xl">{s(minimo)}</p>
          </div>
          <div>
            <p className="text-marfil/80">Precio recomendado (con un {v.margen}% de margen)</p>
            <p className="titulo text-4xl text-brillo">{s(recomendado)}</p>
            {Number.isFinite(recomendado) && (
              <p className="mt-1 text-sm">
                {enRango
                  ? "✓ Está dentro del rango previsto de 500 a 1.000 soles."
                  : recomendado < 500
                    ? "Queda por debajo de 500 soles: tienes margen para cobrar más o hacer menos sesiones."
                    : "Supera los 1.000 soles: conviene hacer más sesiones al mes o reducir costes."}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="tarjeta p-6">
        <h2 className="titulo mb-3 text-2xl">Explicado en sencillo</h2>
        <ul className="space-y-3 text-lg">
          <li>
            Para recuperar la inversión en {v.meses} meses, cada mes hay que apartar <strong>{s(amortizacion)}</strong>.
          </li>
          <li>
            Sumando los gastos fijos, abrir Mía Nova cuesta <strong>{s(estructura)}</strong> al mes, aunque no venga nadie.
          </li>
          <li>
            Repartido entre {v.sesiones} sesiones son {s(v.sesiones ? estructura / v.sesiones : NaN)} por sesión, más {s(v.coste)} de productos:
            eso da el <strong>precio mínimo</strong>.
          </li>
          <li>
            Con el precio actual de <strong>{s(v.precio)}</strong> hacen falta{" "}
            <strong>{Number.isFinite(necesarias) ? `${necesarias} sesiones al mes` : "un precio mayor que el coste de productos"}</strong>{" "}
            para cubrir todo y recuperar la inversión en {Math.round(v.meses / 12 * 10) / 10} años.
          </li>
          <li>
            Si haces {v.sesiones} sesiones al mes a {s(v.precio)}, el resultado mensual sería{" "}
            <strong className={beneficioActual < 0 ? "text-alerta" : ""}>{s(beneficioActual)}</strong>{" "}
            {beneficioActual < 0 ? "(se pierde dinero)" : "de ganancia, ya descontada la inversión"}.
          </li>
        </ul>
      </section>

      <div className="flex flex-col gap-3">
        <Mensaje r={r} />
        <button className="boton-principal self-start" disabled={guardando} onClick={() => iniciar(async () => setR(await guardarCalculadora(v)))}>
          {guardando ? "Guardando…" : "Guardar estos valores"}
        </button>
      </div>
    </div>
  );
}
