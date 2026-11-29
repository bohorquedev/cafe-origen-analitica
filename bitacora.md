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

---
---

# Día 2 · Semana 1 · Eficiencia del motor (v0.2)

> Nota: el documento del Día 2 escribe `generarVentasNo` y `ONo`: son `generarVentas(n)` y `O(n)` (el paréntesis se perdió en el texto). La función se llama `generarVentas`.

## MiniReto 5 · Generador de datos y contador de operaciones

### Qué se cuenta (definición de «operación»)

Se suma **1** cada vez que se visita un elemento y **1** cada vez que se hace una comparación o consulta:

| Función instrumentada | Operaciones que cuenta por cada venta |
|-----------------------|---------------------------------------|
| `totalVendidoInstrumentada` | 1 visita |
| `ventaMayorInstrumentada` | 1 visita + 1 comparación de validez (`cantidad > 0`) + 1 comparación contra el máximo actual |
| `totalPorCiudadInstrumentada` | 1 visita + 1 consulta al diccionario (¿ya existe esa ciudad?) |
| `primeraVentaInstrumentada` | 1 acceso por índice (una sola vez, sin importar n) |

### Predicción (escrita ANTES de ejecutar `medir.js`)

Si `n` se multiplica por 10, predigo que:

| Función | Predicción: operaciones | Razonamiento |
|---------|-------------------------|--------------|
| `totalVendido` | se multiplican por **10** (≈ `n`) | Un solo ciclo que visita cada venta una vez. |
| `ventaMayor` | se multiplican por **10** (≈ `3n`) | Un solo ciclo; el 3 es una constante por venta. |
| `totalPorCiudad` | se multiplican por **10** (≈ `2n`) | Un solo ciclo; 2 operaciones por venta. |
| `primeraVenta` | se multiplican por **1** (no crecen) | Solo accede a la posición 0. |

Valores esperados en la tabla:

| n | totalVendido | ventaMayor | totalPorCiudad | primeraVenta |
|---|--------------|------------|----------------|--------------|
| 100 | 100 | 300 | 200 | 1 |
| 1.000 | 1.000 | 3.000 | 2.000 | 1 |
| 10.000 | 10.000 | 30.000 | 20.000 | 1 |
| 100.000 | 100.000 | 300.000 | 200.000 | 1 |

### Resultados (`node src/medir.js`)

El generador se validó con `assert` para n = 0, 1, 2, 3, 12, 100, 1.000 y 10.000: devuelve exactamente `n` ventas, con las siete propiedades del Día 1 en el mismo orden, `id` consecutivo, cantidad entera entre 1 y 5, ciudad y precio de las listas fijas, y nunca más de `n/3` clientes distintos (por ejemplo, con n = 10.000 salieron 3.171 de un máximo de 3.333). Además, cada versión instrumentada devuelve el mismo resultado que la original.

| n | totalVendido | ventaMayor | totalPorCiudad | primeraVenta |
|---|--------------|------------|----------------|--------------|
| 100 | 100 | 300 | 200 | 1 |
| 1.000 | 1.000 | 3.000 | 2.000 | 1 |
| 10.000 | 10.000 | 30.000 | 20.000 | 1 |
| 100.000 | 100.000 | 300.000 | 200.000 | 1 |

Cuando n se multiplica por 10 (de 100 a 1.000, de 1.000 a 10.000 y de 10.000 a 100.000), las operaciones de las tres funciones recorridas se multiplican exactamente por **10** y las de `primeraVenta` por **1**. Las operaciones por elemento se mantienen constantes: 1, 3 y 2.

### Predicción frente a resultado

| Función | Predicción | Resultado | ¿Acerté? |
|---------|------------|-----------|----------|
| `totalVendido` | ×10, ≈ `n` | ×10, exactamente `n` | Sí |
| `ventaMayor` | ×10, ≈ `3n` | ×10, exactamente `3n` | Sí |
| `totalPorCiudad` | ×10, ≈ `2n` | ×10, exactamente `2n` | Sí |
| `primeraVenta` | ×1 | ×1 (siempre 1 operación) | Sí |

Que el resultado sea exacto (y no «aproximado») se explica porque los datos del generador son todos válidos (cantidad ≥ 1) y el trabajo por venta no depende de qué venta sea. Con ventas de cantidad 0, `ventaMayor` haría 2 operaciones en vez de 3 por esa venta, pero seguiría creciendo en proporción a `n`.

