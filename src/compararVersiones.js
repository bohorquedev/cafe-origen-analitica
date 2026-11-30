
const { performance } = require("perf_hooks");
const { spawnSync } = require("child_process");
const path = require("path");
const { generarVentas } = require("./generador");
const {
  resumenGeneral,
  totalPorCiudad,
  unidadesPorProducto,
  topProductosPorValor,
  ventasDelDia,
  clientesRecurrentes,
} = require("./analitica");
const { calcularReporte } = require("./reporte");

function v01(ventas) {
  resumenGeneral(ventas);
  totalPorCiudad(ventas);
  unidadesPorProducto(ventas);
  topProductosPorValor(ventas, 3);
  resumenGeneral(ventasDelDia(ventas, "2026-09-05"));
  resumenGeneral(ventasDelDia(ventas, "2026-10-01"));
}
function v02(ventas) {
  v01(ventas);
  clientesRecurrentes(ventas);
}
function v10(ventas) {
  calcularReporte(ventas);
}

function mediana(numeros) {
  const orden = [...numeros].sort((a, b) => a - b);
  return orden[Math.floor(orden.length / 2)];
}
function medirMs(funcion, repeticiones) {
  const tiempos = [];
  for (let r = 0; r < repeticiones; r++) {
    const inicio = performance.now();
    funcion();
    tiempos.push(performance.now() - inicio);
  }
  return mediana(tiempos);
}
const fmt = (ms) => (ms < 10 ? Number(ms.toFixed(2)) : ms < 1000 ? Number(ms.toFixed(1)) : Number(ms.toFixed(0)));
const legible = (ms) => (ms < 1000 ? `${fmt(ms)} ms` : ms < 120000 ? `${(ms / 1000).toFixed(1)} s` : `${(ms / 60000).toFixed(1)} min`);


const calentar = generarVentas(5000);
for (let k = 0; k < 5; k++) { v01(calentar); v10(calentar); }
v02(generarVentas(2000));

console.log("=== Tiempo de CÁLCULO del reporte (mediana; v0.2 con 100.000 se ejecuta una sola vez) ===");
const filas = [];
const medidos = {};
for (const n of [10000, 100000]) {
  const ventas = generarVentas(n);
  const ms01 = medirMs(() => v01(ventas), 9);
  const ms10 = medirMs(() => v10(ventas), 9);
  console.log(`n=${n}: ejecutando la v0.2 (clientesRecurrentes original)...`);
  const ms02 = medirMs(() => v02(ventas), n <= 10000 ? 3 : 1);
  medidos[n] = { ms01, ms02, ms10 };
  filas.push({
    n,
    "v0.1 (4 secciones del Día 1)": legible(ms01),
    "v0.2 (v0.1 + recurrentes original)": legible(ms02),
    "v1.0 (reporte completo)": legible(ms10),
    "v0.2 ÷ v1.0": `×${Math.round(ms02 / ms10).toLocaleString("es-CO")}`,
    "¿v1.0 < 1 s?": ms10 < 1000 ? "sí" : "no",
  });
}
console.table(filas);

console.log("=== v1.0 con 1.000.000 de ventas (la v0.2 no se ejecuta: se proyectó en ≈ 98 min) ===");
const millon = generarVentas(1000000);
const ms01Millon = medirMs(() => v01(millon), 3);
const ms10Millon = medirMs(() => v10(millon), 3);
console.table([{ n: 1000000, "v0.1 (4 secciones del Día 1)": legible(ms01Millon), "v1.0 (reporte completo)": legible(ms10Millon) }]);

console.log("=== Comando completo: node src/reporte.js n (arranque, datos, cálculo e impresión) ===");
const reporte = path.join(__dirname, "reporte.js");
const filasComando = [];
for (const n of [10000, 100000, 1000000]) {
  const tiempos = [];
  for (let r = 0; r < 3; r++) {
    const inicio = performance.now();
    const resultado = spawnSync(process.execPath, [reporte, String(n)], { encoding: "utf8" });
    tiempos.push(performance.now() - inicio);
    if (resultado.status !== 0) throw new Error(`reporte.js ${n} terminó con código ${resultado.status}`);
  }
  filasComando.push({ comando: `node src/reporte.js ${n}`, "tiempo total (mediana de 3)": legible(mediana(tiempos)), "< 5 s": mediana(tiempos) < 5000 ? "sí" : "no" });
}
console.table(filasComando);
