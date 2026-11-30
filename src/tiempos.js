
const { performance } = require("perf_hooks");
const { generarVentas } = require("./generador");
const A = require("./analitica");
const { catalogo } = require("./catalogo");

function mediana(numeros) {
  const orden = [...numeros].sort((a, b) => a - b);
  return orden[Math.floor(orden.length / 2)];
}


function medirMs(funcion, repeticiones) {
  for (let k = 0; k < 3; k++) funcion();
  const tiempos = [];
  for (let r = 0; r < repeticiones; r++) {
    const inicio = performance.now();
    funcion();
    tiempos.push(performance.now() - inicio);
  }
  return mediana(tiempos);
}


function medirNsPorLlamada(funcion) {
  const LLAMADAS = 2000000;
  for (let k = 0; k < 100000; k++) funcion();
  const inicio = performance.now();
  for (let k = 0; k < LLAMADAS; k++) funcion();
  return ((performance.now() - inicio) * 1e6) / LLAMADAS;
}

const N = 10000;
const ventas = generarVentas(N);
const una = ventas[0];


const recorren = [
  ["totalVendido", (v) => A.totalVendido(v)],
  ["unidadesVendidas", (v) => A.unidadesVendidas(v)],
  ["ventaMayor", (v) => A.ventaMayor(v)],
  ["ticketPromedio", (v) => A.ticketPromedio(v)],
  ["ventasPorCiudad", (v) => A.ventasPorCiudad(v, "Medellín")],
  ["totalVendidoM", (v) => A.totalVendidoM(v)],
  ["unidadesVendidasM", (v) => A.unidadesVendidasM(v)],
  ["ventasPorCiudadM", (v) => A.ventasPorCiudadM(v, "Medellín")],
  ["totalPorCiudad", (v) => A.totalPorCiudad(v)],
  ["unidadesPorProducto", (v) => A.unidadesPorProducto(v)],
  ["topProductosPorValor", (v) => A.topProductosPorValor(v, 3)],
  ["ventasDelDia", (v) => A.ventasDelDia(v, "2026-09-15")],
  ["resumenGeneral", (v) => A.resumenGeneral(v)],
  ["totalCiudadCadena", (v) => A.totalCiudadCadena(v, "Medellín")],
  ["totalCiudadUnaPasada", (v) => A.totalCiudadUnaPasada(v, "Medellín")],
  // Día 3
  ["clientesRecurrentesSet", (v) => A.clientesRecurrentesSet(v)],
  ["comprasPorCliente", (v) => A.comprasPorCliente(v)],
  ["clientesRecurrentesMap", (v) => A.clientesRecurrentesMap(v)],
  ["productoEstrellaPorCiudad", (v) => A.productoEstrellaPorCiudad(v)],
  ["primerClienteUnico", (v) => A.primerClienteUnico(v)],
  ["totalesPorDia", (v) => A.totalesPorDia(v)],
];

console.log(`=== Tiempo con n = ${N.toLocaleString("es-CO")} ventas (mediana de 15 corridas) ===`);
const filas10k = {};
for (const [nombre, ejecutar] of recorren) {
  filas10k[nombre] = medirMs(() => ejecutar(ventas), 15);
}
filas10k["clientesRecurrentes"] = medirMs(() => A.clientesRecurrentes(ventas), 5); 
filas10k["generarVentas"] = medirMs(() => generarVentas(N), 9);
console.table(
  Object.entries(filas10k).map(([funcion, ms]) => ({ funcion, "tiempo (ms)": Number(ms.toFixed(3)) }))
);


console.log("=== Funciones de costo constante: nanosegundos por llamada ===");
const constantes = {
  valorVenta: medirNsPorLlamada(() => A.valorVenta(una)),
  primeraVenta: medirNsPorLlamada(() => A.primeraVenta(ventas)),
  esVentaValida: medirNsPorLlamada(() => A.esVentaValida(una)),
  normalizarTexto: medirNsPorLlamada(() => A.normalizarTexto(" Medellín ")),
  nombreCiudad: medirNsPorLlamada(() => A.nombreCiudad(" medellín ")),
};
console.table(Object.entries(constantes).map(([funcion, ns]) => ({ funcion, "ns por llamada": Number(ns.toFixed(1)) })));

