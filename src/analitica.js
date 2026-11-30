
function normalizarTexto(texto) {
  if (typeof texto !== "string") return "";
  return texto.trim().toLowerCase();
}

function esVentaValida(venta) {
  return venta.cantidad > 0;
}


function valorVenta(venta) {
  return venta.cantidad * venta.precio;
}

function totalVendido(ventas) {
  let total = 0;
  for (const venta of ventas) {
    total += valorVenta(venta);
  }
  return total;
}


function unidadesVendidas(ventas) {
  let unidades = 0;
  for (const venta of ventas) {
    unidades += venta.cantidad;
  }
  return unidades;
}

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


function totalVendidoM(ventas) {
  return ventas
    .map((venta) => valorVenta(venta))
    .reduce((total, valor) => total + valor, 0);
}


function unidadesVendidasM(ventas) {
  return ventas
    .map((venta) => venta.cantidad)
    .reduce((unidades, cantidad) => unidades + cantidad, 0);
}

function ventasPorCiudadM(ventas, ciudad) {
  const objetivo = normalizarTexto(ciudad);
  return ventas
    .filter((venta) => normalizarTexto(venta.ciudad) === objetivo)
    .map((venta) => valorVenta(venta))
    .reduce((total, valor) => total + valor, 0);
}


function nombreCiudad(ciudad) {
  return normalizarTexto(ciudad)
    .split(/\s+/)
    .map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1))
    .join(" ");
}


function totalPorCiudad(ventas) {
  return ventas.reduce((grupos, venta) => {
    const ciudad = nombreCiudad(venta.ciudad);
    grupos[ciudad] = (grupos[ciudad] || 0) + valorVenta(venta);
    return grupos;
  }, {});
}


function unidadesPorProducto(ventas) {
  return ventas.reduce((grupos, venta) => {
    const producto = venta.producto.trim();
    grupos[producto] = (grupos[producto] || 0) + venta.cantidad;
    return grupos;
  }, {});
}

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

function ventasDelDia(ventas, fecha) {
  const dia = typeof fecha === "string" ? fecha.trim() : "";
  return ventas.filter((venta) => venta.fecha === dia);
}


function resumenGeneral(ventas) {
  return {
    totalVendido: totalVendido(ventas),
    unidades: unidadesVendidas(ventas),
    ventasValidas: ventas.filter(esVentaValida).length,
    ticketPromedio: ticketPromedio(ventas),
    ventaMayor: ventaMayor(ventas),
  };
}


function totalVendidoInstrumentada(ventas, contador) {
  let total = 0;
  for (const venta of ventas) {
    contador.operaciones += 1; // visita
    total += valorVenta(venta);
  }
  return total;
}


function ventaMayorInstrumentada(ventas, contador) {
  let mayor = null;
  for (const venta of ventas) {
    contador.operaciones += 1; // visita
    contador.operaciones += 1; // comparación: ¿es válida?
    if (!esVentaValida(venta)) continue;
    contador.operaciones += 1; // comparación: ¿supera al máximo actual?
    if (mayor === null || valorVenta(venta) > valorVenta(mayor)) {
      mayor = venta;
    }
  }
  return mayor;
}


function totalPorCiudadInstrumentada(ventas, contador) {
  const grupos = {};
  for (const venta of ventas) {
    contador.operaciones += 1; // visita
    const ciudad = nombreCiudad(venta.ciudad);
    contador.operaciones += 1; // consulta al diccionario
    grupos[ciudad] = (grupos[ciudad] || 0) + valorVenta(venta);
  }
  return grupos;
}


function primeraVenta(ventas) {
  return ventas.length > 0 ? ventas[0] : null;
}

function primeraVentaInstrumentada(ventas, contador) {
  contador.operaciones += 1; 
  return primeraVenta(ventas);
}