### Clasificación Big O

| Función | Clase | Justificación con el código | Justificación con los números |
|---------|-------|-----------------------------|-------------------------------|
| `primeraVenta` | **O(1)** | Un solo acceso `ventas[0]`; no hay ciclo, así que el trabajo no depende de `n`. | 1 operación con n = 100 y con n = 100.000. |
| `totalVendido` | **O(n)** | Un `for...of` que visita cada venta una vez, con trabajo constante por venta. | n operaciones; ×10 al multiplicar n por 10. |
| `ventaMayor` | **O(n)** | Un solo ciclo; dentro hay 3 operaciones constantes por venta (`3n`). La constante 3 se elimina al simplificar. | 3n operaciones; ×10 al multiplicar n por 10. |
| `totalPorCiudad` | **O(n)** | Un solo ciclo; el acceso a un diccionario por clave cuenta como trabajo constante (`2n`). | 2n operaciones; ×10 al multiplicar n por 10. |

Ninguna función de este MiniReto es O(n²): no hay ciclos anidados que recorran el arreglo dentro de otro ciclo sobre el mismo arreglo. Esa clase aparece en el MiniReto 6.

---

## MiniReto 6 · Diagnóstico de `clientesRecurrentes`

La función del compañero está en `src/analitica.js`. El texto del documento trae etiquetas HTML pegadas dentro del código; se reescribió limpia, con la misma lógica y el mismo orden de operaciones.

### Predicción (escrita ANTES de medir los tiempos)

- Hay dos ciclos anidados: el interno recorre las ventas posteriores a la `i`. Para una `i` hace `n − 1 − i` comparaciones, así que en total hace `(n−1) + (n−2) + … + 1 = n(n−1)/2` comparaciones. Eso es proporcional a `n²`.
- Si `n` se **duplica**, el trabajo se multiplica por `(2n)² / n² = 4`. Predigo que **el tiempo se multiplica por ≈ 4** cada vez que `n` se duplica (con algo de ruido por el entorno).
- Con 5 ventas predigo **10 comparaciones** (5·4/2).
- Predicción del resultado con el Día 1: `["C01", "C02", "C03"]`.

### Traza con 5 ventas (los clientes de las 5 primeras ventas del Día 1: C01, C02, C03, C01, C04)

| Paso | `i` | `j` | `ventas[i].cliente` | `ventas[j].cliente` | ¿Iguales? | Acción | Comparaciones acumuladas |
|------|-----|-----|---------------------|---------------------|-----------|--------|--------------------------|
| 1 | 0 | 1 | C01 | C02 | no | — | 1 |
| 2 | 0 | 2 | C01 | C03 | no | — | 2 |
| 3 | 0 | 3 | C01 | C01 | **sí** | `includes([])` es falso → se agrega **C01** | 3 |
| 4 | 0 | 4 | C01 | C04 | no | — | 4 |
| 5 | 1 | 2 | C02 | C03 | no | — | 5 |
| 6 | 1 | 3 | C02 | C01 | no | — | 6 |
| 7 | 1 | 4 | C02 | C04 | no | — | 7 |
| 8 | 2 | 3 | C03 | C01 | no | — | 8 |
| 9 | 2 | 4 | C03 | C04 | no | — | 9 |
| 10 | 3 | 4 | C01 | C04 | no | — | 10 |

Total: **10 comparaciones** con 5 ventas y una sola consulta a `includes`. Resultado: `["C01"]`. El programa lo confirma (`clientesRecurrentesInstrumentada`): 10 comparaciones con n = 5 y 66 con n = 12 (que es `12·11/2`).

**Generalización:** para una `i` dada, el ciclo interno hace `n − 1 − i` comparaciones. En total: `(n−1) + (n−2) + … + 2 + 1 = n(n−1)/2 = (n² − n)/2`. Al simplificar (se elimina la constante 1/2 y el término menor `n`), queda **O(n²)**.

| n | Comparaciones `n(n−1)/2` |
|---|--------------------------|
| 5 | 10 |
| 12 | 66 |
| 1.000 | 499.500 |
| 100.000 | 4.999.950.000 |
| 1.000.000 | 499.999.500.000 |

### Tiempos con `console.time` (`node src/medirRecurrentes.js`)

