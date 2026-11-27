# Juan Griego (beer house): respuestas a las consultas sobre la documentación

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.2 | 2026-11-27 | Arquitecto de sistemas | Respuestas del dueño aplicadas a los documentos (Q-01 a Q-44). Añadidas Q-45 a Q-47. Estado final por consulta en la sección "Estado final". Q-43: se retiran los valores de conexión de este documento. |
| v0.1 | 2026-11-27 | Arquitecto de sistemas (respuesta preparada) | Respuesta a las consultas Q-01 a Q-44 de `consultas_documentacion_beer_house.md` (v0.1). Cada consulta queda con una respuesta propuesta y con quién debe confirmarla. |

**Cómo leer este documento:**
- **Estado** de cada consulta:
  - **Resuelta por documento:** la respuesta ya está en un documento aprobado; sólo falta reflejarla en el texto que se contradice.
  - **Propuesta, confirmar:** respuesta técnica o de redacción que propone el arquitecto. Se aplica salvo objeción.
  - **Pendiente del dueño:** decisión de negocio. No se implementa hasta que el dueño la confirme. Se deja la recomendación para que la respuesta pueda ser "sí" o "no".
- Nada de este documento cambia la precedencia del índice. Hasta que el dueño confirme, las decisiones aprobadas (D-06, S-03, S-04, etc.) siguen vigentes.
- Los cambios en los documentos de referencia se aplicaron en v1.0.0 (commit 57ce0b0). Las confirmaciones pendientes se aplican en la versión siguiente.

## Estado final

Este cuadro es la referencia vigente. El resumen de más abajo refleja el estado antes de las respuestas del dueño.

