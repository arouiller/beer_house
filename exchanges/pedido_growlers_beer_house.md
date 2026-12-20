# Juan Griego Beer House — Venta de growlers y préstamo de envases (versión en curso)

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-12-20 | Claude (analista funcional)  | Pedido del dueño para la versión en curso, la 2.0.0 (P-26). Aplicado en 00 (1.2.41), 01 (2.7.0), 02 (2.7.0), 03 (2.5.0) y 04 (2.6.0). |
| 1.0.1   | 2026-12-20 | Claude (analista funcional)  | El dueño confirmó las seis definiciones de la §3. No cambia ningún documento. |

---

**Para:** el arquitecto, el diseñador y el desarrollador.

**Cuándo:** entra en la **2.0.0**, por decisión del dueño. Cambia la base de datos, así que no podía ir en la segunda entrega.

## 1. Qué pidió el dueño

El local vende cerveza para llevar en **growlers** de 2 litros. Lo habitual es que el cliente traiga su envase; si no tiene, el local le **presta** uno. Hay que vender growlers por fuera de las mesas y saber quién tiene cada envase prestado y desde cuándo.

| Tema | Decisión del dueño |
|------|--------------------|
| Producto | Un solo tamaño, 2 litros, ya cargado en la carta como presentación de cada cerveza tirada. Una sola variedad por llenado. Mismo precio con envase propio o prestado. El local no vende envases, solo los presta. |
| Venta | Por fuera de las mesas, **venta de mostrador**: solo growlers, pagada en el momento, solo con la jornada abierta. También se puede cargar en la cuenta de una mesa, como un ítem más. La hace cualquier Mozo o el Gerente, y la llena quien la vende. |
| Préstamo | Gratis, sin depósito, sin plazo y sin límite por cliente. Se anota el nombre y apellido en cada préstamo, sin registro de clientes. Hay que saber quién tiene envases y hace cuánto. |
| Sin canje | Si el cliente trae el envase prestado para llenarlo, se registra su devolución y un préstamo nuevo. |
| Devolución y pérdida | Puede devolverlo otra persona, en cualquier jornada. La pérdida la registra cualquiera, sin cobrarle al cliente. |
| Inventario | Total, prestados y disponibles, con altas y bajas. Por ahora los envases no están identificados; más adelante tendrán un número único. |
| Reportes | Las ventas de growlers suman al total y se ven aparte. |
| Permisos | Todo lo hacen el Mozo y el Gerente. |

## 2. Dónde quedó

| Documento | Qué cambió |
|-----------|------------|
| 01 | Módulo nuevo `GRW`, §5.10, con RF-GRW-01 a 07. RF-CAR-08: presentación marcada como growler. RF-REP-01: ventas de mostrador aparte. RF-REP-10: reporte de growlers. RN-27: growlers y préstamos. RN-28: venta de mostrador. Matriz de §4.3, §3.2 y glosario. |
| 02 | CU-25 Vender growlers en el mostrador. CU-26 Registrar la devolución o la pérdida de un envase. CU-27 Gestionar el inventario de envases. CU-04 4d, CU-10 5d, CU-13 3b y CU-19. |
| 03 | §3.4, con un diagrama de secuencia y el ciclo de vida de un préstamo. Pantallas nuevas en §7. |
| 04 | PRESENTACION: es growler. CUENTA: de mostrador. ITEM: envase. Entidades nuevas PRESTAMO_ENVASE y MOVIMIENTO_ENVASES. Cálculos en §3. |

## 3. Definiciones del analista, confirmadas por el dueño (2026-12-20)

1. **Marca "growler" en la presentación (RF-CAR-08).** El sistema necesita saber qué presentaciones son growlers, para el mostrador, la pregunta por el envase y el reporte. Propongo una marca que el gerente pone en la carta, en lugar de reconocerlas por el nombre.
2. **Ventas de mostrador en los reportes (RF-REP-01).** Suman al total y a los medios de pago, pero no cuentan como cuentas cerradas ni entran en el ticket promedio.
3. **Anular el ítem de un growler prestado (RN-27, CU-13 3b).** El sistema pregunta si el cliente se llevó el envase. Si no se lo llevó, el préstamo se anula; si se lo llevó, sigue prestado.
4. **Corregir una venta de mostrador (RN-28).** La reabre el gerente, como cualquier cuenta cerrada. Como no tiene mesa ni nombre, el sistema le pide un nombre (RN-26, QA-40).
5. **Sin envases disponibles (RF-GRW-06).** El sistema avisa y deja prestar igual, porque el inventario puede tener diferencias mientras los envases no estén numerados.
6. **Deshacer una devolución o una pérdida registradas por error (CU-26 3b).** El préstamo vuelve a Prestado, con auditoría.

## 4. Para el arquitecto

- **Base nueva:**
  - marca en la presentación;
  - marca "de mostrador" en la cuenta;
  - envase en el ítem;
  - préstamos;
  - movimientos de inventario.
- **La venta de mostrador es una cuenta sin mesa ni nombre que nace Cerrada.** Choca con el `CHECK (mesa_id IS NOT NULL OR nombre_amistoso IS NOT NULL)` de la migración `0005` (respuesta sobre mesas con nombre, §1). Evaluá si conviene modelarla como cuenta o como entidad aparte.
- **Número de envase futuro:** conviene que el préstamo pueda recibir después el número del envase sin rehacer los datos (RF-GRW-03).
- **Búsqueda por nombre:** sin distinguir mayúsculas ni acentos (RF-GRW-07).
- **Concurrencia:** dos mozos no pueden registrar a la vez la devolución y la pérdida del mismo préstamo (CU-26 3a).

## 5. Para el diseñador

**Pantallas nuevas:**
- Venta de mostrador.
- Growlers prestados: lista con días, búsqueda e historial del cliente, acciones "Devuelto" y "Perdido", y estado de los envases con altas y bajas.

**Cambios en pantallas existentes:**
- **Confirmar un pedido:** el paso que pregunta por el envase, cuando el pedido tiene growlers (CU-10 5d).
- **Carta:** la marca de growler (CU-04 4d).

Ver 03 §7.

## 6. Para el desarrollador

Entra en la 2.0.0. Esperá lo que defina el arquitecto sobre la base antes de construirlo.
