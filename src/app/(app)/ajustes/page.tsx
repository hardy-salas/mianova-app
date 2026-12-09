import { exigirAdmin, obtenerMinutosInactividad, type Perfil } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { diaISO, fechaCorta, isoADmy } from "@/lib/fechas";
import { obtenerHorario, obtenerMinutosLimpieza } from "@/lib/agenda";
import { FormMesesInactiva, ListaCategorias, ListaMetodos } from "./FormListas";
import { BotonDesbloquear, FormBloquear, FormHorario, FormLimpieza } from "./FormAgenda";
import { Encabezado } from "@/components/Encabezado";
import { AccionesUsuaria, FormularioEmpleada, FormularioInactividad } from "./Formularios";

export const metadata = { title: "Ajustes · Mía Nova" };

export default async function Ajustes() {
  const yo = await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("perfiles")
    .select("id, usuario, nombre, rol, activa, creado_en")
    .order("creado_en");
  const usuarias = (data ?? []) as (Perfil & { creado_en: string })[];
  const minutos = await obtenerMinutosInactividad();
  const horario = [...(await obtenerHorario()).values()];
  const limpieza = await obtenerMinutosLimpieza();
  const { data: bloq } = await supabase
    .from("dias_bloqueados")
    .select("fecha, motivo")
    .gte("fecha", diaISO(new Date()))
    .order("fecha");
  const bloqueados = (bloq ?? []) as { fecha: string; motivo: string | null }[];
  const [{ data: metodos }, { data: categorias }, { data: aj }] = await Promise.all([
    supabase.from("metodos_pago").select("id, nombre, activo").order("orden").order("nombre"),
    supabase.from("categorias_gasto").select("id, nombre, tipo, activo").order("nombre"),
    supabase.from("ajustes").select("meses_inactiva").eq("id", 1).maybeSingle(),
  ]);

  return (
    <>
      <Encabezado etiqueta="Solo tú ves esta sección" titulo="Ajustes" />

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo text-2xl">Usuarias</h2>
        <p className="mt-1 text-taupe">Quién puede entrar en la app.</p>
        <ul className="mt-5 divide-y divide-beige">
          {usuarias.map((u) => (
            <li key={u.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-lg">
                  {u.nombre}{" "}
                  <span className={`ml-2 rounded-full px-3 py-1 text-xs uppercase tracking-widest ${u.activa ? "bg-salvia/20 text-[#5d6b4f]" : "bg-beige text-taupe"}`}>
                    {u.activa ? "Activa" : "Desactivada"}
                  </span>
                </p>
                <p className="text-sm text-taupe">
                  Usuario: {u.usuario} · {u.rol === "admin" ? "Administradora" : "Empleada"} · desde {fechaCorta(new Date(u.creado_en))}
                </p>
              </div>
              {u.id !== yo.id && <AccionesUsuaria id={u.id} nombre={u.nombre} activa={u.activa} />}
            </li>
          ))}
        </ul>
        <div className="mt-6 border-t border-beige pt-6">
          <h3 className="etiqueta mb-4 text-bronce">Nueva empleada</h3>
          <FormularioEmpleada />
        </div>
      </section>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo text-2xl">Horario de atención</h2>
        <p className="mt-1 mb-5 text-taupe">La agenda solo deja reservar dentro de este horario.</p>
        <FormHorario dias={horario} />
      </section>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo text-2xl">Días bloqueados</h2>
        <p className="mt-1 mb-5 text-taupe">Feriados, vacaciones o días en que no se atiende.</p>
        {bloqueados.length > 0 && (
          <ul className="mb-5 divide-y divide-beige">
            {bloqueados.map((b) => (
              <li key={b.fecha} className="flex items-center justify-between gap-3 py-3">
                <span>{isoADmy(b.fecha)}{b.motivo ? ` · ${b.motivo}` : ""}</span>
                <BotonDesbloquear fecha={b.fecha} />
              </li>
            ))}
          </ul>
        )}
        <FormBloquear />
      </section>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo text-2xl">Tiempo de limpieza</h2>
        <p className="mt-1 mb-5 text-taupe">Minutos que la cabina queda libre después de cada cita.</p>
        <FormLimpieza minutos={limpieza} />
      </section>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo text-2xl">Métodos de pago</h2>
        <p className="mt-1 mb-5 text-taupe">Los que aparecen al registrar un cobro. Toca para ocultar o volver a usar.</p>
        <ListaMetodos metodos={metodos ?? []} />
      </section>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo text-2xl">Categorías de gastos</h2>
        <p className="mt-1 mb-5 text-taupe">Para ordenar los gastos fijos y variables.</p>
        <ListaCategorias categorias={categorias ?? []} />
      </section>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo text-2xl">Clientas que hace tiempo que no vienen</h2>
        <p className="mt-1 mb-5 text-taupe">En Seguimiento avisaremos de las clientas que lleven este tiempo sin venir.</p>
        <FormMesesInactiva meses={aj?.meses_inactiva ?? 4} />
      </section>

      <section className="tarjeta mb-6 p-6">
        <h2 className="titulo text-2xl">Copia de seguridad</h2>
        <p className="mt-1 mb-5 text-taupe">
          Descarga un archivo con todos los datos (clientas, citas, cobros, gastos, inventario…). Guárdalo en un lugar seguro,
          por ejemplo una vez al mes. Las fotos y documentos siguen guardados en Supabase.
        </p>
        <a href="/ajustes/copia" className="boton-principal inline-block" download>Descargar copia de seguridad</a>
      </section>

      <section className="tarjeta p-6">
        <h2 className="titulo text-2xl">Cierre automático</h2>
        <p className="mt-1 mb-5 text-taupe">
          Si nadie toca la pantalla durante este tiempo, la app cierra la sesión sola.
        </p>
        <FormularioInactividad minutos={minutos} />
      </section>
    </>
  );
}
