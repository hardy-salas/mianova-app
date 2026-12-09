import {
  IconoAgenda,
  IconoAjustes,
  IconoClientas,
  IconoBalances,
  IconoCalculadora,
  IconoCobros,
  IconoGastos,
  IconoInicio,
  IconoPresupuestos,
  IconoServicios,
} from "./Iconos";

/** principal: aparece en el menú inferior del móvil. El resto, solo de Hardy, va en «Más». */
export const ENLACES = [
  { href: "/", texto: "Inicio", Icono: IconoInicio, soloAdmin: false, principal: true },
  { href: "/agenda", texto: "Agenda", Icono: IconoAgenda, soloAdmin: false, principal: true },
  { href: "/clientas", texto: "Clientas", Icono: IconoClientas, soloAdmin: false, principal: true },
  { href: "/servicios", texto: "Servicios", Icono: IconoServicios, soloAdmin: false, principal: true },
  { href: "/cobros", texto: "Cobros", Icono: IconoCobros, soloAdmin: true, principal: false },
  { href: "/presupuestos", texto: "Presupuestos", Icono: IconoPresupuestos, soloAdmin: true, principal: false },
  { href: "/gastos", texto: "Gastos", Icono: IconoGastos, soloAdmin: true, principal: false },
  { href: "/balances", texto: "Balances", Icono: IconoBalances, soloAdmin: true, principal: false },
  { href: "/calculadora", texto: "Calculadora", Icono: IconoCalculadora, soloAdmin: true, principal: false },
  { href: "/ajustes", texto: "Ajustes", Icono: IconoAjustes, soloAdmin: true, principal: false },
];