| Consulta | Tema | Resultado | Dónde se aplicó | Estado |
|---|---|---|---|---|
| Q-01 | Reapertura de cuenta cerrada | Mozo y gerente | RF-18, CU-12, flujo 8, D-06 fila 10 | Aplicada (dueño) |
| Q-02 | Cobro de cuenta de barra | Mismo ciclo de estados | Flujo 2 | Resuelta por documento |
| Q-03 | Preparado de barra | El mozo también | RF-08, flujo 2, D-06 fila 5 | Aplicada (dueño) |
| Q-04 | Cuenta impaga | Estado `deuda`, sale de la mesa, no bloquea cierres | RF-37, CU-23, DER, flujo 7, D-06 fila 34 | Aplicada (dueño) |
| Q-05 | Caja del gerente | Turno de caja propio | RF-21, CU-21, DER | Aplicada (dueño) |
| Q-06 | Bloqueo circular al cerrar | No cierra con cuentas abiertas; deudas no bloquean | RF-23, CU-14, R-17, flujo 9 | Aplicada (dueño) |
| Q-07 | Primer usuario | Carga en el script inicial | Sin cambio en esta versión | Propuesta, confirmar |
| Q-08 | Versión para polling | Sin respuesta del dueño | Sin cambio | Propuesta, confirmar |
| Q-09 | Filas de D-06 | Se aprueban las once filas, con ajustes | Decisiones, D-06 filas 24 a 34 | Aplicada (dueño) |
| Q-10 | Autor del DDL y contrato | Desarrollador, con revisión del arquitecto | Sin cambio en esta versión | Propuesta, confirmar |
| Q-11 | Ronda nueva tras "pidió cuenta" | Vuelve a `abierta` | CU-10, flujo 3 | Propuesta aplicada, confirmar |
| Q-12 | "Ítem ya cobrado" | Cuenta no cerrada | RF-11, CU-11, flujo 4 | Resuelta por documento |
| Q-13 | Anulación parcial | Se anula el ítem completo y se vuelve a pedir cantidad | RF-11, CU-07, flujo 4 | Propuesta aplicada, confirmar |
| Q-14 | Aviso de ítem listo y anulaciones | Visual con sonido opcional; queda hasta confirmar | RF-08, flujo 4 | Aplicada (dueño) |
| Q-15 | Mover y transferir cuenta | Queda en bitácora e historial | RF-09, CU-20 | Resuelta por documento |
| Q-16 | Neto por debajo de lo pagado | Se impide con error | RF-20, CU-07, CU-08, R-12 | Aplicada (dueño) |
| Q-17 | Cortesía y rondas nuevas | Cubre el monto al aplicarla | CU-08, RF-26, flujo 5 | Aplicada (dueño) |
| Q-18 | Redondeo | Al centavo, mitad hacia arriba; sin múltiplos de 10 | RF-14, RF-16, diseño | Aplicada (dueño) |
| Q-19 | División en el modelo | Sólo ayuda de pantalla; quedan los pagos | RF-16, DER | Propuesta aplicada, confirmar |
| Q-20 | Modificadores con precio | Sin cambio en esta versión | Sin cambio | Propuesta, confirmar |
| Q-21 | Reapertura en turnos cerrados | Sólo turnos abiertos | CU-12, R-29, flujo 8 | Aplicada (dueño) |
| Q-22 | Cuentas por cobrar y cierre | Por cobrar bloquea; deuda no | R-17, CU-14 | Resuelta por documento (con Q-06) |
| Q-23 | Movimientos de caja | Sólo efectivo | DER | Aplicada (dueño) |
| Q-24 | Cobros QR y transferencia | Cuenta del mozo responsable | RF-18, DER, flujos 7 y 9 | Aplicada (dueño) |
| Q-25 | Día operativo y precios | Fecha de apertura del turno general; precio con turno siguiente | DER, RF-14, R-09 | Aplicada (dueño) |
| Q-26 | Reporte de saldos y deudas | Sí, sólo gerente | RF-26, RF-38 | Aplicada (dueño) |
| Q-27 | Administración de usuarios | Cambia PIN, quita roles, desactiva | RF-29, CU-17, D-06 fila 22 | Aplicada (dueño) |
| Q-28 | PIN único | Se quita R-20; PIN no único | DER, CU-17 | Propuesta aplicada, confirmar |
| Q-29 | Aviso de vencimiento | 5 minutos antes; "seguir" renueva | RF-35, CU-22 | Aplicada (dueño) |
| Q-30 | Sesión de cocina | Puede vencer, con aviso | RF-35, RF-07 | Aplicada (dueño) |
| Q-31 | Tirador | Cada tirador es un producto | RF-12, S-05 | Aplicada (dueño) |
| Q-32 | Lista de mesas | Pendiente: el dueño da la lista real | Sin cambio | **Pendiente del dueño** |
| Q-33 | Host de conexión (V-02) | Prueba de concepto; datos fuera del repositorio | Decisiones, fase 0 | Propuesta, confirmar |
| Q-34 | Segunda base de datos | No: el plan tiene una sola base | Arquitectura, diseño, fase 0, DER | Aplicada (dueño) |
| Q-35 | Ramas | `main` para producción y `prueba` para el sitio de prueba | Instrucciones, diseño, arquitectura | Aplicada (dueño) |
| Q-36 | Monitoreo sin procesos | Sin cambio en esta versión | Sin cambio | Propuesta, confirmar |
| Q-37 | Confirmación escrita de respaldo | Pendiente: fecha y medio | Sin cambio | **Pendiente del dueño** |
| Q-38 | Idioma de nombres en código | Sin cambio en esta versión | Sin cambio | Propuesta, confirmar |
| Q-39 | Librería de decimales | Sin cambio en esta versión | Sin cambio | Propuesta, confirmar |
| Q-40 | Vista del mozo en barra | Pendiente: validar con el prototipo | Sin cambio | **Pendiente de prototipo** |
| Q-41 | Rutas de los documentos | `docs/` en todo el repositorio | Todos los documentos | Aplicada |
| Q-42 | Referencias desactualizadas | Versiones de referencias actualizadas | Todos los documentos | Aplicada |
| Q-43 | Datos de conexión en el repositorio | Retirados; se entregan por separado | Decisiones, fase 0 | Aplicada |
| Q-44 | Estados de mesa y de cuenta | Cuenta vuelve a `abierta`; mesa ocupada | CU-12, flujo 8 | Resuelta por documento |
| Q-45 | Cobro o baja de deudas | Nueva: cómo y quién cobra una deuda, y si se da de baja | Pendiente (RF-37, CU-23) | **Pendiente del dueño** |
| Q-46 | Cambio de PIN por el propio usuario | Nueva: ¿puede cada usuario cambiar su PIN? | Pendiente (RF-29, CU-17) | **Pendiente del dueño** |
| Q-47 | Entorno de prueba sin segunda base | Nueva: cómo probar sin segunda base (ver opciones abajo) | Pendiente (fase 0, arquitectura 8) | **Pendiente del dueño** |

**Nota sobre "Propuesta aplicada, confirmar":** el arquitecto aplicó la propuesta a los documentos porque la regla de este documento dice que se aplica salvo objeción. Si el dueño la rechaza, se revierte en la siguiente versión.

