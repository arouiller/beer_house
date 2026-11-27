# Juan Griego (beer house): flujos de operación del mesero

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.9 | 2026-11-27 | Analista de sistemas | Referencias actualizadas a las versiones vigentes (Q-64). |
| v0.8 | 2026-11-27 | Analista de sistemas | Respuestas del dueño aplicadas (Q-01 a Q-31): el mozo marca preparado los ítems de barra (flujo 2), cuenta en deuda (RF-37, flujos 1 y 7), cierre de turno con caja del gerente (flujo 9), cobros QR y transferencia por cuenta de mozo (flujo 7), reapertura sólo en turnos abiertos (flujo 8), anulación completa del ítem y aviso que queda hasta confirmación (flujo 4), cortesía sobre la cuenta (flujo 5). Decisiones 13 a 19 cerradas. Referencias a `docs/`. |
| v0.7 | 2026-11-27 | Analista de sistemas | Referencias actualizadas a requerimientos v0.23 y casos de uso v0.11. Flujo 5: se agrega la cortesía (sobre ítem o sobre cuenta, con motivo), según S-03 y la matriz D-06. Decisión 8 (corte de luz o internet) resuelta con la opción A de P-22. Se agrega la pregunta sobre quién marca como preparado los ítems de barra (decisión 13). |
| v0.6 | 2026-11-27 | Analista de sistemas | Cuentas abiertas al cerrar el turno de mozo: se transfieren a otro mozo en turno o al gerente, indicando a cuál (flujo 9, decisión 12). Anulación de pago en cuenta reabierta: queda como anulado, con motivo, sin borrarse (flujo 8). Cambio de mesero de una cuenta: puede hacerlo un mozo en turno o el gerente (flujo 1, decisión 7). Servidor en la nube (referencia). |
| v0.5 | 2026-11-27 | Analista de sistemas | Reapertura de cuenta cerrada permitida también con pagos registrados, para corregirla: se anula el pago con motivo y se vuelve a cobrar (flujo 8). Turno general lo abre y cierra el gerente. Cuentas abiertas al cerrar un turno de mozo se transfieren a otro mozo en turno, indicando cuál (flujo 9). Decisiones 4, 11 y 12 cerradas. |
| v0.4 | 2026-11-27 | Analista de sistemas | Unir y separar mesas no se permiten: sólo se mueve una cuenta a otra mesa libre. Cierre de turno por mozo, dentro del turno general del local. Cuentas de barra: cada cliente tiene su propia cuenta. |
| v0.3 | 2026-11-27 | Analista de sistemas | Reapertura de cuenta cerrada resuelta: se permite si la cuenta no tiene pagos registrados; pueden hacerlo el mozo o el administrador. Se agrega la pregunta sobre cómo corregir una cuenta que ya tiene pagos registrados. |
| v0.2 | 2026-11-27 | Analista de sistemas | Decisiones del dueño incorporadas: aviso a cocina o barra al anular un ítem ya enviado; cálculo de vuelto en efectivo; registro obligatorio del saldo pendiente; un mozo puede tomar la cuenta de otro. |
| v0.1 | 2026-11-27 | Analista de sistemas | Primer borrador de los flujos de operación del mesero, desde la asignación de la mesa hasta el cierre final. |

**Referencias:** requerimientos v0.25 (`docs/requerimientos_beer_house.md`) y casos de uso v0.13 (`docs/casos_de_uso_beer_house.md`). Los números RF y P se refieren al requerimiento.

**Actores:** mesero (2 personas, también atienden la barra). El cocinero y la pantalla de cocina aparecen sólo donde reciben una comanda.

## 1. Estados

**Mesa:** libre → ocupada → pidió cuenta → por cobrar → libre (RF-01).

| Estado | Significado |
|---|---|
| Libre | Sin cuenta abierta. |
| Ocupada | Cuenta abierta con pedidos. |
| Pidió cuenta | El cliente pidió la cuenta. Ya no se agregan ítems sin una nueva ronda. |
| Por cobrar | La cuenta tiene un saldo pendiente registrado por pago parcial. |

**Cuenta de barra:** sigue los mismos estados que una mesa, sin número de mesa ni zona. Se identifica con un nombre o número corto.

**Ítem de comanda:** pendiente → preparado → entregado. Un ítem anulado queda registrado, pero no cuenta en el total (RF-10).

**Cuenta en deuda:** cuando el cliente se va sin pagar, el gerente pasa la cuenta a deuda (RF-37, Q-04). Sale de la mesa, que queda libre, y no bloquea el cierre de turnos (Q-06).

## 2. Flujo 1: Asignación de mesa o apertura de cuenta de barra

**Precondición:** el turno general está abierto (RF-21) y el turno del mozo también (RF-21).

