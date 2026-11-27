# Juan Griego (beer house): consultas sobre la documentación, tercera ronda

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.1 | 2026-11-27 | Revisión de documentación | Tercera ronda de consultas, después de `respuestas_consultas_ronda2_beer_house.md` (v0.1) y de los commits que aplican Q-63 a Q-67 y el renombre a TURNO_CAJA. |

**Documentos revisados:** requerimientos v0.25, casos de uso v0.13, flujos del mesero v0.9, DER v0.13, arquitectura v0.16, decisiones v0.8, diseño del desarrollador v0.5, instrucciones v0.3, índice v0.4, fase 0 v0.3, y `exchanges/respuestas_consultas_ronda2_beer_house.md` v0.1.

**Cómo leer este documento:**
- Las consultas nuevas siguen la numeración: empiezan en **Q-68**. Las anteriores conservan su número.
- La sección 1 pide cerrar lo que quedó como "propuesta, confirmar". No repite el contenido: está en `respuestas_consultas_ronda2_beer_house.md`.
- Las secciones 2 y 3 son consultas nuevas.

## Resumen

| Bloque | Consultas | Bloquea |
|---|---|---|
| Confirmaciones del arquitecto (Q-68) | Q-07, Q-08, Q-10, Q-33, Q-36, Q-38, Q-39 | Q-07, Q-08 y Q-10 bloquean el inicio de la fase 1 |
| Confirmaciones del dueño (Q-69) | Q-11, Q-13, Q-19, Q-20, Q-28, Q-48 a Q-60, Q-62 | Q-48, Q-50 y Q-52 bloquean la fase 1 |
| Pendientes del dueño, sin cambios | Q-32, Q-37, Q-40, Q-45, Q-46, Q-47, Q-61 | Q-47 y Q-61 bloquean la fase 0 |
| Nuevas, alta | Q-70 a Q-73 | Fase 1 |
| Nuevas, mantenimiento | Q-74 | Ninguna; corregir antes de la fase 1 |

---

## 1. Confirmaciones pendientes

### Q-68. Propuestas que dependen sólo del arquitecto
- **Tipo:** proceso.
- **Dónde:** `respuestas_consultas_ronda2_beer_house.md`, sección 1: Q-07, Q-08, Q-10, Q-33, Q-36, Q-38 y Q-39 figuran con "Responde: Arquitecto" y estado "Propuesta, confirmar".
- **Problema:** quien propone y quien confirma es la misma persona, y las propuestas no avanzan. Tres de ellas bloquean el inicio de la fase 1, y los documentos siguen diciendo lo contrario:
  - Arquitectura 6 y 14: "consulta incremental" con un número de versión por recurso (Q-08).
  - Arquitectura 14: "si falta alguno, no empieza a construir" (Q-10).
  - Diseño 5.2: "o una librería de decimales" (Q-39).
  - Ningún documento dice cómo se crea el primer usuario (Q-07).
- **Pregunta:** ¿el arquitecto da por confirmadas estas siete propuestas y las aplica a los documentos?
- **Recomendación:** sí, en una sola versión de cada documento afectado.
- **Responde:** arquitecto. **Bloquea:** inicio de la fase 1.

### Q-69. Confirmaciones del dueño, en una sola respuesta
- **Tipo:** proceso.
- **Dónde:** `respuestas_consultas_ronda2_beer_house.md`, secciones 1 a 3.
- **Problema:** hay 18 propuestas que esperan un "sí" o un "no" del dueño. Las que bloquean el DDL son:
  - **Q-48:** el cuadre se calcula con los pagos del turno de caja (`PAGO_DECLARADO.turno_caja_id`), no con el responsable actual de la cuenta. Mientras no se aplique, la fórmula del DER sigue imputando al mozo que recibe una cuenta los cobros que hizo el mozo anterior.
  - **Q-50:** regla exacta del precio vigente según el día operativo.
  - **Q-52:** desde qué estados se pasa a deuda y qué se registra (agrega `paso_a_deuda` a HISTORIAL_CUENTA).
- **Pregunta:** ¿el dueño puede responder la lista completa (Q-11, Q-13, Q-19, Q-20, Q-28, Q-48 a Q-60, Q-62) con "sí" o "no" a cada una?
- **Recomendación:** responder primero Q-48, Q-50 y Q-52, que bloquean la fase 1.
- **Responde:** dueño. **Bloquea:** fase 1.

---

## 2. Prioridad alta (nuevas)

### Q-70. R-01 y R-02 no contemplan el estado deuda
- **Tipo:** contradicción.
- **Dónde:** DER, sección 5: R-01 ("una mesa tiene como máximo una cuenta con `estado <> cerrada`") y R-02 ("único entre cuentas de barra no cerradas"); frente a R-28 y a las columnas generadas `mesa_abierta` y `barra_nombre_abierto`, que sólo cuentan `abierta`, `pidio_cuenta` y `por_cobrar`.
- **Problema:** una cuenta en `deuda` no está cerrada, así que el texto de R-01 y R-02 la incluye y el de R-28 la excluye. El DDL sale de la columna generada, pero las pruebas de reglas (diseño 9.3) se escriben contra el texto.
- **Recomendación:** reescribir R-01 y R-02 con "estado `abierta`, `pidio_cuenta` o `por_cobrar`". Revisar también la frase "sin cuenta no cerrada: libre" en la descripción de MESA.
- **Responde:** arquitecto. **Bloquea:** fase 1.

