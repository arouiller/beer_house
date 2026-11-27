# Juan Griego (beer house): consultas sobre la documentación

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.1 | 2026-11-27 | Revisión de documentación | Primera versión. Preguntas, contradicciones y huecos encontrados al revisar los 10 documentos de `docs/`. |

**Documentos revisados:** índice v0.2, requerimientos v0.23, casos de uso v0.11, flujos del mesero v0.7, DER v0.10, arquitectura v0.13, decisiones v0.5, diseño del desarrollador v0.3, instrucciones v0.1, fase 0 v0.2.

**Cómo leer este documento:**
- Cada consulta tiene un identificador `Q-xx`, para no chocar con los prefijos que ya usa el proyecto (P, A, S, D, V, R, AD).
- **Tipo:** *contradicción* (dos documentos dicen cosas distintas), *hueco* (falta una regla), *ambigüedad* (la regla admite más de una lectura) o *mantenimiento* (corrección de forma).
- **Responde:** el dueño, a través del arquitecto, para las de negocio. El arquitecto, para las técnicas.
- **Bloquea:** la fase de las instrucciones del desarrollador (sección 4) que no puede cerrarse sin la respuesta.
- **Recomendación:** opción sugerida, para que la respuesta pueda ser "sí" o "no". No es una decisión tomada.

## Resumen

| Prioridad | Consultas |
|---|---|
| Alta: bloquean el DDL (fase 1) o el núcleo (fase 3) | Q-01 a Q-10 |
| Media: bloquean módulos de operación (fase 4) o menú y reportes (fase 5) | Q-11 a Q-32 |
| Baja: interfaz, operación y mantenimiento de documentos | Q-33 a Q-44 |

---

## 1. Prioridad alta

### Q-01. Quién puede reabrir una cuenta cerrada
- **Tipo:** contradicción.
- **Dónde:** requerimientos RF-18 (corrección), CU-12 y flujo 8 dicen "mozo o gerente". Decisiones D-06, fila 10, dice "Gerente". El diseño (6.5) pide implementar D-06 "tal cual".
- **Problema:** por precedencia manda requerimientos, pero la matriz aprobada que se implementa dice otra cosa.
- **Pregunta:** ¿el mesero puede reabrir una cuenta cerrada?
- **Opciones:** (a) mesero y gerente, y se corrige D-06; (b) sólo gerente, y se corrigen RF-18, CU-12 y flujo 8.
- **Recomendación:** (a), porque es lo que dice el documento de mayor nivel y el flujo del mesero ya lo supone.
- **Responde:** dueño. **Bloquea:** fase 3 (autorización).

### Q-02. Cobro de una cuenta de barra
- **Tipo:** contradicción.
- **Dónde:** CU-11, precondición: "cuenta en estado pidió cuenta o por cobrar". Flujo 6, paso 3: "en una cuenta de barra, el estado queda igual".
- **Problema:** si una cuenta de barra nunca pasa a `pidio_cuenta`, CU-11 no permite cobrarla.
- **Pregunta:** ¿una cuenta de barra pasa por el estado "pidió cuenta"?
- **Opciones:** (a) sí, igual que una mesa, y se corrige el flujo 6; (b) no, y CU-11 admite cobrar una cuenta de barra en estado `abierta`.
- **Recomendación:** (a): un solo ciclo de estados para mesa y barra simplifica reglas y pruebas.
- **Responde:** dueño. **Bloquea:** fase 4.

### Q-03. Quién marca como preparados los ítems de barra
- **Tipo:** contradicción (ya registrada como decisión 13 del flujo).
- **Dónde:** D-06, fila 5 (rol barra); flujo 2, paso 4 (el mozo sirve y marca entregado, sin paso de preparado).
- **Problema:** hoy no hay personal de barra: los mozos la cubren. Si sólo el rol barra puede marcar preparado, el mozo tiene que cambiar de rol (CU-18) y pierde los permisos de mesero mientras tanto.
- **Opciones:** (a) los ítems de barra pasan directo de `pendiente` a `entregado` cuando los marca el mesero; (b) el mesero también puede marcar preparado los ítems de barra; (c) sólo el rol barra, como dice D-06.
- **Recomendación:** (a) o (b). Con (a), el tiempo de espera de barra (RF-08) se mide hasta la entrega.
- **Responde:** dueño. **Bloquea:** fase 3 (matriz de permisos) y fase 4.

