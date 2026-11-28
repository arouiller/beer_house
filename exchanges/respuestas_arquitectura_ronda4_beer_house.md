# Juan Griego Beer House — Respuestas a las consultas de arquitectura, cuarta ronda

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (analista funcional)  | Respuesta a QA-32, aplicada en 02 (1.9.0). Registra los dos puntos del diseñador para el analista, que quedan pendientes del dueño. QA-33 queda pendiente del dueño. |
| 1.1.0   | 2026-11-28 | Claude (analista funcional)  | El dueño responde QA-33 (acepta el plan B), D-1 (se quita al Cocinero el permiso de cobrar) y D-2 (acepta la propuesta). Aplicado en 01 (1.9.0), 02 (1.10.0), 03 (1.6.0) y 04 (1.4.4). La ronda queda respondida por completo. |

---

Responde a [consultas_arquitectura_ronda4_beer_house.md](consultas_arquitectura_ronda4_beer_house.md) (1.0.0) y a §5 de las [respuestas del diseñador](respuestas_arquitectura_ronda1_diseno_beer_house.md) (1.0.0).

**Estado:**

| Estado | Consultas |
|--------|-----------|
| Respondida | QA-32, QA-33, D-1, D-2 |

---

## QA-32. CU-06, paso 3

- **Respuesta del analista:** **aplicada.** El paso 3 de CU-06 dice ahora que los productos no disponibles se marcan y no se ocultan, e incluye la tabla de reglas del diseñador: producto, presentación, categoría completa e inactivos, con la etiqueta de texto "Agotado por hoy".
- **Documentos actualizados:** 02 1.9.0.

## Puntos del diseñador para el analista (respuestas del diseñador, §5)

Se identifican como **D-1** y **D-2**. Son reglas de negocio, así que las decide el dueño.

### D-1. Cómo cobra el cocinero

- **Problema:** cualquier rol puede cobrar (RN-17), pero la pantalla del cocinero son las comandas de cocina, y desde ahí no llega a ninguna cuenta.
- **Opciones:**
  - **(a)** El cocinero tiene, desde el menú de usuario, un acceso "Cobrar una cuenta" que abre el listado de cuentas, solo para cobrar (propuesta del diseñador).
  - **(b)** Se le quita al cocinero el permiso de cobrar.
- **Respuesta del dueño:** **opción (b): se le quita al Cocinero el permiso de cobrar.** Como el descuento de cortesía se aplica al cobrar, tampoco aplica descuentos.
- **Documentos actualizados:**
  - 01 1.9.0: §4.1, matriz de §4.3, RN-17, RF-COB-10.
  - 02 1.10.0: CU-16.
  - 03 1.6.0: §2, §7.
  - 04 1.4.4: PAGO.
- **Para el diseñador:** no hace falta el acceso "Cobrar una cuenta" en el menú del cocinero.

### D-2. Listado de mesas del gerente en la notebook

- **Problema:** en la notebook, el gerente ve el listado de mesas con el diseño del celular, centrado en la pantalla.
- **Propuesta del diseñador:** alcanza para la primera versión. Un mapa del salón para notebook se diseñaría aparte, si el dueño lo quiere.
- **Respuesta del dueño:** **le sirve.** En la primera versión, el gerente usa en la notebook el mismo diseño de listado de mesas que el celular. No se diseña un mapa del salón.
- **Documentos actualizados:** 03 1.6.0 (§7, nota en la pantalla de listado de mesas). No cambia ningún requerimiento.

## QA-33. Plan B si no se puede apagar el despliegue automático solo en producción

- **Respuesta del dueño:** **acepta el plan B.** Si VP-11 muestra que no se puede apagar el despliegue automático solo en producción, el técnico sube una versión a la rama `produccion` únicamente cuando el dueño le dice "publicá".
- **Documentos a actualizar (arquitecto):** 05 (§9.2, DA-14), 06 (PRO-01, PRO-13), solo si VP-11 falla.
