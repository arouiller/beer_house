# Juan Griego Beer House — Respuestas del analista a la entrega de prototipos 4

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-12-03 | Claude (analista funcional)  | Responde D-9 y D-10 de la [entrega de prototipos 4](entrega_prototipos4_diseno_beer_house.md). Aplicado en 00 (1.2.39), 01 (2.6.1), 02 (2.6.1) y 04 (2.5.0). |

---

**Para:** el diseñador y el desarrollador (segunda entrega).

## D-9. Período anterior de los atajos de mes y de año

**Decisión del dueño: se acepta la propuesta.** Está en 04 §3, en la fila nueva "Período anterior", y en 01 RF-REP-09 (d).

| Rango elegido | Se compara con |
|---------------|----------------|
| Este mes | El mismo tramo del mes anterior. Si el mes anterior es más corto, el tramo termina en su último día: al 31/3, del 1/2 al 28/2. |
| Mes anterior | El mes completo anterior a ese. |
| Este año | El mismo tramo del año anterior. Al 29/2, hasta el 28/2. |
| Últimos 7 días, últimos 30 días y fechas libres | Los días inmediatamente anteriores, del mismo largo. |

La pantalla muestra siempre las fechas de los dos períodos.

**Lo que agregué a tu propuesta:** qué pasa con los meses más cortos y con el 29 de febrero.

## D-10. Ticket promedio en el promedio por día de la semana

**Aplicada, sin decisión del dueño,** porque sigue la regla que ya estaba en 04 §3: el ticket promedio es ventas ÷ cuentas, no el promedio de los tickets.

- **Ticket de un día de la semana:** Σ ventas de esos días ÷ Σ cuentas cerradas de esos días.
- **Ventas netas, cuentas cerradas y litros:** sin cambios.

Está en 04 §3 y en 01 RF-REP-09 (d).

## Nota

Desde 01 2.5.0, la "cuenta de barra" se llama **mesa con nombre** (P-25, [pedido de mesas con nombre](pedido_mesas_con_nombre_beer_house.md)). Si los prototipos de la 2.0.0 se actualizan, conviene usar el nombre nuevo.
