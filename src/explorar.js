// MiniReto 1: exploración inicial del historial de ventas.
const { ventas } = require("./datos");

console.log("=== Exploración de ventas ===");
console.log("Cantidad de registros:", ventas.length);
console.log("Primer registro:", ventas[0]);
console.log("Último registro:", ventas[ventas.length - 1]);
console.log("Producto del registro en la posición 4:", ventas[4].producto);
console.log("\nTabla completa:");
console.table(ventas);
