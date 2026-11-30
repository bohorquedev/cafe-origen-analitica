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

---
---

# Día 3 · Semana 1 · Optimización y lanzamiento (v1.0)

## MiniReto 9 · Clientes recurrentes en tiempo lineal

**Método de resolución aplicado (las seis fases):**

### 1. Entender

| Elemento | Descripción |
|----------|-------------|
| **Entrada** | Arreglo `ventas`; cada elemento tiene `cliente` (texto, por ejemplo `"C01"`). Puede tener desde 0 hasta cientos de miles de elementos. |
| **Salida** | Arreglo con los códigos de los clientes que aparecen **2 o más veces**, cada uno **una sola vez**. |
| **Restricciones** | El marketplace exige responder en **menos de 1 segundo con 100.000 ventas**. El resultado debe ser el mismo conjunto de clientes que el de la función original. No se pueden modificar las ventas. |
| **Pregunta clave** | ¿Para saber si un cliente ya compró antes, hace falta volver a recorrer las ventas? |

### 2. Ejemplos con casos borde

| Entrada (clientes de las ventas) | Salida esperada | Qué prueba |
|----------------------------------|-----------------|------------|
| `[]` | `[]` | Arreglo vacío. |
| `[A]` | `[]` | Una sola venta. |
| `[A, B, C]` | `[]` | Todos distintos. |
| `[A, A, A, A]` | `[A]` | Todos iguales: el cliente no debe repetirse en la salida. |
| `[A, B, A, C, A]` | `[A]` | Un cliente con 3 compras aparece una vez. |
| `[A, B, A, B, C]` | `[A, B]` | Dos recurrentes intercalados. |
| Día 1 (12 ventas) | `C01, C02, C03` | Datos reales (C01 tiene 3 compras; C02 y C03, 2). |

Decisiones sobre casos borde:
- **Se cuenta cada registro como una aparición**, igual que la función original (así las tres versiones son equivalentes). Por tanto, una venta con `cantidad = 0` también cuenta como aparición del cliente. Con los datos del Día 1 no cambia nada (C06 aparece solo una vez); queda anotado como regla de negocio por confirmar con la gerente.
- **El código del cliente no se normaliza** (`"C01"` ≠ `"c01 "`), igual que en la original. En los datos no existe ese problema.

### 3. Fuerza bruta y su complejidad

`clientesRecurrentes` (original): para cada venta `i`, recorre las siguientes `j` buscando el mismo cliente, y usa `includes` sobre la lista de recurrentes.
- Tiempo: **O(n²)** en el caso típico (`n(n−1)/2` comparaciones) y **O(n³)** en el peor caso (Día 2).
- Medido: 59,0 s con 100.000 ventas. **No cumple** el requisito del marketplace.

### 4. Idea de optimización

El trabajo que se repite (identificado en `RENDIMIENTO.md`): para cada venta se vuelve a buscar en todas las demás si el cliente ya compró. Esa información se puede **recordar mientras se recorre una sola vez**:

- **Con `Set`:** `vistos` guarda los clientes ya encontrados. Si el cliente de la venta actual ya está en `vistos`, es una compra repetida y se agrega a `recurrentes` (otro `Set`, que no admite duplicados). Si no estaba, se agrega a `vistos`.
- **Con `Map`:** un diccionario `{ cliente → número de compras }` (conteo de frecuencias). Al final, los recurrentes son las claves con valor mayor que 1.

Se cambia la búsqueda lineal por una **búsqueda por clave en tiempo constante (promedio)**: `has`, `add`, `get` y `set` no dependen de cuántos clientes haya guardados.

### 5. Implementación (`src/analitica.js`)

- `clientesRecurrentesSet(ventas)`: dos `Set`, un recorrido.
- `comprasPorCliente(ventas)`: `Map` de frecuencias, un recorrido.
- `recurrentesDesdeCompras(compras)` y `clientesRecurrentesMap(ventas)`: obtienen los recurrentes a partir del `Map`.

Orden de salida (por eso se comparan ordenados): la versión `Set` entrega los clientes en el orden de su **segunda** compra; la versión `Map` y la original, en el de su **primera** aparición. La versión `Map` conserva exactamente el orden de la original (también comprobado).

### 6. Probar (`node src/pruebasDia3.js`)

| Prueba | Resultado |
|--------|-----------|
| Datos del Día 1: original, Set y Map → C01, C02, C03 | OK |
| 5.000 ventas generadas: las tres devuelven los mismos clientes (comparando ordenados) | OK |
| La versión Map devuelve el mismo orden que la original (Día 1 y 3.000 ventas) | OK |
| 6 casos borde (vacío, una venta, todos distintos, todos iguales, 3 compras, dos recurrentes) | OK en las tres versiones |
| `comprasPorCliente`: C01 = 3, C02 = 2, C03 = 2, C04 = 1, 8 clientes, suma = 12 | OK |
| Las funciones no modifican `ventas` | OK |

### Mediciones (`node src/medirOptimizacion.js`)

Mediana de varias corridas, datos del generador (hasta `n/3` clientes distintos). Entorno: Node v22.23.5, contenedor Linux de 1 CPU. Los milisegundos varían entre ejecuciones, sobre todo con tamaños pequeños.

| n | Original | Set | Map | Original: ns por venta | Set: ns por venta | Map: ns por venta |
|---|----------|-----|-----|------------------------|-------------------|-------------------|
| 1.000 | 5,006 ms | 0,051 ms | 0,109 ms | 5.006 | 51 | 109 |
| 10.000 | 391,7 ms | 0,728 ms | 0,655 ms | 39.170 | 73 | 66 |
| **100.000** | no se ejecuta (**59,0 s** medido en el Día 2) | **12,0 ms** | **10,6 ms** | — | 120 | 106 |
| 1.000.000 | no se ejecuta | 270,2 ms | 265,6 ms | — | 270 | 266 |

