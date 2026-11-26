// MiniReto 4: reproduce los dos errores que reportó la gerente con una "versión preliminar"
// (simulada aquí) y demuestra que la versión v0.1 no los presenta.
// Ejecutar con: node src/depurar.js
const assert = require("assert");
const { ventas } = require("./datos");
const { totalPorCiudad, ticketPromedio, ventasDelDia, resumenGeneral } = require("./analitica");

// ---- Versión preliminar (con los defectos) ----------------------------------
function totalPorCiudadPreliminar(datos) {
  const grupos = {};
  for (const venta of datos) {
    // DEFECTO: usa la ciudad tal cual, sin normalizar.
    grupos[venta.ciudad] = (grupos[venta.ciudad] || 0) + venta.cantidad * venta.precio;
  }
  return grupos;
}

function ticketPromedioPreliminar(datos) {
  let total = 0;
  for (const venta of datos) total += venta.cantidad * venta.precio;
  // DEFECTO: divide por la cantidad de registros sin revisar si es 0.
  return total / datos.length;
}

// =============================================================================
console.log("=== ERROR 1 · «Bogotá aparecía dos veces» ===");
// Entrada que lo produce: una venta de Bogotá registrada con un espacio sobrante.
const conBogotaConEspacio = [...ventas, { ...ventas[1], id: 13, ciudad: "Bogotá " }];

const claves = Object.keys(totalPorCiudadPreliminar(conBogotaConEspacio));
console.log("1) Claves de la versión preliminar:", claves);
console.log("2) Prueba con length (hipótesis: las dos «Bogotá» no son el mismo texto):");
for (const clave of claves.filter((c) => c.toLowerCase().startsWith("bogot"))) {
  console.log(`   ${JSON.stringify(clave)} → length ${clave.length}`);
}
console.log('3) ¿"Bogotá" === "Bogotá "?', "Bogotá" === "Bogotá ");
console.log("4) Con los datos reales, la versión preliminar también parte Medellín:");
console.log("  ", Object.keys(totalPorCiudadPreliminar(ventas)));

const clavesV01 = Object.keys(totalPorCiudad(conBogotaConEspacio));
console.log("5) Versión v0.1 con la misma entrada:", clavesV01);
assert.strictEqual(clavesV01.filter((c) => c === "Bogotá").length, 1);
assert.strictEqual(clavesV01.length, 4);
assert.strictEqual(totalPorCiudad(conBogotaConEspacio)["Bogotá"], 276000 + 26000);
console.log("   OK: Bogotá aparece una sola vez y acumula 302.000 (276.000 + 26.000).");

// =============================================================================
console.log("\n=== ERROR 2 · «el ticket promedio daba NaN cuando filtraba un día sin ventas» ===");
const diaSinVentas = ventasDelDia(ventas, "2026-09-07");
console.log("1) ventasDelDia(ventas, '2026-09-07') →", diaSinVentas, "(length", diaSinVentas.length + ")");
console.log("2) Versión preliminar: 0 / 0 =", ticketPromedioPreliminar(diaSinVentas));
console.log("3) ¿Es NaN?", Number.isNaN(ticketPromedioPreliminar(diaSinVentas)));
console.log("4) Descarte: con solo una venta de cantidad 0 la preliminar da", ticketPromedioPreliminar([ventas[7]]), "(0 ÷ 1, sin NaN): la causa es dividir entre 0 registros, no la cantidad 0.");

console.log("5) Versión v0.1 con día sin ventas:", ticketPromedio(diaSinVentas));
console.log("6) Versión v0.1 con solo una venta de cantidad 0:", ticketPromedio([ventas[7]]));
assert.strictEqual(ticketPromedio(diaSinVentas), 0);
assert.strictEqual(ticketPromedio([ventas[7]]), 0);
assert.ok(!Object.values(resumenGeneral(diaSinVentas)).some((v) => typeof v === "number" && Number.isNaN(v)));
console.log("   OK: el ticket promedio es 0 y el resumen del día no contiene NaN.");

// Efecto secundario descubierto: la preliminar divide entre TODOS los registros, no solo los válidos.
console.log("\n=== Hallazgo adicional ===");
console.log("Preliminar sobre el historial completo (÷ 12 registros):", ticketPromedioPreliminar(ventas).toFixed(2));
console.log("v0.1 sobre el historial completo (÷ 11 ventas válidas):", ticketPromedio(ventas).toFixed(2));
