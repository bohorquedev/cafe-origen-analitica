
const { performance } = require("perf_hooks");
const { ventas: ventasDia1, ventasDiarias } = require("./datos");
const { generarVentas } = require("./generador");
const { catalogo } = require("./catalogo");
const {
  resumenGeneral,
  totalPorCiudad,
  unidadesPorProducto,
  topProductosPorValor,
  comprasPorCliente,
  recurrentesDesdeCompras,
  productoEstrellaPorCiudad,
  comboRegalo,
  parMasCercano,
  primerClienteUnico,
  totalesPorDia,
  mejorSemana,
  ventasDelDia,
} = require("./analitica");

const ANCHO = 62;
const VALOR_TARJETA = 87000;
const PRESUPUESTO_CORPORATIVO = 100000;
const DIAS_SEMANA = 7;
const MAXIMO_VENTAS = 5000000;


function calcularReporte(ventas, opciones = {}) {
  const {
    serieDiaria = totalesPorDia(ventas),
    diaConVentas = "2026-09-05",
    diaSinVentas = "2026-10-01",
  } = opciones;

  let primera = ventas.length > 0 ? ventas[0].fecha : "";
  let ultima = primera;
  for (const venta of ventas) {
    if (venta.fecha < primera) primera = venta.fecha;
    if (venta.fecha > ultima) ultima = venta.fecha;
  }

  const compras = comprasPorCliente(ventas);
  const recurrentes = recurrentesDesdeCompras(compras);
  const semana = mejorSemana(serieDiaria.map((dia) => dia.total), DIAS_SEMANA);
  const delDiaConVentas = ventasDelDia(ventas, diaConVentas);
  const delDiaSinVentas = ventasDelDia(ventas, diaSinVentas);

  return {
    totalRegistros: ventas.length,
    periodo: { desde: primera, hasta: ultima },
    resumen: resumenGeneral(ventas),
    porCiudad: totalPorCiudad(ventas),
    unidadesProducto: unidadesPorProducto(ventas),
    top3: topProductosPorValor(ventas, 3),
    clientes: {
      distintos: compras.size,
      totalRecurrentes: recurrentes.length,
      muestra: recurrentes.slice(0, 5).map((cliente) => ({ cliente, compras: compras.get(cliente) })),
    },
    estrellas: productoEstrellaPorCiudad(ventas),
    combo: comboRegalo(catalogo, VALOR_TARJETA),
    comboCorporativo: parMasCercano(catalogo, PRESUPUESTO_CORPORATIVO),
    cupon: primerClienteUnico(ventas),
    semana:
      semana === null
        ? null
        : {
            total: semana.total,
            desde: serieDiaria[semana.inicio].fecha,
            hasta: serieDiaria[semana.inicio + DIAS_SEMANA - 1].fecha,
          },
    diasDisponibles: serieDiaria.length,
    diaConVentas: { fecha: diaConVentas, registros: delDiaConVentas.length, resumen: resumenGeneral(delDiaConVentas) },
    diaSinVentas: { fecha: diaSinVentas, registros: delDiaSinVentas.length, resumen: resumenGeneral(delDiaSinVentas) },
  };
}


function pesos(valor) {
  return `$ ${valor.toLocaleString("es-CO", { maximumFractionDigits: 0 })}`;
}
const numero = (valor) => valor.toLocaleString("es-CO", { maximumFractionDigits: 1 });
const nombresDe = (par) => par.map((producto) => producto.producto).join(" + ");

