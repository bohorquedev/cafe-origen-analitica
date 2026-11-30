
const assert = require("assert");
const { ventas, ventasDiarias } = require("./datos");
const { generarVentas } = require("./generador");
const A = require("./analitica");

let total = 0;
let fallos = 0;
let grupoActual = "";

function grupo(titulo) {
  grupoActual = titulo;
  console.log(`\n=== ${titulo} ===`);
}


function probar(descripcion, comprobacion) {
  total += 1;
  try {
    comprobacion();
    console.log(`OK        | ${descripcion}`);
  } catch (error) {
    fallos += 1;
    console.log(`DIFERENTE | ${descripcion}\n            ${String(error.message).split("\n")[0]}`);
  }
}

const ordenados = (arreglo) => [...arreglo].sort();


const v = (...clientes) => clientes.map((cliente, i) => ({ id: i + 1, cliente }));


grupo("MiniReto 9 · clientes recurrentes (original, Set y Map)");

const versiones = [
  ["original", A.clientesRecurrentes],
  ["Set", A.clientesRecurrentesSet],
  ["Map", A.clientesRecurrentesMap],
];

probar("Día 1: las tres versiones devuelven C01, C02 y C03", () => {
  for (const [, funcion] of versiones) {
    assert.deepStrictEqual(ordenados(funcion(ventas)), ["C01", "C02", "C03"]);
  }
});

probar("5.000 ventas generadas: las tres versiones devuelven los mismos clientes (ordenados)", () => {
  const datos = generarVentas(5000);
  const esperado = ordenados(A.clientesRecurrentes(datos));
  assert.ok(esperado.length > 0);
  assert.deepStrictEqual(ordenados(A.clientesRecurrentesSet(datos)), esperado);
  assert.deepStrictEqual(ordenados(A.clientesRecurrentesMap(datos)), esperado);
});

probar("La versión Map conserva exactamente el orden de la original (primera aparición)", () => {
  const datos = generarVentas(3000);
  assert.deepStrictEqual(A.clientesRecurrentesMap(datos), A.clientesRecurrentes(datos));
  assert.deepStrictEqual(A.clientesRecurrentesMap(ventas), A.clientesRecurrentes(ventas));
});

const casosBorde = [
  ["arreglo vacío", [], []],
  ["una sola venta", v("A"), []],
  ["todos distintos", v("A", "B", "C"), []],
  ["todos el mismo cliente (sin duplicados en la salida)", v("A", "A", "A", "A"), ["A"]],
  ["cliente con 3 compras aparece una sola vez", v("A", "B", "A", "C", "A"), ["A"]],
  ["dos recurrentes intercalados", v("A", "B", "A", "B", "C"), ["A", "B"]],
];
for (const [descripcion, entrada, esperado] of casosBorde) {
  probar(`Caso borde · ${descripcion}`, () => {
    for (const [, funcion] of versiones) {
      assert.deepStrictEqual(ordenados(funcion(entrada)), esperado);
    }
  });
}

probar("comprasPorCliente cuenta bien (Día 1: C01 = 3, C02 = 2, C03 = 2, C04 = 1)", () => {
  const compras = A.comprasPorCliente(ventas);
  assert.strictEqual(compras.get("C01"), 3);
  assert.strictEqual(compras.get("C02"), 2);
  assert.strictEqual(compras.get("C03"), 2);
  assert.strictEqual(compras.get("C04"), 1);
  assert.strictEqual(compras.size, 8);
  let suma = 0;
  for (const cantidad of compras.values()) suma += cantidad;
  assert.strictEqual(suma, ventas.length);
});

probar("Las funciones no modifican el arreglo de ventas", () => {
  const copia = JSON.stringify(ventas);
  A.clientesRecurrentesSet(ventas);
  A.clientesRecurrentesMap(ventas);
  assert.strictEqual(JSON.stringify(ventas), copia);
});


const { catalogo } = require("./catalogo");

grupo("MiniReto 10 · comboRegalo (fuerza bruta y Map)");

const nombres = (par) => (par === null ? null : par.map((p) => p.producto).sort());
const sumaPar = (par) => par[0].precio + par[1].precio;