### Q-04. Cuenta "por cobrar" que nunca se cobra
- **Tipo:** hueco.
- **Dónde:** CU-11, flujo alternativo 4a; flujo 7, paso 5; DER R-01, R-13 y R-17; CU-21.
- **Problema:** si el cliente se va sin pagar, la cuenta queda en `por_cobrar` con saldo mayor que cero. Como sólo se cierra con saldo cero (R-13):
  - la mesa queda ocupada para siempre (R-01: una cuenta no cerrada por mesa);
  - el mozo sólo puede cerrar su turno transfiriendo la cuenta;
  - el gerente nunca puede cerrar el turno general (CU-21, sin cuentas abiertas).
- **Pregunta:** ¿cómo se cierra una cuenta que no se va a cobrar?
- **Opciones:** (a) el gerente la cierra como **incobrable**, con motivo obligatorio y registro en bitácora; el saldo queda como pérdida en los reportes; (b) se cierra con una cortesía por el saldo; (c) queda abierta y se libera la mesa, pasándola a una lista de deudas.
- **Recomendación:** (a). Requiere un estado o tipo de cierre nuevo en el DER, una fila nueva en D-06 y una acción nueva de bitácora.
- **Responde:** dueño. **Bloquea:** fase 1 (DDL).

### Q-05. El gerente cobra y recibe cuentas, pero no tiene turno
- **Tipo:** hueco.
- **Dónde:** D-06, filas 13 y 17; DER `PAGO_DECLARADO.turno_mozo_id` (obligatorio), `TURNO_MOZO.usuario_id` ("debe tener rol mesero"), R-16 ("gerente en turno"); CU-14.1.
- **Problema:** el gerente puede registrar cobros, pero todo pago necesita un turno de mozo, y el turno de mozo exige rol mesero. Además, "gerente en turno" no está definido en ninguna entidad.
- **Pregunta:** ¿el gerente abre su propio turno de caja?
- **Opciones:** (a) el gerente abre un TURNO_MOZO propio (se quita la restricción de rol mesero) y "gerente en turno" significa tener ese turno abierto; (b) los cobros del gerente se imputan al turno del mozo responsable de la cuenta; (c) se crea un turno de gerente distinto.
- **Recomendación:** (a): reutiliza el cuadre y no agrega entidades. Hay que renombrar mentalmente "turno de mozo" a "turno de caja".
- **Responde:** dueño. **Bloquea:** fase 1 (DDL).

### Q-06. Bloqueo circular al cerrar turnos
- **Tipo:** contradicción.
- **Dónde:** CU-14, flujo alternativo 1a ("hasta que haya alguien disponible o se cierre el turno general"); CU-21, paso 2 (no se cierra con turnos de mozo abiertos); flujo 9.
- **Problema:** si el último mozo en turno tiene cuentas abiertas y no hay gerente en turno, el mozo no puede cerrar hasta que se cierre el turno general, y el turno general no se puede cerrar hasta que cierre el mozo.
- **Pregunta:** ¿cómo se resuelve el cierre del último turno con cuentas abiertas?
- **Opciones:** (a) el último turno no puede cerrarse con cuentas abiertas: primero se cobran o se cierran como incobrables (Q-04); (b) el gerente, sin turno propio, puede recibir las cuentas; (c) el gerente puede cerrar el turno de un mozo.
- **Recomendación:** (a), combinada con Q-04 y Q-05. Se quita "o se cierre el turno general" de CU-14.
- **Responde:** dueño. **Bloquea:** fase 4.

### Q-07. Creación del primer usuario
- **Tipo:** hueco.
- **Dónde:** CU-17 (requiere un administrador con sesión); CU-16 (requiere un gerente).
- **Problema:** no se describe cómo existe el primer administrador ni el primer gerente.
- **Pregunta:** ¿cómo se crea el primer administrador?
- **Opciones:** (a) un script de carga inicial que se ejecuta una sola vez en el despliegue, con nombre y PIN tomados de variables de entorno; (b) una pantalla de configuración inicial que sólo funciona con la base vacía.
- **Recomendación:** (a): es más fácil de controlar y no deja una pantalla expuesta.
- **Responde:** arquitecto. **Bloquea:** fase 1 y fase 7.

