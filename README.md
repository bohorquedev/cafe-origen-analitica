# Café Origen · Motor de analítica (v0.2)

Café Origen es una tostadora de café de especialidad de Medellín que vende en tienda física, en ferias y por pedidos en línea a varias ciudades del país. Este proyecto, desarrollado por **Nodo Digital**, es la primera versión de su **motor de analítica**: la lógica que responde preguntas de negocio sobre el historial de ventas. No tiene pantallas: se ejecuta por consola con Node.js.

## Requisitos

- [Node.js](https://nodejs.org/) (versión LTS). No necesita instalar dependencias.

## Cómo ejecutarlo

Desde la carpeta del proyecto:

```bash
node src/reporte.js     # Reporte completo de negocio (el que usa la gerente)
```

Otros comandos del proyecto:

```bash
node src/explorar.js    # Explora los datos: registros, primero, último y tabla completa
node src/pruebas.js     # Prueba los indicadores con ciclos (completo, un elemento, vacío)
node src/verificar.js   # Comprueba que cada versión con métodos da lo mismo que el ciclo
node src/depurar.js     # Reproduce los dos errores reportados y demuestra que ya no ocurren
```

Herramientas de rendimiento (Día 2):

```bash
node src/medir.js              # Cuenta operaciones de cada función con n = 100 a 100.000
node src/medirRecurrentes.js   # Tiempos de clientesRecurrentes (O(n²)); tarda cerca de 1,5 minutos
node src/comparar.js           # Cadena de métodos frente a recorrido único: tiempo y memoria
node src/tiempos.js            # Tiempo de todas las funciones con 10.000 y 1.000.000 de ventas
```

El análisis completo (complejidad en tiempo y espacio, proyección a 1.000.000 de ventas, riesgos y plan de optimización) está en [`RENDIMIENTO.md`](RENDIMIENTO.md).

## Preguntas de negocio que responde

| Pregunta | Función |
|----------|---------|
| ¿Cuánto se vendió en total? | `totalVendido` |
| ¿Cuántas unidades salieron? | `unidadesVendidas` |
| ¿Cuál fue la venta más grande? | `ventaMayor` |
| ¿Cuánto gasta en promedio un cliente por compra? | `ticketPromedio` |
| ¿Cuánto se vendió en una ciudad? | `ventasPorCiudad` |
| ¿Cuánto vendimos por cada ciudad? | `totalPorCiudad` |
| ¿Cuántas unidades vendimos de cada producto? | `unidadesPorProducto` |
| ¿Cuáles son los productos que más dinero generaron? | `topProductosPorValor` |
| ¿Cómo nos fue un día concreto? | `ventasDelDia` + `resumenGeneral` |
| ¿Qué clientes compraron más de una vez? | `clientesRecurrentes` (lenta con muchos datos: ver `RENDIMIENTO.md`) |

## Estructura

```
cafe-origen-analitica/
├── src/
│   ├── datos.js        # Arreglo `ventas` (12 registros, tal como vienen)
│   ├── analitica.js    # Funciones de análisis (ciclos y métodos de arreglo)
│   ├── explorar.js     # Exploración inicial de los datos
│   ├── pruebas.js      # Pruebas de los indicadores con ciclos
│   ├── verificar.js    # Comparación ciclo vs. método
│   ├── reporte.js      # Reporte de negocio por consola
│   ├── depurar.js      # Reproducción de los errores reportados
│   ├── generador.js    # Generador de ventas de prueba de cualquier tamaño
│   ├── medir.js        # Conteo de operaciones
│   ├── medirRecurrentes.js  # Diagnóstico de clientesRecurrentes
│   ├── comparar.js     # Cadena de métodos frente a una pasada
│   └── tiempos.js      # Tiempos de todas las funciones
├── bitacora.md         # Pseudocódigo, pruebas, trazas y decisiones
├── RENDIMIENTO.md      # Informe de rendimiento (tiempo y memoria)
└── README.md
```

## Reglas de datos

Los datos en `src/datos.js` no se corrigen: contienen errores a propósito (ciudad en minúscula, una venta con cantidad 0). La limpieza se hace en el análisis:

- Las ciudades se comparan y agrupan sin importar mayúsculas ni espacios sobrantes.
- Una venta con `cantidad` 0 no cuenta como venta válida (no entra al ticket promedio ni a la venta mayor).
- Con un arreglo vacío ninguna función devuelve `NaN`: los totales dan `0`, el ticket promedio da `0` y `ventaMayor` devuelve `null`.

Las decisiones completas están en [`bitacora.md`](bitacora.md).