probar("87.000 → Origen Huila 500 g y Origen Sierra 500 g (optimizada)", () => {
  assert.deepStrictEqual(nombres(A.comboRegalo(catalogo, 87000)), ["Origen Huila 500 g", "Origen Sierra 500 g"]);
});
probar("87.000 → el mismo par con la fuerza bruta", () => {
  assert.deepStrictEqual(nombres(A.comboRegaloBruta(catalogo, 87000)), ["Origen Huila 500 g", "Origen Sierra 500 g"]);
});
probar("61.000 → Origen Nariño 250 g y Taza de cerámica", () => {
  assert.deepStrictEqual(nombres(A.comboRegalo(catalogo, 61000)), ["Origen Nariño 250 g", "Taza de cerámica"]);
  assert.deepStrictEqual(nombres(A.comboRegaloBruta(catalogo, 61000)), ["Origen Nariño 250 g", "Taza de cerámica"]);
});
for (const valor of [50000, 10000, 1000000, 0, -5]) {
  probar(`Sin combinación posible (${valor}) → null en ambas`, () => {
    assert.strictEqual(A.comboRegalo(catalogo, valor), null);
    assert.strictEqual(A.comboRegaloBruta(catalogo, valor), null);
  });
}
probar("52.000 = 26.000 + 26.000 pero hay un solo Nariño: un producto no se combina consigo mismo", () => {
  assert.strictEqual(A.comboRegalo(catalogo, 52000), null);
  assert.strictEqual(A.comboRegaloBruta(catalogo, 52000), null);
});
probar("Dos productos distintos con el mismo precio sí forman combo (43.500 + 43.500)", () => {
  const dos = [{ producto: "A", precio: 43500 }, { producto: "B", precio: 43500 }];
  assert.deepStrictEqual(nombres(A.comboRegalo(dos, 87000)), ["A", "B"]);
});
probar("Catálogo vacío o de un solo producto → null", () => {
  assert.strictEqual(A.comboRegalo([], 87000), null);
  assert.strictEqual(A.comboRegalo([{ producto: "A", precio: 87000 }], 87000), null);
});
probar("La versión optimizada recorre el catálogo UNA sola vez: visita 3 productos con 87.000 (se detiene) y los 8, una vez cada uno, sin solución", () => {
  const contar = (arreglo) => {
    const visitas = { total: 0, porElemento: new Map() };
    const iterable = {
      [Symbol.iterator]() {
        let i = 0;
        return {
          next() {
            if (i >= arreglo.length) return { done: true };
            const elemento = arreglo[i++];
            visitas.total += 1;
            visitas.porElemento.set(elemento, (visitas.porElemento.get(elemento) || 0) + 1);
            return { value: elemento, done: false };
          },
        };
      },
    };
    return { iterable, visitas };
  };
  const a = contar(catalogo);
  assert.ok(A.comboRegalo(a.iterable, 87000));
  assert.strictEqual(a.visitas.total, 3);
  const b = contar(catalogo);
  assert.strictEqual(A.comboRegalo(b.iterable, 50000), null);
  assert.strictEqual(b.visitas.total, catalogo.length);
  for (const veces of b.visitas.porElemento.values()) assert.strictEqual(veces, 1);
});
probar("Propiedad: 3.000 catálogos y valores al azar; optimizada y bruta coinciden en si existe combo, y el par es válido", () => {
  for (let t = 0; t < 3000; t++) {
    const tamano = Math.floor(Math.random() * 9);
    const cat = [];
    for (let k = 0; k < tamano; k++) cat.push({ producto: `P${k}`, precio: (Math.floor(Math.random() * 12) + 1) * 1000 });
    const valor = (Math.floor(Math.random() * 26) + 1) * 1000;
    const rapida = A.comboRegalo(cat, valor);
    const bruta = A.comboRegaloBruta(cat, valor);
    assert.strictEqual(rapida === null, bruta === null, `catálogo ${JSON.stringify(cat)} valor ${valor}`);
    if (rapida !== null) {
      assert.strictEqual(sumaPar(rapida), valor);
      assert.notStrictEqual(rapida[0], rapida[1]);
      assert.ok(cat.includes(rapida[0]) && cat.includes(rapida[1]));
    }
  }
});

grupo("MiniReto 10 · productoEstrellaPorCiudad");

