# Informe de rendimiento · Motor de analítica de Café Origen (v0.2)

Documento técnico para el marketplace. Describe cuánto trabajo y cuánta memoria necesita cada función del motor cuando crece el número de ventas, con evidencia medida. Cada afirmación se puede repetir con los scripts de la sección [Cómo reproducir](#cómo-reproducir).

## Resumen

- El motor tiene **una sola función que no resiste el crecimiento**: `clientesRecurrentes` (tiempo cuadrático, O(n²)). Con 10.000 ventas tarda ≈ 322 ms; con 100.000 tardó **59 s**; con 1.000.000 se estima en **≈ 98 minutos**.
- El resto de los indicadores crece de forma proporcional a las ventas (O(n)): el reporte del Día 1 (resumen, ciudades, productos y top 3) tarda **≈ 0,4 s con 1.000.000 de ventas**.
- Las versiones que encadenan métodos (`map`/`filter`/`reduce`) usan memoria proporcional a las ventas. Con 1.000.000 de ventas, `totalCiudadCadena` necesitó **115 MB adicionales** frente a 3 MB de `totalCiudadUnaPasada`.

## Convenciones

- `n` = número de ventas. `c` = ciudades distintas, `p` = productos distintos, `k` = clientes recurrentes, `d` = ventas de un día.
- **Tiempo:** cuánto crece el trabajo con `n`. **Espacio:** memoria adicional que reserva la función, sin contar los datos de entrada.
- Se aplican las reglas de simplificación: se eliminan constantes y términos de menor orden (`O(4n) = O(n)`).
- «Operaciones» = visitas a elementos + comparaciones, contadas con las versiones instrumentadas (`src/medir.js`).

## Entorno de medición

| Dato | Valor |
|------|-------|
| Node.js | v22.23.5 |
| Equipo | Contenedor Linux con 1 CPU |
| Datos | `generarVentas(n)`: ventas aleatorias, 5 productos, 4 ciudades, hasta `n/3` clientes distintos |
| Estadística | Mediana de 15 corridas (5 en `clientesRecurrentes`), tras calentamiento |

Los milisegundos dependen del equipo: **lo que debe repetirse en cualquier computador es la proporción entre tamaños, no el valor absoluto**.

## Tabla de complejidad de todas las funciones

Medición con **10.000 ventas** (`node src/tiempos.js` y `node src/medir.js`).

| Función | Qué hace | Tiempo | Espacio | Justificación (según el código) | Medido con 10.000 ventas |
|---------|----------|--------|---------|----------------------------------|--------------------------|
| `valorVenta` | `cantidad × precio` de una venta | O(1) | O(1) | Una multiplicación; no hay ciclos. | 1,7 ns por llamada |
| `esVentaValida` | ¿la venta tiene `cantidad > 0`? | O(1) | O(1) | Una comparación. | 4,5 ns por llamada |
| `normalizarTexto` | `trim()` + minúsculas | O(1)¹ | O(1)¹ | Trabaja sobre un texto corto. | 30,8 ns por llamada |
| `nombreCiudad` | Normaliza y capitaliza una ciudad | O(1)¹ | O(1)¹ | `split`/`map`/`join` sobre una o dos palabras. | 139,9 ns por llamada |
| `primeraVenta` | Devuelve la primera venta | **O(1)** | O(1) | Un acceso `ventas[0]`; no depende de `n`. | 1 operación con cualquier `n`; 10,4 ns (10.000) y 5,3 ns (1.000.000) |
| `totalVendido` | Suma el valor de todas las ventas | O(n) | O(1) | Un `for...of`; trabajo constante por venta; solo la variable `total`. | 0,130 ms · 10.000 operaciones (n) |
| `unidadesVendidas` | Suma las unidades | O(n) | O(1) | Un `for...of` con un acumulador. | 0,113 ms |
| `ventaMayor` | Venta de mayor valor (registro completo) | O(n) | O(1) | Un ciclo; 3 operaciones constantes por venta (`3n` → `n`); guarda una referencia, no una copia. | 0,117 ms · 30.000 operaciones (3n) |
| `ticketPromedio` | Valor total ÷ ventas válidas | O(n) | O(1) | Un ciclo con dos acumuladores (`total` y `validas`). | 0,128 ms |
| `ventasPorCiudad` | Total vendido en una ciudad | O(n) | O(1) | Un ciclo con una comparación de texto normalizado por venta. | 0,355 ms |
| `totalVendidoM` | Total con `map` + `reduce` | O(n) | **O(n)** | `map` crea un arreglo de `n` números antes de sumar. | 0,161 ms |
| `unidadesVendidasM` | Unidades con `map` + `reduce` | O(n) | **O(n)** | `map` crea un arreglo de `n` cantidades. | 0,166 ms |
| `ventasPorCiudadM` | Total de ciudad con `filter` + `map` + `reduce` | O(n) | **O(n)** | `filter` y `map` crean dos arreglos de tamaño `m` (ventas de la ciudad, `m ≤ n`). | 0,385 ms |
| `totalPorCiudad` | Diccionario `{ ciudad: total }` | O(n) | O(c) | Un `reduce`; el diccionario tiene una entrada por ciudad distinta (4), no por venta. | 2,287 ms · 20.000 operaciones (2n) |
| `unidadesPorProducto` | Diccionario `{ producto: unidades }` | O(n) | O(p) | Un `reduce`; una entrada por producto distinto. | 0,418 ms |
| `topProductosPorValor` | Los `k` productos que más dinero generaron | O(n + p log p) | O(p) | `reduce` O(n) para agrupar; `sort` solo sobre las `p` entradas (copia, no ordena `ventas`); `slice` de `k`. | 0,427 ms |
| `ventasDelDia` | Ventas de una fecha | O(n) | O(d) | `filter` recorre las `n` ventas y crea un arreglo con las del día (`d ≤ n`). | 0,103 ms |
| `resumenGeneral` | Total, unidades, válidas, ticket y mayor | O(n) | **O(n)** | 5 recorridos (`5n` → `n`); `filter(esVentaValida)` crea un arreglo solo para contar. | 0,549 ms |
| **`clientesRecurrentes`** | Clientes que compraron más de una vez | **O(n²)** típico, **O(n³)** peor caso | O(k) ≤ O(n) | Ciclos anidados: `n(n−1)/2` comparaciones. Además `includes` se evalúa en **cada par** del mismo cliente y recorre `recurrentes`. | **321,794 ms** · 49.995.000 comparaciones |
| `totalCiudadCadena` | Total de ciudad con `map` → `filter` → `map` → `reduce` | O(n) | **O(n)** | 4 recorridos (`2n + 2m` ≤ `4n` → `n`); 3 arreglos intermedios y `n` objetos copia. | 0,675 ms |
| `totalCiudadUnaPasada` (`totalCiudad`) | Total de ciudad en un solo ciclo | O(n) | O(1) | 1 recorrido, 0 arreglos intermedios. | 0,440 ms |
| `generarVentas` | Genera `n` ventas de prueba (herramienta, no es parte del reporte) | O(n) | O(n) | Un ciclo que crea `n` objetos; el arreglo es su resultado. | 2,442 ms |

¹ Proporcional a la longitud del texto, que es corta y no crece con `n`.

Las versiones instrumentadas (`...Instrumentada`) tienen la misma complejidad que su original; el contador suma O(1).

### Evidencia del crecimiento (conteo de operaciones, `node src/medir.js`)

| n | `totalVendido` | `ventaMayor` | `totalPorCiudad` | `primeraVenta` |
|---|----------------|--------------|------------------|----------------|
| 100 | 100 | 300 | 200 | 1 |
| 1.000 | 1.000 | 3.000 | 2.000 | 1 |
| 10.000 | 10.000 | 30.000 | 20.000 | 1 |
| 100.000 | 100.000 | 300.000 | 200.000 | 1 |

Al multiplicar `n` por 10, las funciones lineales multiplican sus operaciones por 10 y la constante por 1.

### Evidencia del crecimiento cuadrático (`node src/medirRecurrentes.js`)

| n | Comparaciones | Tiempo | Respecto a la fila anterior |
|---|---------------|--------|-----------------------------|
| 1.000 | 499.500 | 3,41 ms | — |
| 2.000 | 1.999.000 | 13,14 ms | ×3,86 |
| 4.000 | 7.998.000 | 50,22 ms | ×3,82 |
| 8.000 | 31.996.000 | 190,61 ms | ×3,80 |
| 16.000 | 127.992.000 | 864,90 ms | ×4,54 |
| 100.000 | 4.999.950.000 | **59,0 s** | (una corrida) |

Al duplicar `n`, el tiempo se multiplica por ≈ 4: firma de O(n²).

## Proyección

Estimación del tiempo de cada reporte con **1.000.000 de ventas**, calculada a partir de las mediciones. Las funciones lineales se proyectan multiplicando por 100 el tiempo medido con 10.000 ventas; `clientesRecurrentes` se proyecta con el modelo cuadrático. Para las lineales, la proyección se **validó ejecutándolas con 1.000.000 de ventas reales**.

| Reporte | Medido con 10.000 | Proyectado con 1.000.000 | Medido con 1.000.000 |
|---------|-------------------|---------------------------|----------------------|
| Resumen general (`resumenGeneral`) | 0,549 ms | 54,9 ms | 60,4 ms (×1,10) |
| Ventas por ciudad (`totalPorCiudad`) | 2,287 ms | 228,7 ms | 231,1 ms (×1,01) |
| Unidades por producto (`unidadesPorProducto`) | 0,418 ms | 41,8 ms | 47,0 ms (×1,13) |
| Top 3 de productos (`topProductosPorValor`) | 0,427 ms | 42,7 ms | 48,5 ms (×1,14) |
| **Reporte completo del Día 1** (las cuatro secciones) | 3,19 ms | **319 ms** | **415 ms (×1,30)** |
| Total de una ciudad (`totalCiudadUnaPasada`) | 0,440 ms | 44,0 ms | 35,3 ms (×0,80) |
| Total de una ciudad (`totalCiudadCadena`) | 0,675 ms | 67,5 ms | **427,3 ms (×6,33)** |
| **Clientes recurrentes** (`clientesRecurrentes`) | 321,8 ms | **≈ 98 minutos** | no se ejecuta |

**Cómo se calculó el tiempo de clientes recurrentes.** El modelo es `t(N) = t(base) × (N / base)²`, y depende de qué medición se use como base:

| Medición base | Tiempo base | Proyección para 1.000.000 | Comentario |
|---------------|-------------|----------------------------|------------|
| n = 10.000 | 321,8 ms | 53,6 min | Probablemente subestima: con 10.000 ventas cada comparación costó ≈ 6,4 ns, frente a ≈ 11,8 ns con 100.000. |
| n = 16.000 | 864,9 ms | 56,3 min | Con esta base se estimó 33,8 s para n = 100.000, y la corrida real tardó 59,0 s (74,5 % más). |
| **n = 100.000 (medición real)** | 59,0 s | **98,3 min** | **Es la usada en este informe.** La más cercana al tamaño objetivo. |

El costo por comparación subió de ≈ 6,8 ns (n = 16.000) a ≈ 11,8 ns (n = 100.000). La hipótesis, no verificada aquí, es que a partir de cierto tamaño los datos ya no caben en la memoria rápida del procesador. Por eso **98 minutos debe leerse como un valor mínimo razonable**, no como una cifra exacta.

**Comparación:** el reporte completo del Día 1 tarda ≈ 0,4 s con un millón de ventas; el de clientes recurrentes, ≈ 98 min. Son unas **14.000 veces** más.

**Lectura de la validación de las funciones lineales.** Con 1.000.000 de ventas, de las 15 funciones lineales 10 quedaron entre ×0,8 y ×1,8 de lo proyectado y las más rápidas (`totalVendido`, `unidadesVendidas`, `ventaMayor`, `ticketPromedio`) resultaron más rápidas de lo proyectado (×0,35 a ×0,68). Las mediciones con 10.000 ventas son de fracciones de milisegundo y tienen ruido, así que las proyecciones deben leerse como **órdenes de magnitud**. La excepción es `totalCiudadCadena` (×6,33): crear millones de objetos y arreglos intermedios encarece cada elemento.

## Riesgos

Funciones ordenadas **de mayor a menor riesgo** cuando crezcan las ventas.

**Criterio, en este orden:**

1. **Cómo crece el tiempo** (clase de complejidad en el peor caso). Una función cuadrática pesa más que cualquier lineal.
2. **Si la memoria crece con `n`.** El servidor del marketplace tiene memoria limitada: O(n) pesa más que O(c), O(p) u O(1).
3. **Tiempo medido con 1.000.000 de ventas**, para desempatar dentro del mismo nivel.

| # | Función | Tiempo | Espacio | Con 1.000.000 de ventas | Por qué ocupa esa posición |
|---|---------|--------|---------|--------------------------|----------------------------|
| 1 | **`clientesRecurrentes`** | O(n²) (O(n³) peor caso) | O(k) | ≈ 98 min | Única función por encima de lineal. Con 100.000 ventas ya tarda 59 s. |
| 2 | `totalCiudadCadena` | O(n) | O(n) | 427,3 ms · +115 MB | La más cara de las lineales, y la que más memoria extra pide. |
| 3 | `resumenGeneral` | O(n) | O(n) | 60,4 ms | 5 recorridos y un arreglo solo para contar válidas. |
| 4 | `ventasPorCiudadM` | O(n) | O(n) | 58,6 ms | Dos arreglos intermedios. |
| 5 | `totalVendidoM` | O(n) | O(n) | 28,7 ms | Un arreglo intermedio de `n`. |
| 6 | `unidadesVendidasM` | O(n) | O(n) | 20,9 ms | Un arreglo intermedio de `n`. |
| 7 | `ventasDelDia` | O(n) | O(d) | 14,4 ms | El arreglo que crea es solo el de un día. |
| 8 | `totalPorCiudad` | O(n) | O(c) | 231,1 ms | Memoria acotada, pero es la lineal más lenta por `nombreCiudad` (≈ 140 ns por venta). |
| 9 | `topProductosPorValor` | O(n + p log p) | O(p) | 48,5 ms | El ordenamiento es sobre productos, no sobre ventas. |
| 10 | `unidadesPorProducto` | O(n) | O(p) | 47,0 ms | Memoria acotada por el catálogo. |
| 11 | `totalCiudadUnaPasada` | O(n) | O(1) | 35,3 ms | Un recorrido sin memoria extra. |
| 12 | `ventasPorCiudad` | O(n) | O(1) | 32,8 ms | Igual que la anterior. |
| 13 | `ventaMayor` | O(n) | O(1) | 8,0 ms | Un recorrido simple. |
| 14 | `ticketPromedio` | O(n) | O(1) | 7,4 ms | Un recorrido simple. |
| 15 | `totalVendido` | O(n) | O(1) | 7,4 ms | Un recorrido simple. |
| 16 | `unidadesVendidas` | O(n) | O(1) | 4,0 ms | Un recorrido simple. |
| 17 | `valorVenta`, `esVentaValida`, `normalizarTexto`, `nombreCiudad`, `primeraVenta` | O(1) | O(1) | no crecen | No dependen de `n`. |

`generarVentas` no se incluye: es una herramienta de pruebas, no parte de los reportes.

## Plan de optimización (no implementado)

**Función de mayor riesgo: `clientesRecurrentes`.** Esta sección describe la idea; todavía no se modifica el código.

### ¿Qué trabajo se repite?

1. **La misma búsqueda, una y otra vez.** Para cada venta `i` el ciclo interno vuelve a recorrer todas las ventas posteriores para encontrar otras compras del mismo cliente. Así se hacen `n(n−1)/2` comparaciones, cuando lo único que hace falta saber es *cuántas veces aparece cada cliente*, un dato que se puede obtener leyendo las ventas **una sola vez**.
2. **El mismo cliente se vuelve a verificar.** `recurrentes.includes(...)` se ejecuta en cada par de ventas del mismo cliente, aunque ese cliente ya esté en la lista, y recorre la lista cada vez. En el peor caso esto lleva el costo a O(n³) (evidencia: n = 2.000 → 250.374.249 elementos revisados, ×8 por cada duplicación de `n`).

### ¿Qué información se podría guardar para no buscarla de nuevo?

Un **diccionario de clientes** (por ejemplo, un `Map` de código de cliente a número de compras) que se completa en un único recorrido:

- Para cada venta se consulta el diccionario (acceso directo por clave, trabajo constante en promedio) y se suma 1 a ese cliente.
- Al terminar, los clientes con 2 o más compras son los recurrentes.
- Un `Map` conserva el orden en que se insertaron las claves, que es el de **primera aparición** de cada cliente: es el mismo orden en que hoy sale la lista, así el resultado no cambia.

### Qué se espera cambiar

| | Actual | Idea propuesta |
|---|--------|----------------|
| Trabajo | `n(n−1)/2` comparaciones (≈ 5·10¹¹ con 1.000.000 de ventas) | ≈ `n` consultas al diccionario (≈ 10⁶) |
| Tiempo | O(n²), O(n³) en el peor caso | O(n) |
| Memoria | O(k) | O(clientes distintos): hasta ≈ `n/3` entradas con los datos del generador |

El trabajo contado se reduce en un factor de ≈ 500.000 con 1.000.000 de ventas. Eso es una reducción de operaciones, **no una promesa de tiempo**: el tiempo real se medirá cuando se implemente. La contrapartida es memoria: a cambio de tiempo, se guarda un diccionario con un elemento por cliente distinto.

### Condiciones para aceptar el cambio

1. La nueva versión debe devolver **exactamente lo mismo** que la actual con los 12 datos del Día 1 (`C01`, `C02`, `C03`) y con los datos del generador, comprobado con un script como `verificar.js`.
2. Debe medirse con los mismos tamaños (1.000 a 16.000 y 100.000) para confirmar que el tiempo ya no se cuadruplica al duplicar `n`.
3. Se vuelve a medir la memoria con 1.000.000 de ventas.

### Otras oportunidades menores

- `resumenGeneral`: contar las ventas válidas con un contador en lugar de `filter` elimina un arreglo de `n` elementos.
- `totalPorCiudad`: `nombreCiudad` cuesta ≈ 140 ns por llamada y se ejecuta una vez por venta; es el mayor costo constante de las funciones lineales.
- `totalCiudadCadena`: usar solo `totalCiudadUnaPasada` en el flujo del reporte.

## Limitaciones de este informe

- **Un solo equipo** (contenedor Linux de 1 CPU): los tiempos absolutos cambiarán en otro computador y en el servidor del marketplace.
- **Datos aleatorios** del generador, con clientes que compran unas tres veces en promedio. Los datos reales (por ejemplo, un cliente institucional con miles de compras) pueden comportarse distinto en `clientesRecurrentes`.
- **1.000.000 de ventas no se ejecutó** en `clientesRecurrentes`: es una proyección. Se ejecutaron 100.000 reales.
- Las mediciones de funciones muy rápidas (fracciones de milisegundo) tienen ruido.
- No se midió la recolección de basura por separado; la explicación del sobrecosto de `totalCiudadCadena` es una hipótesis.

## Cómo reproducir

```bash
node src/medir.js              # operaciones por función (MiniReto 5)
node src/medirRecurrentes.js   # tiempos de clientesRecurrentes, estimaciones y caso adverso (MiniReto 6, tarda ≈ 1,5 min)
node src/comparar.js           # cadena frente a una pasada: recorridos, tiempo y memoria (MiniReto 7)
node src/tiempos.js            # tiempo de todas las funciones con 10.000 y 1.000.000 de ventas (MiniReto 8)
```

El detalle de cada decisión, las predicciones previas y las trazas están en [`bitacora.md`](bitacora.md).
