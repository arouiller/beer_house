# Juan Griego (beer house): consultas sobre la documentación, segunda ronda

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.1 | 2026-11-27 | Revisión de documentación | Segunda ronda de consultas, después de aplicar `respuestas_consultas_beer_house.md` (v0.2) a los documentos. |

**Documentos revisados:** requerimientos v0.24, casos de uso v0.12, flujos del mesero v0.8, DER v0.11, arquitectura v0.14, decisiones v0.6, diseño del desarrollador v0.4, fase 0 v0.3, instrucciones v0.2, índice v0.3, y `exchanges/respuestas_consultas_beer_house.md` v0.2.

**Cómo leer este documento:**
- Las consultas nuevas siguen la numeración de la primera ronda: empiezan en **Q-48**. Las consultas Q-01 a Q-47 conservan su número.
- La sección 1 lista lo que quedó abierto de la primera ronda, para responderlo en el mismo lugar.
- Las secciones 2 a 4 son consultas nuevas que aparecieron al aplicar las respuestas.
- Cada consulta trae tipo, dónde aparece, pregunta, recomendación, quién responde y qué fase bloquea (fases de las instrucciones del desarrollador, sección 4).

## Resumen

| Bloque | Consultas | Bloquea |
|---|---|---|
| Abiertas de la primera ronda | Q-07, Q-08, Q-10, Q-11, Q-13, Q-19, Q-20, Q-28, Q-32, Q-33, Q-36 a Q-40, Q-45 a Q-47 | Q-07, Q-08 y Q-10 bloquean el inicio de la fase 1 |
| Prioridad alta (nuevas) | Q-48 a Q-54 | Fase 1 (DDL) y fase 3 (permisos) |
| Prioridad media (nuevas) | Q-55 a Q-62 | Fases 4 y 5 |
| Mantenimiento (nuevas) | Q-63 a Q-67 | Ninguna; conviene corregirlas antes de la fase 1 |

---

## 1. Abiertas de la primera ronda

### 1.1 Propuestas sin confirmar y sin aplicar

Estas propuestas siguen sin respuesta y los documentos todavía dicen lo contrario. Hace falta un "sí" o un "no" para cada una.

| Consulta | Propuesta | Qué sigue diciendo el documento | Bloquea |
|---|---|---|---|
| Q-07 | Script de carga inicial con el primer administrador, el primer gerente y las mesas | Nada: no hay forma de crear el primer usuario | Fase 1 y fase 7 |
| Q-08 | Polling con respuesta completa, sin consulta incremental, en la v1 | Arquitectura 6 y 14 siguen pidiendo "consulta incremental" con un número de versión por recurso que el DER no tiene | Fase 1 y fase 2 |
| Q-10 | El desarrollador escribe el DDL (fase 1) y el contrato (fase 2) | Arquitectura 14: "si falta alguno, no empieza a construir" | Inicio de la fase 1 |
| Q-20 | Sin modificadores con precio en la v1 | Sin cambio | Fase 5 |
| Q-33 | Host de conexión se define en la fase 0 | Sin cambio | Fase 0 |
| Q-36 | Monitoreo externo de disponibilidad y resumen de `limite_intentos_pin` en la bitácora | Sin cambio | Fase 7 |
| Q-38 | Español para el dominio, inglés sólo para términos técnicos | Instrucciones 3: "inglés o español" | Fase 1 |
| Q-39 | Montos como enteros en centavos, sin librería | Diseño 5.2 sigue mencionando "una librería de decimales" | Fase 3 |

### 1.2 Propuestas aplicadas que esperan confirmación del dueño

Ya están en los documentos. Si el dueño no las objeta, quedan.

| Consulta | Qué se aplicó |
|---|---|
| Q-11 | Una ronda nueva devuelve la cuenta a `abierta` |
| Q-13 | Se anula el ítem completo; no hay anulación parcial |
| Q-19 | La división de cuenta es sólo ayuda de pantalla |
| Q-28 | El PIN deja de ser único (R-20 quitada) |

### 1.3 Pendientes del dueño

| Consulta | Tema | Recomendación ya dada |
|---|---|---|
| Q-32 | Lista real de mesas (número y zona) | Entregarla para el script inicial |
| Q-37 | Fecha y medio de la confirmación escrita del riesgo sin respaldo | Enviarla para registrarla en decisiones |
| Q-40 | Vista del mozo que atiende la barra | Validar con el prototipo |
| Q-45 | Cobro posterior y baja de deudas | El gerente cobra y da de baja, con motivo |
| Q-46 | Cambio de PIN por el propio usuario | Sí, con el PIN actual |
| Q-47 | Entorno de prueba sin segunda base | Pruebas de datos en local; Hostinger sólo para la fase 0 |