function clientesRecurrentes(ventas) {
  const recurrentes = [];
  for (let i = 0; i < ventas.length; i++) {
    for (let j = i + 1; j < ventas.length; j++) {
      if (
        ventas[i].cliente === ventas[j].cliente &&
        !recurrentes.includes(ventas[i].cliente)
      ) {
        recurrentes.push(ventas[i].cliente);
      }
    }
  }
  return recurrentes;
}


function clientesRecurrentesInstrumentada(ventas, contador) {
  const recurrentes = [];
  for (let i = 0; i < ventas.length; i++) {
    for (let j = i + 1; j < ventas.length; j++) {
      contador.comparaciones += 1;
      if (ventas[i].cliente === ventas[j].cliente) {
        contador.llamadasIncludes += 1;
        const posicion = recurrentes.indexOf(ventas[i].cliente);
        contador.elementosIncludes += posicion === -1 ? recurrentes.length : posicion + 1;
        if (posicion === -1) {
          recurrentes.push(ventas[i].cliente);
        }
      }
    }
  }
  return recurrentes;
}


function totalCiudadCadena(ventas, ciudad) {
  const objetivo = normalizarTexto(ciudad);
  return ventas
    .map((venta) => ({ ...venta, ciudad: normalizarTexto(venta.ciudad) }))
    .filter((venta) => venta.ciudad === objetivo)                          
    .map((venta) => valorVenta(venta))                                    
    .reduce((total, valor) => total + valor, 0);                          

}

function totalCiudadUnaPasada(ventas, ciudad) {
  const objetivo = normalizarTexto(ciudad);
  let total = 0;
  for (const venta of ventas) {
    if (normalizarTexto(venta.ciudad) === objetivo) {
      total += valorVenta(venta);
    }
  }
  return total;
}


function clientesRecurrentesSet(ventas) {
  const vistos = new Set();
  const recurrentes = new Set();
  for (const venta of ventas) {
    if (vistos.has(venta.cliente)) {
      recurrentes.add(venta.cliente);
    } else {
      vistos.add(venta.cliente);
    }
  }
  return [...recurrentes];
}


function comprasPorCliente(ventas) {
  const compras = new Map();
  for (const venta of ventas) {
    compras.set(venta.cliente, (compras.get(venta.cliente) || 0) + 1);
  }
  return compras;
}


function recurrentesDesdeCompras(compras) {
  const recurrentes = [];
  for (const [cliente, cantidad] of compras) {
    if (cantidad > 1) recurrentes.push(cliente);
  }
  return recurrentes;
}


function clientesRecurrentesMap(ventas) {
  return recurrentesDesdeCompras(comprasPorCliente(ventas));
}


function comboRegaloBruta(catalogo, valor) {
  for (let i = 0; i < catalogo.length; i++) {
    for (let j = i + 1; j < catalogo.length; j++) {
      if (catalogo[i].precio + catalogo[j].precio === valor) {
        return [catalogo[i], catalogo[j]];
      }
    }
  }
  return null;
}


function comboRegalo(catalogo, valor) {
  const vistos = new Map(); 
  for (const producto of catalogo) {
    const complemento = valor - producto.precio;
    if (vistos.has(complemento)) {
      return [vistos.get(complemento), producto];
    }
    if (!vistos.has(producto.precio)) {
      vistos.set(producto.precio, producto);
    }
  }
  return null;
}


function productoEstrellaPorCiudad(ventas) {
  const porCiudad = new Map();
  for (const venta of ventas) {
    const ciudad = nombreCiudad(venta.ciudad);
    const producto = venta.producto.trim();
    if (!porCiudad.has(ciudad)) {
      porCiudad.set(ciudad, new Map());
    }
    const frecuencias = porCiudad.get(ciudad);
    frecuencias.set(producto, (frecuencias.get(producto) || 0) + 1);
  }

  const estrellas = {};
  for (const [ciudad, frecuencias] of porCiudad) {
    let mejor = null;
    let maximo = 0;
    for (const [producto, apariciones] of frecuencias) {
      if (apariciones > maximo) {
        mejor = producto;
        maximo = apariciones;
      }
    }
    estrellas[ciudad] = { producto: mejor, apariciones: maximo };
  }
  return estrellas;
}


