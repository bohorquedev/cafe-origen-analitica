// MiniReto 7: compara totalCiudadCadena (map/filter/map/reduce) con totalCiudadUnaPasada (un ciclo).
// Ejecutar con: node src/comparar.js
const assert = require("assert");
const { performance } = require("perf_hooks");
const { spawnSync } = require("child_process");
const { generarVentas } = require("./generador");
const { totalCiudadCadena, totalCiudadUnaPasada, normalizarTexto, valorVenta } = require("./analitica");

// ---- Modo hijo: mide la memoria máxima de un proceso que ejecuta una sola versión ----
const argumentoHijo = process.argv.find((a) => a.startsWith("--hijo="));
if (argumentoHijo) {
  const modo = argumentoHijo.split("=")[1];
  const ventas = generarVentas(1000000);
  if (modo === "cadena") totalCiudadCadena(ventas, "Medellín");
  if (modo === "unaPasada") totalCiudadUnaPasada(ventas, "Medellín");
  // maxRSS viene en kilobytes: es la memoria máxima que llegó a ocupar el proceso.
  console.log(JSON.stringify({ maxRSS_MB: process.resourceUsage().maxRSS / 1024 }));
  process.exit(0);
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

// ---- 1. Mismo resultado con 10.000 ventas -------------------------------------
console.log("=== 1. ¿Devuelven lo mismo con 10.000 ventas? ===");
const ventas = generarVentas(10000);
const ciudades = ["Medellín", "Bogotá", "Cali", "Pereira", "  BOGOTÁ ", "medellín", "Neiva"];
for (const ciudad of ciudades) {
  const a = totalCiudadCadena(ventas, ciudad);
  const b = totalCiudadUnaPasada(ventas, ciudad);
  assert.strictEqual(a, b);
  console.log(`OK | ${JSON.stringify(ciudad).padEnd(12)} | cadena: ${a} | una pasada: ${b}`);
}
assert.strictEqual(totalCiudadCadena([], "Cali"), 0);
assert.strictEqual(totalCiudadUnaPasada([], "Cali"), 0);
console.log("OK | arreglo vacío → 0 en ambas");

// ---- 2. Recorridos y arreglos nuevos (conteo real con la misma secuencia de métodos) ----
console.log("\n=== 2. Recorridos y arreglos intermedios (ciudad: Medellín, n = 10.000) ===");
const c = { visitasMap1: 0, visitasFilter: 0, visitasMap2: 0, visitasReduce: 0 };
const objetivo = normalizarTexto("Medellín");
const paso1 = ventas.map((v) => { c.visitasMap1++; return { ...v, ciudad: normalizarTexto(v.ciudad) }; });
const paso2 = paso1.filter((v) => { c.visitasFilter++; return v.ciudad === objetivo; });
const paso3 = paso2.map((v) => { c.visitasMap2++; return valorVenta(v); });
const total = paso3.reduce((t, v) => { c.visitasReduce++; return t + v; }, 0);
assert.strictEqual(total, totalCiudadUnaPasada(ventas, "Medellín"));

const n = ventas.length;
const m = paso2.length;
const visitasCadena = c.visitasMap1 + c.visitasFilter + c.visitasMap2 + c.visitasReduce;
console.table([
  {
    versión: "totalCiudadCadena",
    "recorridos": 4,
    "elementos visitados": visitasCadena,
    "arreglos nuevos": 3,
    "elementos guardados en arreglos": paso1.length + paso2.length + paso3.length,
    "objetos copia creados": paso1.length,
  },
  {
    versión: "totalCiudadUnaPasada",
    "recorridos": 1,
    "elementos visitados": n,
    "arreglos nuevos": 0,
    "elementos guardados en arreglos": 0,
    "objetos copia creados": 0,
  },
]);
console.log(`n = ${n}, m (ventas de la ciudad) = ${m}. Visitas de la cadena: ${c.visitasMap1} + ${c.visitasFilter} + ${c.visitasMap2} + ${c.visitasReduce} = ${visitasCadena} ≈ ${(visitasCadena / n).toFixed(2)}·n`);

// ---- 3. Tiempo ----------------------------------------------------------------
console.log("\n=== 3. Tiempo (mediana) ===");
for (let k = 0; k < 5; k++) { totalCiudadCadena(ventas, "Medellín"); totalCiudadUnaPasada(ventas, "Medellín"); } // calentamiento
const grande = generarVentas(1000000);
const filasTiempo = [
  {
    n: 10000,
    "cadena (ms)": Number(medirMs(() => totalCiudadCadena(ventas, "Medellín"), 21).toFixed(3)),
    "una pasada (ms)": Number(medirMs(() => totalCiudadUnaPasada(ventas, "Medellín"), 21).toFixed(3)),
  },
  {
    n: 1000000,
    "cadena (ms)": Number(medirMs(() => totalCiudadCadena(grande, "Medellín"), 5).toFixed(1)),
    "una pasada (ms)": Number(medirMs(() => totalCiudadUnaPasada(grande, "Medellín"), 5).toFixed(1)),
  },
];
for (const fila of filasTiempo) fila["cadena ÷ una pasada"] = `×${(fila["cadena (ms)"] / fila["una pasada (ms)"]).toFixed(1)}`;
console.table(filasTiempo);

// ---- 4. Memoria máxima del proceso con 1.000.000 de ventas ----------------------
console.log("=== 4. Memoria máxima del proceso con 1.000.000 de ventas (cada versión en su propio proceso) ===");
const memoria = {};
for (const modo of ["base", "cadena", "unaPasada"]) {
  const r = spawnSync(process.execPath, [__filename, `--hijo=${modo}`], { encoding: "utf8" });
  memoria[modo] = JSON.parse(r.stdout).maxRSS_MB;
}
console.table([
  { proceso: "solo generar los datos (base)", "memoria máxima (MB)": Math.round(memoria.base), "extra frente a la base (MB)": 0 },
  { proceso: "datos + totalCiudadCadena", "memoria máxima (MB)": Math.round(memoria.cadena), "extra frente a la base (MB)": Math.round(memoria.cadena - memoria.base) },
  { proceso: "datos + totalCiudadUnaPasada", "memoria máxima (MB)": Math.round(memoria.unaPasada), "extra frente a la base (MB)": Math.round(memoria.unaPasada - memoria.base) },
]);