Datos del generador, mediana de 3 corridas por tamaño, tras un calentamiento. Entorno: Node v22.23.5 en un contenedor Linux de 1 CPU. **Los milisegundos dependen del equipo; lo que debe repetirse en cualquier computador es la proporción entre filas.**

| n | Comparaciones | Tiempo (ms) | Respecto a la fila anterior | ns por comparación |
|---|---------------|-------------|-----------------------------|--------------------|
| 1.000 | 499.500 | 3,41 | — | 6,82 |
| 2.000 | 1.999.000 | 13,14 | ×3,86 | 6,57 |
| 4.000 | 7.998.000 | 50,22 | ×3,82 | 6,28 |
| 8.000 | 31.996.000 | 190,61 | ×3,80 | 5,96 |
| 16.000 | 127.992.000 | 864,90 | ×4,54 | 6,76 |

### Análisis: ¿qué pasa cuando `n` se duplica?

El tiempo se multiplica por **≈ 4** (×3,86; ×3,82; ×3,80; ×4,54), tal como predije. Es la firma de O(n²): si `t = c·n²`, entonces `t(2n) = c·(2n)² = 4·c·n²`. Los **ns por comparación** se mantienen casi constantes (entre 6 y 7 ns): lo que crece es la *cantidad* de comparaciones, no el costo de cada una. El ×4,54 del último salto es ruido del entorno (recolección de basura y memoria) y no cambia la tendencia. Comparación: `totalVendido` con 16.000 ventas hace 16.000 operaciones; `clientesRecurrentes` hace 127.992.000, unas 8.000 veces más.

### Estimaciones y ejecución de n = 100.000

| Método | n = 100.000 | n = 1.000.000 |
|--------|-------------|---------------|
| Estimación a partir de n = 16.000 (864,9 ms × (N/16.000)²) | 33,8 s | 56,3 min |
| **Medición real** | **59,0 s** | no se ejecuta |
| Reestimación desde la medición real de 100.000 (× 100) | — | **98,3 min (≈ 1,6 horas)** |

- La estimación de 100.000 (33,8 s) era menor a dos minutos, así que se ejecutó, como indica el documento.
- **La estimación quedó corta (74,5 % por debajo de lo real).** La forma cuadrática se cumple, pero el costo *por comparación* subió de ≈ 6,8 ns a ≈ 11,8 ns (59,0 s ÷ 4.999.950.000). Mi hipótesis, que no se probó aquí, es que con 100.000 objetos en memoria el procesador ya no los mantiene en su memoria rápida (caché) y cada acceso a `ventas[j]` tarda más.
- **Decisión:** para 1.000.000 uso la reestimación hecha a partir de la medición real más grande (**≈ 98 minutos**). Como con un millón de ventas habría aún más datos fuera de la caché, el valor real podría ser mayor: debe leerse como un mínimo razonable, no como un valor exacto.
- Lección: extrapolar con un modelo teórico desde tamaños pequeños tiende a subestimar; conviene medir lo más cerca posible del tamaño objetivo.

### Costo oculto: `recurrentes.includes` también recorre un arreglo

`includes` revisa los elementos de `recurrentes` uno por uno hasta encontrar el cliente. Lo importante es **cuándo se llama**: la condición `ventas[i].cliente === ventas[j].cliente && !recurrentes.includes(...)` evalúa `includes` en **cada par de ventas del mismo cliente**, no solo la primera vez que aparece. Si `k` es el tamaño de `recurrentes` y `m` el número de pares iguales, el costo extra es del orden de `m × k`.

Peor caso construido a propósito: `n/4` clientes con 2 compras seguidas al inicio (así `recurrentes` crece hasta `k = n/4`) y un cliente que ocupa la mitad de las ventas, al final. Sus `≈ n²/8` pares llaman a `includes`, y cada llamada revisa unos `n/4` elementos: **≈ n³/32 elementos revisados**.

| n | Elementos revisados por `includes` (peor caso, conteo exacto) | Respecto a la fila anterior | `n³/32` | Con datos al azar |
|---|----------------------------------------------------------------|-----------------------------|---------|-------------------|
| 250 | 498.015 | — | 488.281 | 12.220 |
| 500 | 3.929.499 | ×7,89 | 3.906.250 | 39.787 |
| 1.000 | 31.343.374 | ×7,98 | 31.250.000 | 161.659 |
| 2.000 | 250.374.249 | ×7,99 | 250.000.000 | 676.968 |

