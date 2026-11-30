# Informe de rendimiento · Motor de analítica de Café Origen (v1.0)

Documento técnico para el marketplace. Describe cuánto trabajo y cuánta memoria necesita cada función del motor cuando crece el número de ventas, con evidencia medida. Cada afirmación se puede repetir con los scripts de la sección [Cómo reproducir](#cómo-reproducir).

> **Historial del informe.** La v0.2 (Día 2) diagnosticó que `clientesRecurrentes` no resistía el crecimiento. Esta v1.0 (Día 3) documenta la optimización, las funciones nuevas y la comparación antes/después. Las cifras de la v0.2 que siguen siendo válidas se conservan y se indican como «Día 2».

## Resumen

- **El problema de la v0.2 quedó resuelto.** La función de clientes recurrentes pasó de O(n²) a O(n) con `Set` y `Map`: con 100.000 ventas, de **38,8 s a 59,0 s** (dos mediciones del mismo equipo en días distintos) a **≈ 11 ms**.
- **El reporte completo de la v1.0 con 100.000 ventas calcula en ≈ 122 ms** y el comando completo `node src/reporte.js 100000` tarda **≈ 0,27 s**. Con 1.000.000 de ventas: 1,4 s de cálculo y 2,3 s de comando. La exigencia del marketplace es menos de 1 s con 100.000 ventas.
- **Ninguna función del reporte final es O(n²).** Todas son O(n) o mejor (la de mayor orden es `topProductosPorValor`, O(n + p log p) sobre los productos).
- **Lo que se paga a cambio:** memoria. Las tablas de `Set` y `Map` ocupan ≈ 14 a 20 MB con 1.000.000 de ventas, y el costo por venta de esas funciones sube cuando hay muchos clientes distintos (ver [Evidencia](#evidencia-de-la-optimización-día-3)).
- Dos hallazgos que conviene conocer: con un catálogo de 8 productos, la fuerza bruta del combo de regalo es **más rápida** que la versión con `Map` (la optimización solo gana desde ≈ 50 productos), y la cadena de métodos (`totalCiudadCadena`) pide 115 MB extra con 1.000.000 de ventas frente a 3 MB de la de una pasada.

## Convenciones

- `n` = número de ventas. `c` = ciudades distintas, `p` = productos distintos, `k` = clientes distintos, `d` = ventas de un día, `m` = productos del catálogo, `D` = días del periodo.
- **Tiempo:** cuánto crece el trabajo con `n`. **Espacio:** memoria adicional que reserva la función, sin contar los datos de entrada.
- Se aplican las reglas de simplificación: se eliminan constantes y términos de menor orden (`O(4n) = O(n)`).
- Las operaciones de `Set` y `Map` (`has`, `add`, `get`, `set`) cuestan O(1) en el caso promedio.
- «Operaciones» = visitas a elementos + comparaciones, contadas con las versiones instrumentadas (`src/medir.js`).

## Entorno de medición

| Dato | Valor |
|------|-------|
| Node.js | v22.23.5 |
| Equipo | Contenedor Linux con 1 CPU |
| Datos | `generarVentas(n)`: ventas aleatorias, 5 productos, 4 ciudades, 30 días de septiembre, hasta `n/3` clientes distintos |
| Estadística | Mediana de varias corridas tras calentamiento (una sola corrida en las mediciones de varios segundos) |

**Variabilidad:** los tiempos cambian entre ejecuciones, a veces mucho. La misma medición de `clientesRecurrentes` con 100.000 ventas dio 59,0 s (Día 2) y 38,8 s (Día 3). Los milisegundos dependen del equipo; lo que debe repetirse en cualquier computador es la **proporción** entre tamaños y entre versiones, no el valor absoluto.

## Tabla de complejidad de todas las funciones

La columna «Medido con 10.000 ventas» usa la ejecución del Día 2 para las funciones del Día 1 y 2, y la del Día 3 (`node src/tiempos.js`) para las nuevas. Las funciones sobre el catálogo (8 productos) se miden en nanosegundos por llamada, y las de ventana sobre 10.000 **días**.

| Función | Qué hace | Tiempo | Espacio | Justificación (según el código) | Medido con 10.000 ventas |
|---------|----------|--------|---------|----------------------------------|--------------------------|
| `valorVenta` | `cantidad × precio` de una venta | O(1) | O(1) | Una multiplicación; no hay ciclos. | 1,7 ns por llamada |
| `esVentaValida` | ¿la venta tiene `cantidad > 0`? | O(1) | O(1) | Una comparación. | 4,5 ns por llamada |
| `normalizarTexto` | `trim()` + minúsculas | O(1)¹ | O(1)¹ | Trabaja sobre un texto corto. | 30,8 ns por llamada |
| `nombreCiudad` | Normaliza y capitaliza una ciudad | O(1)¹ | O(1)¹ | `split`/`map`/`join` sobre una o dos palabras. | 139,9 ns por llamada |
| `primeraVenta` | Devuelve la primera venta | **O(1)** | O(1) | Un acceso `ventas[0]`; no depende de `n`. | 1 operación con cualquier `n` |
| `totalVendido` | Suma el valor de todas las ventas | O(n) | O(1) | Un `for...of`; trabajo constante por venta. | 0,130 ms · 10.000 operaciones |
| `unidadesVendidas` | Suma las unidades | O(n) | O(1) | Un `for...of` con un acumulador. | 0,113 ms |
| `ventaMayor` | Venta de mayor valor (registro completo) | O(n) | O(1) | Un ciclo; 3 operaciones constantes por venta (`3n` → `n`). | 0,117 ms · 30.000 operaciones |
| `ticketPromedio` | Valor total ÷ ventas válidas | O(n) | O(1) | Un ciclo con dos acumuladores. | 0,128 ms |
| `ventasPorCiudad` | Total vendido en una ciudad | O(n) | O(1) | Un ciclo con una comparación de texto normalizado. | 0,355 ms |
| `totalVendidoM` | Total con `map` + `reduce` | O(n) | **O(n)** | `map` crea un arreglo de `n` números. | 0,161 ms |
| `unidadesVendidasM` | Unidades con `map` + `reduce` | O(n) | **O(n)** | `map` crea un arreglo de `n` cantidades. | 0,166 ms |
| `ventasPorCiudadM` | Total de ciudad con `filter` + `map` + `reduce` | O(n) | **O(n)** | `filter` y `map` crean dos arreglos de tamaño `m ≤ n`. | 0,385 ms |
| `totalPorCiudad` | Diccionario `{ ciudad: total }` | O(n) | O(c) | Un `reduce`; una entrada por ciudad distinta. | 2,287 ms · 20.000 operaciones |
| `unidadesPorProducto` | Diccionario `{ producto: unidades }` | O(n) | O(p) | Un `reduce`; una entrada por producto distinto. | 0,418 ms |
| `topProductosPorValor` | Los `k` productos que más dinero generaron | O(n + p log p) | O(p) | `reduce` O(n); `sort` solo sobre las `p` entradas (copia); `slice`. | 0,427 ms |
| `ventasDelDia` | Ventas de una fecha | O(n) | O(d) | `filter` recorre las `n` ventas y crea un arreglo con las del día. | 0,103 ms |
| `resumenGeneral` | Total, unidades, válidas, ticket y mayor | O(n) | **O(n)** | 5 recorridos (`5n` → `n`); `filter(esVentaValida)` crea un arreglo solo para contar. | 0,549 ms |
| `clientesRecurrentes` (**original**, ya no se usa en el reporte) | Clientes que compraron más de una vez | **O(n²)** típico, **O(n³)** peor caso | O(k) ≤ O(n) | Ciclos anidados: `n(n−1)/2` comparaciones; `includes` se evalúa en cada par del mismo cliente. | 321,794 ms (Día 2) · 251,2 ms (Día 3) · 49.995.000 comparaciones |
| `totalCiudadCadena` | Total de ciudad con `map` → `filter` → `map` → `reduce` | O(n) | **O(n)** | 4 recorridos (`2n + 2m`); 3 arreglos intermedios y `n` objetos copia. | 0,675 ms |
| `totalCiudadUnaPasada` (`totalCiudad`) | Total de ciudad en un solo ciclo | O(n) | O(1) | 1 recorrido, 0 arreglos intermedios. | 0,440 ms |
| `generarVentas` | Genera `n` ventas de prueba (herramienta) | O(n) | O(n) | Un ciclo que crea `n` objetos. | 2,442 ms |
| **`clientesRecurrentesSet`** | Clientes recurrentes con dos `Set` | **O(n)** | O(k) | Un `for...of`; `has` y `add` de `Set` son O(1); dos conjuntos de hasta `k` elementos. | 0,699 ms |
| **`comprasPorCliente`** | `Map` cliente → número de compras | **O(n)** | O(k) | Un `for...of` con `get` y `set` de `Map`. | 0,601 ms |
| `recurrentesDesdeCompras` | Claves del `Map` con más de 1 compra | O(k) | O(r) | Recorre solo los `k` clientes distintos; `r` = recurrentes. | incluido en la siguiente |
| **`clientesRecurrentesMap`** | Clientes recurrentes con `Map` (la que usa el motor) | **O(n)** | O(k) | `comprasPorCliente` (O(n)) + `recurrentesDesdeCompras` (O(k ≤ n)). | 0,631 ms |
| `comboRegaloBruta` | Par de productos que suma exactamente un valor, probando todos los pares | O(m²) | O(1) | Dos ciclos anidados: `m(m−1)/2` pares. | 14,8 ns (con solución) · 43,3 ns (sin solución), m = 8 |
| **`comboRegalo`** | Lo mismo con un `Map` de precios ya vistos | **O(m)** | O(m) | Un solo recorrido del catálogo; busca el complemento `valor − precio` en el `Map`. | 42,6 ns (con solución) · 224,7 ns (sin solución), m = 8 |
| **`productoEstrellaPorCiudad`** | Producto con más apariciones por ciudad | **O(n)** | O(c·p) | Un recorrido con `Map` de `Map`; luego se recorren las parejas (ciudad, producto) ≤ `n`. | 2,348 ms |
| **`primerClienteUnico`** | Primer cliente que aparece una sola vez | **O(n)** | O(k) | Dos recorridos (`2n` → `n`) y un `Map` de frecuencias. | 0,610 ms |
| `mejorSemanaBruta` | Mejor bloque de `k` días sumando cada bloque | O(n·k) | O(1) | `n−k+1` bloques y `k` sumas cada uno. | 0,074 ms (k = 7) · 6,142 ms (k = 1.000), 10.000 días |
| **`mejorSemana`** | Mejor bloque de `k` días con ventana deslizante | **O(n)** | O(1) | `k` sumas iniciales y luego 2 operaciones por paso: `k + 2(n−k) ≤ 2n`. | 0,018 ms (k = 7) · 0,016 ms (k = 1.000), 10.000 días |
| **`parMasCercano`** | Par de productos de mayor suma sin superar un presupuesto | **O(m log m)** | O(m) | `sort` de una copia (O(m log m), domina) + dos punteros (≤ m−1 pasos, O(m)). | 268,2 ns, m = 8 |
| **`totalesPorDia`** | Total por día, con días sin ventas en 0 | **O(n + D)** | O(D) | Un recorrido con `Map` por fecha + un recorrido de los `D` días del periodo. | 0,591 ms |
| **`calcularReporte`** (reporte v1.0) | Las 9 secciones del reporte | **O(n)** | O(n) | Suma de funciones O(n) (un número constante de ellas); la memoria dominante es la de `resumenGeneral` y la del `Map` de clientes. | 8,47 ms (10.000) · 122,4 ms (100.000) · 1,4 s (1.000.000) |

¹ Proporcional a la longitud del texto, que es corta y no crece con `n`.

Las versiones instrumentadas (`...Instrumentada`) tienen la misma complejidad que su original; el contador suma O(1).

## Evidencia del crecimiento

### Día 2: conteo de operaciones (`node src/medir.js`)

| n | `totalVendido` | `ventaMayor` | `totalPorCiudad` | `primeraVenta` |
|---|----------------|--------------|------------------|----------------|
| 100 | 100 | 300 | 200 | 1 |
| 1.000 | 1.000 | 3.000 | 2.000 | 1 |
| 10.000 | 10.000 | 30.000 | 20.000 | 1 |
| 100.000 | 100.000 | 300.000 | 200.000 | 1 |

### Día 2: crecimiento cuadrático de `clientesRecurrentes` (`node src/medirRecurrentes.js`)

| n | Comparaciones | Tiempo | Respecto a la fila anterior |
|---|---------------|--------|-----------------------------|
| 1.000 | 499.500 | 3,41 ms | — |
| 2.000 | 1.999.000 | 13,14 ms | ×3,86 |
| 4.000 | 7.998.000 | 50,22 ms | ×3,82 |
| 8.000 | 31.996.000 | 190,61 ms | ×3,80 |
| 16.000 | 127.992.000 | 864,90 ms | ×4,54 |

Al duplicar `n`, el tiempo se multiplica por ≈ 4: firma de O(n²). Con datos adversos, `includes` lleva la función a O(n³) (elementos revisados ×8 por cada duplicación de `n`).

### Evidencia de la optimización (Día 3)

**Clientes recurrentes: original, `Set` y `Map`** (`node src/medirOptimizacion.js`):

| n | Original | Set | Map | Original: ns por venta | Set: ns por venta | Map: ns por venta |
|---|----------|-----|-----|------------------------|-------------------|-------------------|
| 1.000 | 5,006 ms | 0,051 ms | 0,109 ms | 5.006 | 51 | 109 |
| 10.000 | 391,7 ms | 0,728 ms | 0,655 ms | 39.170 | 73 | 66 |
| **100.000** | 38,8 s (Día 3) · 59,0 s (Día 2) | **12,0 ms** | **10,6 ms** | — | 120 | 106 |
| 1.000.000 | no se ejecuta | 270,2 ms | 265,6 ms | — | 270 | 266 |

- **Original:** el costo **por venta crece con `n`** (de 5.006 a 39.170 ns, ×7,8 al multiplicar `n` por 10): cada venta nueva sale más cara. Esa es la firma de O(n²).
- **Set y Map:** hasta 100.000 ventas el costo por venta se mantiene entre ≈ 50 y 120 ns. Con 100.000 ventas son unas **3.200 a 5.600 veces más rápidas** que la original (38,8 s o 59,0 s frente a 10,6 a 12,0 ms).
- **Con 1.000.000 el costo por venta sube a ≈ 270 ns.** Se comprobó que depende de cuántos clientes **distintos** hay, no de `n`: con `k` = 1.000 fijo el costo se mantiene en ≈ 55 a 83 ns por venta para `n` = 10.000, 100.000 y 1.000.000 (lineal), y con `n` = 1.000.000 sube a 198 ns (`k` = 100.000) y 221 ns (`k` = 316.713). El generador hace que `k ≈ n/3` crezca con `n`. Es **O(n) en operaciones, con un costo por operación que sube con el tamaño de la tabla** (interpretación: la tabla deja de caber en la memoria rápida del procesador; no se verificó con otra herramienta).
- **Memoria** (estimación con recolección manual de basura): con 1.000.000 de ventas y 316.856 clientes distintos, el `Map` retiene ≈ 14 MB (≈ 46 bytes por cliente) y los dos `Set` ≈ 20 MB. Con 100.000 ventas, ≈ 0,9 MB y ≈ 1,3 MB.

**Mejor semana: ventana deslizante frente a fuerza bruta** (`node src/medirVentana.js`):

| n (días) | k | Sumas de la bruta `(n−k+1)·k` | Operaciones de la ventana | Bruta | Ventana |
|----------|---|-------------------------------|----------------------------|-------|---------|
| 100.000 | 7 | 699.958 | 199.993 | 0,754 ms | 0,196 ms |
| 100.000 | 1.000 | 99.001.000 | 199.000 | 83,1 ms | 0,210 ms |
| 100.000 | 10.000 | 900.010.000 | 190.000 | 753,4 ms | 0,182 ms |
| 1.000.000 | 1.000 | 999.001.000 | 1.999.000 | 890,5 ms | 2,007 ms |

El tiempo de la ventana **no depende de `k`** y crece ≈ ×10 al multiplicar `n` por 10; el de la fuerza bruta es proporcional a `n·k`.

**Combo de regalo: ¿cuándo gana el `Map`?** (`node src/tiempos.js`, peor caso: sin solución):

| Productos `m` | Pares de la bruta | Fuerza bruta | Con `Map` | Gana |
|---------------|-------------------|--------------|-----------|------|
| **8 (catálogo real)** | 28 | 0,12 µs | 0,26 µs | **fuerza bruta** |
| 50 | 1.225 | 1,59 µs | 1,34 µs | Map |
| 200 | 19.900 | 33,3 µs | 10,1 µs | Map |
| 1.000 | 499.500 | 501,9 µs | 33,6 µs | Map |
| 5.000 | 12.497.500 | 13.767,8 µs | 378,7 µs | Map |

Con pocos productos, crear y consultar un `Map` cuesta más que hacer 28 comparaciones. **Big O describe cómo crece el trabajo, no cuál es más rápida con tamaños pequeños.** Con el catálogo actual da igual (ambas tardan menos de un microsegundo); la versión con `Map` está pensada para catálogos grandes.

## Comparación v0.1 · v0.2 · v1.0

Tiempo de **cálculo** del reporte (sin imprimir), con los mismos datos para las tres versiones (`node src/compararVersiones.js`):

- **v0.1:** las 4 secciones del Día 1 (resumen, ciudades, productos, top 3) y los dos resúmenes de un día.
- **v0.2:** v0.1 + el reporte de clientes recurrentes con la función **original** (la que el marketplace rechazó).
- **v1.0:** el reporte final completo, con las 9 secciones y las funciones optimizadas.

| n | v0.1 | v0.2 | **v1.0** | v0.2 ÷ v1.0 | ¿v1.0 < 1 s? |
|---|------|------|----------|-------------|--------------|
| 10.000 | 3,64 ms | 357,3 ms | **8,47 ms** | ×42 | sí |
| 100.000 | 41,7 ms | **38,8 s** | **122,4 ms** | ×317 | sí |
| 1.000.000 | 570,3 ms | no se ejecuta (proyección: 65 a 98 min) | **1,4 s** | — | no (1,4 s) |

Comando completo (`node src/reporte.js n`: arranque de Node, generación de datos, cálculo e impresión; mediana de 3):

| Comando | Tiempo total | < 5 s |
|---------|--------------|-------|
| `node src/reporte.js 10000` | 102,3 ms | sí |
| `node src/reporte.js 100000` | **265,6 ms** | sí |
| `node src/reporte.js 1000000` | 2,3 s | sí |

Cómo leer la tabla:

- La v1.0 hace **más trabajo** que la v0.1 (9 secciones frente a 4) y tarda ≈ 3 veces más (122 ms frente a 42 ms con 100.000 ventas), pero **sigue siendo lineal**.
- La v0.2 es la versión que se probó en el marketplace. Con 100.000 ventas, la v1.0 es **≈ 300 veces más rápida** (122 ms frente a 38,8 s; con la medición de 59,0 s del Día 2 serían ≈ 480 veces).
- Con 1.000.000 de ventas la v1.0 tarda 1,4 s de cálculo: cumple con holgura para 100.000, que es lo que exige el marketplace, pero **no** cumpliría «menos de 1 s» con un millón. Si se necesitara, hay oportunidades en [Siguientes pasos](#siguientes-pasos).

## Proyección

Estimación del tiempo con **1.000.000 de ventas**, calculada a partir de las mediciones y **validada ejecutando las funciones con 1.000.000 de ventas reales**.

| Reporte | Proyectado con 1.000.000 | Medido con 1.000.000 | Cómo se proyectó |
|---------|--------------------------|----------------------|------------------|
| **Reporte completo v1.0** | 1,22 s | **1,4 s** (×1,14) | 122,4 ms con 100.000 × 10 |
| Reporte completo v1.0 | 0,85 s | 1,4 s (×1,7) | 8,47 ms con 10.000 × 100 (se queda corta: ver nota) |
| Reporte del Día 1 (v0.1) | 0,32 s | 0,42 s (×1,30) | Día 2, 10.000 × 100 |
| **Clientes recurrentes, versión original** | **65 a 98 min** | no se ejecuta | Modelo cuadrático desde las dos mediciones de 100.000 ventas (38,8 s y 59,0 s) × 100 |
| Clientes recurrentes con `Map` | 63 ms | 271 ms (×4,3) | 0,631 ms con 10.000 × 100 |

**Validación función por función** (proyección × 100 desde 10.000 ventas, frente a la medición real con 1.000.000; `node src/tiempos.js`):

| Función | Proyectado (ms) | Real (ms) | Real ÷ proyectado |
|---------|-----------------|-----------|-------------------|
| `totalVendido` | 13,7 | 7,7 | ×0,57 |
| `ventaMayor` | 17,9 | 8,6 | ×0,48 |
| `ticketPromedio` | 15,5 | 6,6 | ×0,43 |
| `ventasPorCiudad` | 45,6 | 25,5 | ×0,56 |
| `totalVendidoM` | 24,1 | 24,8 | ×1,03 |
| `unidadesVendidasM` | 25,2 | 19,0 | ×0,75 |
| `ventasPorCiudadM` | 51,3 | 43,8 | ×0,85 |
| `totalPorCiudad` | 329,8 | 220,5 | ×0,67 |
| `unidadesPorProducto` | 51,5 | 36,0 | ×0,70 |
| `topProductosPorValor` | 53,4 | 47,3 | ×0,89 |
| `ventasDelDia` | 10,3 | 12,9 | ×1,25 |
| `resumenGeneral` | 54,9 | 69,2 | ×1,26 |
| `totalCiudadCadena` | 69,9 | 491,1 | **×7,03** |
| `totalCiudadUnaPasada` | 34,5 | 31,1 | ×0,90 |
| `clientesRecurrentesSet` | 69,9 | 351,9 | **×5,03** |
| `comprasPorCliente` | 60,1 | 288,6 | **×4,80** |
| `clientesRecurrentesMap` | 63,1 | 271,2 | **×4,30** |
| `productoEstrellaPorCiudad` | 234,8 | 218,9 | ×0,93 |
| `primerClienteUnico` | 61,0 | 273,9 | **×4,49** |
| `totalesPorDia` | 59,1 | 55,5 | ×0,94 |

(`unidadesVendidas` se omite: con 10.000 ventas tardó 0,02 ms en esta ejecución, un valor demasiado pequeño para proyectar con sentido.)

**Lectura de la validación.** Las proyecciones lineales quedan entre ×0,43 y ×1,26 de lo real en 15 de las 20 funciones. Las excepciones son las que usan **tablas grandes** (`Map` y `Set` de clientes, ×4 a ×5) y la cadena de métodos (×7): su costo por venta sube con el tamaño de lo que guardan en memoria. Las mediciones con 10.000 ventas son de fracciones de milisegundo y tienen ruido: las proyecciones son **órdenes de magnitud**, y proyectar desde un tamaño más cercano al objetivo (100.000 en lugar de 10.000) acierta mejor.

**Corrección a una hipótesis del Día 2.** En el Día 2, la medición de 59,0 s con 100.000 ventas dio un costo por comparación de ≈ 11,8 ns frente a ≈ 6,8 ns con 16.000 ventas, y se supuso que a partir de cierto tamaño los datos dejaban de caber en la memoria rápida del procesador. La nueva medición (Día 3) dio 38,8 s, es decir ≈ 7,8 ns por comparación, casi igual que con tamaños pequeños. Con dos mediciones que difieren en ≈ 50 % **esa hipótesis no queda confirmada**: es más probable que la cifra de 59 s incluyera ruido del entorno (no se investigó). Por eso la proyección para 1.000.000 se da como un **rango de 65 a 98 minutos**, y no como un «mínimo razonable» de 98 minutos como se escribió en la v0.2. La conclusión no cambia: es una función inutilizable con volúmenes grandes.

## Riesgos

Funciones ordenadas **de mayor a menor riesgo** cuando crezcan las ventas. Incluye las versiones de referencia que ya no se usan en el reporte, porque siguen exportadas y alguien podría volver a usarlas.

**Criterio, en este orden:**

1. **Cómo crece el tiempo** (clase de complejidad en el peor caso). Una función superlineal pesa más que cualquier lineal.
2. **Si la memoria crece con `n`.** El servidor del marketplace tiene memoria limitada: O(n) pesa más que O(c), O(p) u O(1).
3. **Tiempo medido con 1.000.000 de ventas**, para desempatar dentro del mismo nivel.

| # | Función | Tiempo | Espacio | Con 1.000.000 de ventas | ¿En el reporte v1.0? | Comentario |
|---|---------|--------|---------|--------------------------|----------------------|------------|
| 1 | **`clientesRecurrentes`** (original) | O(n²) (O(n³) peor caso) | O(k) | ≈ 65 a 98 min | **No** (reemplazada) | Única superlineal con efecto real. Se conserva solo como referencia. |
| 2 | `comboRegaloBruta` | O(m²) | O(1) | — | No | Superlineal en el catálogo; con 8 productos no importa, con miles sí. |
| 3 | `mejorSemanaBruta` | O(n·k) | O(1) | 890,5 ms (k = 1.000) | No | Se vuelve cuadrática si `k` crece con `n`. |
| 4 | `totalCiudadCadena` | O(n) | O(n) | 491,1 ms · +115 MB | No | La más cara de las lineales y la que más memoria extra pide. |
| 5 | `clientesRecurrentesSet` | O(n) | O(k) | 351,9 ms · ≈ 20 MB | No | Dos conjuntos; el motor usa la versión `Map`. |
| 6 | `comprasPorCliente` / `clientesRecurrentesMap` | O(n) | O(k) | 288,6 / 271,2 ms · ≈ 14 MB | **Sí** | Tabla con un elemento por cliente distinto: crece con `n` y es la parte más lenta del reporte. |
| 7 | `primerClienteUnico` | O(n) | O(k) | 273,9 ms | **Sí** | Construye **otro** `Map` de clientes (el reporte ya tiene uno). |
| 8 | `resumenGeneral` | O(n) | O(n) | 69,2 ms | **Sí** | 5 recorridos y un arreglo solo para contar válidas. |
| 9 | `ventasPorCiudadM` | O(n) | O(n) | 43,8 ms | No | Dos arreglos intermedios. |
| 10 | `totalVendidoM`, `unidadesVendidasM` | O(n) | O(n) | 24,8 / 19,0 ms | No | Un arreglo intermedio de `n`. |
| 11 | `ventasDelDia` | O(n) | O(d) | 12,9 ms | **Sí** (2 veces) | El arreglo que crea es solo el de un día. |
| 12 | `totalPorCiudad` | O(n) | O(c) | 220,5 ms | **Sí** | Memoria acotada, pero es de las más lentas por `nombreCiudad` (≈ 150 ns por venta). |
| 13 | `productoEstrellaPorCiudad` | O(n) | O(c·p) | 218,9 ms | **Sí** | Igual: `nombreCiudad` en cada venta. |
| 14 | `totalesPorDia` | O(n + D) | O(D) | 55,5 ms | **Sí** | `D` es el número de días (30 en septiembre). |
| 15 | `topProductosPorValor`, `unidadesPorProducto` | O(n + p log p), O(n) | O(p) | 47,3 / 36,0 ms | **Sí** | El ordenamiento es sobre productos, no sobre ventas. |
| 16 | `totalCiudadUnaPasada`, `ventasPorCiudad`, `ventaMayor`, `ticketPromedio`, `totalVendido`, `unidadesVendidas` | O(n) | O(1) | 4 a 31 ms | Sí (`ventaMayor`, `ticketPromedio`, etc., dentro de `resumenGeneral`) | Un recorrido simple. |
| 17 | `mejorSemana`, `parMasCercano`, `comboRegalo`, `valorVenta`, `esVentaValida`, `normalizarTexto`, `nombreCiudad`, `primeraVenta` | O(n) sobre días / O(m log m) / O(m) / O(1) | O(1) a O(m) | no crecen con las ventas | Sí | No dependen del número de ventas. |

`generarVentas` no se incluye: es una herramienta de pruebas, no parte de los reportes.

## Plan de optimización: cumplido y siguientes pasos

### Lo que se planeó en la v0.2 y lo que pasó

La v0.2 identificó dos repeticiones en `clientesRecurrentes`: (1) volver a buscar, para cada venta, otras compras del mismo cliente (`n(n−1)/2` comparaciones) y (2) volver a recorrer `recurrentes` con `includes` en cada par. La solución propuesta fue **guardar un diccionario de clientes** y leer las ventas una sola vez. Se implementó en el MiniReto 9.

| | Plan (v0.2) | Resultado (v1.0) |
|---|-------------|------------------|
| Trabajo | `n(n−1)/2` comparaciones → ≈ `n` consultas | Se cumple: la cuenta de operaciones baja ≈ 50.000 veces con 100.000 ventas (`n(n−1)/2 ÷ n`). |
| Tiempo | O(n²) → O(n) | Con 100.000 ventas: de 38,8 a 59,0 s a ≈ 11 ms. |
| Memoria | O(k_r) → O(clientes distintos) | Se cumple: ≈ 14 MB (`Map`) y ≈ 20 MB (`Set`) con 1.000.000 de ventas. |
| Orden de salida | Mantener el de primera aparición | Se cumple con la versión `Map` (comprobado igual a la original). |

El tiempo bajó **≈ 3.200 a 5.600 veces**, no 50.000: cada consulta a un `Map` cuesta más que una comparación (≈ 100 ns frente a ≈ 7 ns). Reducir operaciones no es lo mismo que reducir tiempo en la misma proporción.

Condiciones de aceptación del plan, todas cumplidas: la nueva versión devuelve lo mismo que la original con el Día 1 y con 5.000 ventas generadas; se midió con 1.000 a 1.000.000 de ventas; y se midió la memoria con 1.000.000.

### Siguientes pasos

Ninguno es necesario para cumplir la exigencia de 100.000 ventas; son las oportunidades que dejaron las mediciones, ordenadas por impacto esperado.

1. **Reutilizar el `Map` de clientes.** El reporte construye dos `Map` de clientes: uno en `comprasPorCliente` y otro dentro de `primerClienteUnico`. Pasar el primero a la segunda función elimina un recorrido y ≈ 14 MB con 1.000.000 de ventas.
2. **Evitar `nombreCiudad` por cada venta.** Cuesta ≈ 150 ns por llamada y se ejecuta una vez por venta en `totalPorCiudad` y en `productoEstrellaPorCiudad` (≈ 220 ms cada una con 1.000.000). Guardar el resultado de cada texto ya normalizado (hay 4 ciudades) eliminaría casi todo ese costo.
3. **`resumenGeneral`:** contar las ventas válidas con un contador en lugar de `filter` elimina un arreglo de `n` elementos.
4. **Un solo recorrido para varias preguntas.** Hoy el reporte recorre las ventas unas 16 veces (contando los cinco recorridos de `resumenGeneral`). Con 1.000.000 de ventas, fusionar recorridos reduciría el 1,4 s actual; con 100.000 no es necesario.
5. **Retirar del motor las versiones de referencia** (`clientesRecurrentes` original, `totalCiudadCadena`, las «Bruta») cuando ya no se necesiten para comparar.

## Limitaciones de este informe

- **Un solo equipo** (contenedor Linux de 1 CPU): los tiempos absolutos cambiarán en otro computador y en el servidor del marketplace.
- **Variabilidad entre ejecuciones de hasta ≈ 50 %** (por ejemplo, 38,8 s frente a 59,0 s con 100.000 ventas en la versión original). Las proporciones son más confiables que los valores absolutos, y los tiempos de décimas de milisegundo tienen mucho ruido.
- **Datos aleatorios** del generador, con clientes que compran unas tres veces en promedio y fechas distribuidas de forma uniforme en 30 días. Los datos reales pueden comportarse distinto (por ejemplo, un cliente institucional con miles de compras).
- **1.000.000 de ventas no se ejecutó** en la versión original de clientes recurrentes: es una proyección.
- Las cifras de memoria son **estimaciones** (diferencia del montón de V8 con recolección manual de basura, o memoria máxima del proceso).
- Con una sola medición de cada tipo, las explicaciones sobre memoria rápida del procesador y recolección de basura son **hipótesis razonables**, no verificadas con otras herramientas.
- Las funciones de este motor **cuentan cada registro como una venta**, incluidos los de `cantidad = 0` en las funciones de frecuencias (clientes recurrentes, producto estrella, cliente único). Es una regla de negocio por confirmar con la gerente y no afecta el rendimiento.

## Cómo reproducir

```bash
node src/pruebasDia3.js        # pruebas de las funciones nuevas (58 pruebas, tarda menos de 1 s)
node src/medir.js              # operaciones por función (Día 2)
node src/medirRecurrentes.js   # tiempos de clientesRecurrentes original (Día 2, tarda ≈ 1,5 min)
node src/comparar.js           # cadena frente a una pasada: recorridos, tiempo y memoria
node src/medirOptimizacion.js  # original, Set y Map: tiempo, memoria y costo por venta
node src/medirVentana.js       # ventana deslizante y dos punteros: trazas y tiempos
node src/tiempos.js            # tiempo de todas las funciones con 10.000 y 1.000.000 de ventas
node src/compararVersiones.js  # v0.1 frente a v0.2 frente a v1.0 (tarda ≈ 1,5 min)
node src/reporte.js 100000     # el reporte final con 100.000 ventas
```

El detalle de cada decisión, las predicciones previas y las trazas están en [`bitacora.md`](bitacora.md).