**Pasos para una mesa:**
1. El cliente llega y el mesero ve el plano de mesas por zona (RF-01): interior o exterior.
2. El mesero elige una mesa libre.
3. El sistema pide la cantidad de comensales (RF-02).
4. El sistema abre la cuenta y la mesa pasa a **ocupada**.

**Pasos para un cliente de barra sin mesa (RF-04):**
1. El mesero elige **nueva cuenta de barra**.
2. Asigna un nombre o número corto a la cuenta (por ejemplo, "Juan" o "7").
3. El sistema abre la cuenta. Cada cliente de barra tiene su propia cuenta.

**Variantes:**
- **Cambio de mesa:** el mesero mueve la cuenta a otra mesa libre (RF-03). No se permite unir ni separar mesas.
- **Cambio de mesero:** un mesero en turno puede tomar la cuenta de otro mesero, y el gerente también puede hacerlo.

**Validaciones:**
- Sólo se asigna una mesa libre.
- La cantidad de comensales es mayor que cero.
- El nombre o número de la cuenta de barra no puede repetirse entre cuentas abiertas.

**Criterio de aceptación:** la mesa aparece en la zona correcta como ocupada, con su cuenta abierta y el número de comensales. Una cuenta de barra aparece con su nombre o número. Si la cuenta cambia de mesero, el registro queda en la bitácora.

## 3. Flujo 2: Pedido de bebidas

**Pasos:**
1. El mesero abre la categoría de cervezas de barril y elige la cerveza.
2. Elige el tamaño de servicio (por ejemplo, 500 ml o jarra), la cantidad y los modificadores (RF-05).
3. Confirma el pedido. El sistema lo envía a la estación **barra** (RF-06).
4. El mesero ve la comanda de barra en su dispositivo (RF-07, P-20). Sirve la cerveza y marca el ítem como **entregado** (RF-08). Los ítems de barra los puede marcar como **preparados** el mozo, además del rol barra (Q-03).

**Variantes:**
- **Segunda ronda:** se agrega a la misma cuenta, sin perder el historial (RF-09).
- **Tirador fuera de servicio:** el sistema no permite elegir esa cerveza (RF-12).

**Validaciones:**
- Sólo se puede pedir una cerveza activa y en servicio.
- La cantidad es mayor que cero.

**Criterio de aceptación:** el pedido aparece en la cuenta de la mesa o de barra y en la vista de barra del mesero, y se cobra con el precio del tamaño elegido.

## 4. Flujo 3: Pedido de comidas

**Pasos:**
1. El mesero abre la categoría de comidas y elige el producto (empanadas, hamburguesas, papas fritas).
2. Elige la cantidad y los modificadores permitidos (por ejemplo, sin cebolla).
3. Confirma el pedido. El sistema lo envía a la estación **cocina** (RF-06).
4. El cocinero ve la comanda en la pantalla de cocina (RF-07) y la marca como **preparada**.
5. El mesero recibe el plato, lo entrega y marca el ítem como **entregado** (RF-08).

**Variantes:**
- **Pedido mixto:** una misma comanda puede tener cerveza y comida. El sistema la separa por estación, y cada parte sigue su flujo.
- **Producto agotado hoy:** el sistema no permite elegirlo (RF-13).

**Criterio de aceptación:** la comida llega a la pantalla de cocina, pasa a preparada y el mesero la marca como entregada. El tiempo de espera de la comanda queda visible (RF-08).

## 5. Flujo 4: Anulación de ítem

**Precondición:** el usuario tiene rol de mesero o gerente (RF-10).

**Pasos:**
1. El mesero elige el ítem de la cuenta y selecciona **anular**.
2. Ingresa el motivo.
3. El sistema pide **confirmación explícita**.
4. Si el ítem ya fue enviado a cocina o barra, el sistema **notifica** a esa estación con un aviso de anulación (ítem, mesa o cuenta de barra, y motivo). El aviso se muestra en la pantalla de cocina o en el dispositivo del mozo de barra. El aviso queda en pantalla hasta que la estación lo confirma con un toque (Q-14).
5. El ítem queda anulado en la cuenta y en la bitácora (RF-30).

**Validaciones:**
- Motivo obligatorio.
- La cuenta no puede estar cerrada (Q-12). La anulación es del ítem completo (Q-13).

## 6. Flujo 5: Descuento o cortesía

**Pasos:**
1. El mesero elige la cuenta o un ítem y selecciona **descuento** o **cortesía**.
2. Para un descuento, ingresa el monto o porcentaje. Para una cortesía, el sistema aplica el 100 % sobre el ítem elegido o sobre la cuenta completa.
3. Ingresa el motivo (RF-17, obligatorio).
4. El sistema actualiza el total de la cuenta y lo registra en la bitácora (RF-30). Las cortesías se reportan por separado (RF-26).