Al duplicar `n`, el trabajo de `includes` se multiplica por **8** (n³), y coincide con `n³/32`. El tiempo del peor caso lo confirma: 6,0 ms (n = 500), 27,5 ms (1.000), 211,5 ms (2.000) y **2.407 ms** (4.000), mientras que con datos al azar y n = 4.000 tarda 47,2 ms. Por eso:

- **Con datos típicos** (clientes que compran unas 3 veces), `includes` suma poco: en la tabla, 676.968 elementos revisados con n = 2.000 frente a 1.999.000 comparaciones del ciclo.
- **En el peor caso** la función deja de ser O(n²) y se acerca a **O(n³)** en tiempo. Como además `recurrentes` puede llegar a `n/2` elementos, su memoria es O(n).
- Conclusión técnica: la clasificación segura es **O(n²) en el caso típico y O(n³) en el peor caso**.

### Conclusión para la gerente (sin tecnicismos)

El reporte de clientes recurrentes se vuelve lento porque, para saber si un cliente compró más de una vez, el programa toma cada venta y la compara una por una con todas las que vienen después. Con mil ventas son medio millón de comparaciones; con cien mil, cinco mil millones. Cada vez que las ventas se duplican, el trabajo se cuadruplica, no se duplica.

Lo medimos: con 16.000 ventas el reporte tarda menos de un segundo; con 100.000 ventas tardó **un minuto**; y con un millón de ventas tardaría **más de una hora y media**. Por eso con el historial anual «se quedó pensando varios minutos». El computador no es lento: le estamos pidiendo repetir la misma búsqueda miles de millones de veces. Se puede corregir llevando la cuenta de las compras de cada cliente en una sola pasada por las ventas, y esa será la primera mejora que recomendamos antes de abrir las ventas al marketplace.

---

## MiniReto 7 · Complejidad espacial: cadena de métodos frente a un solo recorrido

### Las dos versiones (en `src/analitica.js`)

- `totalCiudadCadena(ventas, ciudad)`: `map` (normaliza la ciudad, copiando cada venta en un objeto nuevo) → `filter` (se queda con la ciudad) → `map` (calcula el valor) → `reduce` (suma).
- `totalCiudadUnaPasada(ventas, ciudad)`: un `for...of` con un `if` y un acumulador.

### Mismo resultado con 10.000 ventas (`node src/comparar.js`)

Con `generarVentas(10000)` y siete ciudades (Medellín, Bogotá, Cali, Pereira, `"  BOGOTÁ "`, `"medellín"` y Neiva, que no existe), ambas devuelven **exactamente el mismo valor** (por ejemplo, Medellín: 503.833.000) y 0 con el arreglo vacío. Comprobado con `assert.strictEqual`.

### Recorridos y arreglos nuevos (conteo real, n = 10.000, ciudad Medellín con m = 2.549 ventas)

| Versión | Recorridos | Elementos visitados | Arreglos nuevos | Elementos guardados en arreglos | Objetos copia creados |
|---------|-----------|---------------------|-----------------|----------------------------------|-----------------------|
| `totalCiudadCadena` | **4** | 25.098 (10.000 + 10.000 + 2.549 + 2.549 ≈ 2,5·n) | **3** (tamaños n, m y m) | 15.098 | 10.000 |
| `totalCiudadUnaPasada` | **1** | 10.000 (n) | **0** | 0 | 0 |

`reduce` no crea ningún arreglo: devuelve un número. De los 4 recorridos de la cadena, 2 son sobre las `n` ventas y 2 sobre las `m` de la ciudad (con `m ≤ n`). Si todas las ventas fueran de esa ciudad (`m = n`), la cadena visitaría `4n` elementos: ese es el «cuatro veces» del enunciado.

| Versión | Tiempo | Espacio |
|---------|--------|---------|
| `totalCiudadCadena` | **O(n)** | **O(n)**: arreglos de tamaño n, m y m, más n objetos copia |
| `totalCiudadUnaPasada` | **O(n)** | **O(1)**: solo `total` y `objetivo` |

### Por qué ambas son O(n) en tiempo aunque una recorra 4 veces