**Cómo leer la tabla:**

- **Original (cuadrática):** al multiplicar `n` por 10, el tiempo se multiplicó por ×78 (se espera ≈ ×100), y su **costo por venta crece con `n`** (de 5.006 a 39.170 ns, ×7,8): cada venta nueva sale más cara que la anterior. Esa es la firma de O(n²).
- **Set y Map (lineales):** hasta 100.000 ventas el costo por venta se mantiene en el mismo orden de magnitud, entre ≈ 50 y 120 ns: cada venta cuesta casi lo mismo sin importar cuántas haya. Con **100.000 ventas tardan 10 a 12 ms**, así que cumplen la exigencia de «menos de 1 s» con un margen de ≈ 80 veces, y son ≈ 5.000 veces más rápidas que la original (59,0 s frente a ≈ 11 ms).
- **Cuidado con los cocientes «× fila anterior» de las versiones nuevas:** con tiempos de décimas de milisegundo (n = 1.000) el ruido es grande y no sale un ×10 limpio (aparecieron ×6 a ×16 entre corridas).
- **El caso de 1.000.000:** el costo por venta sube a ≈ 270 ns. Lo comprobé en lugar de suponerlo (sección 3 del script):

| Experimento | Resultado |
|-------------|-----------|
| n = 1.000.000 con `k` = 1.000 clientes distintos | 57 ns por venta |
| n = 1.000.000 con `k` = 100.000 | 198 ns por venta |
| n = 1.000.000 con `k` = 316.713 | 221 ns por venta |
| `k` = 1.000 fijo, con n = 10.000 / 100.000 / 1.000.000 | 55 / 83 / 58 ns por venta |

Con `k` fijo el costo por venta es **constante (≈ 55 a 83 ns) aunque `n` se multiplique por 100**: el algoritmo es lineal. Lo que encarece cada venta a 1.000.000 es que el generador hace que los clientes distintos crezcan con `n` (`k ≈ n/3`): la tabla es más grande y cada consulta tarda más en encontrar su lugar (mi interpretación es que deja de caber en la memoria rápida del procesador; no se verificó con otra herramienta). Es decir: **O(n) en operaciones, con un costo por operación que sube con el tamaño de la tabla**.

### Intercambio entre tiempo y memoria

| | Original | Set | Map |
|---|----------|-----|-----|
| Tiempo | O(n²) (O(n³) peor caso) | O(n) | O(n) |
| Memoria adicional | O(k_r), con k_r = recurrentes (≤ n/2) | **O(n)** en el peor caso (`k` clientes distintos; `k ≤ n`) | **O(n)** en el peor caso |
| Con 100.000 ventas (k = 31.662) | pequeña | ≈ 1,3 MB | ≈ 0,9 MB |
| Con 1.000.000 ventas (k = 316.856) | pequeña | ≈ 20 MB | ≈ 14 MB (≈ 46 bytes por cliente) |

La optimización **gasta memoria para ahorrar tiempo**: en vez de volver a buscar, guarda en una tabla un elemento por cada cliente distinto. En el peor caso (todos los clientes distintos) la tabla tiene `n` entradas: **O(n)**. Con los datos del generador y 1.000.000 de ventas son 14 a 20 MB, una fracción de los 232 MB que ya ocupan las propias ventas (medido en el Día 2). El intercambio es claramente favorable: unos pocos megabytes a cambio de pasar de ≈ 59 s a ≈ 11 ms con 100.000 ventas. Las cifras de memoria son estimaciones (diferencia del montón de V8 con recolección manual de basura).

### Decisión: ¿Set o Map?

Quedan las dos funciones, pero **el motor usa la versión Map** (`clientesRecurrentesMap`):
- Es igual de rápida que la de Set (10,6 ms frente a 12,0 ms con 100.000).
- Usa menos memoria (≈ 14 MB frente a ≈ 20 MB con 1.000.000), porque `Set` mantiene dos conjuntos.
- Conserva el orden de la original, así que el resultado visible no cambia.
- El `Map` de frecuencias se puede reutilizar para otras preguntas (por ejemplo, cuántas veces compró cada cliente).

La versión `Set` es más simple de leer y es una buena alternativa si solo importa saber *quiénes*, no *cuántas veces*.

### Criterios del MiniReto 9

| Criterio | Estado |
|----------|--------|
| Las tres versiones devuelven los mismos clientes con los dos conjuntos de prueba | cumple |
| Set y Map procesan 100.000 ventas en menos de un segundo | cumple (12,0 ms y 10,6 ms) |
| La bitácora documenta las seis fases del método | cumple |
| La tabla muestra crecimiento lineal de las nuevas frente al cuadrático de la original | cumple (columnas de ns por venta y experimento de `k` fijo) |
| Se explica el costo en memoria O(n) de la optimización | cumple |

---

## MiniReto 10 · Complementos y conteo de frecuencias

Se aplicó el mismo método de resolución a tres problemas. Resumen por fases y luego el detalle de cada uno.