---

## Resumen

Este resumen refleja el estado antes de las respuestas del dueño (v0.1). Ver "Estado final" arriba.

| Estado | Cantidad | Consultas |
|---|---|---|
| Resuelta por documento (incluye correcciones de redacción) | 7 | Q-02, Q-12, Q-15, Q-22, Q-41, Q-42, Q-44 |
| Propuesta, confirmar (técnica o redacción) | 13 | Q-07, Q-08, Q-10, Q-11, Q-13, Q-19, Q-20, Q-28, Q-33, Q-36, Q-38, Q-39, Q-43 |
| Pendiente del dueño | 23 | Q-01, Q-03, Q-04, Q-05, Q-06, Q-09, Q-14, Q-16, Q-17, Q-18, Q-21, Q-23, Q-24, Q-25, Q-26, Q-27, Q-29, Q-30, Q-31, Q-32, Q-34, Q-35, Q-37 |
| Pendiente de prototipo | 1 | Q-40 |

**Bloqueantes por prioridad (fase 1 y fase 3):** las decisiones del dueño que bloquean el DDL son **Q-04** (cierre de cuenta incobrable), **Q-05** (turno de caja del gerente) y **Q-01** (quién reabre). Sin esas tres, no se puede cerrar `001_inicial.sql`. Q-24 (cobros QR y transferencia por mozo o por local) también afecta el cuadre, así que conviene resolverla antes de la fase 1.

---

## 1. Prioridad alta

### Q-01. Quién puede reabrir una cuenta cerrada
- **Respuesta propuesta:** mesero y gerente (opción a), porque el flujo 8, decisión 4, del dueño ya lo dice así y RF-18, CU-12 y el flujo 8 lo repiten. Se corrige la fila 10 de D-06.
- **Por qué es del dueño:** D-06 (fila 10) y la decisión 4 del flujo 8 son dos decisiones aprobadas que se contradicen. Hay que elegir una.
- **Estado:** **Pendiente del dueño.** Recomendación: (a).

### Q-02. Cobro de una cuenta de barra
- **Respuesta:** opción (a). La sección 1 del flujo del mesero ya dice que la cuenta de barra "sigue los mismos estados que una mesa". Corregir la frase del flujo 6, paso 3, para que diga lo mismo.
- **Estado:** **Resuelta por documento.**

### Q-03. Quién marca como preparados los ítems de barra
- **Respuesta propuesta:** opción (b). El mesero también puede marcar "preparado" en los ítems de barra. Se agrega "mesero" a la fila 5 de D-06 (ítems de barra). Así el ciclo de estados (pendiente → preparado → entregado) es el mismo para barra y cocina, y el mozo no tiene que cambiar de rol para marcarlo.
- **Por qué no (a):** quitar el estado "preparado" para barra hace que el tiempo de espera de RF-08 se mida distinto para cada estación.
- **Estado:** **Pendiente del dueño** (es la decisión 13 del flujo). Recomendación: (b).

### Q-04. Cuenta "por cobrar" que nunca se cobra
- **Respuesta propuesta:** opción (a). El gerente cierra la cuenta como **incobrable**, con motivo obligatorio y registro en bitácora. El saldo queda como pérdida en los reportes (ver Q-26). Esto desbloquea la mesa (R-01) y el cierre del turno general (CU-21).
- **Cambios que implica:** estado `incobrable` en CUENTA (o un campo de cierre), una fila nueva en D-06 (gerente), una acción `cierre_incobrable` en la bitácora (DER, sección 3.1), y una regla en R-13.
- **Estado:** **Pendiente del dueño.** Bloquea la fase 1 (DDL). Recomendación: (a).

### Q-05. El gerente cobra y recibe cuentas, pero no tiene turno
- **Respuesta propuesta:** opción (a). El gerente abre su propio turno de caja, con el mismo tipo de registro que el turno de mozo, sin el requisito de rol mesero en `TURNO_CAJA.usuario_id`. Se renombra en el DER como "turno de caja", y "gerente en turno" pasa a significar "tener un turno de caja abierto" (R-16).
- **Estado:** **Pendiente del dueño** (el gerente tiene que aceptar que tiene caja propia). Bloquea la fase 1. Recomendación: (a).