El trabajo de la cadena es `2n + 2m` visitas y, como `m ≤ n`, es como máximo `4n`. Big O describe **cómo crece** el trabajo cuando crece `n`, no cuánto vale exactamente. Las reglas de simplificación dicen que se **eliminan las constantes multiplicativas** y los términos de menor orden: `O(4n) = O(n)`. La razón es práctica: si `n` se multiplica por 10, tanto `n` como `4n` se multiplican por 10, así que las dos crecen al mismo ritmo (lineal). Los números lo confirman: la cadena visita 2,5·n elementos con n = 10.000 y la relación con `n` no depende del tamaño.

**Pero la constante sí importa en la práctica**, y aquí se nota (tiempo mediana):

| n | Cadena | Una pasada | Cadena ÷ una pasada |
|---|--------|------------|---------------------|
| 10.000 | 0,572 ms | 0,208 ms | ×2,8 |
| 1.000.000 | 283,6 ms | 31,0 ms | ×9,1 |

Al multiplicar `n` por 100, el tiempo de la una pasada se multiplicó por **×149** y el de la cadena por **×496**. Ninguno es exactamente ×100: con 10.000 ventas las mediciones son de fracciones de milisegundo y, con 1.000.000, entran en juego la memoria y el procesador (caché), así que **dos puntos no bastan para confirmar la linealidad por tiempo**. Lo que sí confirma que ambas son O(n) es el **conteo de operaciones**: la una pasada visita `n` elementos y la cadena `2n + 2m`, ambos proporcionales a `n`.

Lo que sí se ve con claridad es que la cadena es entre 3 y 9 veces más lenta, y que la diferencia **aumenta** con n (de ×2,8 a ×9,1). Eso apunta a que el costo extra no viene de los recorridos (la relación de visitas es 2,5 y no cambia con n), sino de crear y descartar millones de objetos y arreglos (memoria y recolección de basura). Esta causa es una hipótesis razonable; no se midió por separado la recolección de basura.

### Memoria con 1.000.000 de ventas (cada versión en su propio proceso, memoria máxima del proceso)

| Proceso | Memoria máxima | Extra frente a solo generar los datos |
|---------|----------------|----------------------------------------|
| Solo generar los datos (base) | 232 MB | 0 |
| Datos + `totalCiudadCadena` | 347 MB | **115 MB** |
| Datos + `totalCiudadUnaPasada` | 235 MB | **3 MB** |

Esto es lo que importa para el servidor del marketplace con memoria limitada: por cada reporte por ciudad, la cadena pide ≈ 115 MB adicionales con un millón de ventas (y se repetiría en cada reporte simultáneo); la versión de una pasada no pide casi nada.

### Complejidad espacial de todas las funciones del motor

«Memoria adicional» es la que la función reserva además de los datos de entrada. `n` = ventas, `c` = ciudades distintas, `p` = productos distintos, `k` = clientes recurrentes, `d` = ventas de un día.

| Función | Memoria adicional | Por qué (según el código) |
|---------|-------------------|---------------------------|
| `normalizarTexto`, `esVentaValida`, `valorVenta`, `nombreCiudad` | **O(1)** | Trabajan con una sola venta o un texto corto; no dependen de `n`. |
| `primeraVenta` | **O(1)** | Devuelve una referencia a un elemento que ya existe. |
| `totalVendido`, `unidadesVendidas`, `ticketPromedio`, `ventasPorCiudad` | **O(1)** | Solo variables numéricas (`total`, `validas`, `objetivo`). |
| `ventaMayor` | **O(1)** | Guarda una *referencia* a la mejor venta, no una copia. |
| `totalVendidoM`, `unidadesVendidasM` | **O(n)** | El `map` crea un arreglo de `n` números antes de sumar. |
| `ventasPorCiudadM` | **O(n)** | `filter` crea un arreglo de `m` ventas y `map` otro de `m` (`m ≤ n`). |
| `totalPorCiudad` | **O(c)** | El diccionario tiene una entrada **por ciudad distinta**, no por venta: no crece con `n`. Con 4 ciudades es, en la práctica, constante; solo sería O(n) si cada venta fuera de una ciudad distinta. |
| `unidadesPorProducto` | **O(p)** | Un diccionario con una entrada por producto distinto. |
| `topProductosPorValor` | **O(p)** | Diccionario de `p` entradas + arreglo de entradas + su copia (`[...]`) + el resultado de `k`: del orden de `3p + 2k`, que sigue siendo proporcional a los productos y **no** a las ventas. No ordena `ventas`, ordena una copia de las `p` entradas. Su tiempo es O(n + p log p). |
| `ventasDelDia` | **O(d)** | `filter` crea un arreglo con las ventas del día; en el peor caso `d = n`, o sea O(n). |
| `resumenGeneral` | **O(n)** | `ventas.filter(esVentaValida)` crea un arreglo solo para contar su `length` (un contador usaría O(1)). |
| `clientesRecurrentes` | **O(k) ≤ O(n)** | El arreglo `recurrentes` guarda cada cliente repetido una vez; como cada uno aparece al menos 2 veces, `k ≤ n/2`. |
| `totalCiudadCadena` | **O(n)** | Tres arreglos intermedios y `n` objetos copia. |
| `totalCiudadUnaPasada` | **O(1)** | Un acumulador; ningún arreglo. |
| `generarVentas` | **O(n)** | Construye y devuelve las `n` ventas (es su resultado, no un desperdicio). |