**Reglas:**
- No hay umbral de monto que requiera confirmación adicional (P-15).
- Una cortesía sobre un ítem requiere ese ítem. Una cortesía sobre la cuenta completa no lo requiere (S-03, opción 3).
- La cortesía sobre la cuenta cubre el monto que había al aplicarla; las rondas posteriores se cobran normal (Q-17).
- Si el descuento deja el neto por debajo de lo pagado, el sistema lo impide (Q-16).
- El mesero puede aplicar descuentos y cortesías; el gerente también (D-06, filas 11 y 12).

## 7. Flujo 6: Pedido de cuenta

**Pasos:**
1. El cliente pide la cuenta.
2. El mesero abre la cuenta y revisa los ítems (RF-15).
3. Marca la mesa como **pidió cuenta** (RF-01). La cuenta de barra sigue el mismo ciclo de estados (Q-02). Desde ese momento no se agregan ítems nuevos sin una nueva ronda; una ronda nueva devuelve la cuenta a `abierta` (Q-11).
4. Muestra el resumen en pantalla antes de cobrar (RF-19).

**Criterio de aceptación:** el resumen coincide con la suma de los ítems, menos anulaciones y descuentos.

## 8. Flujo 7: División y cobro

Aplica igual a una mesa y a una cuenta de barra.

**Pasos:**
1. Si el cliente quiere dividir la cuenta, el mesero elige la forma: por ítem, en partes iguales o por persona (RF-16).
2. Para cada parte, el mesero registra el cobro con su medio de pago declarado: **efectivo, QR o transferencia** (RF-18).
3. **Efectivo con vuelto:** el mesero ingresa el monto recibido. El sistema calcula el vuelto como monto recibido menos monto a cobrar, y lo muestra en pantalla. Para QR y transferencia no hay vuelto.
4. El sistema actualiza el saldo de la cuenta.
5. Si el monto cobrado es menor que el total, la cuenta queda en **por cobrar** y el saldo pendiente queda **registrado** con fecha, hora, mesero y monto. Este registro es obligatorio. Si el cliente se va sin pagar, el gerente pasa la cuenta a **deuda** (RF-37, Q-04).
6. Cuando la suma de los pagos iguala el total, la cuenta se cierra.

**Aclaración:** el sistema no procesa ni valida el pago. Registra lo que el mesero declara (RF-18, P-19). El cálculo de vuelto es sólo informativo. Los cobros con QR y transferencia se registran en la cuenta del mozo responsable (Q-24).

**Validaciones:**
- Ningún pago puede superar el saldo pendiente, salvo el efectivo con vuelto.
- En efectivo, el monto recibido es igual o mayor que el monto a cobrar.
- Cada pago tiene un medio y un monto mayor que cero.
- El saldo pendiente no puede ser negativo.

**Criterio de aceptación:** una cuenta de 3 partes con efectivo (con vuelto), QR y transferencia queda cerrada con la suma exacta, y el medio y el vuelto de cada pago aparecen en los reportes (RF-24). Una cuenta con pago parcial queda en "por cobrar" con el saldo registrado.

## 9. Flujo 8: Cierre de cuenta, reapertura y corrección

**Pasos de cierre:**
1. Al cerrarse la cuenta, el sistema la marca como **cerrada** y guarda la fecha, hora y el mesero (RNF-09).
2. La mesa pasa a **libre** y vuelve a estar disponible en el plano (RF-01). Una cuenta de barra cerrada deja de aparecer en las cuentas abiertas.
3. La venta aparece en los reportes del día (RF-24, RF-26).

**Reapertura y corrección de una cuenta cerrada:**
1. El mozo o el gerente elige la cuenta cerrada y selecciona **reabrir**. Ingresa el motivo (obligatorio).
2. El sistema verifica que la mesa esté libre. Si la mesa está ocupada por otra cuenta, no permite la reapertura. Sólo se reabren cuentas de turnos abiertos (Q-21).
3. La cuenta vuelve a estado **abierta** y la mesa queda ocupada (Q-44). El historial de pagos se conserva.
4. Para corregir un cobro, el actor **anula el pago** registrado, con motivo obligatorio. El pago queda como **anulado** con su motivo, y no se borra (A-11).
5. El actor vuelve a registrar los medios de pago correctos (flujo 7) y cierra la cuenta de nuevo.
6. Cada reapertura, anulación de pago y nuevo cierre queda en la bitácora con usuario, fecha y motivo (RF-30).

**Validaciones:**
- Sólo mozo o gerente pueden reabrir y anular pagos.
- Motivo obligatorio en cada acción.
- No se puede reabrir si la mesa está ocupada por otra cuenta.

