
const assert = require("assert");
const { performance } = require("perf_hooks");
const { ventasDiarias } = require("./datos");
const { catalogo } = require("./catalogo");
const { mejorSemanaBruta, mejorSemana, parMasCercano } = require("./analitica");

console.log("=== 1. Las tres primeras posiciones de la ventana (k = 7, miles de pesos) ===");
const K = 7;
let total = 0;
for (let i = 0; i < K; i++) total += ventasDiarias[i];
console.log(`Ventana 1 · días 1 a 7  : ${ventasDiarias.slice(0, K).join(" + ")} = ${total}`);
for (let i = K; i < K + 2; i++) {
  const entra = ventasDiarias[i];
  const sale = ventasDiarias[i - K];
  const anterior = total;
  total += entra - sale;
  console.log(`Ventana ${i - K + 2} · días ${i - K + 2} a ${i + 1}  : ${anterior} + ${entra} (entra el día ${i + 1}) − ${sale} (sale el día ${i - K + 1}) = ${total}`);
}
const mejor = mejorSemana(ventasDiarias, K);
assert.deepStrictEqual(mejorSemanaBruta(ventasDiarias, K), mejor);
console.log(`\nMejor semana de septiembre: días ${mejor.inicio + 1} a ${mejor.inicio + K} con ${mejor.total} (miles de pesos), igual en ambas versiones.`);


function trazaParMasCercano(presupuesto) {
  const ordenado = [...catalogo].sort((a, b) => a.precio - b.precio);
  console.log(`\n=== 2. Traza de los punteros · presupuesto ${presupuesto.toLocaleString("es-CO")} ===`);
  console.log("Precios ordenados:", ordenado.map((p, k) => `[${k}] ${p.precio.toLocaleString("es-CO")} ${p.producto}`).join(" | "));
  let i = 0;
  let j = ordenado.length - 1;
  let mejorPar = null;
  let mejorSuma = -Infinity;
  let paso = 1;
  while (i < j) {
    const suma = ordenado[i].precio + ordenado[j].precio;
    let decision;
    if (suma > presupuesto) {
      decision = `${suma.toLocaleString("es-CO")} > presupuesto → el [${j}] es demasiado caro incluso con el más barato restante: j−−`;
      j--;
    } else {
      const mejora = suma > mejorSuma;
      if (mejora) { mejorSuma = suma; mejorPar = [ordenado[i], ordenado[j]]; }
      if (suma === presupuesto) {
        decision = `${suma.toLocaleString("es-CO")} = presupuesto → suma exacta, no se puede mejorar: se detiene`;
        console.log(`Paso ${paso++} · i=${i} (${ordenado[i].precio.toLocaleString("es-CO")}) j=${j} (${ordenado[j].precio.toLocaleString("es-CO")}) → ${decision}`);
        break;
      }
      decision = `${suma.toLocaleString("es-CO")} ≤ presupuesto → ${mejora ? "NUEVO MEJOR" : "no mejora el mejor"} (${mejorSuma.toLocaleString("es-CO")}); el [${j}] ya está en su mejor pareja para este i: i++`;
      i++;
    }
    console.log(`Paso ${paso++} · i=${i - (suma <= presupuesto ? 1 : 0)} j=${j + (suma > presupuesto ? 1 : 0)} → ${decision}`);
  }
  const real = parMasCercano(catalogo, presupuesto);
  if (mejorPar === null) {
    assert.strictEqual(real, null);
    console.log("Los punteros se cruzaron sin encontrar suma válida → null");
  } else {
    assert.deepStrictEqual(real, mejorPar);
    console.log(`Resultado: ${mejorPar[0].producto} + ${mejorPar[1].producto} = ${mejorSuma.toLocaleString("es-CO")}`);
  }
}
trazaParMasCercano(100000);
trazaParMasCercano(140000);
trazaParMasCercano(40000);


function mediana(numeros) {
  const orden = [...numeros].sort((a, b) => a - b);
  return orden[Math.floor(orden.length / 2)];
}
function medirMs(funcion, repeticiones) {
  funcion();
  const tiempos = [];
  for (let r = 0; r < repeticiones; r++) {
    const inicio = performance.now();
    funcion();
    tiempos.push(performance.now() - inicio);
  }
  return mediana(tiempos);
}
const diasAleatorios = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 1000));
const fmt = (ms) => (ms < 10 ? Number(ms.toFixed(3)) : Number(ms.toFixed(1)));

function fila(n, k, repBruta, repVentana) {
  const dias = diasAleatorios(n);
  assert.deepStrictEqual(mejorSemana(dias, k), mejorSemanaBruta(dias, k)); 
  const msBruta = medirMs(() => mejorSemanaBruta(dias, k), repBruta);
  const msVentana = medirMs(() => mejorSemana(dias, k), repVentana);
  return {
    n,
    k,
    "sumas de la bruta (n−k+1)·k": (n - k + 1) * k,
    "operaciones de la ventana k+2(n−k)": k + 2 * (n - k),
    "bruta (ms)": fmt(msBruta),
    "ventana (ms)": fmt(msVentana),
    "bruta ÷ ventana": `×${(msBruta / msVentana).toFixed(0)}`,
  };
}

console.log("\n=== 3a. 100.000 días al azar, k creciente (mismo resultado en ambas) ===");
console.table([7, 1000, 10000].map((k) => fila(100000, k, 5, 15)));

console.log("=== 3b. k = 1.000 fijo, n creciente ===");
console.table([10000, 100000, 1000000].map((n) => fila(n, 1000, 3, 9)));