Las versiones instrumentadas tienen la misma complejidad que su original; el objeto `contador` agrega O(1).

**Las dos con las que había que tener cuidado:** `totalPorCiudad` no usa memoria proporcional a `n` sino al número de ciudades; y `topProductosPorValor` usa memoria proporcional a los *productos*, no a las ventas, aunque ordene. Ninguna de las dos es O(1) de forma estricta, pero ninguna crece con el volumen de ventas mientras el catálogo y las ciudades sean acotados. Las que sí crecen con las ventas por usar métodos encadenados son `totalVendidoM`, `unidadesVendidasM`, `ventasPorCiudadM`, `totalCiudadCadena`, `ventasDelDia` y `resumenGeneral`.

### Decisión: qué versión de `totalCiudad` queda en el motor

**Queda `totalCiudadUnaPasada`**, exportada también con el nombre `totalCiudad`. `totalCiudadCadena` se conserva solo como referencia y para comprobar equivalencia en `comparar.js`.

| Criterio | Cadena | Una pasada |
|----------|--------|------------|
| **Legibilidad** | Muy buena: cada paso tiene nombre (normalizar, filtrar, calcular, sumar) y se lee como una frase. | Buena: 6 líneas, con un ciclo y un `if` que cualquier desarrollador entiende. La diferencia de claridad es pequeña. |
| **Tiempo** | O(n), pero 3 a 9 veces más lenta (283,6 ms frente a 31,0 ms con 1.000.000). | O(n) y la más rápida. |
| **Memoria** | O(n): +115 MB con 1.000.000 de ventas. | O(1): +3 MB. |

La ventaja de legibilidad de la cadena es real pero pequeña, mientras que el costo de recursos es grande justo en el escenario que preocupa (servidor del marketplace con memoria limitada y cientos de miles de ventas). Por eso gana el recorrido único. La cadena seguiría siendo una buena elección con volúmenes pequeños o fuera de las rutas críticas.

Observación: `totalCiudadUnaPasada` hace lo mismo que `ventasPorCiudad` del Día 1 (el mismo ciclo). Se mantienen ambas porque el MiniReto pide la función con ese nombre; en una versión futura conviene dejar solo una.

---

## MiniReto 8 · Informe de rendimiento (`RENDIMIENTO.md`)

### Qué se hizo

- Se creó `RENDIMIENTO.md` en la raíz con: resumen, entorno de medición, **tabla de complejidad de todas las funciones** (las del Día 1, `clientesRecurrentes`, las dos versiones de `totalCiudad` y las de apoyo), evidencia de crecimiento, **Proyección**, **Riesgos**, **Plan de optimización** y limitaciones.
- Para completar la columna «medido con 10.000 ventas» de **todas** las funciones se creó `src/tiempos.js`. Además, ese script ejecuta las funciones lineales con **1.000.000 de ventas reales** para comprobar la proyección (× 100) en lugar de darla por buena.
- Cada complejidad se justifica con lo que hace el código (ciclos, arreglos que se crean, estructuras que crecen), no solo con el número medido.

### Decisiones