---

## 2. Prioridad alta (nuevas)

### Q-48. Pagos de QR y transferencia en el cuadre: ¿por turno o por cuenta?
- **Tipo:** ambigüedad, con impacto en el dinero.
- **Dónde:** DER, CUADRE_MEDIO, fórmula de `esperado` para QR y transferencia: "pagos vigentes de ese medio **en las cuentas del mozo**"; RF-18 y flujo 7: "se registran en la cuenta del mozo responsable" (Q-24).
- **Problema:** "cuenta" se usa con dos sentidos: la CUENTA del cliente (tabla) y la cuenta bancaria o de QR del mozo. Si la fórmula filtra por `CUENTA.mesero_id`, un cobro que hizo el mozo A antes de transferir la cuenta al mozo B pasa a sumarse en el cuadre de B, aunque el dinero entró en la cuenta de A. Lo mismo pasa con el efectivo, cuya fórmula no dice de qué pagos se trata.
- **Pregunta:** ¿el esperado de cada medio se calcula con los pagos registrados **en ese turno de caja** (`PAGO_DECLARADO.turno_mozo_id`), sin importar a quién pertenece hoy la cuenta?
- **Recomendación:** sí, para los tres medios. Y reemplazar en RF-18, flujo 7 y DER la frase "cuenta del mozo responsable" por "cuenta de cobro del mozo que registra el pago".
- **Responde:** dueño (el sentido) y arquitecto (la fórmula). **Bloquea:** fase 1.

### Q-49. Cobros de QR y transferencia del gerente
- **Tipo:** hueco.
- **Dónde:** Q-05 (turno de caja del gerente), Q-24 (cobros en la cuenta del mozo).
- **Pregunta:** cuando cobra el gerente con QR o transferencia, ¿en qué cuenta de cobro entra el dinero: una propia del gerente o la del local?
- **Recomendación:** la que use el gerente en la realidad; el cuadre de su turno de caja se hace igual que el de un mozo.
- **Responde:** dueño. **Bloquea:** fase 4.

### Q-50. Precio vigente con el día operativo: contradicción dentro de la misma regla
- **Tipo:** contradicción.
- **Dónde:** DER, PRECIO ("mayor `vigente_desde` que no supera la fecha de apertura del turno general vigente" y "un precio nuevo entra con el turno general siguiente"); R-09; RF-14; CU-16, regla y flujo alternativo 2a.
- **Problema:**
  1. Si a las 21:00 el gerente carga un precio con `vigente_desde` = hoy, y el turno general abierto tiene fecha de hoy, la primera regla lo aplica **en ese mismo turno**, no en el siguiente.
  2. Si lo carga a las 01:00 (ya es mañana en el calendario), R-09 no le deja poner `vigente_desde` = fecha del turno, porque es anterior a la fecha de carga.
  3. Sin turno general abierto, no está definido qué precio muestra el menú.
- **Pregunta:** ¿cuál es la regla exacta?
- **Recomendación:** el precio vigente de un ítem es el de mayor `vigente_desde` **estrictamente menor o igual a la fecha del turno general en el que se pide**, y un precio cargado durante un turno abierto no puede tener `vigente_desde` menor o igual a la fecha de ese turno. "Hoy" en CU-16 2a es la fecha operativa (la del turno general abierto, o la fecha local si no hay turno). Sin turno abierto, el menú muestra el precio que regirá en el próximo turno.
- **Responde:** arquitecto, con confirmación del dueño. **Bloquea:** fase 1.

### Q-51. Quién pasa una cuenta a deuda si el gerente no está
- **Tipo:** hueco operativo.
- **Dónde:** RF-37, CU-23, D-06 fila 34 (sólo gerente); RF-23 y CU-14 (el mozo no cierra con cuentas en `por_cobrar`).
- **Problema:** si un cliente se va sin pagar y el gerente no está en el local, nadie puede pasar la cuenta a deuda; el mozo no puede cerrar su turno, y si no hay otro mozo, tampoco puede transferirla. Vuelve a aparecer el bloqueo de Q-06.
- **Preguntas:**
  1. ¿El gerente está siempre presente (con sesión y turno de caja) mientras el local opera?
  2. Si no, ¿el mozo puede pasar una cuenta a deuda, con motivo, y el gerente la revisa después en el reporte de deudas?
