
const PRODUCTOS = [
  { nombre: "Origen Huila 500 g", precio: 42000 },
  { nombre: "Origen Nariño 250 g", precio: 26000 },
  { nombre: "Origen Sierra 500 g", precio: 45000 },
  { nombre: "Prensa francesa", precio: 95000 },
  { nombre: "Molino manual", precio: 120000 },
];
const CIUDADES = ["Medellín", "Bogotá", "Cali", "Pereira"];


function enteroAleatorio(minimo, maximo) {
  return Math.floor(Math.random() * (maximo - minimo + 1)) + minimo;
}


function codigoCliente(numero, ancho) {
  return "C" + String(numero).padStart(ancho, "0");
}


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
