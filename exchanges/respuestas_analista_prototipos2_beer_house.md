# Juan Griego Beer House — Respuestas del analista a la entrega de prototipos 2

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (analista funcional)  | Aplica D-3, con la respuesta del dueño, y responde D-5, D-6 y D-7. D-4 queda pendiente del dueño. Pasa a los requerimientos los motivos de descuento aprobados. Aplicado en 01 (1.10.0), 02 (1.11.0) y 04 (1.5.0). |
| 1.1.0   | 2026-11-28 | Claude (analista funcional)  | El dueño responde D-4: orden alfabético como alternativa inicial, que se revisa después de la prueba inicial. Aplicado en 01 (1.11.0). |

---

Responde a [entrega_prototipos2_diseno_beer_house.md](entrega_prototipos2_diseno_beer_house.md) (1.2.1), §4, y a la nota de [pedido_version_funcional_beer_house.md](pedido_version_funcional_beer_house.md) (1.2.0), §2.3, sobre las consultas D-4 a D-7.

**Estado:**

| Estado | Consultas |
|--------|-----------|
| Aplicada (respuesta del dueño) | D-3, D-4 |
| Respondida por el analista | D-5, D-6, D-7 |

---

## D-3. Lo agotado no se reinicia solo

- **Respuesta del dueño (registrada por el diseñador):** sigue agotado hasta que alguien lo cambie.
- **Aplicado:** 01 RF-CAR-06; 02 CU-05 (regla); 04 PRESENTACION.
- **Recordatorio al abrir la jornada:** el dueño no lo pidió. Queda como sugerencia del diseñador, fuera de los requerimientos.

## D-4. Orden de los productos dentro de una categoría

- **Respuesta del dueño (1.1.0):** **orden alfabético como alternativa inicial.** Después de una prueba inicial se decide si es la forma definitiva.
- **Cómo queda:** orden alfabético dentro de cada categoría, en la toma de pedidos y en la carta QR, sin ordenamiento manual. En la pantalla de carta del gerente, los inactivos van al final, como propuso el diseñador.
- **Seguimiento:** queda abierto como **P-17** en 01, para decidir después de la prueba inicial de la versión funcional. Si se pasa a un orden manual, se agrega el campo "orden" al producto y las flechas ▲ ▼ en la pantalla de carta, como en las categorías.
- **Aplicado:** 01 RF-CAR-01 y P-17.

## D-5. Las presentaciones se dan de baja, no se borran

- **Respuesta:** **sí, se acepta la propuesta.** Se deduce de RN-15 y RN-06: los ítems pedidos referencian la presentación, así que borrarla rompería el historial. Una presentación desactivada no se ve ni se puede pedir, y puede reactivarse. Solo se descarta una presentación agregada en el editor que todavía no se guardó.
- **Aplicado:** 01 RN-15; 02 CU-04 4c; 04 PRESENTACION.

## D-6. Reactivar un usuario desactivado

- **Respuesta:** **sí, se acepta la propuesta.** Es la consecuencia de "se desactivan, no se eliminan" (RN-15). El usuario vuelve con su contraseña anterior; si no la recuerda, el gerente se la restablece.
- **Aplicado:** 01 RF-ACC-06; 02 CU-03 2c; 04 USUARIO.

## D-7. Formato del nombre de usuario

- **Respuesta:** **sí, se acepta la propuesta.** Se guarda en minúsculas y sin espacios, se compara sin distinguir mayúsculas al entrar y es único sin distinguir mayúsculas. Responde al uso en celular (RNF-14). El primer gerente (`arouiller`, QA-31) ya cumple el formato.
- **Aplicado:** 01 RF-ACC-06; 02 CU-01 1a y CU-03 3a y 3d; 04 USUARIO.

## Otros ajustes por la entrega aprobada

- **Motivos rápidos de descuento**, aprobados por el dueño (entrega, §6): Invitación de la casa, Demora, Error del local y Otro. "Otro" pide escribirlo. Aplicado en 01 RF-COB-10.
- **La contraseña temporal se muestra una sola vez**, al crear o restablecer, según el prototipo aprobado (entrega, §2.1). Aplicado en 02 CU-03 3e.
