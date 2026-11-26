# Bitácora · Café Origen Analítica

Registro de planes (pseudocódigo), pruebas y decisiones de diseño.

---

# Día 1 · Semana 1

## MiniReto 1 · Datos y exploración

### Diccionario de datos

Cada elemento del arreglo `ventas` es un objeto que representa **una línea de venta**.

| Propiedad  | Tipo     | Significado |
|------------|----------|-------------|
| `id`       | number   | Identificador consecutivo de la línea de venta (1 a 12). |
| `fecha`    | string   | Día de la venta en formato `AAAA-MM-DD`. Es texto, no un objeto `Date`. |
| `cliente`  | string   | Código del cliente (`C01` a `C08`). Un mismo cliente puede aparecer en varias ventas. |
| `producto` | string   | Nombre del producto vendido (café en presentación de 250 g / 500 g o accesorio). |
| `ciudad`   | string   | Ciudad de destino de la venta. Es texto escrito a mano, sin normalizar. |
| `cantidad` | number   | Unidades vendidas en esa línea (entero, puede ser 0). |
| `precio`   | number   | Precio **unitario** en pesos colombianos (COP). No es el total de la línea. |

**Dato derivado (no está guardado):** `valor de la venta = cantidad × precio`.

### Exploración (resultado de `node src/explorar.js`)

- Cantidad de registros: **12**.
- Primer registro: `id 1`, C01, Origen Huila 500 g, Medellín, 2 × 42.000.
- Último registro: `id 12`, C08, Origen Nariño 250 g, Bogotá, 3 × 26.000.
- `ventas[4].producto` → **"Origen Sierra 500 g"**. Se usa la posición 4 como **índice** (base 0), es decir, el quinto registro (`id 5`).

### Casos borde detectados

| # | Problema de calidad | Dónde | Decisión |
|---|---------------------|-------|----------|
| 1 | **Ciudad escrita distinto**: `"medellín"` en minúscula frente a `"Medellín"`. Sin normalizar, Medellín se partiría en dos grupos. | `id 5` | **No se modifica `datos.js`.** Al comparar o agrupar se normaliza con `trim()` + `toLowerCase()`, y para mostrar el nombre se capitaliza. Así también se cubren espacios sobrantes (`"Bogotá "`), que el enunciado menciona aunque en este archivo no aparecen. |
| 2 | **Cantidad igual a 0**: una venta sin unidades. | `id 8` (C06, Cali) | Se considera **venta no válida**. Aporta 0 al total y a las unidades, pero **no cuenta** como venta para el ticket promedio ni para `ventaMayor`. |
| 3 | **Clientes**: C06 solo aparece en la venta con cantidad 0, o sea que no tiene ninguna compra real. C01 aparece 3 veces (`id` 1, 4 y 11). | `id 8`, `id 1/4/11` | El ticket promedio se calcula **por compra (por venta válida), no por cliente**, y no se deduplican clientes. Hay 8 códigos distintos, pero solo 7 con compra real. |
| 4 | **Precio unitario, no total**: si se suma `precio` se obtiene un resultado equivocado. | Todos | Toda la lógica usa `valorVenta(venta)` = `cantidad × precio`. |
| 5 | **Unidades heterogéneas**: se mezclan bolsas de café de 250 g y 500 g con accesorios (prensa, molino). | Productos | "Unidades" significa suma de `cantidad` (ítems vendidos). No se convierte a gramos ni se separa por categoría. |
| 6 | **Limitación conocida**: la normalización no quita tildes, por lo que `"Medellin"` (sin tilde) sería otro grupo. | Ninguno en los datos actuales | No ocurre en esta muestra. Queda documentado y se resolvería con `normalize("NFD")` si aparece en datos futuros. |

### Verificación de integridad de datos

Se comparó `src/datos.js` con `DB-CAFE.txt` usando `assert.deepStrictEqual`: los 12 registros son idénticos, incluidos sus errores.

---

## MiniReto 2 · Indicadores con ciclos

### Plan en pseudocódigo (escrito antes de programar)

**`valorVenta(venta)`**
```
ENTRADA: una venta
RETORNAR venta.cantidad × venta.precio
```

**`totalVendido(ventas)`** · patrón acumulador
```
total ← 0                          // 0 es el neutro de la suma
PARA CADA venta EN ventas:         // recorro todas las ventas
    total ← total + valorVenta(venta)
RETORNAR total
```

