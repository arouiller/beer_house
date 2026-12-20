# Juan Griego Beer House — Respuestas del arquitecto: growlers y préstamo de envases

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-12-20 | Claude (arquitecto de software) | Responde la §4 del [pedido de growlers](pedido_growlers_beer_house.md) (1.0.1). Aplicado en 05 (2.6.0): DA-30, §6.2, §6.3, §6.5, §7.2, §7.6 y §12. |

---

**Para:** el desarrollador (§1 y §2), el analista (§3) y el diseñador (§4).

## 1. La venta de mostrador es una cuenta (05 DA-30)

**Se modela como una cuenta**, no como una entidad aparte:
- Es una fila de `cuenta` con `de_mostrador = 1`, sin mesa ni nombre.
- Se crea, recibe su pedido, se paga y se cierra **en una sola transacción**.
- No queda abierta nunca, salvo que el gerente la reabra.

**Por qué:** así usa, sin código nuevo:
- los pagos y sus medios;
- la caja y el arqueo;
- la anulación de ítems y la reapertura;
- los reportes.

Con una entidad aparte habría que sumar sus ventas en cada uno de esos lugares, y un olvido descuadraría la caja.

**El choque con el `CHECK` de mesas con nombre se resuelve así:** `cuenta_mesa_o_nombre` pasa a ser `mesa_id IS NOT NULL OR nombre_amistoso IS NOT NULL OR de_mostrador = 1`.

**Si el gerente reabre una venta de mostrador:**
- la reapertura le pide un nombre (RN-28, QA-40) y queda como mesa con nombre, con la marca de mostrador;
- sigue contando como venta de mostrador en los reportes;
- el servicio le acepta solo pedidos de growlers.

## 2. Base y comportamiento (para el desarrollador)

**Migración nueva, la `0007`.** Solo agrega, salvo el `CHECK`, que cambia (05 DA-29):

| Tabla | Qué |
|-------|-----|
| `presentacion` | `es_growler`. Que sea solo en cerveza tirada lo valida el servicio. |
| `cuenta` | `de_mostrador` y el `CHECK` nuevo. |
| `item` | `envase` (PROPIO / PRESTADO, vacío si no es growler), congelado al pedir. Si una línea tiene unidades de los dos tipos, se guardan **dos ítems**. |
| `prestamo_envase` | Uno por envase prestado, con:<ul><li>el ítem raíz, `COALESCE(item_raiz_id, id)`, que no cambia si el ítem se separa;</li><li>el cliente, tal como se escribió, y una columna de búsqueda sin mayúsculas ni acentos, calculada con una función de `src/shared`;</li><li>el estado y las columnas de devolución, pérdida y anulación;</li><li>`envase_numero`, vacío por ahora, con un índice único entre los préstamos vigentes, para cuando los envases tengan número (RF-GRW-03).</li></ul> |
| `movimiento_envases` | Altas y bajas con cantidad y motivo, anulables como los movimientos de caja. |

El detalle está en 05 §6.2 y §6.3.

**Inventario:** total, prestados y disponibles **se calculan siempre**; no se guarda un stock. Es el mismo criterio que el crédito de la cuenta (DA-24). Total = altas − bajas − perdidos, sin lo anulado (04 §3).

**Growlers vendidos:** el reporte los reconoce por `item.envase`, no por la marca actual de la presentación. Así no cambia si después se toca la carta.

**Transacciones** (05 §7.6):
- **Venta de mostrador**, en este orden y en una sola transacción:
  1. bloquear la jornada abierta;
  2. validar los growlers;
  3. insertar cuenta, pedido e ítems, ya Entregados;
  4. insertar los préstamos;
  5. insertar el pago de cierre con sus medios y cerrar la cuenta.

  La clave de idempotencia va en `cuenta.clave_cierre`.
- **Growlers en la cuenta de una mesa:** los préstamos van en la misma transacción que el pedido.
- **Anular un growler prestado:** el cliente manda cuántos envases **no** se llevó, y esos préstamos se anulan con el ítem.

**Concurrencia** (05 §7.2):
- **Devolución y pérdida a la vez:** `UPDATE … WHERE estado = 'PRESTADO'`. Al segundo le responde `PRESTAMO_CAMBIO`, con quién y cuándo. Deshacer usa la condición inversa.
- **Anular el ítem mientras otro registra la devolución:** solo se anulan préstamos que sigan Prestados.

**Búsqueda por nombre** (RF-GRW-07): sobre la columna normalizada, con `LIKE`. Son pocos cientos de filas, así que alcanza.

**Lo que construiste y registré en 05:**
- la numeración de las migraciones `0005` y `0006`;
- la decisión 38 sobre `innodb_snapshot_isolation`: bloquear primero y leer antes de abrir la transacción. Quedó como regla general en §7.2;
- VP-02 cumple, así que el precalentamiento no hace falta;
- VP-05 cumple en la parte del servidor.

## 3. Para el analista

No hay consultas: las seis definiciones confirmadas por el dueño encajan en el diseño. Dos aclaraciones, por si las quiere escribir:

- **Una línea con envases de los dos tipos** queda como dos ítems de la cuenta ("2 × Growler IPA (prestado)" y "1 × Growler IPA (propio)"). Se ve así en la cuenta, en el cobro y en el reporte.
- **Una venta de mostrador reabierta** queda como mesa con nombre, con la marca de mostrador, y sigue contando como venta de mostrador en los reportes.

## 4. Para el diseñador

- **Venta de mostrador:** es una sola pantalla que confirma y cobra de una vez. No hay detalle de cuenta en el medio.
- **Línea con envases mezclados:** se muestra como dos líneas en la cuenta y en el cobro (§3).
- **Envases disponibles en negativo:** pueden pasar mientras los envases no estén numerados (04 §3). La pantalla tiene que mostrarlo sin romperse.