### Q-06. Bloqueo circular al cerrar turnos
- **Respuesta propuesta:** opción (a), combinada con Q-04 y Q-05. El último turno de caja no puede cerrarse con cuentas abiertas: primero se cobran o se cierran como incobrables. Se quita "o se cierre el turno general" de CU-14, flujo alternativo 1a. CU-21 ya lo exige, así que queda coherente.
- **Estado:** **Pendiente del dueño**, porque depende de Q-04 y Q-05. Recomendación: (a).

### Q-07. Creación del primer usuario
- **Respuesta propuesta:** opción (a). Un script de carga inicial, que se ejecuta una sola vez en el despliegue, crea el primer administrador y el primer gerente con nombre y PIN tomados de variables de entorno. Ese mismo script puede cargar las mesas (Q-32).
- **Estado:** **Propuesta, confirmar** (arquitecto). Bloquea la fase 1 y la fase 7.

### Q-08. Número de versión para el polling
- **Respuesta propuesta:** opción (c) para la v1: respuesta completa en cada consulta, sin incremental. Con 12 mesas y 3 pantallas de operación el volumen es bajo. Se mide en la fase 0 (V-04). Si no alcanza, se pasa a la opción (a) con `actualizado_en` de precisión de milisegundos.
- **Cambios que implica:** se reemplaza "consulta incremental" por "consulta completa" en arquitectura, sección 6; se quita `desde_version` de diseño, sección 6.4; se simplifica el contrato OpenAPI del polling.
- **Estado:** **Propuesta, confirmar** (arquitecto). Bloquea la fase 1 y la fase 2.

### Q-09. Acciones que faltan en la matriz D-06
- **Respuesta propuesta:** se aprueban las once filas tal como están en la tabla de la consulta, con estos ajustes:
  - "Cerrar cuenta como incobrable" (Q-04): sólo gerente.
  - "Gestionar mesas (alta, zona, activa)": sólo gerente, que ya lo implica el DER, sección 7.
  - "Ver reporte de cierre del propio turno": mesero (propio) y gerente.
- **Estado:** **Pendiente del dueño** (la matriz la aprobó él y se amplía). Bloquea la fase 3. Recomendación: aprobar.

### Q-10. Contrato de API y DDL: ¿quién los escribe?
- **Respuesta propuesta:** opción (a). Los escribe el desarrollador según las fases de las instrucciones (DDL en fase 1, contrato en fase 2), con revisión del arquitecto. Se corrige la arquitectura, sección 14, para que diga "antes de la fase 3" en lugar de "antes de construir".
- **Estado:** **Propuesta, confirmar** (arquitecto). Bloquea el inicio de la fase 1.

---

## 2. Prioridad media

### Cuentas, pedidos y anulaciones

### Q-11. Ronda nueva después de "pidió cuenta"
- **Respuesta propuesta:** sí. Confirmar una ronda nueva devuelve la cuenta a `abierta` y la mesa a ocupada. Hay que aclararlo en CU-10, paso 3, y en el flujo 1 de estados.
- **Estado:** **Propuesta, confirmar** (dueño, por ser una regla de operación; baja complejidad).

### Q-12. Qué significa "ítem ya cobrado"
- **Respuesta:** la condición es que la cuenta no esté cerrada (R-14). Los pagos son por cuenta, así que "ítem cobrado" no existe como concepto. Si la anulación deja el neto por debajo de lo pagado, se aplica Q-16.
- **Estado:** **Resuelta por documento** (R-14). Corregir la redacción de CU-07 y del flujo 4 para que digan "cuenta cerrada".

### Q-13. Anulación parcial de un ítem con cantidad mayor que uno
- **Respuesta propuesta:** opción (a). Se anula el ítem entero y se vuelve a pedir la cantidad correcta. En la v1 no hay anulación parcial.
- **Estado:** **Propuesta, confirmar** (dueño, es una regla de operación; si no la objeta, queda).

### Q-14. Aviso al mozo cuando un ítem está listo, y aviso de anulación a la estación
- **Respuesta propuesta:** cambio visual con sonido opcional. El aviso de anulación queda en pantalla hasta que cocina o barra lo confirme con un toque.
- **Estado:** **Pendiente del dueño** (detalle de interfaz, pero lo define el dueño por cómo se usa la pantalla). Recomendación: la propuesta.

### Q-15. Mover y transferir una cuenta: bitácora e historial
- **Respuesta:** sí, las dos cosas. Un movimiento de mesa y una transferencia de cuenta van a HISTORIAL_CUENTA y a BITACORA. El DER ya lo sugiere y RNF-09 lo exige.
- **Estado:** **Resuelta por documento**. Agregar una línea explícita en RF-30.

