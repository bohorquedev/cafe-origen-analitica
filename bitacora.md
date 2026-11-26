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