**`unidadesVendidas(ventas)`** · patrón acumulador
```
unidades ← 0
PARA CADA venta EN ventas:
    unidades ← unidades + venta.cantidad
RETORNAR unidades
```

**`ventaMayor(ventas)`** · patrón máximo (devuelve el registro, no el valor)
```
mayor ← null                       // aún no hay candidata
PARA CADA venta EN ventas:
    SI venta NO es válida (cantidad = 0): SALTAR
    SI mayor = null  O  valorVenta(venta) > valorVenta(mayor):
        mayor ← venta
RETORNAR mayor
```
Empate: se conserva la primera encontrada, porque se compara con `>` estricto.

**`ticketPromedio(ventas)`** · acumulador + contador
```
total ← 0 ; validas ← 0
PARA CADA venta EN ventas:
    SI venta.cantidad > 0:         // condición: solo ventas válidas
        total ← total + valorVenta(venta)
        validas ← validas + 1
SI validas = 0: RETORNAR 0         // evita la división 0/0 = NaN
RETORNAR total / validas
```

**`ventasPorCiudad(ventas, ciudad)`** · acumulador con condición
```
objetivo ← normalizar(ciudad)      // trim + minúsculas
total ← 0
PARA CADA venta EN ventas:
    SI normalizar(venta.ciudad) = objetivo:
        total ← total + valorVenta(venta)
RETORNAR total
```

| Indicador | Qué recorro | Condición | Qué acumulo | Valor inicial |
|-----------|-------------|-----------|-------------|---------------|
| `totalVendido` | todas las ventas | ninguna | suma de `cantidad × precio` | `0` |
| `unidadesVendidas` | todas las ventas | ninguna | suma de `cantidad` | `0` |
| `ventaMayor` | todas las ventas | venta válida y valor mayor que el máximo actual | el registro mayor | `null` |
| `ticketPromedio` | todas las ventas | `cantidad > 0` | total y contador de válidas | `0` y `0` |
| `ventasPorCiudad` | todas las ventas | ciudad normalizada igual a la buscada | suma de `cantidad × precio` | `0` |

### Decisiones: qué devuelve cada función con el arreglo vacío

| Función | `[]` devuelve | Justificación |
|---------|---------------|---------------|
| `totalVendido` | `0` | Suma vacía: el valor inicial del acumulador. |
| `unidadesVendidas` | `0` | Igual que el total. |
| `ventaMayor` | `null` | No existe ningún registro que devolver. `null` indica "no hay" de forma explícita y quien la llame debe revisarlo. |
| `ticketPromedio` | `0` | Dividir por cero daría `NaN`; se prefiere un `0` seguro para mostrar en un reporte. |
| `ventasPorCiudad` | `0` | Ninguna venta en esa ciudad. |

Reglas adicionales: `ventaMayor` y `ticketPromedio` ignoran las ventas con `cantidad = 0` (caso borde 2 del MiniReto 1). Si un arreglo solo trae ventas no válidas, se comporta como si estuviera vacío.

### Pruebas (`node src/pruebas.js`)

Cada función se prueba con tres entradas: arreglo completo (12 ventas), arreglo de un solo elemento (`id 1`, 84.000) y arreglo vacío.

| Función | Completo | Un elemento (`id 1`) | Vacío |
|---------|----------|----------------------|-------|
| `totalVendido` | 985.000 | 84.000 | 0 |
| `unidadesVendidas` | 21 | 2 | 0 |
| `ventaMayor` | `id 10` (168.000) | `id 1` | `null` |
| `ticketPromedio` | 89.545,45 | 84.000 | 0 |
| `ventasPorCiudad("Medellín")` | 356.000 | 84.000 | 0 |

Casos extra: `ventaMayor([solo id 8])` → `null`; `ticketPromedio([solo id 8])` → `0`; `ventasPorCiudad(ventas, "  BOGOTÁ ")` → 276.000; `ventasPorCiudad(ventas, "Neiva")` → 0; una venta con ciudad `"medellín "` (minúscula y espacio final) se suma a Medellín (135.000). Resultado: **24/24 pruebas correctas**, sin `NaN` en ninguna.

