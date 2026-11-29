// MiniReto 6: diagnóstico de clientesRecurrentes (ciclos anidados, O(n²)).
// Ejecutar con: node src/medirRecurrentes.js
const assert = require("assert");
const { performance } = require("perf_hooks");
const { ventas } = require("./datos");
const { generarVentas } = require("./generador");
const { clientesRecurrentes, clientesRecurrentesInstrumentada } = require("./analitica");

const LIMITE_MS_PARA_EJECUTAR = 2 * 60 * 1000; // el documento pide no ejecutar si se estima > 2 minutos
const REPETICIONES = 3;

function mediana(numeros) {
  const orden = [...numeros].sort((a, b) => a - b);
  return orden[Math.floor(orden.length / 2)];
}

// Mide una ejecución con console.time / console.timeEnd y devuelve los milisegundos.
function medirUnaVez(etiqueta, datos) {
  console.time(etiqueta);
  const inicio = performance.now();
  clientesRecurrentes(datos);
  const ms = performance.now() - inicio;
  console.timeEnd(etiqueta);
  return ms;
}

function formatoTiempo(ms) {
  const segundos = ms / 1000;
  if (segundos < 1) return `${ms.toFixed(1)} ms`;
  if (segundos < 120) return `${segundos.toFixed(1)} s`;
  if (segundos < 7200) return `${(segundos / 60).toFixed(1)} min`;
  return `${(segundos / 3600).toFixed(1)} h`;
}

// ---- 1. Corrección con los 12 datos del Día 1 --------------------------------
console.log("=== 1. Corrección con los 12 datos del Día 1 ===");
const resultado = clientesRecurrentes(ventas);
console.log("clientesRecurrentes(ventas) →", resultado);
assert.deepStrictEqual(resultado, ["C01", "C02", "C03"]);
console.log("OK: devuelve C01, C02 y C03.");

// ---- 2. Traza: comparaciones con 5 ventas y con 12 ventas ---------------------
console.log("\n=== 2. Conteo de comparaciones ===");
for (const n of [5, 12]) {
  const contador = { comparaciones: 0, llamadasIncludes: 0, elementosIncludes: 0 };
  const r = clientesRecurrentesInstrumentada(ventas.slice(0, n), contador);
  console.log(`n=${n}: comparaciones=${contador.comparaciones} (n(n-1)/2=${(n * (n - 1)) / 2}), consultas a includes=${contador.llamadasIncludes}, resultado=${JSON.stringify(r)}`);
  assert.strictEqual(contador.comparaciones, (n * (n - 1)) / 2);
}

// ---- 3. Tiempos con n que se duplica -----------------------------------------
console.log("\n=== 3. Tiempos (console.time) con n que se duplica ===");
const TAMANOS = [1000, 2000, 4000, 8000, 16000];

// Calentamiento: deja que el motor de JavaScript optimice el código antes de medir.
clientesRecurrentes(generarVentas(2000));
clientesRecurrentes(generarVentas(2000));

const filas = [];
let anterior = null;
for (const n of TAMANOS) {
  const datos = generarVentas(n);
  const tiempos = [];
  for (let r = 1; r <= REPETICIONES; r++) tiempos.push(medirUnaVez(`n=${n} (corrida ${r})`, datos));
  const ms = mediana(tiempos);
  const comparaciones = (n * (n - 1)) / 2;
  filas.push({
    n,
    "comparaciones n(n-1)/2": comparaciones,
    "tiempo mediana (ms)": Number(ms.toFixed(2)),
    "× respecto a la fila anterior": anterior === null ? "—" : `×${(ms / anterior).toFixed(2)}`,
    "ns por comparación": Number(((ms * 1e6) / comparaciones).toFixed(2)),
  });
  anterior = ms;
}
console.log("\nMediana de", REPETICIONES, "corridas por tamaño:");
console.table(filas);

// ---- 4. Estimación a partir de las mediciones --------------------------------
console.log("=== 4. Estimación a partir de las mediciones ===");
const ultima = filas[filas.length - 1];
const nBase = ultima.n;
const msBase = ultima["tiempo mediana (ms)"];
// Si el tiempo crece como n², entonces t(N) = t(nBase) × (N / nBase)².
const estimar = (N) => msBase * (N / nBase) ** 2;
console.log(`Base: n=${nBase} tardó ${formatoTiempo(msBase)}. Modelo: t(N) = t(${nBase}) × (N / ${nBase})²`);
const estimados = {};
for (const N of [100000, 1000000]) {
  estimados[N] = estimar(N);
  console.log(`  N=${N.toLocaleString("es-CO")} → estimado ${formatoTiempo(estimados[N])}`);
}

