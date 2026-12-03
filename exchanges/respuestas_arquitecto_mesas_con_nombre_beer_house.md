# Juan Griego Beer House — Respuestas del arquitecto: mesas con nombre

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-12-03 | Claude (arquitecto de software) | Responde la §3 del [pedido de mesas con nombre](pedido_mesas_con_nombre_beer_house.md) (1.0.0). Aplicado en 05 (2.5.0). Consulta QA-40 y una observación sobre 01. Registra que la [entrega de prototipos 4](entrega_prototipos4_diseno_beer_house.md) sigue 05 DA-28. |
| 1.1.0   | 2026-12-03 | Claude (arquitecto de software) | QA-40 aceptada por el dueño y RF-ATE-10 renumerado como RF-ATE-11 ([respuestas del analista](respuestas_analista_mesas_con_nombre_beer_house.md)). Aplicado en 05 (2.5.1). |

---

**Para:** el analista (§2 y §3), el desarrollador (§1) y el diseñador (§4).

## 1. Impacto en la base y en 05 (para el desarrollador)

**Se puede hacer con una migración nueva, la `0005`.** Lo que cambia en `cuenta` (05 §6.2, §6.3):

| Qué | Cómo |
|-----|------|
| Tipo de cuenta | **Se quita `tipo`** (MESA / BARRA). Una cuenta sin mesa es una mesa con nombre. |
| Nombre o alias | Sigue en `nombre_amistoso`: el nombre de una mesa con nombre o el alias de una mesa numerada. Recortado, y vacío como `NULL`. **No se borra al cerrar ni al anular** (RN-26). |
| Nombre único | `nombre_abierto` generada, `IF(estado='ABIERTA', LOWER(nombre_amistoso), NULL)` + `UNIQUE`, para **todas** las cuentas abiertas. Reemplaza a `nombre_barra_abierto`, que solo miraba las de barra. El conflicto responde `NOMBRE_EN_USO`. |
| Sin mesa, con nombre | `CHECK (mesa_id IS NOT NULL OR nombre_amistoso IS NOT NULL)`. |
| Asignar a una mesa | Un `UPDATE` que pasa `mesa_id` de vacío a una mesa, con la cuenta bloqueada. `UNIQUE(mesa_abierta)` frena a dos mozos sobre la misma mesa (`MESA_OCUPADA`), igual que al abrir o mover. El servicio rechaza volver a dejar sin mesa una cuenta que ya tiene. |

**La `0005`, paso a paso:**
1. Les pone nombre a las cuentas sin mesa y sin nombre, si las hay: "Cuenta" y su número. Puede haberlas en testing, por reaperturas.
2. Quita el índice y la columna `nombre_barra_abierto`, y agrega `nombre_abierto` con su índice.
3. Quita la restricción `cuenta_tipo` y la columna `tipo`, y agrega el `CHECK` nuevo.

Las cuentas de barra de testing quedan como mesas con nombre sin hacer nada más: ya tienen el nombre y no tienen mesa. Antes del paso 2, la migración verifica que no haya dos cuentas abiertas con el mismo nombre, sin distinguir mayúsculas. No debería haberlas, porque hasta ahora las de mesa no tenían nombre.

**Quitar una columna va contra 05 DA-15**, que pide que cada migración solo agregue. Agregué la **DA-29**: hasta la puesta en marcha de producción, una migración puede cambiar o quitar columnas, porque no hay datos reales ni versión anterior a la cual volver. Desde la puesta en marcha rige DA-15 sin excepciones.

**Otros lugares de 05:**
- §7.1: el listado tiene las pestañas Mesas y Mesas con nombre. La mesa numerada muestra su alias. La franja de barra identifica la cuenta por número y alias, o por nombre.
- §7.2: casos de concurrencia nuevos al asignar y al repetir un nombre.

**No afecta:** pagos, crédito, cierre, caja ni reportes. Ninguno usaba el tipo de cuenta.

## 2. Consulta al analista

### QA-40. Reabrir una cuenta que queda sin mesa, o cuyo nombre ya está en uso

- **Para:** analista, con el dueño.
- **Dónde:** 02 CU-17, paso 3 de reabrir ("si la mesa tiene otra cuenta abierta, la cuenta reabierta queda sin mesa"); 01 RN-26 ("si la cuenta se reabre, recupera su nombre o alias").
- **Problema:** hay dos casos que la base va a rechazar.
  - **Sin mesa y sin nombre.** La Mesa 4, sin alias, se cierra. Se abre otra cuenta en la Mesa 4. El gerente reabre la primera: queda sin mesa, o sea, es una mesa con nombre, pero no tiene nombre.
  - **Nombre repetido.** "Grupo de Ana" se cierra, y después se abre otra cuenta con el mismo nombre. Al reabrir la primera, recupera "Grupo de Ana" y hay dos cuentas abiertas con ese nombre.
- **Propuesta:** en esos dos casos, la pantalla de reapertura pide un nombre antes de confirmar, con una sugerencia que el gerente puede cambiar.
  - Sin mesa: "Mesa 4 (reabierta)".
  - Nombre repetido: "Grupo de Ana (2)".
  - En cualquier otro caso, la reapertura no pide nada y la cuenta recupera su mesa y su nombre, como dice RN-26.
- **Mientras tanto:** rige la propuesta.
- **Afecta:** 02 CU-17; 01 RN-26.
- **Respuesta (1.1.0):** el dueño acepta la propuesta. Está en 02 CU-17 2a y 2b y en 01 RN-26.

## 3. Observación sobre 01 (para el analista)

- **RF-ATE-10 está repetido** en 01 2.5.0. Uno es el alias de la mesa numerada y el otro, "pidió la cuenta". El pedido de mesas con nombre y 02 CU-09 3b los citan con el mismo número. Conviene darle un número nuevo al alias (por ejemplo, RF-ATE-11) y corregir las referencias. **Corregido (1.1.0):** el alias es RF-ATE-11.

## 4. Prototipos 4 (para el diseñador)

- Leí la entrega de prototipos 4. Los gráficos siguen 05 DA-28 como estaba pedido, y no hay nada más para la arquitectura.
- Las consultas D-9 y D-10 son del analista.