Valores de las ciudades con la muestra completa (calculados a mano y confirmados): Medellín 356.000 · Bogotá 276.000 · Cali 185.000 · Pereira 168.000 (suma 985.000).

### Trazas manuales

**Traza 1 · `totalVendido(ventas)`** (patrón acumulador, `total` inicia en 0)

| Paso | `id` | `cantidad × precio` | `valorVenta` | `total` después |
|------|------|---------------------|--------------|-----------------|
| 1 | 1 | 2 × 42.000 | 84.000 | 84.000 |
| 2 | 2 | 1 × 26.000 | 26.000 | 110.000 |
| 3 | 3 | 1 × 95.000 | 95.000 | 205.000 |
| 4 | 4 | 1 × 42.000 | 42.000 | 247.000 |
| 5 | 5 | 3 × 45.000 | 135.000 | 382.000 |
| 6 | 6 | 2 × 26.000 | 52.000 | 434.000 |
| 7 | 7 | 1 × 120.000 | 120.000 | 554.000 |
| 8 | 8 | 0 × 42.000 | 0 | 554.000 |
| 9 | 9 | 2 × 45.000 | 90.000 | 644.000 |
| 10 | 10 | 4 × 42.000 | 168.000 | 812.000 |
| 11 | 11 | 1 × 95.000 | 95.000 | 907.000 |
| 12 | 12 | 3 × 26.000 | 78.000 | **985.000** |

Coincide con el programa: `totalVendido(ventas)` → 985000.

**Traza 2 · `ventaMayor(ventas)`** (patrón máximo, `mayor` inicia en `null`)

| `id` | Valor | ¿Válida? | Comparación | `mayor` después |
|------|-------|----------|-------------|-----------------|
| 1 | 84.000 | sí | `mayor = null` | `id 1` (84.000) |
| 2 | 26.000 | sí | 26.000 > 84.000 → no | `id 1` |
| 3 | 95.000 | sí | 95.000 > 84.000 → sí | `id 3` (95.000) |
| 4 | 42.000 | sí | no | `id 3` |
| 5 | 135.000 | sí | 135.000 > 95.000 → sí | `id 5` (135.000) |
| 6 | 52.000 | sí | no | `id 5` |
| 7 | 120.000 | sí | 120.000 > 135.000 → no | `id 5` |
| 8 | 0 | **no** (cantidad 0) | se salta | `id 5` |
| 9 | 90.000 | sí | no | `id 5` |
| 10 | 168.000 | sí | 168.000 > 135.000 → sí | `id 10` (168.000) |
| 11 | 95.000 | sí | no | `id 10` |
| 12 | 78.000 | sí | no | **`id 10`** |

Coincide con el programa: la venta mayor es `id 10` (C07, Pereira, 4 × 42.000 = 168.000).

**Traza 3 · `ticketPromedio(ventas)`**: 985.000 de total ÷ 11 ventas válidas (12 menos la `id 8`) = 89.545,45. Coincide con el programa.

### Observación sobre el enunciado

El enunciado describe la venta como `"medellín "` (con espacio final). En el archivo entregado (`DB-CAFE.txt`) la ciudad del `id 5` es `"medellín"` **sin** espacio. Se respetó el dato tal cual y se normaliza con `trim()` + `toLowerCase()`, por lo que ambas versiones funcionan (hay una prueba para cada una).

---

## MiniReto 3 · Métodos de arreglo, agrupaciones y rankings

### Las cinco preguntas de la sesión aplicadas a cada función

| Función | ¿Qué recorro? | ¿Qué filtro? | ¿Qué transformo? | ¿Qué acumulo? | ¿Cómo agrupo? |
|---------|---------------|--------------|------------------|---------------|---------------|
| `totalVendidoM` | todas las ventas | nada | cada venta → su valor (`map` con `valorVenta`) | suma de valores (`reduce`, inicio `0`) | no agrupa |
| `unidadesVendidasM` | todas las ventas | nada | cada venta → su `cantidad` (`map`) | suma de cantidades (`reduce`, inicio `0`) | no agrupa |
| `ventasPorCiudadM` | todas las ventas | las de la ciudad buscada, comparando con `trim()` + `toLowerCase()` (`filter`) | cada venta filtrada → su valor (`map`) | suma de valores (`reduce`, inicio `0`) | no agrupa (una sola ciudad) |
| `totalPorCiudad` | todas las ventas | nada (cantidad 0 aporta 0) | nombre de ciudad normalizado (`nombreCiudad`) y valor de la venta | suma del valor dentro de cada ciudad | **diccionario** `{ ciudad: total }`; la clave es la ciudad normalizada |
| `unidadesPorProducto` | todas las ventas | nada | nombre del producto sin espacios sobrantes | suma de `cantidad` por producto | **diccionario** `{ producto: unidades }` |
| `topProductosPorValor` | todas las ventas, luego las entradas del diccionario | con `slice(0, k)` me quedo solo con los k primeros | cada venta → su valor; cada entrada → `{ producto, valor }` | suma de valor por producto | **diccionario** `{ producto: valor }`, luego `Object.entries` y **ordenamiento** descendente por valor |

