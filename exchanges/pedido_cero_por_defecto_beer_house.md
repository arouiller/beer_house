# Juan Griego Beer House — Pedido: los campos numéricos arrancan en 0

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-12-03 | Claude (arquitecto de software) | Pedido del dueño, registrado por el arquitecto, con el relevamiento de los campos afectados en la app y en los prototipos. |
| 1.1.0   | 2026-12-03 | Claude (arquitecto de software) | El dueño amplía el pedido: **todos** los campos numéricos arrancan en 0, y donde un 0 puede ser un olvido, el sistema pide reconfirmar. Se reescriben §1 a §4 con la regla de cada campo. |

---

**Para:** el desarrollador, el diseñador y el analista. **Lo pide:** el dueño. **Cuándo:** en la 2.0.0, que se está construyendo.

## 1. Qué pidió el dueño

1. **Todos los campos numéricos arrancan con 0 cargado**, no vacíos.
2. **Donde dejar un 0 puede ser un olvido, el sistema pide reconfirmar** antes de guardar.

## 2. La regla

Cada campo numérico arranca en 0 y, al confirmar con 0, hace una de estas tres cosas:

| Si el 0… | El sistema… | Ejemplo |
|----------|-------------|---------|
| es válido y normal | acepta sin preguntar | — |
| es válido pero puede ser un olvido | **pide reconfirmar** con un aviso que dice qué va a pasar | cerrar la jornada con $ 0 contado |
| no es válido | **no deja confirmar** y dice qué falta, como hoy | un retiro de $ 0 |

## 3. Campo por campo

| Campo | Al confirmar con 0 | Mensaje (orientativo) |
|-------|--------------------|-----------------------|
| **Efectivo inicial** al abrir la jornada (CU-08) | **Reconfirmar.** | "Vas a abrir la jornada sin efectivo inicial ($ 0). ¿Confirmás?" |
| **Contado o verificado** de cada medio en el arqueo (CU-18) | **Reconfirmar**, si lo esperado de ese medio no es $ 0. El aviso lista cada medio que quedó en 0, con la diferencia que se va a registrar. Si lo esperado también es $ 0, no pregunta. | "Efectivo: contado $ 0, esperado $ 85.300, diferencia − $ 85.300. ¿Cerrás la jornada igual?" |
| **Recibido en efectivo**, para el vuelto (RF-COB-04) | Acepta sin preguntar. El recibido es opcional e informativo: con 0 se toma como **no informado**, no se muestra vuelto y no se marca error. Solo se valida si es mayor que 0. | — |
| **Importe de un medio de pago**, en un pago o un cierre (RF-COB-03) | El primer medio sigue viniendo con el importe que calcula el sistema, que no es 0. Un medio que se agregó y quedó en 0 **se descarta** al confirmar, sin preguntar. Las sumas se controlan como hoy. | — |
| **Importe de un movimiento de caja** (CU-20) | **No deja confirmar.** | "El importe tiene que ser mayor que $ 0." |
| **Precio** de una presentación (RF-CAR-03) | **No deja confirmar** (decisión 7 del avance). | "Poné el precio. Para regalar algo, usá un descuento al cobrar." |
| **Volumen en ml** de una presentación | Cerveza tirada: **no deja confirmar**, porque es obligatorio. Otro producto: 0 es "sin volumen" y se guarda vacío. | "La cerveza tirada necesita el volumen." |
| **Valor de un descuento**, porcentaje o importe (RF-COB-10) | **No deja confirmar**: un descuento de 0 no hace nada. | "Poné el porcentaje o el importe del descuento." |

**No aplica a:**
- **El PIN**: es una clave, no un número que se suma. Tiene que arrancar vacío.
- **Los campos que ya tienen un valor**: por ejemplo, el importe del pago que propone el sistema o un precio que se está editando.
- **Los contadores con − y +** (cantidad a pagar de un ítem, personas para dividir): ya arrancan en un valor válido.

Si aparece un campo numérico nuevo, se le aplica la tabla de §2.

## 4. Para cada uno

- **Desarrollador:**
  - Valor inicial 0 en los campos de §3.
  - Al tocar un campo con 0, **se selecciona todo su contenido**, así escribir reemplaza el 0 en lugar de dejar "0500". Lo mismo en todo campo de importe que venga con un valor cargado.
  - La reconfirmación es un **aviso de la propia pantalla**, como los de prototipos 2 y 3, no un diálogo del navegador. Lo que se reconfirma se manda en el mismo request, como la confirmación de ítems sin entregar (RN-09).
  - **El servidor no cambia sus validaciones:**
    - acepta efectivo inicial y contado en $ 0, como hoy;
    - rechaza importes de movimientos, precios y medios en $ 0, como hoy (05 §6.3: `pago_medio.importe_centavos > 0`).
  - No cambia la base, la API ni 05.
- **Diseñador:**
  - Los prototipos que tengan campos numéricos vacíos pasan a mostrar el 0 cargado.
  - Hacen falta dos avisos de reconfirmación: abrir la jornada con $ 0 y cerrar el arqueo con medios en 0.
- **Analista:** es una regla general de las pantallas. Conviene registrarla en 01, junto a RNF-13 (formato de importes), con los dos casos de reconfirmación en 02 CU-08 y CU-18.
