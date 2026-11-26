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

module.exports = {
  normalizarTexto,
  esVentaValida,
  valorVenta,
  totalVendido,
  unidadesVendidas,
  ventaMayor,
  ticketPromedio,
  ventasPorCiudad,
};
