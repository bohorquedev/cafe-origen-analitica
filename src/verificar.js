// MiniReto 3: demuestra que cada versión con métodos (M) da exactamente el mismo
// resultado que la versión con ciclo que reemplaza.
// Ejecutar con: node src/verificar.js
const { ventas } = require("./datos");
const {
  totalVendido,
  totalVendidoM,
  unidadesVendidas,
  unidadesVendidasM,
  ventasPorCiudad,
  ventasPorCiudadM,
  totalPorCiudad,
  topProductosPorValor,
} = require("./analitica");

// Los mismos tres tipos de entrada del MiniReto 2.
const entradas = [
  ["completo (12 ventas)", ventas],
  ["un elemento (id 1)", [ventas[0]]],
  ["vacío", []],
];

const ciudades = ["Medellín", "Bogotá", "Cali", "Pereira", "  BOGOTÁ ", "Neiva"];

let diferentes = 0;
let pares = 0;

function comparar(nombre, resultadoCiclo, resultadoMetodo) {
  const igual = Object.is(resultadoCiclo, resultadoMetodo);
  pares += 1;
  if (!igual) diferentes += 1;
  console.log(
    `${igual ? "OK       " : "DIFERENTE"} | ${nombre.padEnd(52)} | ciclo: ${resultadoCiclo} | método: ${resultadoMetodo}`
  );
}

console.log("=== Pares ciclo / método ===");
for (const [etiqueta, datos] of entradas) {
  comparar(`totalVendido vs totalVendidoM · ${etiqueta}`, totalVendido(datos), totalVendidoM(datos));
  comparar(`unidadesVendidas vs unidadesVendidasM · ${etiqueta}`, unidadesVendidas(datos), unidadesVendidasM(datos));
  for (const ciudad of ciudades) {
    comparar(
      `ventasPorCiudad("${ciudad}") vs M · ${etiqueta}`,
      ventasPorCiudad(datos, ciudad),
      ventasPorCiudadM(datos, ciudad)
    );
  }
}

console.log("\n=== Verificaciones del MiniReto 3 ===");
const copiaOriginal = ventas.map((venta) => venta.id); // orden de ids antes de llamar a las funciones

const porCiudad = totalPorCiudad(ventas);
const top3 = topProductosPorValor(ventas, 3);
console.log("totalPorCiudad:", porCiudad);
console.log("topProductosPorValor(ventas, 3):", top3);

function verificar(descripcion, condicion) {
  pares += 1;
  if (!condicion) diferentes += 1;
  console.log(`${condicion ? "OK       " : "DIFERENTE"} | ${descripcion}`);
}

verificar(
  "totalPorCiudad tiene exactamente 4 ciudades (Bogotá, Cali, Medellín, Pereira)",
  JSON.stringify(Object.keys(porCiudad).sort()) === JSON.stringify(["Bogotá", "Cali", "Medellín", "Pereira"])
);
verificar(
  "totalPorCiudad suma 985.000 (nada se pierde ni se duplica)",
  Object.values(porCiudad).reduce((a, b) => a + b, 0) === 985000
);
verificar(
  "topProductosPorValor(ventas, 3) devuelve 3 productos",
  top3.length === 3
);
verificar(
  "topProductosPorValor está ordenado de mayor a menor valor",
  top3[0].valor >= top3[1].valor && top3[1].valor >= top3[2].valor
);
verificar(
  "el arreglo ventas conserva su orden original (ids 1 a 12)",
  JSON.stringify(ventas.map((venta) => venta.id)) === JSON.stringify(copiaOriginal) &&
    JSON.stringify(copiaOriginal) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
);
verificar("topProductosPorValor(ventas, 0) devuelve []", topProductosPorValor(ventas, 0).length === 0);
verificar("topProductosPorValor([], 3) devuelve []", topProductosPorValor([], 3).length === 0);

console.log(`\n${pares - diferentes}/${pares} verificaciones OK.`);
if (diferentes > 0) process.exitCode = 1;