### Q-08. Número de versión para el polling
- **Tipo:** hueco.
- **Dónde:** arquitectura 6 ("un número de versión por recurso"); diseño 6.4 (`desde_version`); DER sin ninguna columna de versión ni de última modificación.
- **Problema:** la consulta incremental no tiene en qué apoyarse en el modelo de datos.
- **Pregunta:** ¿qué dato marca los cambios?
- **Opciones:** (a) una columna `actualizado_en` con precisión de milisegundos en CUENTA, RONDA e ITEM_PEDIDO; (b) un contador de versión por cuenta y por estación; (c) devolver el estado completo en cada consulta, sin incremental.
- **Recomendación:** (c) para la v1, con 12 mesas el volumen es chico, y medirlo en la fase 0. Si no alcanza, (a).
- **Responde:** arquitecto. **Bloquea:** fase 1 y fase 2.

### Q-09. Acciones que faltan en la matriz de permisos D-06
- **Tipo:** hueco.
- **Dónde:** D-06 frente a casos de uso y DER, sección 7.
- **Problema:** estas acciones no tienen fila, y el diseño dice que cada endpoint declara su permiso:

| Acción | Dónde aparece | Propuesta |
|---|---|---|
| Marcar cerveza fuera de servicio y reactivarla | CU-13 (mesero o gerente) | Mesero, gerente |
| Marcar producto agotado hoy | RF-13 | Mesero, gerente |
| Marcar "pidió cuenta" | CU-10 | Mesero, gerente |
| Registrar saldo pendiente | CU-11, 4a | Mesero, gerente |
| Dividir cuenta | CU-11 | Mesero, gerente |
| Consultar cuentas de barra | DER, sección 7 (rol barra) | Barra, mesero, gerente |
| Ver pantalla de cocina | RF-07 | Cocina, gerente |
| Ver cuenta y su resumen | RF-15, RF-19 | Mesero, gerente |
| Ver reporte de cierre del propio turno | RF-27 | Mesero (propio), gerente |
| Gestionar mesas (alta, zona, activa) | DER, MESA | Gerente |
| Cerrar cuenta como incobrable | Q-04 | Gerente |

- **Pregunta:** ¿se aprueban estas filas?
- **Responde:** dueño. **Bloquea:** fase 3.

### Q-10. Contrato de API y DDL: ¿son entrada o salida del desarrollador?
- **Tipo:** contradicción.
- **Dónde:** arquitectura 14 ("si falta alguno, no empieza a construir": OpenAPI, `001_inicial.sql`, criterios de aceptación); instrucciones 4 (el desarrollador produce el DDL en la fase 1 y el contrato en la fase 2).
- **Pregunta:** ¿quién escribe el DDL, el contrato OpenAPI y los criterios de aceptación?
- **Opciones:** (a) el desarrollador, según las fases de las instrucciones, con revisión del arquitecto; (b) el arquitecto, antes de que empiece el desarrollo.
- **Recomendación:** (a), y la sección 14 de la arquitectura pasa a decir "antes de la fase 3".
- **Responde:** arquitecto. **Bloquea:** el inicio de la fase 1.

---

## 2. Prioridad media

### Cuentas, pedidos y anulaciones

### Q-11. Ronda nueva después de "pidió cuenta"
- **Tipo:** ambigüedad.
- **Dónde:** CU-10, paso 3; flujo 1 de estados ("no se agregan ítems sin una nueva ronda").
- **Pregunta:** si el cliente pide algo más después de pedir la cuenta, ¿la cuenta vuelve a `abierta`?
- **Recomendación:** sí, confirmar una ronda nueva devuelve la cuenta a `abierta`.
- **Responde:** dueño.

### Q-12. Qué significa "ítem ya cobrado"
- **Tipo:** ambigüedad.
- **Dónde:** CU-07, precondición; flujo 4, validaciones; DER R-14 ("su cuenta no está cerrada").
- **Problema:** los pagos son por cuenta, no por ítem, así que "ítem cobrado" no tiene representación.
- **Pregunta:** ¿la condición para anular es sólo que la cuenta no esté cerrada?
- **Recomendación:** sí (R-14). Si hay pagos y el neto queda por debajo de lo pagado, ver Q-16.
- **Responde:** dueño.