probar("Día 1: un producto por cada una de las 4 ciudades (Medellín normalizada)", () => {
  const e = A.productoEstrellaPorCiudad(ventas);
  assert.deepStrictEqual(Object.keys(e), ["Medellín", "Bogotá", "Cali", "Pereira"]);
  assert.deepStrictEqual(e["Medellín"], { producto: "Origen Huila 500 g", apariciones: 2 });
  assert.deepStrictEqual(e["Bogotá"], { producto: "Origen Nariño 250 g", apariciones: 3 });
  assert.deepStrictEqual(e["Pereira"], { producto: "Origen Huila 500 g", apariciones: 1 });
});
probar("Desempate documentado: en Cali hay 3 productos con 1 aparición y gana el primero en aparecer (Prensa francesa)", () => {
  assert.deepStrictEqual(A.productoEstrellaPorCiudad(ventas)["Cali"], { producto: "Prensa francesa", apariciones: 1 });
});
probar("Desempate: con empate gana quien apareció primero, aunque el otro aparezca después", () => {
  const datos = [
    { ciudad: "Cali", producto: "X" }, { ciudad: "Cali", producto: "Y" },
    { ciudad: "Cali", producto: "Y" }, { ciudad: "Cali", producto: "X" },
  ];
  assert.strictEqual(A.productoEstrellaPorCiudad(datos)["Cali"].producto, "X");
});
probar("Arreglo vacío → {}", () => {
  assert.deepStrictEqual(A.productoEstrellaPorCiudad([]), {});
});
probar("Ciudades con distinto formato se agrupan (\"  BOGOTÁ \" = \"Bogotá\")", () => {
  const datos = [{ ciudad: "  BOGOTÁ ", producto: "X" }, { ciudad: "Bogotá", producto: "X" }];
  assert.deepStrictEqual(A.productoEstrellaPorCiudad(datos), { "Bogotá": { producto: "X", apariciones: 2 } });
});
probar("5.000 ventas generadas: coincide con un cálculo independiente (filtrar y contar con ciclos anidados)", () => {
  const datos = generarVentas(5000);
  const e = A.productoEstrellaPorCiudad(datos);
  const ciudades = [];
  for (const venta of datos) if (!ciudades.includes(A.nombreCiudad(venta.ciudad))) ciudades.push(A.nombreCiudad(venta.ciudad));
  assert.deepStrictEqual(Object.keys(e), ciudades);
  for (const ciudad of ciudades) {
    const delaCiudad = datos.filter((venta) => A.nombreCiudad(venta.ciudad) === ciudad);
    const productos = [];
    for (const venta of delaCiudad) if (!productos.includes(venta.producto)) productos.push(venta.producto);
    let mejor = null; let maximo = 0;
    for (const producto of productos) {
      const apariciones = delaCiudad.filter((venta) => venta.producto === producto).length;
      if (apariciones > maximo) { mejor = producto; maximo = apariciones; }
    }
    assert.deepStrictEqual(e[ciudad], { producto: mejor, apariciones: maximo });
  }
});

grupo("MiniReto 10 · primerClienteUnico");

probar("Día 1 → C04", () => {
  assert.strictEqual(A.primerClienteUnico(ventas), "C04");
});
probar("Casos borde: vacío, todos repetidos, una venta, orden de aparición", () => {
  assert.strictEqual(A.primerClienteUnico([]), null);
  assert.strictEqual(A.primerClienteUnico(v("A", "A", "B", "B")), null);
  assert.strictEqual(A.primerClienteUnico(v("A")), "A");
  assert.strictEqual(A.primerClienteUnico(v("A", "B", "B")), "A");
  assert.strictEqual(A.primerClienteUnico(v("B", "B", "A", "C")), "A");
  assert.strictEqual(A.primerClienteUnico(v("B", "A", "B", "C", "C")), "A");
});
probar("2.000 ventas generadas: coincide con un cálculo independiente de tiempo cuadrático", () => {
  const datos = generarVentas(2000);
  const esperado = datos.find((venta) => datos.filter((otra) => otra.cliente === venta.cliente).length === 1);
  assert.strictEqual(A.primerClienteUnico(datos), esperado ? esperado.cliente : null);
});
probar("Ninguna de las tres modifica las ventas", () => {
  const copia = JSON.stringify(ventas);
  A.productoEstrellaPorCiudad(ventas);
  A.primerClienteUnico(ventas);
  assert.strictEqual(JSON.stringify(ventas), copia);
});


