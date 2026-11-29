# Juan Griego Beer House — Respuestas del analista a la entrega de prototipos 3

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (analista funcional)  | Aplica la §4 de la entrega y dos decisiones de pantalla aprobadas por el dueño. Aplicado en 00 (1.2.30), 01 (2.2.0) y 02 (2.2.0). |

---

Responde a [entrega_prototipos3_diseno_beer_house.md](entrega_prototipos3_diseno_beer_house.md) (1.0.1), §4, y recoge dos decisiones de §2.4 aprobadas por el dueño.

**Para:** el diseñador y el desarrollador.

## 1. Motivos para anular un pago y corregir el medio

- **Aprobados por el dueño:** Se registró otro medio, Error de carga y Otro. "Otro" pide escribirlo.
- **Aplicado** en el mismo formato que los motivos de descuento de RF-COB-10:
  - 01 RF-COB-12 y RF-COB-16;
  - 02 CU-23, paso 3, y CU-24, paso 4.

## 2. "Pidió la cuenta" en la hoja Dividir

- Coincide con CU-15, paso 5. No cambia ningún documento.
- La sugerencia de un botón en la cabecera de la cuenta queda para después de que el dueño use el sistema, si la pide.

## 3. El rol Barman en prototipos 2

- Los documentos 01 a 04 ya no tienen el rol Barman desde la 2.0.0: la disponibilidad de los productos de barra es del Mozo (01 §4.3, 02 CU-05).
- Los dos ejemplos de prototipos 2 quedan desactualizados. No cambia ningún documento: rige lo que dicen los documentos, como indica la entrega (§1).

## 4. Decisiones de pantalla que pasan a los documentos

Las dos las aprobó el dueño (entrega, §2.4). Las paso a los documentos porque son reglas de comportamiento, no solo de diseño.

| Decisión | Aplicado en |
|----------|-------------|
| Si el último pedido ya está pagado, el cobro no elige ningún ítem. | 01 RF-COB-01; 02 CU-16 2b |
| El crédito a favor no se aplica solo: el pago avisa y ofrece "Usar $ X de crédito", que lo carga como medio y deja el resto para otro. | 01 RF-COB-02; 02 CU-16 5b y CU-22 paso 5 |

## 5. Nota sobre el reporte de anulaciones

La entrega (§5) dice que a la pestaña de RF-REP-05 de prototipos 1 le faltan dos columnas: **devoluciones** y **correcciones de medio**. 01 RF-REP-05 las incluye, junto con los pagos anulados, los créditos generados y las cuentas cerradas sin consumo. Conviene actualizar el prototipo antes de que el desarrollador llegue a ese reporte, porque está en la primera entrega.