### Q-13. Anulación parcial de un ítem con cantidad mayor que uno
- **Tipo:** hueco.
- **Dónde:** RF-10, CU-07, DER ITEM_PEDIDO (`cantidad`).
- **Pregunta:** si se pidieron 3 empanadas y se anula 1, ¿cómo se registra?
- **Opciones:** (a) se anula el ítem entero y se vuelve a pedir la cantidad correcta; (b) se permite anular una parte, dividiendo el ítem en dos registros.
- **Recomendación:** (a) en la v1, o cargar cada unidad como ítem separado.
- **Responde:** dueño.

### Q-14. Aviso al mozo cuando un ítem está listo, y aviso de anulación a la estación
- **Tipo:** hueco.
- **Dónde:** CU-05, paso 3 ("el sistema avisa al mesero"); flujo 4, paso 4 (aviso de anulación a cocina o barra).
- **Preguntas:**
  1. ¿Cómo avisa: sólo un cambio visual en la pantalla, o también sonido o vibración?
  2. ¿El aviso de anulación queda en pantalla hasta que alguien lo confirma, o se muestra un tiempo y desaparece?
- **Recomendación:** cambio visual con sonido opcional; el aviso de anulación queda hasta que cocina lo confirme con un toque.
- **Responde:** dueño.

### Q-15. Mover y transferir una cuenta: bitácora e historial
- **Tipo:** ambigüedad.
- **Dónde:** flujo 1, criterio de aceptación (cambio de mesero en bitácora); RF-30 (lista de acciones); DER BITACORA (`movimiento_mesa`, `transferencia_cuenta`) y HISTORIAL_CUENTA.
- **Pregunta:** ¿el movimiento de mesa y la toma de cuenta durante el turno (no sólo al cerrar) van a bitácora y a historial a la vez?
- **Recomendación:** sí, ambos, como ya sugiere el DER.
- **Responde:** arquitecto.

### Descuentos, cortesías y redondeos

### Q-16. Descuento o anulación que deja el neto por debajo de lo pagado
- **Tipo:** hueco.
- **Dónde:** R-12 (pagos vigentes ≤ neto), CU-07, CU-08.
- **Problema:** si la cuenta tiene pagos y después se anula un ítem o se aplica un descuento, el neto puede quedar por debajo de lo pagado y el saldo, negativo.
- **Pregunta:** ¿se impide la operación o se exige anular un pago primero?
- **Recomendación:** se impide, con un error que indique anular el pago excedente (como en CU-12).
- **Responde:** dueño.

### Q-17. Cortesía sobre la cuenta y rondas posteriores
- **Tipo:** ambigüedad.
- **Dónde:** CU-08, 1a ("el total neto queda en cero"); DER DESCUENTO (`monto_aplicado` = total de la cuenta al aplicarla).
- **Pregunta:** si después de una cortesía sobre la cuenta se pide otra ronda, ¿la ronda nueva también es cortesía?
- **Opciones:** (a) no: la cortesía cubre el monto que había al aplicarla; (b) sí: la cortesía cubre toda la cuenta y se recalcula.
- **Recomendación:** (a), porque `monto_aplicado` ya se guarda fijo.
- **Responde:** dueño.

### Q-18. Redondeo de centavos
- **Tipo:** hueco.
- **Dónde:** RF-14 (actualización masiva por porcentaje), RF-16 (partes iguales), CU-08 (descuento por porcentaje), D-03.
- **Preguntas:**
  1. ¿A cuántos decimales y con qué regla se redondean los precios y descuentos que resultan de un porcentaje?
  2. Al dividir en partes iguales, ¿quién paga el centavo sobrante?
  3. ¿Conviene redondear los precios a pesos enteros (o a múltiplos de 10) en la actualización masiva?
- **Recomendación:** redondeo al centavo, mitad hacia arriba; el sobrante de la división va en la primera parte. Para precios, ofrecer redondeo a múltiplos de 10 como opción.
- **Responde:** dueño.

