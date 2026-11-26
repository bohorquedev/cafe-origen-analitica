// Módulo de funciones de análisis de Café Origen.
// Ninguna función usa variables globales: todo llega por parámetros y sale por retorno.

// ---------------------------------------------------------------------------
// MiniReto 2 · Indicadores básicos con ciclos for...of
// ---------------------------------------------------------------------------

// Normaliza un texto para compararlo: sin espacios en los extremos y en minúsculas.
function normalizarTexto(texto) {
  if (typeof texto !== "string") return "";
  return texto.trim().toLowerCase();
}

// Una venta es válida si vendió al menos una unidad (cantidad > 0).
function esVentaValida(venta) {
  return venta.cantidad > 0;
}

// Valor de una venta: cantidad × precio unitario.
function valorVenta(venta) {
  return venta.cantidad * venta.precio;
}

// Patrón ACUMULADOR: suma el valor de todas las ventas. Arreglo vacío → 0.
function totalVendido(ventas) {
  let total = 0;
  for (const venta of ventas) {
    total += valorVenta(venta);
  }
  return total;
}

// Patrón ACUMULADOR: suma las unidades vendidas. Arreglo vacío → 0.
function unidadesVendidas(ventas) {
  let unidades = 0;
  for (const venta of ventas) {
    unidades += venta.cantidad;
  }
  return unidades;
}

// Patrón MÁXIMO: devuelve el registro completo de la venta de mayor valor.
// Ignora ventas no válidas (cantidad 0). Si no hay ventas válidas → null.
// En caso de empate se conserva la primera encontrada (comparación estricta >).
function ventaMayor(ventas) {
  let mayor = null;
  for (const venta of ventas) {
    if (!esVentaValida(venta)) continue;
    if (mayor === null || valorVenta(venta) > valorVenta(mayor)) {
      mayor = venta;
    }
  }
  return mayor;
}

// Patrones ACUMULADOR + CONTADOR: valor total ÷ cantidad de ventas válidas.
// Sin ventas válidas no se puede dividir (0/0 = NaN) → devuelve 0.
function ticketPromedio(ventas) {
  let total = 0;
  let validas = 0;
  for (const venta of ventas) {
    if (esVentaValida(venta)) {
      total += valorVenta(venta);
      validas += 1;
    }
  }
  if (validas === 0) return 0;
  return total / validas;
}

// Total vendido en una ciudad; la comparación ignora mayúsculas y espacios sobrantes.
// Arreglo vacío o ciudad sin ventas → 0.
function ventasPorCiudad(ventas, ciudad) {
  const objetivo = normalizarTexto(ciudad);
  let total = 0;
  for (const venta of ventas) {
    if (normalizarTexto(venta.ciudad) === objetivo) {
      total += valorVenta(venta);
    }
  }
  return total;
}

// ---------------------------------------------------------------------------
// MiniReto 3 · Versiones con métodos de arreglo, agrupaciones y rankings
// Cada versión "M" debe dar exactamente el mismo resultado que su ciclo (ver verificar.js).
// ---------------------------------------------------------------------------

// Total vendido: transformo cada venta en su valor (map) y acumulo (reduce, inicio 0).
function totalVendidoM(ventas) {
  return ventas
    .map((venta) => valorVenta(venta))
    .reduce((total, valor) => total + valor, 0);
}

// Unidades vendidas: transformo cada venta en su cantidad (map) y acumulo (reduce, inicio 0).
function unidadesVendidasM(ventas) {
  return ventas
    .map((venta) => venta.cantidad)
    .reduce((unidades, cantidad) => unidades + cantidad, 0);
}

// Ventas de una ciudad: filtro por ciudad normalizada, transformo a valor y acumulo.
function ventasPorCiudadM(ventas, ciudad) {
  const objetivo = normalizarTexto(ciudad);
  return ventas
    .filter((venta) => normalizarTexto(venta.ciudad) === objetivo)
    .map((venta) => valorVenta(venta))
    .reduce((total, valor) => total + valor, 0);
}

// Nombre de ciudad listo para agrupar y mostrar: "  bogotá " → "Bogotá".
function nombreCiudad(ciudad) {
  return normalizarTexto(ciudad)
    .split(/\s+/)
    .map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1))
    .join(" ");
}

// Diccionario { ciudad: totalVendido } con los nombres normalizados (sin grupos duplicados).
function totalPorCiudad(ventas) {
  return ventas.reduce((grupos, venta) => {
    const ciudad = nombreCiudad(venta.ciudad);
    grupos[ciudad] = (grupos[ciudad] || 0) + valorVenta(venta);
    return grupos;
  }, {});
}

// Diccionario { producto: unidadesVendidas }.
function unidadesPorProducto(ventas) {
  return ventas.reduce((grupos, venta) => {
    const producto = venta.producto.trim();
    grupos[producto] = (grupos[producto] || 0) + venta.cantidad;
    return grupos;
  }, {});
}

// Los k productos que más dinero generaron, de mayor a menor: [{ producto, valor }].
// No modifica `ventas`: se ordena una COPIA de las entradas del diccionario.
// Desempate por nombre para que el resultado sea siempre el mismo.
function topProductosPorValor(ventas, k) {
  if (!Number.isInteger(k) || k <= 0) return [];

  const valorPorProducto = ventas.reduce((grupos, venta) => {
    const producto = venta.producto.trim();
    grupos[producto] = (grupos[producto] || 0) + valorVenta(venta);
    return grupos;
  }, {});

  const copia = [...Object.entries(valorPorProducto)];
  copia.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  return copia.slice(0, k).map(([producto, valor]) => ({ producto, valor }));
}

// ---------------------------------------------------------------------------
// MiniReto 4 · Funciones de apoyo para el reporte
// ---------------------------------------------------------------------------

// Ventas registradas en una fecha ("AAAA-MM-DD"). Si no hay ninguna → [] (nunca null ni error).
function ventasDelDia(ventas, fecha) {
  const dia = typeof fecha === "string" ? fecha.trim() : "";
  return ventas.filter((venta) => venta.fecha === dia);
}

// Resumen de cualquier conjunto de ventas (todo el historial o un solo día).
// Con un arreglo vacío devuelve ceros y ventaMayor null: nunca NaN ni undefined.
function resumenGeneral(ventas) {
  return {
    totalVendido: totalVendido(ventas),
    unidades: unidadesVendidas(ventas),
    ventasValidas: ventas.filter(esVentaValida).length,
    ticketPromedio: ticketPromedio(ventas),
    ventaMayor: ventaMayor(ventas),
  };
}

module.exports = {
  normalizarTexto,
  esVentaValida,
  valorVenta,
  totalVendido,
  unidadesVendidas,
  ventaMayor,
  ticketPromedio,
  ventasPorCiudad,
  totalVendidoM,
  unidadesVendidasM,
  ventasPorCiudadM,
  nombreCiudad,
  totalPorCiudad,
  unidadesPorProducto,
  topProductosPorValor,
  ventasDelDia,
  resumenGeneral,
};
