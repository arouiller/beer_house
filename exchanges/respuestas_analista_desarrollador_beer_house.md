# Juan Griego Beer House — Respuestas del analista a la respuesta del desarrollador

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (analista funcional)  | Respuestas del dueño a DV-01 y a la parte del dueño de DV-03. Aplicado en 01 (1.12.0), 02 (1.12.0), 03 (1.7.0) y 04 (1.6.0). Se abre P-18. |

---

Responde a [respuesta_pedido_version_funcional_beer_house.md](respuesta_pedido_version_funcional_beer_house.md) (1.0.0), §4, en las consultas que involucran al analista o al dueño: DV-01 y DV-03. DV-02, DV-04 y DV-05 son para el arquitecto y el diseñador.

**Estado:**

| Estado | Consultas |
|--------|-----------|
| Respondida | DV-01 |
| Respondida por el dueño; la aplica el arquitecto en 05 y 06 | DV-03 |
| Nueva, abierta | P-18 (surge de DV-01) |

---

## DV-01. Ítems sin entregar en una cuenta ya cobrada

- **Respuesta del dueño:** **acepta la propuesta.**
  - En una cuenta Cobrada se siguen permitiendo los cambios de preparación y entrega de sus ítems: En preparación, Listo y Entregado.
  - Siguen bloqueados los pedidos nuevos, las anulaciones, los descuentos y el cambio de nombre.
  - La comanda muestra esos ítems con la marca "cobrada".
  - Al cerrar la jornada, las comandas muestran solo la jornada abierta.
- **Documentos actualizados:**
  - 01 1.12.0: RN-10 (excepción), RF-COB-05.
  - 02 1.12.0: CU-11 2b, CU-12 3a, CU-16 2a.
  - 03 1.7.0: nota en §5, ciclo de vida del ítem.

### P-18. Cómo ve el mozo un ítem listo de una cuenta ya cobrada

- **Surge de DV-01**, al aplicarla. Cuando se cobra, la mesa queda libre, y el indicador de "ítems listos" (RF-COM-04) solo aparece en cuentas abiertas. Un ítem que pasa a Listo después del cobro no aparece en el listado del mozo ni del barman.
- **Mientras tanto:** quien lo preparó avisa de palabra (nota operativa de CU-12). Con eso alcanza para la versión funcional.
- **Propuesta del analista, pendiente del dueño:** que los listados de mesas y de cuentas de barra muestren, hasta que se entreguen, los ítems listos de las cuentas cobradas de la jornada, con la marca "cobrada".
- **Para el desarrollador:** no hace falta esperar la respuesta para avanzar. Si el dueño acepta la propuesta, es un agregado en los listados, sin cambios en el modelo.

## DV-03. Datos del sitio de testing para la prueba del dueño

- **Respuesta del dueño:** **acepta la propuesta.**
  - La carga inicial de testing trae solo lo de 04 §5: roles, el gerente de testing, medios de pago, sectores, 12 mesas y configuración. **Sin carta ni otros usuarios.**
  - Los datos del gerente de testing se los pasa el desarrollador al dueño por mensaje directo, no por el repositorio.
  - Para empezar de cero, el dueño vacía la base de testing desde el panel y la carga inicial vuelve a correr sola.
- **Documentos actualizados:** 04 1.6.0 (§5, sitio de testing).
- **Para el arquitecto:** 05 DA-18, que ya no menciona una carta de prueba, y 06, con el procedimiento nuevo para vaciar la base de testing.