### Q-19. División de cuenta en el modelo de datos
- **Tipo:** hueco.
- **Dónde:** RF-16 y CU-11 (por ítem, en partes iguales o por persona); el DER no tiene entidad para la división.
- **Pregunta:** ¿la división es sólo una ayuda en pantalla para calcular cuánto paga cada uno, o debe quedar registrada qué ítems pagó cada persona?
- **Recomendación:** sólo ayuda en pantalla; lo que queda registrado son los pagos. Así no cambia el DER.
- **Responde:** dueño.

### Q-20. Modificadores con precio
- **Tipo:** hueco.
- **Dónde:** RF-05, DER MODIFICADOR (sin precio).
- **Pregunta:** ¿algún modificador cambia el precio (por ejemplo, "extra cheddar")?
- **Recomendación:** no en la v1; un agregado con precio se carga como producto aparte.
- **Responde:** dueño.

### Reapertura, turnos y cuadre

### Q-21. Reapertura de una cuenta de un turno ya cerrado
- **Tipo:** hueco.
- **Dónde:** CU-12; DER CUADRE_MEDIO (se guarda al cerrar el turno), PAGO_DECLARADO (`turno_mozo_id`).
- **Problema:** si se reabre una cuenta cuyo turno de mozo ya cerró y se anula un pago, el cuadre guardado de ese turno deja de coincidir con sus pagos vigentes.
- **Preguntas:**
  1. ¿Se puede reabrir una cuenta de un turno de mozo cerrado? ¿Y de un turno general cerrado (otro día)?
  2. Si se puede, ¿el pago nuevo va al turno de quien reabre, y el cuadre del turno cerrado queda como estaba?
- **Recomendación:** sólo se reabren cuentas del turno general abierto; el pago nuevo va al turno de quien corrige, y el cuadre cerrado no se recalcula (la bitácora explica la diferencia).
- **Responde:** dueño.

### Q-22. Cuentas en "por cobrar" y el cierre del turno de mozo
- **Tipo:** ambigüedad.
- **Dónde:** R-17 ("cuentas abiertas a nombre de su usuario"), RF-23.
- **Pregunta:** ¿una cuenta en `pidio_cuenta` o `por_cobrar` cuenta como "abierta" para bloquear el cierre del turno?
- **Recomendación:** sí: cualquier estado distinto de `cerrada`.
- **Responde:** arquitecto.

### Q-23. Movimientos de caja en QR y transferencia
- **Tipo:** ambigüedad.
- **Dónde:** DER MOVIMIENTO_CAJA (`medio`: efectivo, QR o transferencia); fórmula del cuadre.
- **Pregunta:** ¿qué es un retiro o un gasto en QR o transferencia? ¿Hace falta otro medio que no sea efectivo?
- **Recomendación:** limitar los movimientos de caja a efectivo, salvo que el dueño tenga un caso real.
- **Responde:** dueño.

### Q-24. QR y transferencia: cuenta del local o del mozo
- **Tipo:** ambigüedad.
- **Dónde:** CU-14, paso 3 ("la aplicación de cobro de su cuenta"); flujo 9, paso 3.
- **Pregunta:** ¿cada mozo cobra QR y transferencias en una cuenta propia, o el local tiene una sola cuenta? Si es una sola, ¿cómo separa cada mozo lo suyo para el cuadre?
- **Responde:** dueño.

### Fechas, día operativo y reportes

### Q-25. Día operativo que cruza la medianoche
- **Tipo:** hueco.
- **Dónde:** RNF-10 (19:30 a 02:00), DER TURNO_GENERAL.`fecha`, PRECIO.`vigente_desde` (DATE), diseño 5.1, RF-24.
- **Preguntas:**
  1. `TURNO_GENERAL.fecha`, ¿es la fecha en que abre el turno?
  2. Un precio con vigencia "mañana", ¿entra a las 00:00 en medio del servicio, o con la apertura del turno general siguiente?
  3. En los reportes, ¿"ventas del día" son las del turno general o las del día calendario?
- **Recomendación:** el día operativo es la fecha de apertura del turno general; los precios nuevos entran con el turno general siguiente; los reportes agrupan por turno general.
- **Responde:** dueño.

### Q-26. Reporte de saldos pendientes e incobrables
- **Tipo:** hueco.
- **Dónde:** RF-24 a RF-26; SALDO_PENDIENTE.
- **Pregunta:** ¿el gerente necesita un reporte de saldos pendientes (y de incobrables, si se aprueba Q-04)?
- **Recomendación:** sí, dentro de los reportes del gerente.
- **Responde:** dueño.