| Fase | `comboRegalo` | `productoEstrellaPorCiudad` | `primerClienteUnico` |
|------|---------------|-----------------------------|----------------------|
| **Entender** | Entrada: catálogo de `{ producto, precio }` y un valor. Salida: dos productos **distintos** cuyo precio sume **exactamente** el valor, o `null`. | Entrada: ventas. Salida: por cada ciudad, el producto con más apariciones. | Entrada: ventas. Salida: el primer cliente (en orden de las ventas) que aparece **una sola vez** en todo el historial, o `null`. |
| **Casos borde** | Sin solución; valor 0 o negativo; catálogo vacío o de un producto; dos productos con el mismo precio; un precio que es la mitad del valor pero con un solo producto (no puede usarse dos veces). | Empates; ciudad escrita distinto (`"medellín"`); arreglo vacío. | Arreglo vacío; todos repetidos; una sola venta; el primero en orden debe ganar aunque otro único aparezca antes en el alfabeto. |
| **Fuerza bruta** | Probar todos los pares: `m(m−1)/2` pares → O(m²). | Para cada ciudad, filtrar las ventas y contar cada producto: O(c·n). | Para cada venta, contar cuántas veces aparece su cliente: O(n²). |
| **Idea de optimización** | Si el producto actual cuesta `p`, el que falta cuesta `valor − p`. Guardar en un `Map` los precios ya vistos y **preguntar si el complemento ya apareció**. | **Conteo de frecuencias**: un `Map` por ciudad que cuenta las apariciones de cada producto, en un solo recorrido. | Un `Map` de frecuencias (recorrido 1) y luego buscar la primera venta cuyo cliente tenga frecuencia 1 (recorrido 2). |
| **Implementar** | `comboRegaloBruta` y `comboRegalo` | `productoEstrellaPorCiudad` | `primerClienteUnico` |
| **Probar** | 34 pruebas en `src/pruebasDia3.js` para los tres problemas (incluye 3.000 casos al azar de `comboRegalo` contra la fuerza bruta). | Día 1, desempate, vacío, formato de ciudad, 5.000 ventas contra un cálculo independiente. | Día 1 → C04, casos borde, 2.000 ventas contra un cálculo independiente. |

### `comboRegalo(catalogo, valor)` · catálogo en `src/catalogo.js`

- **Fuerza bruta (`comboRegaloBruta`):** dos ciclos anidados con `j = i + 1`. Con `m = 8` productos prueba hasta 28 pares (`8·7/2`) cuando no hay solución. Tiempo **O(m²)**, memoria O(1).
- **Optimizada (`comboRegalo`):** un solo `for...of` y un `Map { precio → producto }`. Se pregunta por el complemento **antes** de guardar el producto actual, y por eso un producto nunca se combina consigo mismo (52.000 = 26.000 + 26.000 devuelve `null` porque hay un solo Nariño). Tiempo **O(m)**, memoria O(m).
- **Comprobación de «una sola vez»:** con un iterable que cuenta las visitas, `comboRegalo(catalogo, 87000)` visita **3** productos (se detiene al encontrar el par) y, sin solución, visita los **8** una sola vez cada uno.

**Traza de la versión optimizada para 87.000** (catálogo en su orden):

| Paso | Producto (precio) | Complemento = 87.000 − precio | ¿Está en el Map? | Acción | Map después |
|------|-------------------|--------------------------------|------------------|--------|-------------|
| 1 | Origen Nariño 250 g (26.000) | 61.000 | no | guardar 26.000 | `{26.000}` |
| 2 | Origen Huila 500 g (42.000) | 45.000 | no | guardar 42.000 | `{26.000, 42.000}` |
| 3 | Origen Sierra 500 g (45.000) | 42.000 | **sí** (Origen Huila 500 g) | **devolver el par** | — |

Resultado: `[Origen Huila 500 g, Origen Sierra 500 g]` (42.000 + 45.000 = 87.000). La fuerza bruta llega al mismo par en su 8.ª comprobación (7 pares con Nariño y luego Huila + Sierra).

| Valor | Resultado | Cómo se verifica |
|-------|-----------|------------------|
| 87.000 | Origen Huila 500 g + Origen Sierra 500 g | Único par posible del catálogo; coincide con la fuerza bruta. |
| 61.000 | Origen Nariño 250 g + Taza de cerámica (26.000 + 35.000) | Único par posible. |
| 50.000, 10.000, 1.000.000, 0, −5 | `null` | La fuerza bruta también da `null`. |

Si hubiera varias combinaciones para un valor, la fuerza bruta devuelve la primera por posición y la optimizada puede devolver otra: ambas son válidas. Por eso la prueba de 3.000 catálogos al azar compara **si existe combinación** y que la suma sea exacta, no el par concreto.

### `productoEstrellaPorCiudad(ventas)`

- Conteo de frecuencias con un `Map` de `Map`: `ciudad → (producto → apariciones)`. La ciudad se normaliza con `nombreCiudad` (así `"medellín"` suma en `"Medellín"`) y se elige el máximo de cada ciudad.
- **Aparición** = un registro de venta, no unidades (la gerente pidió «el que más veces aparece»). Una venta con `cantidad` 0 también cuenta como aparición (misma regla del MiniReto 9).
- **Regla de desempate:** si dos productos tienen las mismas apariciones, **gana el que apareció primero en las ventas de esa ciudad** (el `Map` conserva el orden de inserción y se compara con `>` estricto).

Resultado con el Día 1:

| Ciudad | Producto estrella | Apariciones | Nota |
|--------|-------------------|-------------|------|
| Medellín | Origen Huila 500 g | 2 | Sierra y Prensa tienen 1; sin empate. |
| Bogotá | Origen Nariño 250 g | 3 | Molino manual tiene 1. |
| Cali | Prensa francesa | 1 | **Empate a 1** entre Prensa, Huila (la venta `id 8` de cantidad 0) y Sierra: gana Prensa por haber aparecido primero. |
| Pereira | Origen Huila 500 g | 1 | Un solo producto. |

Son exactamente cuatro ciudades, sin duplicados (la venta `"medellín"` se agrupa con Medellín).

### `primerClienteUnico(ventas)`