// ---- 5. Ejecución real con 100.000 solo si la estimación es menor a 2 minutos ---
console.log("\n=== 5. ¿Se ejecuta n=100.000? ===");
if (estimados[100000] < LIMITE_MS_PARA_EJECUTAR) {
  console.log(`Estimación ${formatoTiempo(estimados[100000])} < 2 min → se ejecuta.`);
  const datos = generarVentas(100000);
  const real = medirUnaVez("n=100000 (corrida única)", datos);
  const error = ((real - estimados[100000]) / estimados[100000]) * 100;
  console.log(`Estimado: ${formatoTiempo(estimados[100000])} · Real: ${formatoTiempo(real)} · diferencia: ${error.toFixed(1)} %`);
  // Con el dato real se recalcula la estimación para 1.000.000 (más cercana al tamaño objetivo).
  const reestimado = real * (1000000 / 100000) ** 2;
  console.log(`Reestimación para 1.000.000 usando la medición real de 100.000: ${formatoTiempo(reestimado)}`);
} else {
  console.log(`Estimación ${formatoTiempo(estimados[100000])} ≥ 2 min → NO se ejecuta.`);
}
console.log("n=1.000.000 no se ejecuta nunca: solo se estima.");

// ---- 6. Costo oculto de includes: un caso adverso ----------------------------
// includes se consulta en CADA par de ventas del mismo cliente (no solo la primera vez).
// Caso adverso: n/4 clientes con 2 compras al inicio (la lista de recurrentes crece a n/4)
// y un cliente que ocupa la mitad de las ventas, al final (cada par suyo recorre esa lista).
function construirCasoAdverso(n) {
  const casoAdverso = [];
  const pequenos = Math.floor(n / 4);
  for (let c = 1; c <= pequenos; c++) {
    casoAdverso.push({ id: casoAdverso.length + 1, cliente: `C${c}` });
    casoAdverso.push({ id: casoAdverso.length + 1, cliente: `C${c}` });
  }
  while (casoAdverso.length < n) casoAdverso.push({ id: casoAdverso.length + 1, cliente: "CLIENTE_GRANDE" });
  return casoAdverso;
}

console.log("\n=== 6a. Elementos que revisa includes (conteo exacto) ===");
const filasConteo = [];
let elementosAnterior = null;
for (const n of [250, 500, 1000, 2000]) {
  const contador = { comparaciones: 0, llamadasIncludes: 0, elementosIncludes: 0 };
  clientesRecurrentesInstrumentada(construirCasoAdverso(n), contador);
  const contadorAzar = { comparaciones: 0, llamadasIncludes: 0, elementosIncludes: 0 };
  clientesRecurrentesInstrumentada(generarVentas(n), contadorAzar);
  filasConteo.push({
    n,
    "comparaciones (===)": contador.comparaciones,
    "consultas a includes (adverso)": contador.llamadasIncludes,
    "elementos revisados por includes (adverso)": contador.elementosIncludes,
    "× fila anterior": elementosAnterior === null ? "—" : `×${(contador.elementosIncludes / elementosAnterior).toFixed(2)}`,
    "n³/32": Math.round(n ** 3 / 32),
    "elementos revisados (datos al azar)": contadorAzar.elementosIncludes,
  });
  elementosAnterior = contador.elementosIncludes;
}
console.table(filasConteo);

console.log("=== 6b. Tiempo del caso adverso frente a datos al azar ===");
const filasAdverso = [];
let msAdversoAnterior = null;
for (const n of [500, 1000, 2000, 4000]) {
  const adverso = construirCasoAdverso(n);
  const azar = generarVentas(n);
  const msAdverso = medirUnaVez(`adverso n=${n}`, adverso);
  const msAzar = medirUnaVez(`al azar n=${n}`, azar);
  filasAdverso.push({
    n,
    "adverso (ms)": Number(msAdverso.toFixed(2)),
    "× fila anterior": msAdversoAnterior === null ? "—" : `×${(msAdverso / msAdversoAnterior).toFixed(2)}`,
    "datos al azar (ms)": Number(msAzar.toFixed(2)),
  });
  msAdversoAnterior = msAdverso;
}
console.table(filasAdverso);
