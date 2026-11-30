
const { performance } = require("perf_hooks");
const v8 = require("v8");
const vm = require("vm");
const { generarVentas } = require("./generador");
const { clientesRecurrentes, clientesRecurrentesSet, clientesRecurrentesMap } = require("./analitica");


v8.setFlagsFromString("--expose-gc");
const gc = vm.runInNewContext("gc");

function mediana(numeros) {
  const orden = [...numeros].sort((a, b) => a - b);
  return orden[Math.floor(orden.length / 2)];
}


function medirMs(etiqueta, funcion, repeticiones) {
  for (let k = 0; k < 3; k++) funcion();
  const tiempos = [];
  for (let r = 0; r < repeticiones; r++) {
    console.time(`${etiqueta} #${r + 1}`);
    const inicio = performance.now();
    funcion();
    tiempos.push(performance.now() - inicio);
    console.timeEnd(`${etiqueta} #${r + 1}`);
  }
  return mediana(tiempos);
}

const SILENCIO = process.argv.includes("--detalle") ? null : true;

const logOriginal = console.log;
function sinRuido(funcion) {
  if (!SILENCIO) return funcion();
  const timeOriginal = console.time;
  const timeEndOriginal = console.timeEnd;
  console.time = () => {};
  console.timeEnd = () => {};
  try { return funcion(); } finally { console.time = timeOriginal; console.timeEnd = timeEndOriginal; }
}

const formatoMs = (ms) => (ms < 10 ? Number(ms.toFixed(3)) : Number(ms.toFixed(1)));


logOriginal("=== 1. Tiempo (mediana) para n = 1.000 a 1.000.000 ventas ===");
const TAMANOS = [1000, 10000, 100000, 1000000];
const REPETICIONES = { 1000: 21, 10000: 15, 100000: 9, 1000000: 5 };
const ORIGINAL_HASTA = 10000; 

const filas = [];
let anterior = null;
for (const n of TAMANOS) {
  const datos = generarVentas(n);
  const fila = { n };
  fila["original (ms)"] = n <= ORIGINAL_HASTA ? formatoMs(sinRuido(() => medirMs(`original n=${n}`, () => clientesRecurrentes(datos), 3))) : "no se ejecuta";
  const msSet = sinRuido(() => medirMs(`Set n=${n}`, () => clientesRecurrentesSet(datos), REPETICIONES[n]));
  const msMap = sinRuido(() => medirMs(`Map n=${n}`, () => clientesRecurrentesMap(datos), REPETICIONES[n]));
  fila["Set (ms)"] = formatoMs(msSet);
  fila["Map (ms)"] = formatoMs(msMap);
  fila["Set × fila anterior"] = anterior ? `×${(msSet / anterior.set).toFixed(1)}` : "—";
  fila["Map × fila anterior"] = anterior ? `×${(msMap / anterior.map).toFixed(1)}` : "—";
  fila["original ns/venta"] = n <= ORIGINAL_HASTA ? Math.round((fila["original (ms)"] * 1e6) / n) : "—";
  fila["Set ns/venta"] = Math.round((msSet * 1e6) / n);
  fila["Map ns/venta"] = Math.round((msMap * 1e6) / n);
  filas.push(fila);
  anterior = { set: msSet, map: msMap };
}
console.table(filas);

const o1 = filas[0]["original (ms)"];
const o2 = filas[1]["original (ms)"];
logOriginal(`Original: n × 10 → tiempo ×${(o2 / o1).toFixed(1)} (cuadrático: se espera ≈ ×100); su costo por venta crece con n.`);
logOriginal("Set y Map: el costo por venta es casi constante hasta 100.000 ventas; con 1.000.000 sube (ver sección 3: depende de cuántos clientes distintos hay).");
logOriginal("Original con 100.000 ventas: 59,0 s (medición del Día 2, no se repite). Meta del marketplace: menos de 1 s con 100.000 ventas.");


logOriginal("\n=== 2. Memoria retenida por las estructuras (estimación) ===");
function memoriaMB(construir) {
  gc();
  const antes = process.memoryUsage().heapUsed;
  const estructuras = construir();
  gc();
  const despues = process.memoryUsage().heapUsed;
  const mb = (despues - antes) / 1048576;
  globalThis.__retener = estructuras; 
  const resultado = { mb, estructuras };
  delete globalThis.__retener;
  return resultado;
}

const filasMemoria = [];
for (const n of [100000, 1000000]) {
  const datos = generarVentas(n);

  const conjuntos = memoriaMB(() => {
    const vistos = new Set();
    const recurrentes = new Set();
    for (const venta of datos) {
      if (vistos.has(venta.cliente)) recurrentes.add(venta.cliente);
      else vistos.add(venta.cliente);
    }
    return { vistos, recurrentes };
  });
  const mapa = memoriaMB(() => {
    const compras = new Map();
    for (const venta of datos) compras.set(venta.cliente, (compras.get(venta.cliente) || 0) + 1);
    return compras;
  });

  const k = mapa.estructuras.size;
  filasMemoria.push({
    n,
    "clientes distintos k": k,
    "Set: elementos (vistos + recurrentes)": conjuntos.estructuras.vistos.size + conjuntos.estructuras.recurrentes.size,
    "Set: memoria (MB)": Number(conjuntos.mb.toFixed(1)),
    "Map: entradas": k,
    "Map: memoria (MB)": Number(mapa.mb.toFixed(1)),
    "bytes por cliente distinto (Map)": Math.round((mapa.mb * 1048576) / k),
  });
}
console.table(filasMemoria);
logOriginal("La versión original solo guarda la lista de recurrentes (como máximo n/2 elementos), pero gasta tiempo cuadrático.");


logOriginal("\n=== 3. Costo por venta de la versión Map: ¿depende de n o de los clientes distintos k? ===");
function ventasConClientes(n, k) {
  const datos = new Array(n);
  for (let i = 0; i < n; i++) datos[i] = { cliente: "C" + String(Math.floor(Math.random() * k) + 1).padStart(6, "0") };
  return datos;
}
const filasA = [];
for (const k of [1000, 100000, 316713]) {
  const datos = ventasConClientes(1000000, k);
  const ms = sinRuido(() => medirMs(`Map n=1000000 k=${k}`, () => clientesRecurrentesMap(datos), 5));
  filasA.push({ n: 1000000, "clientes posibles k": k, "Map (ms)": formatoMs(ms), "ns por venta": Math.round((ms * 1e6) / 1000000) });
}
logOriginal("(a) n fijo en 1.000.000, k variable:");
console.table(filasA);

const filasB = [];
for (const n of [10000, 100000, 1000000]) {
  const datos = ventasConClientes(n, 1000);
  const ms = sinRuido(() => medirMs(`Map n=${n} k=1000`, () => clientesRecurrentesMap(datos), 7));
  filasB.push({ n, "clientes posibles k": 1000, "Map (ms)": formatoMs(ms), "ns por venta": Math.round((ms * 1e6) / n), "× fila anterior": filasB.length ? `×${(ms / filasB[filasB.length - 1]["Map (ms)"]).toFixed(1)}` : "—" });
}
logOriginal("(b) k fijo en 1.000, n creciente (n × 10 debería dar ≈ ×10):");
console.table(filasB);