function titulo(texto) {
  console.log(`\n${"=".repeat(ANCHO)}\n${texto.toUpperCase()}\n${"=".repeat(ANCHO)}`);
}
function fila(etiqueta, valor) {
  console.log(`  ${etiqueta.padEnd(ANCHO - 4 - valor.length)}${valor}`);
}
function filaTabla(nombre, ...columnas) {
  const derecha = columnas.map((c) => c.padStart(14)).join("");
  console.log(`  ${nombre.padEnd(ANCHO - 2 - derecha.length)}${derecha}`);
}
function ordenarDescendente(diccionario) {
  return [...Object.entries(diccionario)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function imprimirResumen(resumen) {
  fila("Total vendido", pesos(resumen.totalVendido));
  fila("Unidades vendidas", numero(resumen.unidades));
  fila("Ventas válidas", numero(resumen.ventasValidas));
  fila("Ticket promedio por compra", pesos(resumen.ticketPromedio));
  if (resumen.ventaMayor === null) {
    fila("Venta más grande", "Sin ventas");
  } else {
    const { id, producto, ciudad, cantidad, precio } = resumen.ventaMayor;
    fila("Venta más grande", pesos(cantidad * precio));
    console.log(`    (venta #${id}: ${cantidad} × ${producto}, ${ciudad.trim()})`);
  }
}


function imprimirReporte(r, contexto) {
  console.log("=".repeat(ANCHO));
  console.log("CAFÉ ORIGEN · REPORTE DE VENTAS v1.0".padStart((ANCHO + 36) / 2));
  console.log(`Datos: ${contexto.origen}`);
  console.log(`Periodo: ${r.periodo.desde} a ${r.periodo.hasta} · ${numero(r.totalRegistros)} registros`);

  titulo("1. Resumen general");
  imprimirResumen(r.resumen);

  titulo("2. Ventas por ciudad");
  for (const [ciudad, total] of ordenarDescendente(r.porCiudad)) filaTabla(ciudad, pesos(total));

  titulo("3. Unidades por producto");
  for (const [producto, unidades] of ordenarDescendente(r.unidadesProducto)) {
    filaTabla(producto, `${numero(unidades)} und.`);
  }

  titulo("4. Top 3 de productos por valor");
  r.top3.forEach(({ producto, valor }, posicion) => filaTabla(`${posicion + 1}. ${producto}`, pesos(valor)));

  titulo("5. Clientes recurrentes (compraron más de una vez)");
  const porcentaje = r.clientes.distintos === 0 ? 0 : (r.clientes.totalRecurrentes / r.clientes.distintos) * 100;
  fila("Clientes distintos", numero(r.clientes.distintos));
  fila("Clientes recurrentes", `${numero(r.clientes.totalRecurrentes)} (${numero(porcentaje)} %)`);
  if (r.clientes.muestra.length > 0) {
    const detalle = r.clientes.muestra.map((c) => `${c.cliente} (${c.compras})`).join(", ");
    const resto = r.clientes.totalRecurrentes - r.clientes.muestra.length;
    console.log(`  Primeros: ${detalle}${resto > 0 ? ` … y ${numero(resto)} más` : ""}`);
  }

  titulo("6. Producto estrella por ciudad");
  const estrellas = Object.entries(r.estrellas);
  if (estrellas.length === 0) console.log("  No hay ventas registradas.");
  for (const [ciudad, { producto, apariciones }] of estrellas) {
    filaTabla(`${ciudad}: ${producto}`, `${numero(apariciones)} ${apariciones === 1 ? "venta" : "ventas"}`);
  }
  console.log("  (más apariciones; si hay empate, el que apareció primero)");

  titulo("7. Combo de regalo sugerido");
  if (r.combo === null) {
    fila(`Tarjeta de ${pesos(VALOR_TARJETA)}`, "Sin combinación exacta");
  } else {
    console.log(`  Tarjeta de ${pesos(VALOR_TARJETA)}:`);
    console.log(`    ${nombresDe(r.combo)}`);
  }
  if (r.comboCorporativo === null) {
    fila(`Presupuesto corporativo ${pesos(PRESUPUESTO_CORPORATIVO)}`, "Ningún par cabe");
  } else {
    const suma = r.comboCorporativo[0].precio + r.comboCorporativo[1].precio;
    console.log(`  Presupuesto corporativo ${pesos(PRESUPUESTO_CORPORATIVO)} (el más cercano sin pasarse):`);
    console.log(`    ${nombresDe(r.comboCorporativo)} = ${pesos(suma)}`);
  }

  titulo("8. Cliente para el cupón de regreso");
  if (r.cupon === null) console.log("  Todos los clientes compraron más de una vez.");
  else fila("Primer cliente que compró una sola vez", r.cupon);

  titulo("9. Mejor semana de ventas");
  console.log(`  Fuente: ${contexto.fuenteSemana}`);
  if (r.semana === null) {
    console.log(`  No hay ${DIAS_SEMANA} días consecutivos de datos (hay ${r.diasDisponibles}).`);
  } else {
    fila(`${DIAS_SEMANA} días consecutivos con mayor venta`, pesos(r.semana.total));
    console.log(`    Del ${r.semana.desde} al ${r.semana.hasta}`);
  }

  titulo(`Resumen de un día con ventas · ${r.diaConVentas.fecha}`);
  console.log(`  Registros del día: ${numero(r.diaConVentas.registros)}`);
  imprimirResumen(r.diaConVentas.resumen);

  titulo(`Resumen de un día sin ventas · ${r.diaSinVentas.fecha}`);
  console.log(`  Registros del día: ${numero(r.diaSinVentas.registros)}`);
  if (r.diaSinVentas.registros === 0) console.log("  No hay ventas registradas para este día.");
  imprimirResumen(r.diaSinVentas.resumen);
}


function serieSeptiembre() {
  return ventasDiarias.map((miles, i) => ({ fecha: `2026-09-${String(i + 1).padStart(2, "0")}`, total: miles * 1000 }));
}


function main(argv) {
  const inicio = performance.now();
  const argumento = argv[2];
  let ventas;
  let contexto;
  let opciones = {};
  let msDatos = 0;

  if (argumento === undefined) {
    ventas = ventasDia1;
    contexto = {
      origen: "las 12 ventas reales del Día 1",
      fuenteSemana: "totales diarios de septiembre entregados por el equipo comercial",
    };
    opciones = { serieDiaria: serieSeptiembre(), diaSinVentas: "2026-09-07" };
  } else {

    const n = /^\d+$/.test(argumento) ? Number(argumento) : NaN;
    if (!Number.isInteger(n) || n <= 0 || n > MAXIMO_VENTAS) {
      console.error(`Argumento no válido: "${argumento}".`);
      console.error("Uso: node src/reporte.js [n]");
      console.error(`  Sin n: usa las 12 ventas reales del Día 1.`);
      console.error(`  n: entero entre 1 y ${MAXIMO_VENTAS} escrito solo con dígitos (sin puntos ni comas), por ejemplo: node src/reporte.js 100000`);
      process.exitCode = 1;
      return;
    }
    const t0 = performance.now();
    ventas = generarVentas(n);
    msDatos = performance.now() - t0;
    contexto = {
      origen: `${n.toLocaleString("es-CO")} ventas generadas al azar`,
      fuenteSemana: "totales diarios calculados a partir de las ventas",
    };
  }

  const t1 = performance.now();
  const resultado = calcularReporte(ventas, opciones);
  const msCalculo = performance.now() - t1;

  imprimirReporte(resultado, contexto);

  console.log(`\n${"-".repeat(ANCHO)}`);
  if (argumento !== undefined) console.log(`  Generación de los datos: ${numero(msDatos)} ms`);
  console.log(`  Cálculo del reporte:     ${numero(msCalculo)} ms`);
  console.log(`  Tiempo total:            ${numero(performance.now() - inicio)} ms`);
  console.log("=".repeat(ANCHO));
}

module.exports = { calcularReporte, imprimirReporte };

if (require.main === module) {
  main(process.argv);
}