grupo("MiniReto 11 · mejorSemana (ventana deslizante) frente a la fuerza bruta");

probar("Septiembre: la mejor semana empieza el día 24 (posición 23) y suma 3.670 (miles); ambas versiones coinciden", () => {
  const rapida = A.mejorSemana(ventasDiarias, 7);
  const bruta = A.mejorSemanaBruta(ventasDiarias, 7);
  assert.deepStrictEqual(rapida, { total: 3670, inicio: 23 });
  assert.deepStrictEqual(bruta, rapida);
});
probar("100.000 días al azar: ambas versiones coinciden con k = 7, 100 y 1.000", () => {
  const dias = Array.from({ length: 100000 }, () => Math.floor(Math.random() * 1000));
  for (const k of [7, 100, 1000]) {
    assert.deepStrictEqual(A.mejorSemana(dias, k), A.mejorSemanaBruta(dias, k), `k=${k}`);
  }
});
probar("2.000 arreglos pequeños al azar (con empates y con la mejor semana al final): coinciden", () => {
  for (let t = 0; t < 2000; t++) {
    const n = Math.floor(Math.random() * 15);
    const dias = Array.from({ length: n }, () => Math.floor(Math.random() * 5));
    const k = Math.floor(Math.random() * 6) + 1;
    assert.deepStrictEqual(A.mejorSemana(dias, k), A.mejorSemanaBruta(dias, k), `${JSON.stringify(dias)} k=${k}`);
  }
});
probar("k mayor que el número de días → null; arreglo vacío → null", () => {
  assert.strictEqual(A.mejorSemana([1, 2, 3], 4), null);
  assert.strictEqual(A.mejorSemanaBruta([1, 2, 3], 4), null);
  assert.strictEqual(A.mejorSemana([], 7), null);
  assert.strictEqual(A.mejorSemanaBruta([], 7), null);
});
probar("k igual al número de días → una sola ventana; k = 1 → el mejor día", () => {
  assert.deepStrictEqual(A.mejorSemana([3, 1, 2], 3), { total: 6, inicio: 0 });
  assert.deepStrictEqual(A.mejorSemana([3, 9, 2], 1), { total: 9, inicio: 1 });
});
probar("Empate: gana la primera semana", () => {
  assert.deepStrictEqual(A.mejorSemana([5, 5, 5, 5], 2), { total: 10, inicio: 0 });
  assert.deepStrictEqual(A.mejorSemanaBruta([5, 5, 5, 5], 2), { total: 10, inicio: 0 });
});
probar("k inválido (0, negativo, decimal) lanza RangeError en ambas", () => {
  for (const k of [0, -3, 2.5]) {
    assert.throws(() => A.mejorSemana([1, 2, 3], k), RangeError);
    assert.throws(() => A.mejorSemanaBruta([1, 2, 3], k), RangeError);
  }
});
probar("No se modifica el arreglo de días", () => {
  const copia = [...ventasDiarias];
  A.mejorSemana(ventasDiarias, 7);
  A.mejorSemanaBruta(ventasDiarias, 7);
  assert.deepStrictEqual(ventasDiarias, copia);
});

grupo("MiniReto 11 · parMasCercano (dos punteros)");

const sumaDe = (par) => par[0].precio + par[1].precio;