- **Recomendación:** permitir que el mozo la pase a deuda con motivo obligatorio y registro en bitácora; el gerente la revisa en RF-38.
- **Responde:** dueño. **Bloquea:** fase 3 (matriz) y fase 4.

### Q-52. Desde qué estados se pasa una cuenta a deuda, y qué queda registrado
- **Tipo:** hueco.
- **Dónde:** CU-23 (precondición: "saldo pendiente y el cliente se fue"), RF-37, DER CUENTA, SALDO_PENDIENTE, HISTORIAL_CUENTA.
- **Preguntas:**
  1. ¿Sólo desde `por_cobrar`, o también desde `abierta` y `pidio_cuenta` (cliente que se va sin pagar nada)?
  2. ¿Dónde queda el motivo: sólo en la bitácora, o también en HISTORIAL_CUENTA con un tipo nuevo `paso_a_deuda`?
  3. ¿Se registra un SALDO_PENDIENTE con el monto adeudado en el momento del paso a deuda?
- **Recomendación:** desde cualquier estado distinto de `cerrada`; motivo en bitácora y en HISTORIAL_CUENTA; y un SALDO_PENDIENTE con el monto. Con esto, el DDL de HISTORIAL_CUENTA gana un valor de `tipo`.
- **Responde:** dueño (1) y arquitecto (2 y 3). **Bloquea:** fase 1.

### Q-53. Gerente y turnos de otros mozos
- **Tipo:** ambigüedad.
- **Dónde:** D-06 fila 17 ("abrir y cerrar turno de mozo: mesero (propio), gerente") y fila 18; CU-14 ("cada mozo cierra su propio turno; no cierra el de otro mozo").
- **Problema:** la fila 17 puede leerse como "el gerente abre y cierra **su** turno de caja" o "el gerente abre y cierra **cualquier** turno de mozo". CU-14 dice que nadie cierra el turno de otro.
- **Preguntas:**
  1. ¿El gerente puede cerrar el turno de un mozo que se fue sin cerrarlo (por ejemplo, se le quedó sin batería el celular)?
  2. ¿El gerente puede registrar un movimiento de caja en el turno de otro mozo (fila 18)?
- **Recomendación:** sí a las dos, con motivo y bitácora: es la única salida si un mozo se va sin cerrar, y sin eso el turno general no se puede cerrar.
- **Responde:** dueño. **Bloquea:** fase 3.

### Q-54. Apertura del turno de caja del gerente: ¿obligatoria?
- **Tipo:** ambigüedad.
- **Dónde:** CU-21, apertura, paso 2 ("el gerente también abre su turno de caja"); RF-21; CU-01 (el turno de mozo exige rol activo mesero).
- **Preguntas:**
  1. ¿El gerente abre su turno de caja siempre, o sólo si va a cobrar o a recibir cuentas?
  2. ¿Desde qué rol activo lo abre: gerente (CU-21) o mesero (CU-01)?
- **Recomendación:** opcional, desde el rol gerente. Sin turno de caja abierto, el gerente no cobra ni recibe cuentas.
- **Responde:** dueño. **Bloquea:** fase 4.

---

## 3. Prioridad media (nuevas)

### Q-55. Reapertura: qué turno debe estar abierto y quién queda responsable
- **Tipo:** ambigüedad.
- **Dónde:** CU-12 3b ("el turno general y el turno de caja de la cuenta"), R-29, flujo 8; respuesta a Q-21 ("el pago nuevo va al turno de quien corrige").
- **Problema:** `CUENTA.turno_mozo_id` es el turno en que se abrió. Si la cuenta se transfirió, el responsable está en otro turno. Además, la regla "el pago nuevo va al turno de quien corrige" no quedó escrita en los documentos.
- **Preguntas:**
  1. ¿El turno que debe estar abierto es el de apertura de la cuenta, el del responsable actual o el de quien reabre?
  2. Si un mozo reabre una cuenta de otro mozo, ¿pasa a ser el responsable?
  3. ¿Se escribe en CU-12 y en el DER que el pago corregido se imputa al turno de quien lo registra?
- **Recomendación:** basta con que estén abiertos el turno general y el turno de caja de quien reabre; quien reabre pasa a ser responsable (queda en HISTORIAL_CUENTA); el pago nuevo va a su turno.
- **Responde:** dueño. **Bloquea:** fase 4.

