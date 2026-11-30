# Café Origen · Motor de analítica (v1.0)

Motor de analítica de ventas para **Café Origen**, tostadora de café de especialidad de Medellín que vende en su tienda, en ferias y por pedidos en línea a varias ciudades del país. Lo construye **Nodo Digital**. Responde preguntas de negocio sobre el historial de ventas (¿cuál fue el producto más vendido?, ¿qué ciudad compra más?, ¿qué clientes repiten?) y entrega un reporte completo por consola en menos de un segundo con 100.000 ventas.

No tiene pantallas ni base de datos: es JavaScript puro que se ejecuta con Node.js.

## Requisitos

- [Node.js](https://nodejs.org/) (versión LTS; el proyecto se probó con Node 22). **No hay dependencias que instalar** (no se necesita `npm install`).

## Cómo ejecutarlo

Desde la carpeta del proyecto:

```bash
node src/reporte.js            # Reporte completo con las 12 ventas reales del Día 1
node src/reporte.js 100000     # Reporte completo con 100.000 ventas generadas al azar
```

El número de ventas se escribe **solo con dígitos** (sin puntos ni comas) y puede ir de 1 a 5.000.000. Si el argumento no es válido, el programa lo explica y termina con error.

Ejemplo de salida (datos reales):

```
1. RESUMEN GENERAL
  Total vendido                                    $ 985.000
  Ticket promedio por compra                        $ 89.545
  Venta más grande                                 $ 168.000
...
8. CLIENTE PARA EL CUPÓN DE REGRESO
  Primer cliente que compró una sola vez                 C04
9. MEJOR SEMANA DE VENTAS
  7 días consecutivos con mayor venta            $ 3.670.000
    Del 2026-09-24 al 2026-09-30
```

### Pruebas y herramientas

```bash
node src/pruebas.js            # Pruebas de los indicadores básicos (Día 1)
node src/verificar.js          # Cada versión con métodos da lo mismo que su ciclo
node src/pruebasDia3.js        # Pruebas de las funciones optimizadas y del reporte (58 pruebas)
node src/explorar.js           # Exploración de los datos
node src/depurar.js            # Reproduce los dos errores reportados y demuestra que ya no ocurren
```

Mediciones de rendimiento (los resultados y su análisis están en [`RENDIMIENTO.md`](RENDIMIENTO.md)):

```bash
node src/compararVersiones.js  # v0.1 frente a v0.2 frente a v1.0 (tarda ≈ 1,5 minutos)
node src/tiempos.js            # Tiempo de todas las funciones con 10.000 y 1.000.000 de ventas
node src/medirOptimizacion.js  # Clientes recurrentes: original, Set y Map
node src/medirVentana.js       # Ventana deslizante y dos punteros
node src/medir.js              # Conteo de operaciones
node src/comparar.js           # Cadena de métodos frente a recorrido único
node src/medirRecurrentes.js   # Diagnóstico de la versión original (tarda ≈ 1,5 minutos)
```

## Preguntas que responde

| Pregunta de negocio | Función |
|---------------------|---------|
| ¿Cuánto se vendió en total? ¿Cuántas unidades? ¿Cuál fue la venta más grande? | `totalVendido`, `unidadesVendidas`, `ventaMayor` |
| ¿Cuánto gasta en promedio un cliente por compra? | `ticketPromedio` |
| ¿Cuánto vendimos en cada ciudad? | `ventasPorCiudad`, `totalPorCiudad` |
| ¿Cuántas unidades de cada producto? ¿Cuáles generaron más dinero? | `unidadesPorProducto`, `topProductosPorValor` |
| ¿Cómo nos fue un día concreto (incluso sin ventas)? | `ventasDelDia`, `resumenGeneral` |
| ¿Qué clientes compraron más de una vez? | `clientesRecurrentesMap` (también `clientesRecurrentesSet`) |
| ¿Cuántas compras hizo cada cliente? | `comprasPorCliente` |
| ¿Cuál es el producto estrella de cada ciudad? | `productoEstrellaPorCiudad` |
| ¿A qué cliente enviar el cupón de regreso (primer cliente de una sola compra)? | `primerClienteUnico` |
| ¿Qué dos productos suman exactamente una tarjeta regalo de $ 87.000? | `comboRegalo` |
| ¿Qué dos productos se acercan más a un presupuesto sin pasarse? | `parMasCercano` |
| ¿Cuál fue la mejor semana de ventas (7 días consecutivos)? | `totalesPorDia`, `mejorSemana` |

## Rendimiento

| Con 100.000 ventas | v0.1 (4 secciones) | v0.2 (con clientes recurrentes original) | **v1.0 (9 secciones)** |
|--------------------|--------------------|-------------------------------------------|------------------------|
| Tiempo de cálculo | 41,7 ms | 38,8 s | **122,4 ms** |

`node src/reporte.js 100000` completo (arranque, datos, cálculo e impresión) tarda **≈ 0,27 s**. Ninguna función del reporte final es O(n²). El informe completo, con la complejidad en tiempo y memoria de cada función, está en [`RENDIMIENTO.md`](RENDIMIENTO.md).

## Estructura del proyecto

```
cafe-origen-analitica/
├── src/
│   ├── datos.js              # Las 12 ventas reales (tal como vienen) y los totales diarios de septiembre
│   ├── catalogo.js           # Catálogo de 8 productos con su precio
│   ├── analitica.js          # Todas las funciones de análisis
│   ├── generador.js          # Generador de ventas de prueba de cualquier tamaño
│   ├── reporte.js            # Reporte de negocio por consola (node src/reporte.js [n])
│   ├── explorar.js           # Exploración inicial de los datos
│   ├── pruebas.js            # Pruebas de los indicadores con ciclos (Día 1)
│   ├── verificar.js          # Comparación ciclo frente a métodos (Día 1)
│   ├── depurar.js            # Reproducción de los errores reportados (Día 1)
│   ├── pruebasDia3.js        # Pruebas de las funciones optimizadas y del reporte
│   ├── medir.js              # Conteo de operaciones (Día 2)
│   ├── medirRecurrentes.js   # Diagnóstico de la versión original (Día 2)
│   ├── comparar.js           # Cadena de métodos frente a una pasada (Día 2)
│   ├── tiempos.js            # Tiempo de todas las funciones (Días 2 y 3)
│   ├── medirOptimizacion.js  # Original, Set y Map (Día 3)
│   ├── medirVentana.js       # Ventana deslizante y dos punteros (Día 3)
│   └── compararVersiones.js  # v0.1 frente a v0.2 frente a v1.0 (Día 3)
├── bitacora.md               # Planes, pruebas, trazas y decisiones de los 12 MiniRetos
├── RENDIMIENTO.md            # Informe de rendimiento (tiempo y memoria)
└── README.md
```

## Decisiones sobre los datos

Los datos de `src/datos.js` no se corrigen: contienen errores a propósito (una ciudad en minúscula, una venta con cantidad 0) y la limpieza se hace en el análisis.

- Las **ciudades** se comparan y agrupan sin importar mayúsculas ni espacios sobrantes (`"medellín"` suma en `"Medellín"`).
- Una venta con `cantidad` 0 no cuenta como venta válida para el ticket promedio ni para la venta mayor. En las funciones de **frecuencias** (clientes recurrentes, producto estrella, cliente único) cada registro cuenta como una aparición; es una regla por confirmar con la gerente.
- Con un arreglo vacío ninguna función devuelve `NaN`: los totales y el ticket dan `0`, y `ventaMayor`, `primerClienteUnico` y las búsquedas sin solución devuelven `null`.
- **«Mejor semana»:** con los datos reales usa los totales diarios de septiembre del equipo comercial; con ventas generadas, los calcula a partir de las ventas.

Todas las decisiones, con su justificación, están en [`bitacora.md`](bitacora.md).

## Historial de versiones

| Versión | Contenido |
|---------|-----------|
| v0.1 | Indicadores básicos, agrupaciones, rankings y reporte por consola. |
| v0.2 | Generador de datos, contador de operaciones, diagnóstico de complejidad e informe de rendimiento. |
| **v1.0** | Clientes recurrentes en O(n), nuevos análisis para la campaña de fin de año (combo de regalo, producto estrella, cupón, mejor semana) y reporte integrado. |