probar("Presupuesto 100.000 → Filtros de papel x100 + Origen Huila 1 kg = 97.000", () => {
  const par = A.parMasCercano(catalogo, 100000);
  assert.deepStrictEqual(par.map((p) => p.producto), ["Filtros de papel x100", "Origen Huila 1 kg"]);
  assert.strictEqual(sumaDe(par), 97000);
});
probar("Presupuesto 140.000 → Origen Sierra 500 g + Prensa francesa = 140.000 (exacto)", () => {
  const par = A.parMasCercano(catalogo, 140000);
  assert.deepStrictEqual(par.map((p) => p.producto), ["Origen Sierra 500 g", "Prensa francesa"]);
  assert.strictEqual(sumaDe(par), 140000);
});
probar("Presupuesto 40.000 (insuficiente: el par más barato cuesta 44.000) → null", () => {
  assert.strictEqual(A.parMasCercano(catalogo, 40000), null);
});
probar("Casos borde: presupuesto exacto del par más barato; 0; catálogo vacío o de un producto", () => {
  assert.strictEqual(sumaDe(A.parMasCercano(catalogo, 44000)), 44000);
  assert.strictEqual(A.parMasCercano(catalogo, 43999), null);
  assert.strictEqual(A.parMasCercano(catalogo, 0), null);
  assert.strictEqual(A.parMasCercano([], 100000), null);
  assert.strictEqual(A.parMasCercano([catalogo[0]], 100000), null);
});
probar("Precios repetidos: dos productos de 10.000 con presupuesto 20.000", () => {
  const par = A.parMasCercano([{ producto: "A", precio: 10000 }, { producto: "B", precio: 10000 }], 20000);
  assert.strictEqual(sumaDe(par), 20000);
});
probar("Presupuesto enorme → los dos productos más caros", () => {
  assert.deepStrictEqual(A.parMasCercano(catalogo, 10000000).map((p) => p.producto), ["Prensa francesa", "Molino manual"]);
});
probar("Propiedad: 5.000 casos al azar; nunca supera el presupuesto y su suma es la máxima posible (contra una búsqueda de todos los pares)", () => {
  for (let t = 0; t < 5000; t++) {
    const tamano = Math.floor(Math.random() * 9);
    const cat = [];
    for (let q = 0; q < tamano; q++) cat.push({ producto: `P${q}`, precio: (Math.floor(Math.random() * 15) + 1) * 1000 });
    const presupuesto = Math.floor(Math.random() * 35) * 1000;
    let mejorBruta = null;
    for (let a = 0; a < cat.length; a++) {
      for (let b = a + 1; b < cat.length; b++) {
        const suma = cat[a].precio + cat[b].precio;
        if (suma <= presupuesto && (mejorBruta === null || suma > mejorBruta)) mejorBruta = suma;
      }
    }
    const par = A.parMasCercano(cat, presupuesto);
    if (mejorBruta === null) {
      assert.strictEqual(par, null, `${JSON.stringify(cat)} presupuesto ${presupuesto}`);
    } else {
      assert.ok(par !== null, `${JSON.stringify(cat)} presupuesto ${presupuesto}`);
      assert.ok(sumaDe(par) <= presupuesto);
      assert.strictEqual(sumaDe(par), mejorBruta, `${JSON.stringify(cat)} presupuesto ${presupuesto}`);
      assert.notStrictEqual(par[0], par[1]);
    }
  }
});
probar("No modifica el catálogo (ordena una copia)", () => {
  const antes = catalogo.map((p) => p.producto);
  A.parMasCercano(catalogo, 100000);
  assert.deepStrictEqual(catalogo.map((p) => p.producto), antes);
});


const { calcularReporte, imprimirReporte } = require("./reporte");

grupo("MiniReto 12 · totalesPorDia y reporte integrado");

probar("totalesPorDia con el Día 1: 6 días consecutivos que suman 985.000", () => {
  const serie = A.totalesPorDia(ventas);
  assert.deepStrictEqual(serie.map((d) => d.fecha), ["2026-09-01", "2026-09-02", "2026-09-03", "2026-09-04", "2026-09-05", "2026-09-06"]);
  assert.deepStrictEqual(serie.map((d) => d.total), [110000, 137000, 187000, 120000, 258000, 173000]);
  assert.strictEqual(serie.reduce((a, d) => a + d.total, 0), A.totalVendido(ventas));
});
probar("Los días sin ventas aparecen con total 0 (no se saltan) y se cruzan los cambios de mes", () => {
  const datos = [
    { fecha: "2026-09-29", cantidad: 1, precio: 100 },
    { fecha: "2026-10-02", cantidad: 2, precio: 50 },
    { fecha: "2026-09-29", cantidad: 1, precio: 10 },
  ];
  assert.deepStrictEqual(A.totalesPorDia(datos), [
    { fecha: "2026-09-29", total: 110 },
    { fecha: "2026-09-30", total: 0 },
    { fecha: "2026-10-01", total: 0 },
    { fecha: "2026-10-02", total: 100 },
  ]);
});
probar("totalesPorDia: arreglo vacío → []; una sola venta → un día", () => {
  assert.deepStrictEqual(A.totalesPorDia([]), []);
  assert.deepStrictEqual(A.totalesPorDia([{ fecha: "2026-09-01", cantidad: 2, precio: 5 }]), [{ fecha: "2026-09-01", total: 10 }]);
});
probar("totalesPorDia con 20.000 ventas generadas: la suma de los días es el total vendido y no faltan fechas", () => {
  const datos = generarVentas(20000);
  const serie = A.totalesPorDia(datos);
  assert.strictEqual(serie.reduce((a, d) => a + d.total, 0), A.totalVendido(datos));
  assert.ok(serie.length <= 30);
  for (let i = 1; i < serie.length; i++) {
    assert.strictEqual(Date.parse(serie[i].fecha) - Date.parse(serie[i - 1].fecha), 86400000);
  }
});
probar("Mejor semana con datos generados: coincide con la fuerza bruta sobre la serie diaria (8 corridas)", () => {
  for (let t = 0; t < 8; t++) {
    const serie = A.totalesPorDia(generarVentas(30000)).map((d) => d.total);
    assert.deepStrictEqual(A.mejorSemana(serie, 7), A.mejorSemanaBruta(serie, 7));
  }
});