### Q-56. Anulación de un pago registrado en un turno ya cerrado
- **Tipo:** hueco.
- **Dónde:** R-29 (sólo se reabren cuentas de turnos abiertos), CU-12, CUADRE_MEDIO.
- **Problema:** dentro del mismo turno general, una cuenta pudo cobrarse en el turno de un mozo que **ya cerró** su turno. Según cómo se responda Q-55, la cuenta puede reabrirse igual y su pago anularse, lo que deja el cuadre guardado de ese turno distinto de sus pagos vigentes.
- **Pregunta:** ¿se permite anular un pago cuyo turno de caja ya está cerrado?
- **Recomendación:** sí, pero el cuadre cerrado no se recalcula; la anulación queda en bitácora y aparece en el reporte de cierre del turno general como ajuste.
- **Responde:** dueño. **Bloquea:** fase 4.

### Q-57. Ventas, deudas y reportes
- **Tipo:** hueco.
- **Dónde:** RF-24 a RF-26, RF-37, RF-38.
- **Preguntas:**
  1. ¿Los ítems de una cuenta en deuda cuentan como venta en los reportes de ventas y de productos más vendidos?
  2. Cuando se cobre una deuda (Q-45), ¿el cobro aparece en las ventas del día del cobro o del día de la deuda?
- **Recomendación:** los ítems cuentan como venta del día en que se pidieron (lo que se consumió); el cobro posterior aparece como cobro de deuda, separado, en el día del cobro.
- **Responde:** dueño. **Bloquea:** fase 5.

### Q-58. Quitar un rol o desactivar a un usuario con sesión abierta
- **Tipo:** hueco.
- **Dónde:** RF-29, CU-17 (Q-27), R-07.
- **Preguntas:**
  1. Si el administrador quita el rol que el usuario tiene activo en su sesión, ¿la sesión se cierra o pasa a otro rol?
  2. ¿Se puede desactivar a un usuario que es responsable de cuentas en deuda, o que es el único gerente activo?
- **Recomendación:** (1) la sesión se cierra con un motivo nuevo `cambio_permisos`; (2) sí a las deudas (no son cuentas abiertas), no al único gerente activo, igual que con el último administrador (CU-17 2a).
- **Responde:** dueño. **Bloquea:** fase 3.

### Q-59. Lista de usuarios en la pantalla de inicio
- **Tipo:** ambigüedad, con impacto de seguridad.
- **Dónde:** CU-22, paso 1 ("el usuario elige su nombre en la lista de usuarios, o escribe su nombre"); RF-28; R-20 quitada (Q-28).
- **Problema:** mostrar la lista de nombres a cualquiera que abra la aplicación, junto con un PIN de 4 dígitos, le ahorra a un atacante la mitad del trabajo. El tope por usuario (RF-32) lo limita, pero no lo evita.
- **Pregunta:** ¿se muestra la lista, o el usuario escribe su nombre?
- **Recomendación:** mostrar la lista sólo en dispositivos donde ya inició sesión alguien del personal (identificador de dispositivo conocido); en un dispositivo nuevo, escribir el nombre.
- **Responde:** dueño. **Bloquea:** fase 3.

### Q-60. Sonido del aviso de ítem listo
- **Tipo:** ambigüedad.
- **Dónde:** RF-08 y Q-14 ("con sonido opcional").
- **Pregunta:** ¿quién activa el sonido: cada usuario en su dispositivo, o el gerente para todos?
- **Recomendación:** cada usuario en su dispositivo, guardado en el navegador.
- **Responde:** dueño. **Bloquea:** fase 6.

### Q-61. Cantidad real de bases de datos del plan
- **Tipo:** verificación.
- **Dónde:** Q-34 ("el plan no permite una segunda base"), arquitectura 8, diseño 10.6, fase 0 sección 6.
- **Problema:** la decisión de no tener base de prueba cambia el plan de pruebas y la fase 0 (tablas temporales en la base de producción). Conviene confirmar el límite en el panel de Hostinger antes de aceptar ese riesgo, porque los planes de hosting web suelen incluir más de una base.
- **Pregunta:** ¿cuántas bases permite el panel del plan contratado?
- **Responde:** dueño, en el panel. **Bloquea:** Q-47 y fase 0.