const constantesDia3 = {
  comboRegaloBruta: medirNsPorLlamada(() => A.comboRegaloBruta(catalogo, 87000)),
  comboRegalo: medirNsPorLlamada(() => A.comboRegalo(catalogo, 87000)),
  "comboRegaloBruta (sin solución)": medirNsPorLlamada(() => A.comboRegaloBruta(catalogo, 50000)),
  "comboRegalo (sin solución)": medirNsPorLlamada(() => A.comboRegalo(catalogo, 50000)),
  parMasCercano: medirNsPorLlamada(() => A.parMasCercano(catalogo, 100000)),
};
console.table(Object.entries(constantesDia3).map(([funcion, ns]) => ({ funcion, "ns por llamada (catálogo de 8)": Number(ns.toFixed(1)) })));


console.log("comboRegalo frente a la fuerza bruta según el tamaño del catálogo (sin solución):");
const filasCatalogo = [];
for (const m of [8, 50, 200, 1000, 5000]) {
  const cat = Array.from({ length: m }, (_, i) => ({ producto: `P${i}`, precio: 1000 + Math.floor(Math.random() * 1000000) }));
  const reps = m >= 1000 ? 9 : 31;
  const brutaMs = medirMs(() => { for (let r = 0; r < 20; r++) A.comboRegaloBruta(cat, 1); }, reps) / 20;
  const mapaMs = medirMs(() => { for (let r = 0; r < 20; r++) A.comboRegalo(cat, 1); }, reps) / 20;
  filasCatalogo.push({
    "productos m": m,
    "pares de la bruta m(m−1)/2": (m * (m - 1)) / 2,
    "bruta (µs)": Number((brutaMs * 1000).toFixed(2)),
    "con Map (µs)": Number((mapaMs * 1000).toFixed(2)),
    "gana": brutaMs < mapaMs ? "fuerza bruta" : "Map",
  });
}
console.table(filasCatalogo);


const diasAleatorios = Array.from({ length: N }, () => Math.floor(Math.random() * 1000));
console.log("mejorSemana / mejorSemanaBruta con 10.000 días:");
console.table([7, 1000].map((k) => ({
  k,
  "mejorSemanaBruta (ms)": Number(medirMs(() => A.mejorSemanaBruta(diasAleatorios, k), 9).toFixed(3)),
  "mejorSemana (ms)": Number(medirMs(() => A.mejorSemana(diasAleatorios, k), 15).toFixed(3)),
})));


const enorme = generarVentas(1000000);
console.log(`primeraVenta con 1.000.000 de ventas: ${medirNsPorLlamada(() => A.primeraVenta(enorme)).toFixed(1)} ns por llamada (con 10.000: ${constantes.primeraVenta.toFixed(1)} ns)`);


console.log("\n=== Funciones O(n): proyección (tiempo con 10.000 × 100) frente a medición real con 1.000.000 ===");
const validacion = [];
for (const [nombre, ejecutar] of recorren) {
  const proyectado = filas10k[nombre] * 100;
  const real = medirMs(() => ejecutar(enorme), 5);
  validacion.push({
    funcion: nombre,
    "proyectado (ms)": Number(proyectado.toFixed(1)),
    "real con 1.000.000 (ms)": Number(real.toFixed(1)),
    "real ÷ proyectado": `×${(real / proyectado).toFixed(2)}`,
  });
}
console.table(validacion);

const reporte = (v) => {
  A.resumenGeneral(v);
  A.totalPorCiudad(v);
  A.unidadesPorProducto(v);
  A.topProductosPorValor(v, 3);
};
const reporte10k = medirMs(() => reporte(ventas), 15);
const reporte1M = medirMs(() => reporte(enorme), 5);
console.log(`Reporte del Día 1 (resumen + ciudades + productos + top 3): ${reporte10k.toFixed(2)} ms con 10.000; proyectado ${(reporte10k * 100).toFixed(0)} ms; real con 1.000.000: ${reporte1M.toFixed(0)} ms`);
