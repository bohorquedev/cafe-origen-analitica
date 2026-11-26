// MiniReto 2: pruebas de cada función con tres entradas:
// el arreglo completo, un arreglo de un solo elemento y un arreglo vacío.
// Ejecutar con: node src/pruebas.js
const { ventas } = require("./datos");
const {
  valorVenta,
  totalVendido,
  unidadesVendidas,
  ventaMayor,
  ticketPromedio,
  ventasPorCiudad,
} = require("./analitica");

const unaVenta = [ventas[0]]; // id 1: 2 × 42.000 = 84.000, Medellín
const vacio = [];
// Variante del enunciado: la ciudad escrita en minúscula y con espacio final ("medellín ").
const conEspacio = [{ ...ventas[4], ciudad: "medellín " }]; // id 5: 3 × 45.000 = 135.000

// Cada caso: [descripción, resultado obtenido, resultado esperado]
const casos = [
  ["valorVenta(id 1)", valorVenta(ventas[0]), 84000],
  ["valorVenta(id 8, cantidad 0)", valorVenta(ventas[7]), 0],

  ["totalVendido(completo)", totalVendido(ventas), 985000],
  ["totalVendido([1 venta])", totalVendido(unaVenta), 84000],
  ["totalVendido([])", totalVendido(vacio), 0],

  ["unidadesVendidas(completo)", unidadesVendidas(ventas), 21],
  ["unidadesVendidas([1 venta])", unidadesVendidas(unaVenta), 2],
  ["unidadesVendidas([])", unidadesVendidas(vacio), 0],

  ["ventaMayor(completo).id", ventaMayor(ventas).id, 10],
  ["ventaMayor([1 venta]).id", ventaMayor(unaVenta).id, 1],
  ["ventaMayor([])", ventaMayor(vacio), null],
  ["ventaMayor([solo cantidad 0])", ventaMayor([ventas[7]]), null],

  ["ticketPromedio(completo)", ticketPromedio(ventas), 985000 / 11],
  ["ticketPromedio([1 venta])", ticketPromedio(unaVenta), 84000],
  ["ticketPromedio([])", ticketPromedio(vacio), 0],
  ["ticketPromedio([solo cantidad 0])", ticketPromedio([ventas[7]]), 0],

  ['ventasPorCiudad(completo, "Medellín")', ventasPorCiudad(ventas, "Medellín"), 356000],
  ['ventasPorCiudad(completo, "  BOGOTÁ ")', ventasPorCiudad(ventas, "  BOGOTÁ "), 276000],
  ['ventasPorCiudad(completo, "Cali")', ventasPorCiudad(ventas, "Cali"), 185000],
  ['ventasPorCiudad(completo, "Pereira")', ventasPorCiudad(ventas, "Pereira"), 168000],
  ['ventasPorCiudad(completo, "Neiva")', ventasPorCiudad(ventas, "Neiva"), 0],
  ['ventasPorCiudad([1 venta], "Medellín")', ventasPorCiudad(unaVenta, "Medellín"), 84000],
  ['ventasPorCiudad([], "Medellín")', ventasPorCiudad(vacio, "Medellín"), 0],
  ['ventasPorCiudad(["medellín "], "Medellín")', ventasPorCiudad(conEspacio, "Medellín"), 135000],
];

let fallos = 0;
for (const [descripcion, obtenido, esperado] of casos) {
  const ok = Object.is(obtenido, esperado);
  if (!ok) fallos += 1;
  console.log(`${ok ? "OK       " : "DIFERENTE"} | ${descripcion.padEnd(40)} | obtenido: ${obtenido} | esperado: ${esperado}`);
}

console.log(`\n${casos.length - fallos}/${casos.length} pruebas correctas.`);
if (fallos > 0) process.exitCode = 1;