### Q-71. Cierre de sesión por desactivación de usuario
- **Tipo:** hueco.
- **Dónde:** RF-29 y CU-17 (si el usuario desactivado tiene sesión abierta, la sesión se cierra); DER, SESION.`motivo_cierre` (sólo `manual`, `vencimiento` o `nueva_sesion`); diseño 5.3 (códigos de error 401).
- **Problema:** la regla ya está decidida, pero no hay motivo de cierre para registrarla ni código de error para que el dispositivo avise. Q-58 propone además `cambio_permisos` para cuando se quita el rol activo.
- **Pregunta:** ¿se agregan los motivos `desactivacion` (y `cambio_permisos`, si se confirma Q-58) y un código de error 401 `SESION_CERRADA_ADMINISTRADOR`?
- **Recomendación:** sí, con un solo motivo `administrador` para los dos casos, más simple de mostrar en el dispositivo.
- **Responde:** arquitecto. **Bloquea:** fase 1.

### Q-72. Bitácora sin acción para quitar roles
- **Tipo:** hueco.
- **Dónde:** RF-29 y D-06, fila 22 (el administrador asigna y quita roles); DER, BITACORA.`accion` (sólo `asignacion_rol`).
- **Pregunta:** ¿se agrega la acción `quita_rol`, o `asignacion_rol` registra ambas cosas con el detalle en `detalle`?
- **Recomendación:** agregar `quita_rol`; es más fácil de filtrar en la bitácora del gerente.
- **Responde:** arquitecto. **Bloquea:** fase 1 (la lista de acciones va en un `CHECK`).

### Q-73. El diseño del desarrollador no recoge las dos rondas de respuestas
- **Tipo:** hueco.
- **Dónde:** diseño del desarrollador v0.5. La palabra "deuda" no aparece en el documento.
- **Problema:** las decisiones ya aplicadas en requerimientos, casos de uso y DER no llegaron al documento que el desarrollador usa para implementar:
  - **Sección 7 (transacciones):** falta el paso a deuda (cambiar estado, liberar mesa, bitácora y, si se confirma Q-52, HISTORIAL_CUENTA y SALDO_PENDIENTE en la misma transacción). Falta la reapertura con la verificación de turnos abiertos (R-29).
  - **Sección 8.2 (pantallas):** faltan la lista de deudas, el reporte de saldos y deudas (RF-38), la apertura y el cierre del turno de caja del gerente, el aviso de vencimiento de sesión (5 minutos antes, Q-29) y, en la pantalla del administrador, el cambio de PIN, la quita de roles y la desactivación.
  - **Sección 9.3 (pruebas):** las reglas R-28 y R-29 no están en ningún nivel de pruebas, y CU-23 no está entre los casos de uso de extremo a extremo.
  - **Sección 11 (valores):** falta el redondeo al centavo, mitad hacia arriba (Q-18), y el aviso de vencimiento de 5 minutos.
- **Recomendación:** actualizar el diseño a v0.6 con estos puntos antes de la fase 1.
- **Responde:** arquitecto. **Bloquea:** fase 1 (pruebas de reglas) y fase 6 (pantallas).

---

## 3. Mantenimiento (nuevas)

### Q-74. Restos del renombre a TURNO_CAJA y textos que quedaron viejos
- **Tipo:** mantenimiento.
- **Dónde y qué dice:**
  - Índice v0.4, sección 1: la fila del DER dice "reglas de integridad R-01 a R-27"; el DER llega a R-29.
  - DER v0.13, TURNO_CAJA: la descripción sigue siendo "Turno de un mozo dentro del turno general".
  - DER v0.13, MOVIMIENTO_CAJA: "durante un turno de mozo".
  - DER v0.13, R-05 y relación R5: "turnos de mozo".
  - Arquitectura v0.16, sección 4: el módulo de caja dice "turno de mozo con fondo inicial".
  - Arquitectura v0.16, sección 13: se actualizaron las versiones pero no las descripciones; por ejemplo, flujos sigue diciendo "dos puntos pendientes de confirmación" y DER no menciona deuda, turno de caja ni R-28 y R-29.
  - Decisiones v0.8, D-06 fila 17: "Abrir y cerrar turno de mozo".
  - Decisiones v0.8, fila Q-09: "incobrable sólo gerente"; la fila 34 ya se llama "Pasar cuenta a deuda".
- **Recomendación:** usar "turno de caja" en todo texto que se refiera a la entidad y dejar "turno de mozo" sólo cuando se habla de la persona.
- **Responde:** arquitecto. **Bloquea:** nada.