### Usuarios y seguridad

### Q-27. Cambiar PIN, desactivar usuarios y quitar roles
- **Tipo:** hueco.
- **Dónde:** CU-17 (sólo alta y asignación); DER USUARIO.`activo`.
- **Preguntas:**
  1. Si un mozo olvida su PIN, ¿quién lo cambia: el administrador, o el usuario desde su sesión?
  2. ¿El administrador puede desactivar usuarios y quitar roles? (D-06, fila 22, sólo dice "alta y asignar".)
  3. Si se desactiva un usuario con turno abierto o sesión abierta, ¿qué pasa?
- **Recomendación:** el administrador cambia PIN, desactiva y quita roles, con registro en bitácora. No se desactiva a un usuario con turno abierto; la sesión abierta se cierra.
- **Responde:** dueño.

### Q-28. PIN único entre usuarios
- **Tipo:** ambigüedad, con impacto de seguridad.
- **Dónde:** R-20, CU-17.
- **Problema:** como el inicio de sesión ya usa nombre y PIN, la unicidad no es necesaria para identificar al usuario. Además, al rechazar un PIN repetido, el sistema le revela al administrador que ese PIN pertenece a otra persona.
- **Pregunta:** ¿se mantiene la regla?
- **Recomendación:** quitarla. Si el dueño la quiere mantener, el mensaje de error no debe indicar a quién pertenece el PIN.
- **Responde:** dueño.

### Q-29. Aviso antes del vencimiento de sesión
- **Tipo:** ambigüedad.
- **Dónde:** CU-22 ("el cliente avisa antes de que la sesión venza").
- **Pregunta:** ¿con cuánta anticipación? ¿Un toque en el aviso renueva la sesión?
- **Recomendación:** 5 minutos antes; tocar "seguir" renueva la sesión.
- **Responde:** dueño.

### Q-30. Sesión de la pantalla de cocina
- **Tipo:** ambigüedad.
- **Dónde:** RF-35, arquitectura 6.
- **Problema:** si en cocina no hay pedidos durante una hora, la pantalla se cierra y las comandas siguientes no se ven hasta que el cocinero vuelva a ingresar.
- **Pregunta:** ¿el dueño acepta ese comportamiento?
- **Recomendación:** aceptarlo y mostrar en la pantalla de inicio un aviso muy visible de "sesión cerrada". La alternativa (una sesión de cocina que no vence) cambia RF-35.
- **Responde:** dueño.

### Menú y mesas

### Q-31. Cerveza y tirador
- **Tipo:** ambigüedad.
- **Dónde:** RF-12 ("cerveza o tirador"), DER S-05 (cada tirador es un producto).
- **Pregunta:** si la misma cerveza sale por dos tiradores, ¿es un producto o dos? ¿Al marcar fuera de servicio, se marca la cerveza o el tirador?
- **Recomendación:** un producto por cerveza; "fuera de servicio" se aplica al producto.
- **Responde:** dueño.

### Q-32. Carga y numeración de mesas
- **Tipo:** hueco.
- **Dónde:** RF-01, DER MESA, P-01 ("aproximadamente 6 en cada zona").
- **Preguntas:** ¿cuál es la numeración y la zona exacta de cada mesa? ¿Quién las carga y quién puede cambiarlas?
- **Recomendación:** se cargan en el script inicial (Q-07) y las modifica el gerente (ver Q-09).
- **Responde:** dueño.

---

## 3. Prioridad baja

### Plataforma, despliegue y operación

### Q-33. Host de conexión a la base (V-02)
- **Tipo:** verificación pendiente.
- **Pregunta:** ¿la aplicación se conecta con `localhost` / socket o con el host remoto? Se resuelve en la fase 0, paso 1.
- **Responde:** desarrollador, en la fase 0.

### Q-34. Base de prueba separada
- **Tipo:** contradicción.
- **Dónde:** fase 0, sección 6 (pregunta abierta: ¿base separada o tablas temporales?); diseño 10.6 y arquitectura 8 (producción y prueba, cada uno con su base).
- **Pregunta:** ¿el plan permite crear una segunda base para el sitio de prueba?
- **Recomendación:** sí, una base de prueba separada desde la fase 0.
- **Responde:** dueño.