### Decisiones de diseño

- **Valor inicial en cada `reduce`** (`0` o `{}`): sin él, un arreglo vacío lanzaría error. Con él, `totalVendidoM([])` devuelve `0`, igual que el ciclo.
- **Normalización de ciudad:** `nombreCiudad` aplica `trim()` + `toLowerCase()` y pone la primera letra de cada palabra en mayúscula. Así `"medellín"` y `"Medellín"` caen en la misma clave `"Medellín"`, y los nombres de salida coinciden con los del enunciado.
- **Orden sin modificar el original:** `topProductosPorValor` nunca ordena `ventas`. `Object.entries` crea un arreglo nuevo y además se copia con el operador de propagación (`[...Object.entries(...)]`) antes de `sort`, porque `sort` modifica el arreglo sobre el que se llama.
- **`sort` con función de comparación:** `(a, b) => b[1] - a[1]` ordena de mayor a menor valor. Sin ella, `sort` compara como texto y "9" quedaría por encima de "10". Se agrega desempate alfabético para que el resultado siempre sea el mismo.
- **Entrada inválida de `k`:** si `k` no es un entero positivo (0, negativo, decimal, texto) devuelve `[]`. Sin esto, `slice(0, -1)` descartaría el último elemento sin avisar.
- **Productos con valor 0:** la venta `id 8` suma 0 al valor de Origen Huila 500 g, así que no altera el ranking.

### Verificación ciclo vs. método (`node src/verificar.js`)

`verificar.js` ejecuta cada par con los tres tipos de entrada (completo, un elemento, vacío) y con seis ciudades (Medellín, Bogotá, Cali, Pereira, `"  BOGOTÁ "` y Neiva, que no existe). Resultado: **todos los pares salen "OK"** (31/31 verificaciones).

| Par | Completo | Un elemento | Vacío |
|-----|----------|-------------|-------|
| `totalVendido` / `totalVendidoM` | 985.000 / 985.000 · OK | 84.000 / 84.000 · OK | 0 / 0 · OK |
| `unidadesVendidas` / `unidadesVendidasM` | 21 / 21 · OK | 2 / 2 · OK | 0 / 0 · OK |
| `ventasPorCiudad` / `ventasPorCiudadM` (6 ciudades) | OK | OK | OK |

### Resultados de las agrupaciones

`totalPorCiudad(ventas)` → exactamente 4 grupos, sin duplicados, y su suma es 985.000:

| Ciudad | Total |
|--------|-------|
| Medellín | 356.000 |
| Bogotá | 276.000 |
| Cali | 185.000 |
| Pereira | 168.000 |

`unidadesPorProducto(ventas)`:

| Producto | Unidades |
|----------|----------|
| Origen Huila 500 g | 7 |
| Origen Nariño 250 g | 6 |
| Origen Sierra 500 g | 5 |
| Prensa francesa | 2 |
| Molino manual | 1 |

`topProductosPorValor(ventas, 3)`:

| # | Producto | Valor generado |
|---|----------|----------------|
| 1 | Origen Huila 500 g | 294.000 |
| 2 | Origen Sierra 500 g | 225.000 |
| 3 | Prensa francesa | 190.000 |

Quedan fuera el Origen Nariño 250 g (156.000) y el Molino manual (120.000). Nota: la Prensa francesa vende solo 2 unidades, pero entra al top 3 por su precio alto. El ranking por unidades y el ranking por dinero son distintos.

