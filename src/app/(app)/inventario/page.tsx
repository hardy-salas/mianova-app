import Link from "next/link";
import { exigirSesion } from "@/lib/auth";
import { obtenerInventario } from "@/lib/inventario";
import { crearClienteServidor } from "@/lib/supabase/server";
import { soles } from "@/lib/formato";
import { Encabezado } from "@/components/Encabezado";
import { Vacio } from "@/components/ui";
import { BotonRetirar, CambiarCantidad, FormCartucho } from "./Controles";

export const metadata = { title: "Inventario · Mía Nova" };

export default async function Inventario() {
  const perfil = await exigirSesion();
  const esAdmin = perfil.rol === "admin";
  const { productos, cartuchos, bajos, cartuchosBajos } = await obtenerInventario();

  // Precios de compra: solo se piden para Hardy (y la base de datos no se los daría a la empleada)
  const precios = new Map<string, number>();
  if (esAdmin) {
    const supabase = await crearClienteServidor();
    const { data } = await supabase.from("productos_costes").select("producto_id, precio_compra");
    data?.forEach((c) => precios.set(c.producto_id, Number(c.precio_compra)));
  }

  const grupos = new Map<string, typeof productos>();
  productos.forEach((p) => {
    const k = p.categoria || "Sin categoría";
    grupos.set(k, [...(grupos.get(k) ?? []), p]);
  });

  return (
    <>
      <Encabezado etiqueta="Cabina" titulo="Inventario" texto="Toca + o − para actualizar lo que queda. La lista de compra se hace sola." />

      <section className={`mb-6 rounded-[1.5rem] p-6 ${bajos.length || cartuchosBajos.length ? "border border-alerta/30 bg-alerta/5" : "tarjeta"}`}>
        <h2 className="titulo mb-3 text-2xl">Por comprar</h2>
        {bajos.length === 0 && cartuchosBajos.length === 0 ? (
          <p className="text-[#4f5d43]">Stock correcto ✓ No hace falta comprar nada.</p>
        ) : (
          <ul className="space-y-2">
            {bajos.map((p) => (
              <li key={p.id} className="flex justify-between gap-3">
                <span>☐ {p.nombre}</span>
                <span className="text-sm text-alerta">quedan {p.cantidad} {p.unidad} (mínimo {p.stock_minimo})</span>
              </li>
            ))}
            {cartuchosBajos.map((c) => (
              <li key={c.id} className="flex justify-between gap-3">
                <span>☐ Cartucho HIFU {c.nombre}</span>
                <span className="text-sm text-alerta">quedan {c.disparos_totales - c.disparos_usados} disparos</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo mb-1 text-2xl">Cartuchos HIFU</h2>
        <p className="mb-4 text-taupe">Los disparos se descuentan solos al anotar una sesión con su cartucho.</p>
        <div className="mb-4 space-y-4">
          {cartuchos.length === 0 && <p className="text-taupe">No hay cartuchos en uso.</p>}
          {cartuchos.map((c) => {
            const quedan = c.disparos_totales - c.disparos_usados;
            const pct = Math.max(0, Math.min(100, (quedan / c.disparos_totales) * 100));
            const bajo = quedan <= c.aviso_quedan;
            return (
              <div key={c.id}>
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-lg">{c.nombre}</span>
                  <span className={bajo ? "text-alerta" : "text-taupe"}>
                    quedan <strong>{quedan.toLocaleString("es-PE")}</strong> de {c.disparos_totales.toLocaleString("es-PE")} disparos
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-beige" role="meter" aria-valuemin={0} aria-valuemax={c.disparos_totales} aria-valuenow={quedan} aria-label={`Disparos restantes de ${c.nombre}`}>
                  <div className={`h-full rounded-full ${bajo ? "bg-alerta" : "bg-bronce"}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-1 text-right"><BotonRetirar id={c.id} nombre={c.nombre} /></div>
              </div>
            );
          })}
        </div>
        <FormCartucho />
      </section>

      <section className="mb-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="titulo text-2xl">Productos</h2>
          {esAdmin && <Link href="/inventario/nuevo" className="boton-principal">+ Añadir producto</Link>}
        </div>
        {productos.length === 0 ? (
          <Vacio>Aún no hay productos. {esAdmin ? "Añade el primero, por ejemplo «Guantes de látex»." : "Hardy los añadirá pronto."}</Vacio>
        ) : (
          [...grupos.entries()].map(([grupo, lista]) => (
            <div key={grupo} className="mb-6">
              <h3 className="etiqueta mb-2 text-bronce">{grupo}</h3>
              <ul className="tarjeta divide-y divide-beige px-5">
                {lista.map((p) => {
                  const bajo = p.activo && p.cantidad <= p.stock_minimo;
                  return (
                    <li key={p.id} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${p.activo ? "" : "opacity-50"}`}>
                      <div className="min-w-0">
                        <p className="text-lg">
                          {p.nombre}
                          {bajo && <span className="ml-2 rounded-full bg-alerta/10 px-2 py-0.5 text-xs text-alerta">stock bajo</span>}
                        </p>
                        <p className="text-sm text-taupe">
                          {p.unidad} · mínimo {p.stock_minimo}
                          {esAdmin && precios.has(p.id) && precios.get(p.id)! > 0 ? ` · compra ${soles(precios.get(p.id))}` : ""}
                          {esAdmin && <> · <Link href={`/inventario/${p.id}`} className="text-bronce underline">Editar</Link></>}
                        </p>
                      </div>
                      <CambiarCantidad id={p.id} cantidad={p.cantidad} unidad={p.unidad} />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>
    </>
  );
}