Dos recorridos y un `Map`: 1) `comprasPorCliente` cuenta las compras de cada cliente; 2) se recorren las ventas en su orden y se devuelve el primer cliente cuya frecuencia es 1. El segundo recorrido se detiene al encontrarlo.

Con el Día 1 las frecuencias son C01 = 3, C02 = 2, C03 = 2 y C04 = C05 = C06 = C07 = C08 = 1. Recorriendo en orden: `id 1` (C01, frecuencia 3, no) → `id 2` (C02, 2, no) → `id 3` (C03, 2, no) → `id 4` (C01, no) → **`id 5` (C04, frecuencia 1, sí)**. Resultado: **C04**, que es el cliente al que se enviaría el cupón de regreso.

### Complejidad de las tres funciones

| Función | Tiempo | Espacio | Justificación |
|---------|--------|---------|---------------|
| `comboRegalo` | **O(m)** | O(m) | Un solo recorrido del catálogo (m productos); `has`, `get` y `set` del `Map` son O(1) en promedio. Memoria: hasta m precios guardados. (La fuerza bruta es O(m²) en tiempo y O(1) en memoria.) |
| `productoEstrellaPorCiudad` | **O(n)** | O(c·p) ≤ O(n) | Un recorrido de las `n` ventas con operaciones de `Map` constantes; luego se recorren las parejas (ciudad, producto), que son como máximo `n`. Memoria: un contador por cada pareja distinta de ciudad y producto (en el Día 1, 4 ciudades × 5 productos como máximo). |
| `primerClienteUnico` | **O(n)** | O(k) | Dos recorridos: `2n` operaciones, que se simplifica a `n`. Memoria: un contador por cliente distinto (`k`). |

La eficiencia de los `Map` es de caso promedio: en teoría una tabla con muchas colisiones podría degradarse, pero con claves de texto como estas no ocurre en la práctica.

### Criterios del MiniReto 10

| Criterio | Estado |
|----------|--------|
| `comboRegalo` encuentra Huila 500 g + Sierra 500 g para 87.000 y devuelve `null` sin solución | cumple |
| La versión optimizada recorre el catálogo una sola vez | cumple (comprobado contando visitas) |
| `productoEstrellaPorCiudad` devuelve un producto por ciudad y el desempate está documentado | cumple |
| `primerClienteUnico` devuelve C04 con el Día 1 | cumple |
| Las tres son O(n) con la justificación en la bitácora | cumple (`comboRegalo` es O(m) sobre el catálogo; las otras dos, O(n) sobre las ventas) |

---

## MiniReto 11 · Ventana deslizante y dos punteros

### Método de resolución aplicado

| Fase | `mejorSemana` (ventana deslizante) | `parMasCercano` (dos punteros) |
|------|-------------------------------------|--------------------------------|
| **Entender** | Entrada: totales diarios (arreglo de números) y `k` (días de la ventana). Salida: el mayor total de `k` días **consecutivos** y el día en que empieza. | Entrada: catálogo de productos con precio y un presupuesto. Salida: los dos productos cuya suma sea la **mayor posible sin superar** el presupuesto, o `null`. |
| **Casos borde** | `k` mayor que el número de días; arreglo vacío; `k` igual al número de días; `k = 1`; empates; `k` inválido (0, negativo, decimal). | Presupuesto menor que el par más barato; presupuesto exacto de un par; catálogo con menos de 2 productos; precios repetidos; presupuesto enorme. |
| **Fuerza bruta** | Sumar cada bloque de `k` días desde cero: `(n−k+1)·k` sumas → **O(n·k)**. | Probar todos los pares y quedarse con la mayor suma que no supera el presupuesto → O(m²). |
| **Idea de optimización** | Dos bloques vecinos comparten `k−1` días: al avanzar, **sumar el día que entra y restar el que sale**. | Con los precios **ordenados**, la suma crece al mover el puntero izquierdo y baja al mover el derecho: se parte de los extremos y cada paso descarta un producto. |
| **Implementar** | `mejorSemanaBruta`, `mejorSemana` | `parMasCercano` |
| **Probar** | Septiembre, 100.000 días al azar con tres valores de `k`, 2.000 arreglos pequeños con empates, casos borde. | Presupuestos 100.000, 140.000 y 40.000, 5.000 casos al azar contra una búsqueda de todos los pares, casos borde. |

Decisiones sobre casos borde de `mejorSemana`: `k` mayor que el número de días → `null` (no existe una semana completa); `k` inválido → `RangeError`; en caso de empate gana la **primera** semana (comparación estricta `>`, igual en las dos versiones). Se devuelve `{ total, inicio }`, donde `inicio` es la posición desde 0 (el día calendario es `inicio + 1`). Los montos son enteros, por lo que las sumas y restas son exactas.

### Mejor semana de septiembre (miles de pesos)

Las tres primeras posiciones de la ventana (`node src/medirVentana.js`):

```
Días:   1    2    3    4    5    6    7    8    9   10 ...
       320  410  280  390  510  620  700  300  290  450

Ventana 1 · días 1 a 7 :  [320 410 280 390 510 620 700]                = 3.230   (se suman los 7 desde cero)
Ventana 2 · días 2 a 8 :      [410 280 390 510 620 700 300]            = 3.230 + 300 − 320 = 3.210
Ventana 3 · días 3 a 9 :           [280 390 510 620 700 300 290]       = 3.210 + 290 − 410 = 3.090
```

En cada paso entra un día (el de la derecha) y sale uno (el de la izquierda): **2 operaciones en lugar de 7**.