| Decisión | Razón |
|----------|-------|
| Proyectar `clientesRecurrentes` a 1.000.000 con la **medición real de 100.000** (≈ 98 min) y no con la de 16.000 (≈ 56 min) | La estimación hecha desde 16.000 quedó 74,5 % por debajo de lo real en 100.000. Se usa la medición más cercana al tamaño objetivo y se avisa que es un mínimo razonable. |
| Validar las proyecciones lineales ejecutando 1.000.000 de ventas | Es barato (milisegundos) y evita presentar una proyección sin comprobar. 10 de 15 quedaron entre ×0,8 y ×1,8 de lo proyectado, 4 salieron más rápidas (×0,35 a ×0,68) y `totalCiudadCadena` salió ×6,33 peor. |
| Criterio de riesgo: 1) cómo crece el tiempo, 2) si la memoria crece con `n`, 3) tiempo medido con 1.000.000 | El servidor del marketplace tiene memoria limitada, así que la memoria O(n) pesa más que O(c), O(p) u O(1). |
| No implementar la mejora de `clientesRecurrentes` | El documento pide describir la idea y no implementarla todavía. |
| Mantener `generarVentas` fuera del ranking de riesgos | Es una herramienta de pruebas, no un reporte. |

### Hallazgos de la medición que no estaban en mis predicciones

1. **`totalPorCiudad` es la función lineal más lenta** (2,287 ms con 10.000 frente a 0,1 a 0,5 ms de las demás): llama a `nombreCiudad` una vez por venta y esa función cuesta ≈ 140 ns por llamada (`split`, `map`, `join`). Es una constante, no un problema de Big O, pero con 1.000.000 de ventas pesa 231 ms.
2. **Misma clase O(n), distinto costo real**: `totalCiudadCadena` y `totalCiudadUnaPasada` son O(n), pero con 1.000.000 de ventas la cadena es ×12 más lenta (427,3 ms frente a 35,3 ms en esta ejecución del informe). Big O dice cómo crece el trabajo, no cuánto cuesta cada paso.
3. **`recurrentes.includes` es más grave de lo que parece**: en el peor caso lleva la función a O(n³), no a O(n²).

### Resumen de predicciones frente a resultados del Día 2

| Predicción | Resultado |
|------------|-----------|
| Funciones lineales: ×10 operaciones al multiplicar `n` por 10 | Exacto (×10 en las tres), `primeraVenta` ×1. |
| `clientesRecurrentes`: tiempo ×4 al duplicar `n` | ×3,80 a ×4,54. Confirmada. |
| 10 comparaciones con 5 ventas | 10 exactas (y 66 con 12 ventas). |
| Estimación de 100.000 ventas: 33,8 s | **Real: 59,0 s.** Falló por 74,5 %: el costo por comparación no se mantuvo constante. |
| La cadena de métodos es «solo un poco más lenta» | De ×2,8 (n = 10.000) a ×9,1 (n = 1.000.000) más lenta y +115 MB de memoria. |

### Revisión de un compañero (pendiente)

> Este apartado se completa **después** de que un compañero lea `RENDIMIENTO.md`. No se rellena con observaciones inventadas.

Pasos: (1) pasarle el repositorio o el archivo `RENDIMIENTO.md`; (2) pedirle que lo lea sin ayuda y anote lo que no entienda o discuta; (3) copiar aquí al menos una observación y responderla.

| Observación del compañero | Mi respuesta (acepto / no acepto, por qué, qué cambié) |
|---------------------------|--------------------------------------------------------|
| *(pendiente)* | *(pendiente)* |

### Verificación contra los criterios del MiniReto 8

| Criterio | Estado |
|----------|--------|
| `RENDIMIENTO.md` con la tabla completa de todas las funciones | cumple (22 filas: Día 1, apoyo, `clientesRecurrentes`, las dos `totalCiudad` y `generarVentas`; las instrumentadas se indican aparte porque tienen la misma complejidad que su original) |
| Cada complejidad justificada con el código | cumple (columna «Justificación») |
| Proyección para 1.000.000 calculada a partir de mediciones | cumple (secciones «Proyección» y validación con 1.000.000 reales para las lineales) |
| Clientes recurrentes como mayor riesgo y plan que identifica el trabajo repetido | cumple (puesto 1 en «Riesgos»; plan con las dos repeticiones y el diccionario de clientes) |
| Revisión de un compañero respondida en la bitácora | **pendiente de completar por ti** |
| Un commit por MiniReto del día | cumple (ver `git log`) |