### Descuentos, cortesías y redondeos

### Q-16. Descuento o anulación que deja el neto por debajo de lo pagado
- **Respuesta propuesta:** se impide la operación, con un error que indique anular primero el pago excedente (como en CU-12). Cumple R-12.
- **Estado:** **Pendiente del dueño**. Recomendación: la propuesta.

### Q-17. Cortesía sobre la cuenta y rondas posteriores
- **Respuesta propuesta:** opción (a). La cortesía cubre el monto que había al aplicarla. Las rondas nuevas se cobran aparte, y si se quiere otra cortesía, se aplica una nueva. Así `monto_aplicado` queda fijo, como dice el DER.
- **Estado:** **Pendiente del dueño** (es una regla de negocio que impacta a quien recibe la cortesía). Recomendación: (a).

### Q-18. Redondeo de centavos
- **Respuesta propuesta:**
  1. Redondeo al centavo, mitad hacia arriba, en precios y descuentos por porcentaje.
  2. En partes iguales, el centavo sobrante va en la primera parte.
  3. Redondear precios a múltiplos de 10 en la actualización masiva es una opción del dueño; por defecto, no.
- **Estado:** **Pendiente del dueño** (punto 3). Los puntos 1 y 2 son propuesta, confirmar (arquitecto).

### Q-19. División de cuenta en el modelo de datos
- **Respuesta propuesta:** la división es sólo ayuda en pantalla. Lo que queda registrado son los pagos. No cambia el DER.
- **Consecuencia:** no habrá reportes de "qué ítem pagó cada persona". Si el dueño lo quiere, se revisa.
- **Estado:** **Propuesta, confirmar** (dueño, para confirmar que no necesita el detalle por persona).

### Q-20. Modificadores con precio
- **Respuesta propuesta:** no en la v1. Un agregado con precio (por ejemplo "extra cheddar") se carga como producto aparte.
- **Estado:** **Propuesta, confirmar** (dueño, para confirmar que no hay agregados con precio en el menú real).

### Reapertura, turnos y cuadre

### Q-21. Reapertura de una cuenta de un turno ya cerrado
- **Respuesta propuesta:** sólo se reabren cuentas de turnos que sigan abiertos (turno general abierto y turno de mozo abierto). El pago nuevo va al turno de quien corrige. El cuadre ya cerrado no se recalcula; la bitácora explica la diferencia.
- **Estado:** **Pendiente del dueño** (impacta cómo se cierra un día). Recomendación: la propuesta.

### Q-22. Cuentas en "por cobrar" y el cierre del turno de mozo
- **Respuesta propuesta:** sí. Cualquier estado distinto de `cerrada` bloquea el cierre del turno de mozo. Se aclara R-17 en ese sentido.
- **Estado:** **Resuelta por documento**. Es la lectura natural de R-17 y del DER (`estado <> cerrada`). Aclarar la redacción.

### Q-23. Movimientos de caja en QR y transferencia
- **Respuesta propuesta:** limitar los movimientos de caja (ingresos, retiros, gastos) a efectivo. Así el cuadre de QR y transferencia sólo depende de los pagos. Se cambia la fórmula de CUADRE_MEDIO para QR y transferencia y el `medio` de MOVIMIENTO_CAJA queda fijo en efectivo.
- **Estado:** **Pendiente del dueño** (si hay retiros o gastos en QR o transferencia en el local real). Recomendación: la propuesta.

### Q-24. QR y transferencia: cuenta del local o del mozo
- **Respuesta:** los documentos no lo dicen. Es la pregunta de negocio más importante de este bloque, porque el cuadre por mozo depende de la respuesta. Hay dos caminos:
  - Una cuenta del local: el cuadre de QR y transferencia se hace por turno general, no por mozo. Cada mozo declara lo que le cobró, pero no hay saldo por mozo que cuadrar.
  - Una cuenta por mozo: el cuadre sigue por mozo, con la cuenta de cada uno.
- **Estado:** **Pendiente del dueño.** Bloquea el cuadre (CU-14 y RF-23).

### Fechas, día operativo y reportes

### Q-25. Día operativo que cruza la medianoche
- **Respuesta propuesta:**
  1. `TURNO_GENERAL.fecha` es la fecha en que abre el turno general.
  2. Un precio con vigencia "mañana" entra con el turno general siguiente, no a las 00:00 en medio del servicio.
  3. "Ventas del día" son las del turno general, no las del día calendario.