**Resultado: la mejor semana empieza el día 24 y termina el día 30, con un total de 3.670 (miles de pesos), es decir, $ 3.670.000.** Las dos versiones coinciden. Las tres mejores ventanas son las que empiezan el día 24 (3.670), 23 (3.660) y 22 (3.640), y desde la ventana del día 19 el total sube ventana tras ventana (3.590, 3.620, 3.630, 3.640, 3.660, 3.670). La peor es la del día 3 (3.090). Observación para la gerente: la mejor semana es **la última del mes** y es una ventana de 7 días consecutivos cualesquiera, no necesariamente de lunes a domingo; con un solo mes no se puede saber si es un patrón de fin de mes, hace falta más historia.

### Comparación con la fuerza bruta (`node src/medirVentana.js`)

100.000 días al azar, `k` creciente (mismo resultado en ambas versiones, comprobado):

| k | Sumas de la bruta `(n−k+1)·k` | Operaciones de la ventana `k + 2(n−k)` | Bruta | Ventana | Bruta ÷ ventana |
|---|-------------------------------|-----------------------------------------|-------|---------|-----------------|
| 7 | 699.958 | 199.993 | 0,754 ms | 0,196 ms | ×4 |
| 1.000 | 99.001.000 | 199.000 | 83,1 ms | 0,210 ms | ×396 |
| 10.000 | 900.010.000 | 190.000 | 753,4 ms | 0,182 ms | ×4.141 |

`k = 1.000` fijo, `n` creciente:

| n | Bruta | Ventana |
|---|-------|---------|
| 10.000 | 7,0 ms | 0,019 ms |
| 100.000 | 79,4 ms | 0,213 ms |
| 1.000.000 | 890,5 ms | 2,007 ms |

- El tiempo de la **ventana no depende de `k`** (≈ 0,2 ms con 100.000 días para `k` = 7, 1.000 o 10.000) y crece ≈ ×10 al multiplicar `n` por 10 (0,019 → 0,213 → 2,007 ms): lineal.
- El tiempo de la **fuerza bruta es proporcional a `n·k`**: al multiplicar `k` por 143 (de 7 a 1.000) el tiempo se multiplicó por ≈ 110 (0,754 → 83,1 ms), al multiplicar `k` por 10 (de 1.000 a 10.000) por ≈ 9 (83,1 → 753,4 ms), y al multiplicar `n` por 10 con `k` fijo, por ≈ 11 (7,0 → 79,4 → 890,5 ms). Con `k = 7` (siete días) la diferencia es pequeña (×4), porque 7 es una constante; la ventana gana de verdad cuando `k` crece.

### `parMasCercano(catalogo, presupuesto)` · dos punteros

Precios ordenados de menor a mayor: `[0] 18.000 Filtros · [1] 26.000 Nariño 250 g · [2] 35.000 Taza · [3] 42.000 Huila 500 g · [4] 45.000 Sierra 500 g · [5] 79.000 Huila 1 kg · [6] 95.000 Prensa · [7] 120.000 Molino`. El puntero `i` parte del producto más barato y `j` del más caro.

**Traza para el presupuesto 100.000** (mejor suma hasta el momento = ninguna):

| Paso | `i` | `j` | Suma | Decisión y por qué |
|------|-----|-----|------|--------------------|
| 1 | 0 (18.000) | 7 (120.000) | 138.000 | Supera 100.000 → **`j--`**. Si el Molino no cabe ni con el producto más barato, no cabe con ninguno: se descarta. |
| 2 | 0 | 6 (95.000) | 113.000 | Supera → **`j--`**. La Prensa tampoco cabe ni con el más barato. |
| 3 | 0 | 5 (79.000) | 97.000 | Cabe → **nuevo mejor (97.000)**. Como `j = 5` es el más caro que cabe con el Filtros, no hay mejor pareja para `i = 0`: **`i++`**. |
| 4 | 1 (26.000) | 5 | 105.000 | Supera → **`j--`**. El Huila 1 kg ya no cabe con el Nariño ni con ningún producto más caro que él. |
| 5 | 1 | 4 (45.000) | 71.000 | Cabe, pero no mejora 97.000 → **`i++`** (hay que probar un `i` más caro para acercarse al tope). |
| 6 | 2 (35.000) | 4 | 80.000 | Cabe, no mejora → **`i++`**. |
| 7 | 3 (42.000) | 4 | 87.000 | Cabe, no mejora → **`i++`**; ahora `i = 4 = j`, los punteros se encuentran y termina. |

**Resultado: Filtros de papel x100 + Origen Huila 1 kg = 97.000**, el mejor par sin pasarse de 100.000.

**Por qué es correcto mover los punteros así:**

- *Suma mayor que el presupuesto → `j--`:* el producto `j` ya no cabe con el más barato que queda (`i`); como los demás candidatos son más caros o iguales, tampoco cabe con ninguno. Se puede descartar para siempre.
- *Suma dentro del presupuesto → se guarda y `i++`:* `j` es el más caro que cabe con `i` (los más caros ya se descartaron). Por tanto ese es el mejor par posible para `i`, y solo falta probar con un `i` más caro.
- Cada paso mueve un puntero, así que hay como máximo `m − 1` pasos.

| Presupuesto | Resultado | Suma | Observación |
|-------------|-----------|------|-------------|
| 100.000 | Filtros de papel x100 + Origen Huila 1 kg | 97.000 | Traza de arriba. |
| 140.000 | Origen Sierra 500 g + Prensa francesa | 140.000 | Suma exacta en el paso 6: se detiene sin recorrer el resto. |
| 40.000 | `null` | — | El par más barato (Filtros + Nariño) cuesta 44.000: `j` baja hasta cruzarse con `i` sin que ninguna suma quepa. |