### Q-35. Rama de despliegue
- **Tipo:** hueco.
- **Dónde:** diseño 10.1 ("la rama elegida"); arquitectura 8.
- **Problema:** en el repositorio remoto sólo existe la rama `v1.0.0`, que es la rama por defecto. No hay `main`.
- **Pregunta:** ¿qué rama despliega a producción y cuál al sitio de prueba?
- **Recomendación:** `main` para producción y una rama de prueba (por ejemplo `prueba`) para el sitio de prueba; el trabajo diario en ramas con pull requests (instrucciones 6).
- **Responde:** dueño.

### Q-36. Monitoreo sin procesos en segundo plano
- **Tipo:** hueco.
- **Dónde:** arquitectura 8 (monitoreo mínimo, conteo diario de `limite_intentos_pin`).
- **Pregunta:** ¿quién revisa el monitoreo y con qué herramienta, si Hostinger Business no ejecuta tareas programadas?
- **Recomendación:** un servicio externo gratuito de disponibilidad, y un resumen de `limite_intentos_pin` visible en la bitácora del gerente.
- **Responde:** arquitecto.

### Q-37. Confirmación escrita del riesgo sin respaldo externo
- **Tipo:** hueco.
- **Dónde:** RNF-07 ("se confirma por escrito antes de la operación"); arquitectura AD-18 ("confirmada por escrito").
- **Pregunta:** ¿dónde está esa confirmación? Conviene registrarla en decisiones con fecha.
- **Responde:** dueño.

### Q-38. Idioma de los nombres en el código
- **Tipo:** ambigüedad.
- **Dónde:** instrucciones 3 ("inglés o español, consistentes con el DER").
- **Pregunta:** ¿se fija español para tablas, columnas y dominio, como el DER?
- **Recomendación:** español para el dominio (igual que el DER) e inglés sólo para términos técnicos del framework.
- **Responde:** arquitecto.

### Q-39. Librería de decimales
- **Tipo:** contradicción.
- **Dónde:** diseño 5.2 ("enteros en centavos o una librería de decimales"); arquitectura 9 (la lista aprobada no tiene librería de decimales).
- **Recomendación:** enteros en centavos, sin librería. Corregir el diseño.
- **Responde:** arquitecto.

### Interfaz

### Q-40. Vista del mozo que también atiende la barra
- **Tipo:** ambigüedad.
- **Dónde:** diseño 8.2 (pantallas separadas para plano, cuentas de barra y comandas de barra); RNF-03 (pocos pasos).
- **Pregunta:** ¿el mozo necesita ver las comandas de barra en la misma pantalla que sus mesas, o en una pestaña aparte?
- **Recomendación:** validarlo en el prototipo de celular (requerimientos, próximos pasos 1).
- **Responde:** dueño, con el prototipo.

### Mantenimiento de la documentación

### Q-41. Rutas de los documentos
- **Tipo:** mantenimiento.
- **Problema:** todos los documentos citan `claude/...`, pero en el repositorio están en `docs/`.
- **Recomendación:** reemplazar `claude/` por `docs/` en la próxima versión de cada documento.

### Q-42. Referencias desactualizadas
- **Tipo:** mantenimiento (ya registrado en el índice).
- **Problema:** casos de uso cita flujos v0.6 y decisiones v0.3; requerimientos, sección 7, dice que la versión de MariaDB "se verifica en el panel".

### Q-43. Datos de conexión en el repositorio
- **Tipo:** mantenimiento, con impacto de seguridad.
- **Dónde:** decisiones v0.5 (host y usuario de la base de la aplicación).
- **Problema:** no es una contraseña, pero facilita un ataque, y las instrucciones (sección 3) piden que los datos de acceso no estén en el repositorio.
- **Recomendación:** sacar host y usuario del documento y dejarlos en la lista de accesos que se entrega por separado.
- **Responde:** dueño.

### Q-44. Estados de mesa y de cuenta mezclados
- **Tipo:** mantenimiento.
- **Dónde:** CU-12, paso 4, y flujo 8, paso 3 ("la cuenta vuelve a estado ocupada").
- **Problema:** "ocupada" es un estado de mesa. El estado de la cuenta es `abierta`.
- **Recomendación:** corregir la redacción.
