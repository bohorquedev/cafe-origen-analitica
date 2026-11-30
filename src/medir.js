
const assert = require("assert");
const { generarVentas } = require("./generador");
const {
  totalVendido,
  ventaMayor,
  totalPorCiudad,
  totalVendidoInstrumentada,
  ventaMayorInstrumentada,
  totalPorCiudadInstrumentada,
  primeraVenta,
  primeraVentaInstrumentada,
} = require("./analitica");

const TAMANOS = [100, 1000, 10000, 100000];


function contarOperaciones(funcion, ventas) {
  const contador = { operaciones: 0 };
  funcion(ventas, contador);
  return contador.operaciones;
}

const filas = [];
for (const n of TAMANOS) {
  const ventas = generarVentas(n);


  assert.strictEqual(totalVendidoInstrumentada(ventas, { operaciones: 0 }), totalVendido(ventas));
  assert.strictEqual(ventaMayorInstrumentada(ventas, { operaciones: 0 }), ventaMayor(ventas));
  assert.deepStrictEqual(totalPorCiudadInstrumentada(ventas, { operaciones: 0 }), totalPorCiudad(ventas));
  assert.strictEqual(primeraVentaInstrumentada(ventas, { operaciones: 0 }), primeraVenta(ventas));
  assert.strictEqual(ventas.length, n);

  filas.push({
    n,
    "totalVendido": contarOperaciones(totalVendidoInstrumentada, ventas),
    "ventaMayor": contarOperaciones(ventaMayorInstrumentada, ventas),
    "totalPorCiudad": contarOperaciones(totalPorCiudadInstrumentada, ventas),
    "primeraVenta": contarOperaciones(primeraVentaInstrumentada, ventas),
  });
}

console.log("=== Operaciones por función y tamaño de entrada ===");
console.table(filas);


const funciones = ["totalVendido", "ventaMayor", "totalPorCiudad", "primeraVenta"];
const crecimiento = [];
for (let k = 1; k < filas.length; k++) {
  const fila = { "n anterior → n": `${filas[k - 1].n} → ${filas[k].n}`, "n se multiplica por": filas[k].n / filas[k - 1].n };
  for (const nombre of funciones) {
    fila[nombre] = `×${filas[k][nombre] / filas[k - 1][nombre]}`;
  }
  crecimiento.push(fila);
}
console.log("\n=== Crecimiento de las operaciones cuando n se multiplica por 10 ===");
console.table(crecimiento);


const porElemento = filas.map((fila) => {
  const resultado = { n: fila.n };
  for (const nombre of funciones) resultado[nombre] = Number((fila[nombre] / fila.n).toFixed(4));
  return resultado;
});
console.log("\n=== Operaciones por elemento (operaciones ÷ n) ===");
console.table(porElemento);