function primerClienteUnico(ventas) {
  const compras = comprasPorCliente(ventas); 
  for (const venta of ventas) {             
    if (compras.get(venta.cliente) === 1) {
      return venta.cliente;
    }
  }
  return null;
}


function validarTamanoVentana(k) {
  if (!Number.isInteger(k) || k <= 0) {
    throw new RangeError(`k debe ser un entero mayor que 0 (recibido: ${k})`);
  }
}


function mejorSemanaBruta(dias, k) {
  validarTamanoVentana(k);
  if (k > dias.length) return null;
  let mejor = null;
  for (let inicio = 0; inicio + k <= dias.length; inicio++) {
    let total = 0;
    for (let i = inicio; i < inicio + k; i++) {
      total += dias[i];
    }
    if (mejor === null || total > mejor.total) {
      mejor = { total, inicio };
    }
  }
  return mejor;
}

function mejorSemana(dias, k) {
  validarTamanoVentana(k);
  if (k > dias.length) return null;

  let total = 0;
  for (let i = 0; i < k; i++) {
    total += dias[i];
  }
  let mejor = { total, inicio: 0 };

  for (let i = k; i < dias.length; i++) {
    total += dias[i] - dias[i - k]; // entra el día i, sale el día i − k
    if (total > mejor.total) {
      mejor = { total, inicio: i - k + 1 };
    }
  }
  return mejor;
}


function parMasCercano(catalogo, presupuesto) {
  const ordenado = [...catalogo].sort((a, b) => a.precio - b.precio);
  let i = 0;
  let j = ordenado.length - 1;
  let mejor = null;
  let mejorSuma = -Infinity;

  while (i < j) {
    const suma = ordenado[i].precio + ordenado[j].precio;
    if (suma > presupuesto) {
      j--;
    } else {
      if (suma > mejorSuma) {
        mejorSuma = suma;
        mejor = [ordenado[i], ordenado[j]];
      }
      if (suma === presupuesto) break;
      i++;
    }
  }
  return mejor;
}


function totalesPorDia(ventas) {
  if (ventas.length === 0) return [];

  const porFecha = new Map();
  let primera = ventas[0].fecha; 
  let ultima = ventas[0].fecha;
  for (const venta of ventas) {
    porFecha.set(venta.fecha, (porFecha.get(venta.fecha) || 0) + valorVenta(venta));
    if (venta.fecha < primera) primera = venta.fecha;
    if (venta.fecha > ultima) ultima = venta.fecha;
  }

  const DIA_EN_MS = 24 * 60 * 60 * 1000;
  const dias = [];
  const fin = Date.parse(`${ultima}T00:00:00Z`);
  for (let t = Date.parse(`${primera}T00:00:00Z`); t <= fin; t += DIA_EN_MS) {
    const fecha = new Date(t).toISOString().slice(0, 10);
    dias.push({ fecha, total: porFecha.get(fecha) || 0 });
  }
  return dias;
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
  totalVendidoInstrumentada,
  ventaMayorInstrumentada,
  totalPorCiudadInstrumentada,
  primeraVenta,
  primeraVentaInstrumentada,
  clientesRecurrentes,
  clientesRecurrentesInstrumentada,
  totalCiudadCadena,
  totalCiudadUnaPasada,
  totalCiudad: totalCiudadUnaPasada,
  clientesRecurrentesSet,
  comprasPorCliente,
  recurrentesDesdeCompras,
  clientesRecurrentesMap,
  comboRegaloBruta,
  comboRegalo,
  productoEstrellaPorCiudad,
  primerClienteUnico,
  mejorSemanaBruta,
  mejorSemana,
  parMasCercano,
  totalesPorDia,
};