- **Estado:** **Pendiente del dueño**. Recomendación: la propuesta. Impacta RNF-10 (19:30 a 02:00).

### Q-26. Reporte de saldos pendientes e incobrables
- **Respuesta propuesta:** sí, dentro de los reportes del gerente (RF-24 a RF-26), con saldos pendientes y cuentas incobrables (si se aprueba Q-04).
- **Estado:** **Pendiente del dueño**. Recomendación: sí.

### Usuarios y seguridad

### Q-27. Cambiar PIN, desactivar usuarios y quitar roles
- **Respuesta propuesta:**
  1. El administrador cambia el PIN de cualquier usuario, con registro en bitácora. El usuario también puede cambiar su propio PIN desde su sesión (a confirmar).
  2. Sí, el administrador puede desactivar usuarios y quitar roles, con registro en bitácora. Se amplía la fila 22 de D-06.
  3. No se desactiva a un usuario con turno abierto: primero se cierra el turno o se transfieren sus cuentas. Si tiene sesión abierta, se cierra.
- **Estado:** **Pendiente del dueño** (cambia D-06, fila 22). Recomendación: la propuesta.

### Q-28. PIN único entre usuarios
- **Respuesta propuesta:** quitar la regla R-20. Como el inicio de sesión usa nombre y PIN, la unicidad no es necesaria, y evita revelar a quién pertenece un PIN.
- **Estado:** **Propuesta, confirmar** (arquitecto, por seguridad). Si el dueño quiere mantenerla, el mensaje de error no debe indicar a quién pertenece el PIN.

### Q-29. Aviso antes del vencimiento de sesión
- **Respuesta propuesta:** aviso 5 minutos antes del vencimiento. Tocar "seguir" renueva la sesión, porque es una interacción del usuario (RF-35).
- **Estado:** **Pendiente del dueño**. Recomendación: la propuesta.

### Q-30. Sesión de la pantalla de cocina
- **Respuesta propuesta:** aceptar el comportamiento. Si la cocina no tiene actividad durante una hora, la sesión se cierra. La pantalla de inicio muestra un aviso muy visible de "sesión cerrada". Eso no cambia RF-35.
- **Estado:** **Pendiente del dueño** (cambiaría la experiencia en cocina). Recomendación: aceptar.

### Menú y mesas

### Q-31. Cerveza y tirador
- **Respuesta propuesta:** se mantiene S-05: cada tirador es un producto. "Fuera de servicio" se aplica al tirador, no a la cerveza. Motivo: un tirador se queda sin barril, y eso es lo que pasa en la operación. Una misma cerveza en dos tiradores son dos productos con su tamaño. Si el dueño prefiere un producto por cerveza, hay que cambiar S-05 y RF-12.
- **Estado:** **Pendiente del dueño**. Recomendación: mantener S-05 (la propuesta del dueño).

### Q-32. Carga y numeración de mesas
- **Respuesta propuesta:** el dueño da la lista exacta de mesas (número y zona). Se carga en el script inicial (Q-07). El gerente puede modificarla (MESA: gerente total, ver Q-09).
- **Estado:** **Pendiente del dueño** (necesita la lista de mesas real).

---

## 3. Prioridad baja

### Plataforma, despliegue y operación

### Q-33. Host de conexión a la base (V-02)
- **Respuesta:** se resuelve en la fase 0, paso 1, como dice el documento. No requiere decisión ahora.
- **Estado:** **Propuesta, confirmar** (desarrollador, fase 0).

### Q-34. Base de prueba separada
- **Respuesta propuesta:** sí, una base de prueba separada desde la fase 0, si el plan lo permite. Es la misma recomendación de la consulta.
- **Estado:** **Pendiente del dueño** (verificar en el panel de Hostinger si el plan permite una segunda base; el dueño tiene acceso).

### Q-35. Rama de despliegue
- **Respuesta propuesta:** `main` para producción y una rama `prueba` para el sitio de prueba. El trabajo diario va en ramas con pull requests (instrucciones, sección 6). Por ahora sólo existe `v1.0.0`, que es la única rama del repositorio y se usa como rama por defecto.
- **Estado:** **Pendiente del dueño**. Recomendación: la propuesta. Hay que crear `main` antes de configurar el despliegue.