### Q-62. Fase 0 sobre la base de producción
- **Tipo:** contradicción.
- **Dónde:** fase 0, sección 6 (ahora: "la prueba usa la misma base con tablas temporales"), frente a Q-47 (pendiente, con recomendación de probar en local).
- **Problema:** la fase 0 ya quedó escrita como si Q-47 estuviera decidida. Además, la prueba de carga del paso 3 (50 peticiones concurrentes) corre sobre la base que después usará producción.
- **Pregunta:** ¿se acepta que la fase 0 use la base de producción mientras todavía no hay datos reales?
- **Recomendación:** sí, sólo para la fase 0 y antes de cargar cualquier dato real, con un prefijo de tablas (`f0_`) que se borra al terminar.
- **Responde:** dueño. **Bloquea:** fase 0.

---

## 4. Mantenimiento de la documentación (nuevas)

### Q-63. El índice no refleja las versiones nuevas
- **Dónde:** índice v0.3, sección 1 (tabla de precedencia) y sección 3 (pendientes).
- **Problema:** el control de versiones dice que se actualizaron las versiones, pero la tabla sigue en requerimientos v0.23, casos de uso v0.11, flujos v0.7, DER v0.10, arquitectura v0.13 y decisiones v0.5. Los pendientes siguen mencionando la decisión 13 y la nota de MariaDB, ya resueltas.
- **Acción:** actualizar la tabla a v0.24, v0.12, v0.8, v0.11, v0.14 y v0.6, y reemplazar los pendientes por los de la sección 1.3 de este documento.

### Q-64. Referencias cruzadas que siguen desactualizadas
- **Dónde y qué dice:**
  - Casos de uso v0.12: "requerimientos v0.23, flujos del mesero v0.6, decisiones v0.3".
  - Flujos v0.8: "requerimientos v0.23 y casos de uso v0.11".
  - Arquitectura v0.14, sección 13: tabla de estado con las versiones anteriores, y "Arquitectura v0.13, esta versión".
  - Diseño v0.4, instrucciones v0.2 e índice: "reglas R-01 a R-27"; el DER ya llega a R-29.
- **Acción:** actualizar. La respuesta a Q-42 la marcó como aplicada, pero estas quedaron.

### Q-65. La matriz por entidad del DER no coincide con D-06
- **Dónde:** DER v0.11, sección 7 ("consistente con D-06").
- **Problema:** no refleja los cambios de esta ronda:
  - Mesero en RONDA e ITEM_PEDIDO no tiene "marcar preparado (ítems de barra)" (Q-03).
  - MESA: falta que la gestión es sólo del gerente (fila 33).
  - CUENTA: falta el paso a deuda (fila 34) y la reapertura por el mesero (fila 10).
  - TURNO_MOZO: falta el turno de caja del gerente (Q-05).
  - USUARIO: faltan cambio de PIN, quitar roles y desactivar (fila 22).
- **Acción:** actualizar la sección 7, o reemplazarla por una referencia a D-06 para no mantener dos matrices.

### Q-66. Detalles de la matriz D-06 y de RF-30
- **Dónde:** decisiones v0.6; requerimientos RF-30.
- **Problema:**
  - El control de versiones de decisiones habla de "filas 24 a 35", pero la matriz termina en la fila 34.
  - La fila 34 dice "cerrar cuenta como incobrable, pasa a deuda", pero una cuenta en deuda no está cerrada.
  - RF-30 no incluye las acciones nuevas de bitácora del DER: `cuenta_a_deuda`, `cambio_pin`, `desactivacion_usuario`.
- **Acción:** corregir a "filas 24 a 34", renombrar la fila 34 a "Pasar cuenta a deuda" y completar RF-30.

### Q-67. Otros documentos que no recogen las respuestas
- **Dónde y qué falta:**
  - Requerimientos, sección 4 (actores): el gerente no menciona su turno de caja (Q-05).
  - Requerimientos, sección 8 (modelo conceptual): la cuenta no menciona el estado deuda (RF-37).
  - Requerimientos, RF-22: no dice que los movimientos de caja son sólo en efectivo (Q-23).
  - DER: la entidad sigue llamándose TURNO_MOZO y las acciones `apertura_turno_mozo` y `cierre_turno_mozo`, aunque ahora la usa también el gerente. Conviene decidir si se renombra a TURNO_CAJA antes de escribir el DDL, porque después cuesta una migración.
  - `respuestas_consultas_beer_house.md` dice que los cambios se aplicarían "en una nueva versión (v1.0.1)", pero ya están aplicados en `v1.0.0`.
- **Acción:** corregir. El renombre de TURNO_MOZO lo decide el arquitecto.