**Criterio de aceptación:** una cuenta cobrada con un medio de pago equivocado se corrige en la misma cuenta, y la bitácora muestra el pago anulado, el motivo y el nuevo cobro.

## 10. Flujo 9: Cierre de turno de mozo

El turno de cada mozo está dentro del turno general del local. El turno general lo abre y cierra el gerente (RF-21).

**Pasos:**
1. Si el mozo tiene cuentas abiertas, las **transfiere a otro mozo en turno o al gerente**, indicando a cuál (A-12).
2. El mesero abre el cierre de su turno (RF-23).
3. Ingresa el efectivo contado, y las cifras de QR y transferencia que le muestra la aplicación de cobro de su cuenta.
4. El sistema compara lo esperado con lo declarado por medio de pago y muestra el cuadre (RF-23).
5. El mesero confirma el cierre. El reporte de cierre queda visible en pantalla (RF-27).

**Reglas:**
- Cada mozo cierra su propio turno. No cierra el de otro mozo.
- No se puede cerrar el turno con cuentas abiertas a su nombre: deben transferirse antes.
- Si no hay otro mozo ni gerente en turno, el sistema no permite cerrar hasta que las cuentas abiertas se cobren, se pasen a deuda o se transfieran (Q-06). Las cuentas en deuda no bloquean el cierre.
- La transferencia de cuentas queda en la bitácora (RF-30).

**Nota:** el sistema no lee los saldos de QR o transferencia; el mesero los ingresa a mano (RF-18).

**Criterio de aceptación:** el cuadre muestra la diferencia entre lo esperado y lo contado para cada medio de pago, las cuentas abiertas quedan a nombre de otro mozo o del gerente, y el turno del mozo queda cerrado.

## 11. Decisiones

| # | Tema | Resolución | Estado |
|---|---|---|---|
| 1 | Ítem ya en preparación al anular (flujo 4) | El sistema notifica a cocina o barra. | Resuelta |
| 2 | Vuelto en efectivo (flujo 7) | El sistema calcula el vuelto a partir del monto recibido. | Resuelta |
| 3 | Pago parcial o cliente que se va sin pagar (flujo 7) | Debe quedar registrado el saldo pendiente. | Resuelta |
| 4 | Reapertura de una cuenta cerrada por error (flujo 8) | Se puede reabrir, aunque tenga pagos registrados, para corregirla. Pueden hacerlo el mozo o el gerente. | Resuelta |
| 5 | Corrección de un cobro (flujo 8) | Se anula el pago con motivo, sin borrarlo, y se vuelve a cobrar. | Resuelta |
| 6 | Cierre de turno con dos mozos (flujo 9) | Cada mozo cierra su turno, dentro del turno general del local. | Resuelta |
| 7 | Cambio de mesero de una cuenta (flujo 1) | Sí, un mozo en turno o el gerente puede tomar la cuenta de otro. | Resuelta |
| 8 | Operación durante corte de luz o internet | Opción A (P-22): durante un corte no se registran pedidos ni cobros. Los pedidos confirmados antes del corte no se pierden (CU-20). | Resuelta |
| 9 | Cobro a clientes de barra (flujo 1 y 7) | Cada cliente de barra tiene su propia cuenta, con nombre o número corto. El cobro es igual al de una mesa. | Resuelta |
| 10 | Unir y separar mesas (flujo 1) | No se permiten. Sólo se puede mover una cuenta a otra mesa libre. | Resuelta |
| 11 | Turno general del local (flujo 9) | Lo abre y cierra el gerente. | Resuelta |
| 12 | Cuentas abiertas al cerrar el turno de un mozo (flujo 9) | Se transfieren a otro mozo en turno o al gerente, indicando a cuál. | Resuelta |
| 13 | Quién marca como preparado los ítems de barra (flujo 2) | El mozo también puede marcarlo (Q-03). Se agrega a la fila 5 de D-06. | Resuelta |
| 14 | Cuenta impaga (flujo 7) | Pasa a `deuda`: sale de la mesa, queda en la lista de deudas, no bloquea cierres. Cobro posterior pendiente (Q-45). | Resuelta |
| 15 | Caja del gerente (flujo 9) | El gerente abre su propio turno de caja (Q-05). | Resuelta |
| 16 | Cobros QR y transferencia (flujo 7 y 9) | Se registran en la cuenta del mozo responsable (Q-24). | Resuelta |
| 17 | Reapertura (flujo 8) | Sólo en turnos abiertos (Q-21). | Resuelta |
| 18 | Anulación y aviso (flujo 4) | Se anula el ítem completo; el aviso queda hasta que la estación lo confirma (Q-13, Q-14). | Resuelta |
| 19 | Cierre de turno (flujo 9) | Las cuentas en deuda no bloquean el cierre; el turno no cierra con cuentas abiertas (Q-06). | Resuelta |