Tras llamar a todas las funciones, `ventas` conserva el orden original (ids 1 a 12), comprobado en `verificar.js`.

---

## MiniReto 4 · Reporte y depuración

### Reporte (`node src/reporte.js`)

Muestra cuatro secciones más el resumen de dos días: (1) resumen general, (2) ventas por ciudad, (3) unidades por producto, (4) top 3 de productos por valor, y el resumen de un día con ventas (`2026-09-05`) y de un día sin ventas (`2026-09-07`).

- Los valores en pesos usan `toLocaleString("es-CO")` (ej. `$ 985.000`); el ticket promedio se redondea a pesos enteros (`$ 89.545`).
- Las secciones se alinean con `padEnd` / `padStart` y plantillas de texto.
- `ventasDelDia(ventas, fecha)` devuelve `[]` cuando no hay ventas, y `resumenGeneral` convierte ese arreglo vacío en ceros y `Sin ventas`.
- Se comprobó con `grep` sobre la salida: no aparece `NaN`, `undefined` ni `null`, y no hay ciudades duplicadas.

Resumen de lo que imprime el reporte con la muestra:

| Indicador | Valor |
|-----------|-------|
| Total vendido | $ 985.000 |
| Unidades vendidas | 21 |
| Ventas válidas | 11 |
| Ticket promedio por compra | $ 89.545 |
| Venta más grande | $ 168.000 (venta #10) |
| Día con ventas (2026-09-05) | $ 258.000 · 6 unidades · ticket $ 129.000 |
| Día sin ventas (2026-09-07) | $ 0 · 0 unidades · ticket $ 0 · "No hay ventas registradas para este día." |

### Depuración de los errores reportados por la gerente

Ambos se reprodujeron con una versión preliminar simulada dentro de `src/depurar.js`. Evidencia: `node src/depurar.js`.

#### Error 1 · «Bogotá aparecía dos veces»

| Campo | Detalle |
|-------|---------|
| **Síntoma** | En el reporte de ventas por ciudad, Bogotá salía en dos filas con totales parciales. |
| **Entrada que lo produce** | Una venta con la ciudad escrita `"Bogotá "` (con espacio final) junto a otras `"Bogotá"`. Con los datos reales de esta muestra el mismo defecto parte **Medellín** en `"Medellín"` y `"medellín"`. |
| **Hipótesis** | Las dos «Bogotá» no son el mismo texto para JavaScript y se usan como claves distintas del diccionario. |
| **Prueba realizada** | `console.log` de las claves → `['Medellín','Bogotá','Cali','medellín','Pereira','Bogotá ']`. Se imprimió el `length` de cada clave (6 contra 7) y se evaluó `"Bogotá" === "Bogotá "` → `false`. |
| **Causa** | La versión preliminar agrupa con `venta.ciudad` sin normalizarla: las mayúsculas y los espacios sobrantes crean grupos distintos. |
| **Corrección** | `totalPorCiudad` normaliza con `nombreCiudad` (`trim()` + `toLowerCase()` + primera letra en mayúscula) antes de usar la clave. |
| **Demostración de que ya no ocurre** | Con la misma entrada, la v0.1 devuelve exactamente `['Medellín','Bogotá','Cali','Pereira']` y Bogotá acumula 302.000 (276.000 + 26.000). Lo verifican `assert` en `depurar.js` y `verificar.js`. |

#### Error 2 · «El ticket promedio daba NaN cuando filtraba un día sin ventas»

| Campo | Detalle |
|-------|---------|
| **Síntoma** | Al filtrar un día sin ventas, el ticket promedio mostraba `NaN`. |
| **Entrada que lo produce** | `ventasDelDia(ventas, "2026-09-07")`, que devuelve `[]`, pasado a un ticket promedio. |
| **Hipótesis** | Con cero ventas la fórmula divide `0 / 0`, y en JavaScript eso da `NaN`. |
| **Prueba realizada** | `console.log` de la entrada (`[]`, length 0) y del resultado de la versión preliminar (`NaN`); `Number.isNaN(...)` → `true`. Se descartó la alternativa «cantidad 0»: con una sola venta de cantidad 0 la preliminar da `0` (0 ÷ 1), no `NaN`. |
| **Causa** | La versión preliminar divide el total entre `datos.length` sin comprobar que sea mayor que 0. |
| **Corrección** | `ticketPromedio` cuenta solo las ventas válidas y, si ese contador es 0, devuelve `0` antes de dividir. `resumenGeneral` y el reporte muestran `$ 0` y «Sin ventas». |
| **Demostración de que ya no ocurre** | `ticketPromedio(ventasDelDia(ventas, "2026-09-07"))` → `0`; `resumenGeneral` de ese día no contiene `NaN` (`assert` en `depurar.js`) y el reporte lo imprime sin errores. |

**Hallazgo adicional:** la versión preliminar divide entre **todos** los registros (12), incluida la venta con cantidad 0, y daría un ticket de 82.083,33. La v0.1 divide entre las ventas válidas (11) y da 89.545,45, que es lo que pide la definición de ticket promedio.

### Mapa final: cada función y las cinco preguntas sobre colecciones

| Función | ¿Qué recorro? | ¿Qué filtro? | ¿Qué transformo? | ¿Qué acumulo? | ¿Cómo agrupo? |
|---------|---------------|--------------|------------------|---------------|---------------|
| `valorVenta` | una venta | no aplica | `cantidad × precio` | no aplica | no aplica |
| `totalVendido` | todas las ventas (`for...of`) | nada | cada venta → su valor | suma de valores | no agrupa |
| `unidadesVendidas` | todas (`for...of`) | nada | no transforma | suma de `cantidad` | no agrupa |
| `ventaMayor` | todas (`for...of`) | solo válidas (`cantidad > 0`) | no transforma | el registro de mayor valor (máximo) | no agrupa |
| `ticketPromedio` | todas (`for...of`) | solo válidas | cada venta → su valor | total y contador de válidas | no agrupa |
| `ventasPorCiudad` | todas (`for...of`) | ciudad igual a la buscada (normalizada) | cada venta → su valor | suma de valores | no agrupa |
| `totalVendidoM` | todas | nada | `map` a valor | `reduce` suma | no agrupa |
| `unidadesVendidasM` | todas | nada | `map` a cantidad | `reduce` suma | no agrupa |
| `ventasPorCiudadM` | todas | `filter` por ciudad | `map` a valor | `reduce` suma | no agrupa |
| `totalPorCiudad` | todas | nada | ciudad normalizada + valor | suma por ciudad | diccionario por ciudad |
| `unidadesPorProducto` | todas | nada | nombre de producto sin espacios | suma de unidades por producto | diccionario por producto |
| `topProductosPorValor` | todas y luego las entradas del diccionario | `slice(0, k)` | `map` a `{ producto, valor }` | suma de valor por producto | diccionario por producto + orden descendente |
| `ventasDelDia` | todas | `filter` por fecha | no transforma | no acumula | no agrupa (devuelve el subconjunto) |
| `resumenGeneral` | un conjunto de ventas (todas o las de un día) | `filter(esVentaValida)` para contar | combina otros indicadores | total, unidades, contador de válidas, ticket y mayor | no agrupa |

### Revisión final de criterios del Día 1

| Criterio | Estado |
|----------|--------|
| `node src/explorar.js` muestra cantidad, primero, último, posición 4 y tabla | cumple |
| 12 registros idénticos a la muestra (incluidos sus errores) | cumple (`assert.deepStrictEqual` contra `DB-CAFE.txt`) |
| `totalVendido` = 985.000; `ventasPorCiudad(ventas, "Medellín")` incluye la venta de `"medellín"` | cumple |
| Ninguna función falla ni devuelve `NaN` con el arreglo vacío | cumple (`node src/pruebas.js`, 24/24) |
| Sin `map`, `filter` ni `reduce` en las funciones del MiniReto 2 | cumple (solo `for...of`) |
| `verificar.js` muestra OK en todos los pares | cumple (31/31) |
| `totalPorCiudad` con exactamente 4 ciudades, sin duplicados | cumple |
| `topProductosPorValor(ventas, 3)` ordenado de mayor a menor; `ventas` conserva el orden | cumple |
| `node src/reporte.js` sin errores, `NaN` ni `undefined` | cumple |
| Día sin ventas con ceros y mensaje claro | cumple |
| Bitácora con diccionario de datos, casos borde, pseudocódigo, trazas, errores y mapa de preguntas | cumple |
| Un commit por MiniReto | cumple (ver `git log`) |