### Q-36. Monitoreo sin procesos en segundo plano
- **Respuesta propuesta:** un servicio externo gratuito de disponibilidad (que pide la página cada pocos minutos) y un resumen diario de `limite_intentos_pin` en la pantalla de bitácora del gerente.
- **Estado:** **Propuesta, confirmar** (arquitecto). El resumen de bitácora es un reporte más, dentro de RF-30.

### Q-37. Confirmación escrita del riesgo sin respaldo externo
- **Respuesta:** en los documentos no hay una confirmación escrita registrada. Las decisiones dicen "confirmada por escrito", pero no tienen la fecha ni la referencia.
- **Acción:** el dueño envía la confirmación escrita. Se registra en `decisiones_beer_house.md` con fecha y canal (por ejemplo "correo del 27/11/2026").
- **Estado:** **Pendiente del dueño.**

### Q-38. Idioma de los nombres en el código
- **Respuesta propuesta:** español para el dominio (igual que el DER: tablas, columnas, rutas de negocio). Inglés sólo para términos técnicos del framework (por ejemplo `middleware`, `pool`, `router`).
- **Estado:** **Propuesta, confirmar** (arquitecto).

### Q-39. Librería de decimales
- **Respuesta propuesta:** enteros en centavos, sin librería. Se corrige el diseño, sección 5.2, para que diga sólo eso. Así se respeta la lista aprobada de librerías (arquitectura, sección 9).
- **Estado:** **Propuesta, confirmar** (arquitecto).

### Interfaz

### Q-40. Vista del mozo que también atiende la barra
- **Respuesta:** se valida con el prototipo de celular, como dice la sección 10 de requerimientos (próximo paso 1). Hasta entonces, las pantallas se mantienen separadas, como están en el diseño.
- **Estado:** **Pendiente de prototipo** (dueño, con el prototipo).

### Mantenimiento de la documentación

### Q-41. Rutas de los documentos
- **Respuesta:** correcto. Se reemplazó `claude/` por `docs/` en v1.0.0 de cada documento.
- **Estado:** **Resuelta por documento** (corrección de redacción, aplicada en v1.0.0).

### Q-42. Referencias desactualizadas
- **Respuesta:** correcto. Casos de uso (referencias) y requerimientos (sección 7, MariaDB) se corrigieron en v1.0.0. La versión de MariaDB ya está verificada: `11.8.9-MariaDB-log`.
- **Estado:** **Resuelta por documento** (corrección de redacción).

### Q-43. Datos de conexión en el repositorio
- **Respuesta:** correcto, y hay más lugares de los que indicó el desarrollador: `decisiones_beer_house.md` (V-02 y control de versiones) y `fase0_prueba_plataforma_beer_house.md` (paso 1 y pregunta 1). Los valores no se reproducen en este documento.
- **Acción:** se quitan host y usuario de esos lugares y se reemplazan por "datos de conexión entregados por separado". La lista de accesos se entrega fuera del repositorio, como dice el índice. **Hecho en v0.6 de decisiones y v0.3 de fase 0.** Los commits anteriores del repositorio conservan los valores; el dueño decide si cambia la contraseña de la base por esa razón.
- **Estado:** **Propuesta, confirmar** (arquitecto). El dueño sólo confirma que los datos ya no se necesitan en el documento.

### Q-44. Estados de mesa y de cuenta mezclados
- **Respuesta:** correcto. En CU-12, paso 4, y flujo 8, paso 3, "ocupada" es estado de mesa; la cuenta vuelve a `abierta`. La mesa queda ocupada por la cuenta abierta.
- **Estado:** **Resuelta por documento** (corrección de redacción).

---

## Consultas nuevas (v0.2)

### Q-45. Cobro o baja de deudas
- **Tipo:** hueco.
- **Dónde:** RF-37, CU-23, DER (estado `deuda`).
- **Problema:** el dueño decidió que una cuenta impaga queda en la lista de deudas, pero no dice cómo se cobra después ni cuándo se da de baja.
- **Pregunta:** ¿quién cobra una deuda, con qué medio, en qué turno se registra el cobro y cuándo se da de baja una deuda sin cobrar?
- **Opciones:** (a) el gerente cobra y da de baja, con motivo; (b) el mozo que cobra la deuda la registra en su turno, y el gerente da de baja.
- **Recomendación:** (a), con bitácora.
- **Responde:** dueño. **Bloquea:** el diseño del cobro de deudas; no bloquea la fase 1.

