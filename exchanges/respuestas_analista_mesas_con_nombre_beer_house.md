# Juan Griego Beer House — Respuestas del analista: mesas con nombre

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-12-03 | Claude (analista funcional)  | Responde la §2 y la §3 de la [respuesta del arquitecto sobre mesas con nombre](respuestas_arquitecto_mesas_con_nombre_beer_house.md) (1.0.0). Aplicado en 00 (1.2.38), 01 (2.5.1 y 2.6.0), 02 (2.6.0) y 03 (2.4.1). |

---

**Para:** el arquitecto y el desarrollador.

## 1. QA-40: reabrir una cuenta sin mesa o con el nombre en uso

**Decisión del dueño: se acepta la propuesta tal como la planteaste.**

| Dónde | Qué dice ahora |
|-------|----------------|
| 02 CU-17, paso 3 de reabrir | La cuenta recupera su mesa y su nombre o alias. Si la mesa tiene otra cuenta abierta, queda como **mesa con nombre**, que se puede asignar después a una mesa libre (CU-14 1a). Antes decía "queda sin mesa hasta que se cierre". |
| 02 CU-17 2a | Queda sin mesa y sin nombre ni alias: el sistema pide un nombre y sugiere "Mesa 4 (reabierta)". El gerente puede cambiarlo. |
| 02 CU-17 2b | Su nombre o alias ya lo usa otra cuenta abierta: el sistema pide otro y sugiere "Grupo de Ana (2)". El gerente puede cambiarlo. |
| 01 RN-26 | El mismo comportamiento, como regla. |

## 2. RF-ATE-10 repetido

**Corregido en 01 2.5.1.**

- El alias de una mesa numerada pasa a ser **RF-ATE-11**, después de RF-ATE-10, "pidió la cuenta".
- Corregí las referencias en:
  - 01 P-25;
  - 02 CU-09 (índice y 3b);
  - 03 §7;
  - el [pedido de mesas con nombre](pedido_mesas_con_nombre_beer_house.md) (1.0.1).
- **Para el arquitecto:** en 05 §7.2, la fila "CU-09, RF-ATE-10 Dos cuentas abiertas con el mismo nombre o alias" tiene que decir RF-ATE-11.
