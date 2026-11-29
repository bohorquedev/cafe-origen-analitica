// MiniReto 5: generador de historiales de ventas de cualquier tamaño.
// Produce objetos con la misma estructura del Día 1:
// { id, fecha, cliente, producto, ciudad, cantidad, precio }

// Listas fijas de productos (con su precio unitario) y de ciudades.
const PRODUCTOS = [
  { nombre: "Origen Huila 500 g", precio: 42000 },
  { nombre: "Origen Nariño 250 g", precio: 26000 },
  { nombre: "Origen Sierra 500 g", precio: 45000 },
  { nombre: "Prensa francesa", precio: 95000 },
  { nombre: "Molino manual", precio: 120000 },
];
const CIUDADES = ["Medellín", "Bogotá", "Cali", "Pereira"];

// Entero aleatorio en el rango [minimo, maximo], ambos incluidos.
function enteroAleatorio(minimo, maximo) {
  return Math.floor(Math.random() * (maximo - minimo + 1)) + minimo;
}

// Código de cliente con ceros a la izquierda: (7, 3) → "C007".
function codigoCliente(numero, ancho) {
  return "C" + String(numero).padStart(ancho, "0");
}

// Devuelve un arreglo con exactamente n ventas válidas (cantidad entre 1 y 5, precio > 0).
// El cliente se elige entre n/3 códigos posibles (mínimo 1), de modo que cada cliente
// compre en promedio unas tres veces. Costo: O(n) en tiempo y en espacio.
function generarVentas(n) {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`generarVentas: n debe ser un entero mayor o igual a 0 (recibido: ${n})`);
  }

  const totalClientes = Math.max(1, Math.floor(n / 3));
  const ancho = Math.max(2, String(totalClientes).length);
  const ventas = [];

  for (let i = 1; i <= n; i++) {
    const producto = PRODUCTOS[enteroAleatorio(0, PRODUCTOS.length - 1)];
    const dia = String(enteroAleatorio(1, 30)).padStart(2, "0");
    ventas.push({
      id: i,
      fecha: `2026-09-${dia}`,
      cliente: codigoCliente(enteroAleatorio(1, totalClientes), ancho),
      producto: producto.nombre,
      ciudad: CIUDADES[enteroAleatorio(0, CIUDADES.length - 1)],
      cantidad: enteroAleatorio(1, 5),
      precio: producto.precio,
    });
  }
  return ventas;
}

module.exports = { generarVentas, PRODUCTOS, CIUDADES };