function sinValoresInvalidos(valor, ruta = "reporte") {
  if (valor === undefined) throw new Error(`${ruta} es undefined`);
  if (typeof valor === "number" && !Number.isFinite(valor)) throw new Error(`${ruta} es ${valor}`);
  if (valor !== null && typeof valor === "object") {
    for (const [clave, interno] of Object.entries(valor)) sinValoresInvalidos(interno, `${ruta}.${clave}`);
  }
}
const imprimirSinSalida = (resultado, contexto) => {
  const original = console.log;
  const lineas = [];
  console.log = (...partes) => lineas.push(partes.join(" "));
  try { imprimirReporte(resultado, contexto); } finally { console.log = original; }
  return lineas.join("\n");
};
const contextoPrueba = { origen: "prueba", fuenteSemana: "prueba" };

probar("calcularReporte con el Día 1: valores esperados y sin NaN/undefined", () => {
  const { ventasDiarias: miles } = require("./datos");
  const serieDiaria = miles.map((m, i) => ({ fecha: `2026-09-${String(i + 1).padStart(2, "0")}`, total: m * 1000 }));
  const r = calcularReporte(ventas, { serieDiaria, diaSinVentas: "2026-09-07" });
  sinValoresInvalidos(r);
  assert.strictEqual(r.resumen.totalVendido, 985000);
  assert.deepStrictEqual(Object.keys(r.porCiudad), ["Medellín", "Bogotá", "Cali", "Pereira"]);
  assert.strictEqual(r.clientes.totalRecurrentes, 3);
  assert.strictEqual(r.cupon, "C04");
  assert.deepStrictEqual(r.combo.map((p) => p.producto).sort(), ["Origen Huila 500 g", "Origen Sierra 500 g"]);
  assert.deepStrictEqual(r.semana, { total: 3670000, desde: "2026-09-24", hasta: "2026-09-30" });
  assert.strictEqual(r.diaSinVentas.registros, 0);
  assert.strictEqual(r.diaSinVentas.resumen.ticketPromedio, 0);
  const texto = imprimirSinSalida(r, contextoPrueba);
  assert.ok(!/NaN|undefined|null|Infinity/.test(texto));
});
probar("calcularReporte con 5.000 ventas generadas: sin NaN/undefined y texto limpio", () => {
  const r = calcularReporte(generarVentas(5000));
  sinValoresInvalidos(r);
  assert.strictEqual(Object.keys(r.porCiudad).length, 4);
  assert.ok(r.semana !== null);
  assert.ok(!/NaN|undefined|null|Infinity/.test(imprimirSinSalida(r, contextoPrueba)));
});
probar("calcularReporte con arreglo vacío y con una sola venta no falla ni produce NaN", () => {
  for (const datos of [[], generarVentas(1), generarVentas(3)]) {
    const r = calcularReporte(datos);
    sinValoresInvalidos(r);
    assert.ok(!/NaN|undefined|null|Infinity/.test(imprimirSinSalida(r, contextoPrueba)));
  }
});


console.log(`\n${total - fallos}/${total} pruebas correctas.`);
if (fallos > 0) process.exitCode = 1;
