// MiniReto 4: reporte de negocio por consola.
// Ejecutar con: node src/reporte.js
const { ventas } = require("./datos");
const {
  resumenGeneral,
  totalPorCiudad,
  unidadesPorProducto,
  topProductosPorValor,
  ventasDelDia,
} = require("./analitica");

const ANCHO = 62;

// ---- Utilidades de formato (funciones puras) --------------------------------

// Pesos colombianos: 985000 → "$ 985.000"
function pesos(valor) {
  return `$ ${valor.toLocaleString("es-CO", { maximumFractionDigits: 0 })}`;
}

function titulo(texto) {
  console.log(`\n${"=".repeat(ANCHO)}\n${texto.toUpperCase()}\n${"=".repeat(ANCHO)}`);
}

// Fila con etiqueta a la izquierda y valor alineado a la derecha.
function fila(etiqueta, valor) {
  console.log(`  ${etiqueta.padEnd(ANCHO - 4 - valor.length)}${valor}`);
}

// Fila de tabla: nombre a la izquierda y varias columnas numéricas alineadas a la derecha.
function filaTabla(nombre, ...columnas) {
  const derecha = columnas.map((c) => c.padStart(14)).join("");
  console.log(`  ${nombre.padEnd(ANCHO - 2 - derecha.length)}${derecha}`);
}

// Ordena las entradas de un diccionario de mayor a menor valor SIN tocar el original.
function ordenarDescendente(diccionario) {
  return [...Object.entries(diccionario)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

// Imprime el resumen de un conjunto de ventas (todo el historial o un día).
function imprimirResumen(resumen) {
  fila("Total vendido", pesos(resumen.totalVendido));
  fila("Unidades vendidas", resumen.unidades.toLocaleString("es-CO"));
  fila("Ventas válidas", resumen.ventasValidas.toLocaleString("es-CO"));
  fila("Ticket promedio por compra", pesos(resumen.ticketPromedio));
  if (resumen.ventaMayor === null) {
    fila("Venta más grande", "Sin ventas");
  } else {
    const { id, producto, ciudad, cantidad, precio } = resumen.ventaMayor;
    fila("Venta más grande", pesos(cantidad * precio));
    console.log(`    (venta #${id}: ${cantidad} × ${producto}, ${ciudad.trim()})`);
  }
}

// ---- Reporte ----------------------------------------------------------------

console.log("=".repeat(ANCHO));
console.log("CAFÉ ORIGEN · REPORTE DE VENTAS v0.1".padStart((ANCHO + 36) / 2));
console.log(`Periodo: ${ventas[0].fecha} a ${ventas[ventas.length - 1].fecha} · ${ventas.length} registros`);

titulo("1. Resumen general");
imprimirResumen(resumenGeneral(ventas));

titulo("2. Ventas por ciudad");
for (const [ciudad, total] of ordenarDescendente(totalPorCiudad(ventas))) {
  filaTabla(ciudad, pesos(total));
}

titulo("3. Unidades por producto");
for (const [producto, unidades] of ordenarDescendente(unidadesPorProducto(ventas))) {
  filaTabla(producto, `${unidades.toLocaleString("es-CO")} und.`);
}

titulo("4. Top 3 de productos por valor");
topProductosPorValor(ventas, 3).forEach(({ producto, valor }, posicion) => {
  filaTabla(`${posicion + 1}. ${producto}`, pesos(valor));
});

titulo("Resumen de un día con ventas · 2026-09-05");
const conVentas = ventasDelDia(ventas, "2026-09-05");
console.log(`  Registros del día: ${conVentas.length}`);
imprimirResumen(resumenGeneral(conVentas));

titulo("Resumen de un día sin ventas · 2026-09-07");
const sinVentas = ventasDelDia(ventas, "2026-09-07");
console.log(`  Registros del día: ${sinVentas.length}`);
if (sinVentas.length === 0) {
  console.log("  No hay ventas registradas para este día.");
}
imprimirResumen(resumenGeneral(sinVentas));

console.log(`\n${"=".repeat(ANCHO)}\nFin del reporte\n${"=".repeat(ANCHO)}`);