Además, en 5.000 catálogos y presupuestos al azar, el resultado **nunca supera el presupuesto**, su suma es la máxima posible (comprobado contra una búsqueda de todos los pares) y devuelve `null` exactamente cuando no hay solución.

### Complejidad

| Función | Tiempo | Espacio | Justificación |
|---------|--------|---------|---------------|
| `mejorSemanaBruta` | **O(n·k)** | O(1) | `n−k+1` bloques y cada uno cuesta `k` sumas. Si `k` crece con `n` (por ejemplo, `k = n/2`), se vuelve O(n²). |
| `mejorSemana` | **O(n)** | O(1) | Primera ventana: `k` sumas. Después, `n−k` pasos con 2 operaciones cada uno (suma y resta): `k + 2(n−k) ≤ 2n`, que se simplifica a **O(n)**, sin importar el valor de `k`. Cada día entra una vez y sale una vez. |
| `parMasCercano` | **O(m log m)** | O(m) | Los punteros hacen como máximo `m−1` pasos: O(m). Pero antes hay que **ordenar** los precios, y ordenar cuesta O(m log m), que domina. La copia ordenada ocupa O(m). Si el catálogo ya viniera ordenado, bastaría O(m). Se ordena una copia para no alterar el orden del catálogo. |

Con el catálogo real de 8 productos el ordenamiento es insignificante; la diferencia importaría con catálogos de miles de productos.

### Criterios del MiniReto 11

| Criterio | Estado |
|----------|--------|
| `mejorSemana` coincide con la fuerza bruta en septiembre y con 100.000 días al azar | cumple |
| Mejor semana de septiembre identificada con su día de inicio y su total | cumple (día 24, 3.670 miles) |
| `parMasCercano` nunca supera el presupuesto y devuelve `null` sin solución | cumple |
| La traza de los punteros explica por qué se mueve cada puntero | cumple |
| Ventana deslizante O(n) y `parMasCercano` O(n log n) por el ordenamiento | cumple |

---

## MiniReto 12 · Integración, comparación y lanzamiento (v1.0)

### Qué se construyó

- **`src/reporte.js` reorganizado en dos partes:** `calcularReporte(ventas, opciones)` calcula todas las respuestas sin imprimir, e `imprimirReporte` las muestra. Separarlas permite **medir el cálculo** por separado y probarlo sin mirar la pantalla.
- **Nueve secciones:** resumen general, ventas por ciudad, unidades por producto, top 3 por valor (las cuatro del Día 1) y las cinco nuevas: **clientes recurrentes**, **producto estrella por ciudad**, **combo de regalo sugerido** (tarjeta de $ 87.000 y, como dato adicional útil para clientes corporativos, el par más cercano a $ 100.000), **cliente para el cupón de regreso** y **mejor semana**; más los resúmenes de un día con ventas y de un día sin ventas del Día 1.
- **Opción de datos con `process.argv`:** `node src/reporte.js` usa las 12 ventas reales; `node src/reporte.js 100000` genera 100.000 ventas. Al final imprime cuánto tardó la generación, el cálculo y el total.
- **`totalesPorDia(ventas)`** (nueva, O(n + D)): construye la serie de totales diarios para la mejor semana cuando los datos son generados. Rellena con 0 los días sin ventas, para que una ventana de 7 posiciones sean siempre 7 días de calendario (sin esto, una semana «saltaría» los días sin ventas y daría un resultado engañoso).
- **Fuente de la mejor semana:** con los datos reales del Día 1 (6 días, menos de una semana) el reporte usa los totales diarios de septiembre que entregó el equipo comercial (`ventasDiarias`), y lo dice en el reporte (`Fuente: ...`). Con ventas generadas, los calcula de las propias ventas. Es una decisión explícita y visible, no un reemplazo silencioso.
- **`src/compararVersiones.js`** mide la v0.1, la v0.2 y la v1.0 con los mismos datos, y también el comando completo.
- **`src/pruebasDia3.js`:** 58 pruebas de los MiniRetos 9 a 12 (todas correctas, tardan menos de 1 s).

### Errores encontrados al integrar

| Qué pasó | Cómo se encontró | Corrección |
|----------|------------------|------------|
| `node src/reporte.js 100.000` (con punto, como se escribe en español) se interpretaba como **100** ventas y el reporte se ejecutaba sin avisar con un tamaño distinto al pedido, porque `Number("100.000")` vale 100. Con `"1e5"` pasaba algo parecido. | Probando argumentos inválidos de forma sistemática (`abc`, `0`, `-5`, `2.5`, `100.000`, `1e5`, `1,000`, vacío). | Se aceptan **solo dígitos** (`/^\d+$/`), entre 1 y 5.000.000. Todo lo demás termina con código de salida 1 y un mensaje de uso. |
| La primera comprobación de `NaN` del reporte de 100.000 ventas «pasó» sin haberse ejecutado: el archivo de salida estaba vacío porque el shell de la herramienta no tenía `time` y el comando no llegó a correr. | Al ver que el archivo tenía 0 líneas. | Se repitió con `bash`; ahora el reporte de 100.000 ventas tiene 102 líneas y se revisa con `grep`. Además, las pruebas verifican `NaN`/`undefined`/`null` en el texto del reporte de forma automática. |
| La «mejor semana» salió el mismo día (24 al 30) con datos reales y con 100.000 ventas generadas. | Sospecha: con fechas aleatorias esa coincidencia tiene ≈ 4 % de probabilidad. | Se repitió con 6 corridas: la mejor semana cae en días distintos (12, 22, 1, 8, 9 y 7) y siempre coincide con la fuerza bruta. Era coincidencia. |

### Comparación de rendimiento (`node src/compararVersiones.js`)

Tiempo de **cálculo** del reporte con los mismos datos:

| n | v0.1 (4 secciones del Día 1) | v0.2 (v0.1 + clientes recurrentes original) | **v1.0 (9 secciones)** | v0.2 ÷ v1.0 | ¿v1.0 < 1 s? |
|---|------------------------------|-----------------------------------------------|------------------------|-------------|--------------|
| 10.000 | 3,64 ms | 357,3 ms | **8,47 ms** | ×42 | sí |
| 100.000 | 41,7 ms | **38,8 s** | **122,4 ms** | ×317 | sí |
| 1.000.000 | 570,3 ms | no se ejecuta (proyección: 65 a 98 min) | **1,4 s** | — | no |

Comando completo `node src/reporte.js n` (arranque de Node + datos + cálculo + impresión):

| Comando | Tiempo total | ¿Menos de 5 s? |
|---------|--------------|-----------------|
| `node src/reporte.js 10000` | 102,3 ms | sí |
| `node src/reporte.js 100000` | **265,6 ms** | sí |
| `node src/reporte.js 1000000` | 2,3 s | sí |

Lectura: con 100.000 ventas la v1.0 es ≈ 300 veces más rápida que la versión rechazada y cumple con holgura tanto «menos de 1 s» (122 ms de cálculo) como «menos de 5 s» (el comando completo, 0,27 s). La v1.0 hace más trabajo que la v0.1 (9 secciones frente a 4) y tarda ≈ 3 veces más, pero sigue siendo lineal.

**Corrección a mi análisis del Día 2.** La versión original con 100.000 ventas tardó **38,8 s** en esta medición, frente a **59,0 s** en el Día 2: una diferencia de ≈ 50 % en el mismo equipo. En el Día 2 interpreté el costo por comparación más alto (≈ 11,8 ns) como un efecto de la memoria rápida del procesador. Con la nueva medición (≈ 7,8 ns por comparación, casi igual que con tamaños pequeños) **esa hipótesis ya no se sostiene**: lo más probable es que la medición de 59 s incluyera ruido del entorno (no se investigó). Se actualizó `RENDIMIENTO.md`: la proyección a 1.000.000 de ventas pasa de «≈ 98 min, como mínimo» a un **rango de 65 a 98 min**. Una sola medición de varios segundos no basta para confirmar una causa.

### Complejidad de las funciones que usa el reporte final

| Función | Tiempo | Función | Tiempo |
|---------|--------|---------|--------|
| `resumenGeneral` | O(n) | `productoEstrellaPorCiudad` | O(n) |
| `totalPorCiudad` | O(n) | `comboRegalo` | O(m), m = 8 productos |
| `unidadesPorProducto` | O(n) | `parMasCercano` | O(m log m), m = 8 productos |
| `topProductosPorValor` | O(n + p log p) | `primerClienteUnico` | O(n) |
| `comprasPorCliente` y `recurrentesDesdeCompras` | O(n) y O(k) | `totalesPorDia` | O(n + D) |
| `ventasDelDia` (2 veces) | O(n) | `mejorSemana` | O(D) |

**Ninguna es O(n²).** La función de clientes recurrentes original (O(n²)) sigue en `analitica.js` solo como referencia y como línea base para la comparación; el reporte no la usa.

### Documentación actualizada

- **`RENDIMIENTO.md`:** reescrito para la v1.0 con la tabla de complejidad de **todas** las funciones (incluidas las nuevas), la comparación v0.1/v0.2/v1.0 con mediciones reales, la proyección validada con 1.000.000 de ventas, los riesgos reordenados, el plan de optimización cumplido y los siguientes pasos.
- **`README.md`:** documentación del producto: descripción, requisitos, cómo ejecutarlo, preguntas que responde, rendimiento, estructura del proyecto, decisiones sobre los datos e historial de versiones.

---

## Cierre de la semana · Resumen de los 12 MiniRetos

| MiniReto | Qué se construyó | Estrategia de resolución aplicada |
|----------|------------------|-----------------------------------|
| **1** · Datos y exploración | Repositorio, `datos.js` con las 12 ventas tal como vienen, `explorar.js`, diccionario de datos y casos borde. | **Explorar antes de programar:** detectar casos borde (ciudad en minúscula, cantidad 0, clientes) y decidir qué hacer con cada uno. |
| **2** · Indicadores con ciclos | `valorVenta`, `totalVendido`, `unidadesVendidas`, `ventaMayor`, `ticketPromedio`, `ventasPorCiudad`. | **Patrones contador, acumulador y máximo** con `for...of`; pseudocódigo antes de programar y trazas manuales. |
| **3** · Métodos de arreglo | Versiones `M`, `totalPorCiudad`, `unidadesPorProducto`, `topProductosPorValor`, `verificar.js`. | **Transformar, filtrar, acumular** con `map`/`filter`/`reduce`; objetos como diccionarios; ordenar una copia. Demostrar la equivalencia con el ciclo. |
| **4** · Reporte y depuración | Reporte v0.1, `ventasDelDia`, depuración de «Bogotá dos veces» y «ticket `NaN`». | **Depuración sistemática:** síntoma → hipótesis → prueba → causa → corrección. |
| **5** · Generador y contador | `generarVentas`, funciones instrumentadas, `medir.js`. | **Medir el crecimiento del trabajo** (no «es rápido») y predecir antes de medir. |
| **6** · Diagnóstico | `clientesRecurrentes` (O(n²)), tiempos, proyección. | **Analizar el peor caso:** ciclos anidados `n(n−1)/2` y el costo oculto de `includes` (O(n³)). |
| **7** · Memoria | `totalCiudadCadena` frente a `totalCiudadUnaPasada`. | **Recorrido único:** evitar arreglos intermedios (O(n) → O(1) en memoria). |
| **8** · Informe de rendimiento | `RENDIMIENTO.md` v0.2: tabla, proyección, riesgos, plan. | **Clasificar con evidencia** y priorizar por riesgo. |
| **9** · Clientes recurrentes | `clientesRecurrentesSet`, `comprasPorCliente`, `clientesRecurrentesMap`. | **Recordar lo ya visto** con `Set`/`Map` (conteo de frecuencias): O(n²) → O(n) a cambio de O(k) de memoria. |
| **10** · Complementos y frecuencias | `catalogo.js`, `comboRegalo`, `productoEstrellaPorCiudad`, `primerClienteUnico`. | **Búsqueda del complemento** con `Map`; **conteo de frecuencias** (un `Map` por ciudad); **dos recorridos** y un `Map`. |
| **11** · Ventana y punteros | `mejorSemana`, `parMasCercano`. | **Ventana deslizante** (sumar el que entra, restar el que sale) y **dos punteros** sobre datos ordenados (cada paso descarta un candidato). |
| **12** · Integración y lanzamiento | Reporte v1.0 de nueve secciones, `totalesPorDia`, comparación v0.1/v0.2/v1.0, README y `RENDIMIENTO.md` finales. | **Separar cálculo de impresión** para medir y probar; validar las proyecciones con datos reales; comparar antes y después. |