### Q-46. Cambio de PIN por el propio usuario
- **Tipo:** hueco.
- **Dónde:** RF-29, CU-17.
- **Problema:** el dueño decidió que el administrador cambia el PIN de otros usuarios (Q-27), pero no dice si cada usuario puede cambiar su propio PIN.
- **Pregunta:** ¿cada usuario puede cambiar su PIN, o sólo el administrador?
- **Recomendación:** sí, cada usuario cambia su PIN con su PIN actual.
- **Responde:** dueño. **Bloquea:** la pantalla de cuenta de usuario; no bloquea la fase 1.

### Q-47. Entorno de prueba sin segunda base
- **Tipo:** contradicción.
- **Dónde:** arquitectura 8 y 14, diseño 10.6, fase 0.
- **Problema:** el plan tiene una sola base de datos (Q-34), pero el plan de pruebas supone un sitio de prueba con su propia base.
- **Opciones:** (a) el sitio de prueba usa la misma base que producción, con tablas temporales (no recomendado: el desarrollo puede afectar datos reales); (b) el sitio de prueba no tiene base, y las pruebas de datos se hacen en local contra MariaDB 11.8, con la prueba de plataforma de fase 0 como única prueba en Hostinger; (c) otra base de pago, si el dueño lo quiere.
- **Recomendación:** (b).
- **Responde:** dueño. **Bloquea:** el criterio de entrega "pruebas en el sitio de prueba" de las instrucciones; no bloquea la fase 1.

---

## 4. Lo que el dueño tiene que decidir

Agrupado para responder de una vez. Las consultas están en el orden en que bloquean el trabajo.

| # | Tema | Consultas | Recomendación |
|---|---|---|---|
| 1 | Quién reabre una cuenta cerrada | Q-01 | Mesero y gerente |
| 2 | Quién marca preparado los ítems de barra | Q-03 | El mesero también puede |
| 3 | Cierre de cuenta incobrable | Q-04, Q-06 | Gerente, con motivo y bitácora |
| 4 | El gerente tiene su propia caja | Q-05 | Sí, con turno de caja propio |
| 5 | Cobros QR y transferencia: cuenta del local o por mozo | Q-24 | Dueño decide; cambia el cuadre |
| 6 | Movimientos de caja sólo en efectivo | Q-23 | Sí, salvo caso real |
| 7 | Cortesía sobre la cuenta y rondas nuevas | Q-17 | La cortesía cubre el monto al aplicarla |
| 8 | Redondeo de centavos y precios a múltiplos de 10 | Q-18 | Al centavo, mitad hacia arriba; múltiplos de 10 opcional |
| 9 | Día operativo y medianoche | Q-25 | Fecha de apertura del turno general |
| 10 | Reportes de saldos pendientes e incobrables | Q-26 | Sí |
| 11 | Administrador cambia PIN, desactiva y quita roles | Q-27 | Sí, con bitácora |
| 12 | Aviso de vencimiento de sesión | Q-29 | 5 minutos antes; "seguir" renueva |
| 13 | Sesión de cocina que vence | Q-30 | Aceptar, con aviso visible |
| 14 | Cerveza y tirador como producto | Q-31 | Mantener S-05 (un tirador es un producto) |
| 15 | Lista de mesas (número y zona) | Q-32 | Dar la lista real |
| 16 | Base de prueba separada en Hostinger | Q-34 | Sí, si el plan lo permite |
| 17 | Rama `main` para producción y `prueba` | Q-35 | Crear `main` y `prueba` |
| 18 | Confirmación escrita de la falta de respaldo externo | Q-37 | Enviarla para registrarla |
| 19 | Validar la vista del mozo en el prototipo | Q-40 | Con el prototipo de celular |
| 20 | Anulación parcial de ítems con cantidad mayor que uno | Q-13 | No, se anula el ítem entero |

---

## 5. Próximos pasos

1. El dueño responde Q-32, Q-37, Q-40 y las consultas nuevas Q-45 a Q-47.
2. El dueño confirma o rechaza las propuestas marcadas "Propuesta aplicada, confirmar" (Q-11, Q-13, Q-19, Q-28) y las marcadas "Propuesta, confirmar" (Q-07, Q-08, Q-10, Q-20, Q-33, Q-36, Q-38, Q-39).
3. Con las respuestas pendientes, se actualizan los documentos afectados en una nueva versión.
4. El desarrollador sigue con la fase 0, que ya no depende de la base separada (Q-34).
