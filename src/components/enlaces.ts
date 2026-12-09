import {
  IconoAgenda,
  IconoAjustes,
  IconoClientas,
  IconoBalances,
  IconoCalculadora,
  IconoCobros,
  IconoGastos,
  IconoInicio,
  IconoInventario,
  IconoSeguimiento,
  IconoPresupuestos,
  IconoServicios,
} from "./Iconos";

/** principal: aparece en el menú inferior del móvil. El resto va en «Más». */
export const ENLACES = [
  { href: "/", texto: "Inicio", Icono: IconoInicio, soloAdmin: false, principal: true },
  { href: "/agenda", texto: "Agenda", Icono: IconoAgenda, soloAdmin: false, principal: true },
  { href: "/clientas", texto: "Clientas", Icono: IconoClientas, soloAdmin: false, principal: true },
  { href: "/servicios", texto: "Servicios", Icono: IconoServicios, soloAdmin: false, principal: true },
  { href: "/inventario", texto: "Inventario", Icono: IconoInventario, soloAdmin: false, principal: false },
  { href: "/seguimiento", texto: "Seguimiento", Icono: IconoSeguimiento, soloAdmin: false, principal: false },
  { href: "/cobros", texto: "Cobros", Icono: IconoCobros, soloAdmin: true, principal: false },
  { href: "/presupuestos", texto: "Presupuestos", Icono: IconoPresupuestos, soloAdmin: true, principal: false },
  { href: "/gastos", texto: "Gastos", Icono: IconoGastos, soloAdmin: true, principal: false },
  { href: "/balances", texto: "Balances", Icono: IconoBalances, soloAdmin: true, principal: false },
  { href: "/calculadora", texto: "Calculadora", Icono: IconoCalculadora, soloAdmin: true, principal: false },
  { href: "/ajustes", texto: "Ajustes", Icono: IconoAjustes, soloAdmin: true, principal: false },
];