### Las optimizaciones y la estrategia de cada una

| Problema | Antes | Estrategia | Después | Evidencia |
|----------|-------|------------|---------|-----------|
| Clientes recurrentes | O(n²) (O(n³) peor caso) | **Set / Map de lo ya visto** | O(n), memoria O(k) | 100.000 ventas: 38,8 a 59,0 s → ≈ 11 ms |
| Total de una ciudad | 4 recorridos y 3 arreglos intermedios (O(n) memoria) | **Recorrido único** | 1 recorrido, memoria O(1) | 1.000.000 de ventas: +115 MB → +3 MB; 3 a 9 veces más rápida |
| Combo de regalo | O(m²) (todos los pares) | **Complemento en un `Map`** | O(m), memoria O(m) | Gana desde ≈ 50 productos (5.000 productos: ×36); con 8 productos la fuerza bruta es más rápida |
| Mejor semana | O(n·k) | **Ventana deslizante** | O(n), memoria O(1) | n = 1.000.000, k = 1.000: 890,5 ms → 2,0 ms (×444) |
| Par más cercano a un presupuesto | O(m²) | **Dos punteros sobre datos ordenados** | O(m log m) por el ordenamiento | Nunca supera el presupuesto: 5.000 casos al azar contra todos los pares |
| Reporte completo | v0.2: 38,8 s con 100.000 ventas | Integrar las versiones optimizadas | v1.0: 122 ms de cálculo, 0,27 s el comando completo | ×317 más rápido con 100.000 ventas |

**Lecciones de la semana:**

1. **Medir antes de afirmar.** Cuatro de mis explicaciones o proyecciones tuvieron que corregirse al medir: la estimación de 100.000 ventas del Día 2, la hipótesis de la memoria rápida, el crecimiento lineal «por dos tiempos» de la cadena de métodos y la proporcionalidad de la fuerza bruta de la ventana.
2. **Big O no es velocidad.** El `Map` del combo de regalo es más lento que la fuerza bruta con 8 productos, y reducir 50.000 veces las operaciones redujo el tiempo solo ≈ 4.000 veces.
3. **Optimizar casi siempre cambia tiempo por memoria**, y el costo real depende también del tamaño de la tabla, no solo de `n`.
4. **Validar la entrada del usuario** (`100.000` leído como 100) y comprobar que las comprobaciones realmente se ejecutaron.

### Criterios del MiniReto 12

| Criterio | Estado |
|----------|--------|
| `node src/reporte.js 100000` muestra todas las secciones en menos de cinco segundos | cumple (0,27 s) |
| `RENDIMIENTO.md` incluye la comparación v0.1 vs. v1.0 con mediciones reales | cumple (también v0.2) |
| Ninguna función del reporte final es O(n²) | cumple |
| El README permite a otra persona ejecutar el proyecto sin ayuda | cumple (se verifica con un clon limpio, ver abajo) |
| La bitácora contiene el resumen de los 12 MiniRetos y el historial muestra un commit por cada uno | cumple (resumen arriba; ver `git log`: un commit por MiniReto) |

### Verificación con un clon limpio

Se clonó el repositorio en una carpeta nueva (`git clone`) y se ejecutó todo desde cero, sin copiar nada de la carpeta de trabajo:

| Comprobación | Resultado |
|--------------|-----------|
| Historial del clon | 12 commits (un commit por MiniReto) y las etiquetas `v0.2` y `v1.0` |
| Dependencias | No hay `package.json` ni `node_modules`: no se instala nada |
| Archivos de la estructura del README | Los 20 existen |
| `node src/explorar.js`, `pruebas.js`, `verificar.js`, `depurar.js`, `reporte.js` | Todos terminan con código 0 (`pruebas.js`: 24/24; `verificar.js`: 31/31) |
| `node src/pruebasDia3.js` | 58/58 pruebas correctas |
| `node src/reporte.js 100000` | 9 secciones numeradas, 102 líneas, **0 coincidencias de `NaN`/`undefined`/`null`**, tiempo de pared **0,26 s** |
| `node src/reporte.js 100.000` | Se rechaza con código de salida 1 y un mensaje de uso |
| `git status` en el clon | Sin cambios |

Las instrucciones del README (`node src/reporte.js` y `node src/reporte.js 100000`) bastan para que otra persona ejecute el proyecto sin ayuda.
