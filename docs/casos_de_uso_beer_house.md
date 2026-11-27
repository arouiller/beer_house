# Juan Griego (beer house): casos de uso

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.13 | 2026-11-27 | Analista de sistemas | Referencias actualizadas a las versiones vigentes (Q-64). |
| v0.12 | 2026-11-27 | Analista de sistemas | Respuestas del dueño aplicadas (Q-01 a Q-31): reapertura por mozo y gerente, cuenta en deuda (CU-23), anulación completa del ítem, cortesía sobre la cuenta, ronda nueva devuelve la cuenta a abierta, reapertura sólo en turnos abiertos, turno de caja del gerente, administración de usuarios, aviso de vencimiento de sesión. Referencias a `docs/`. |
| v0.11 | 2026-11-27 | Analista de sistemas | **CU-22:** tope de intentos de 10 en los últimos 60 minutos, con ventana móvil, por dispositivo y por usuario (A-18 cerrado). **CU-08:** se agrega la cortesía, sobre un ítem o sobre la cuenta, con motivo (S-03, opción 3). **CU-16:** el gerente carga el catálogo inicial (P-02). **CU-04 y CU-05:** sin combos (S-04). Referencia a requerimientos v0.23. |
| v0.10 | 2026-11-27 | Analista de sistemas | **CU-18:** al cambiar de rol, el usuario opera con los permisos del rol nuevo (A-5 cerrado). **CU-22:** tope de intentos por usuario, con los mismos valores que el tope por dispositivo (A-17 cerrado, P-32). |
| v0.9 | 2026-11-27 | Analista de sistemas | El tope de intentos de PIN se cuenta por **dispositivo**, no por IP (A-16 cerrado, P-31). |
| v0.8 | 2026-11-27 | Analista de sistemas | CU-17: PIN de 4 dígitos. CU-22: sin penalización por intentos fallidos; vencimiento a 1 hora; sesión única. CU-20 resuelto con la opción A. |
| v0.7 | 2026-11-27 | Analista de sistemas | CU-22: el mozo puede cerrar la sesión con su turno abierto (RF-34). Intentos fallidos registrados en la bitácora. Usuario con un solo rol: se activa automáticamente (RF-33). |
| v0.6 | 2026-11-27 | Analista de sistemas | Nuevo CU-22 "Iniciar y cerrar sesión". CU-01 y CU-18 referencian el rol activo elegido al iniciar sesión. |
| v0.5 | 2026-11-27 | Analista de sistemas | Cerrados A-11 (anulación de pago en cuenta reabierta) y A-12 (transferencia de cuenta a mozo en turno o gerente). |
| v0.4 | 2026-11-27 | Analista de sistemas | CU-01: el turno general lo abre el gerente. CU-12: reapertura con pagos registrados. CU-14: transferencia de cuentas abiertas al cerrar. |
| v0.3 | 2026-11-27 | Analista de sistemas | CU-09 sólo mueve cuentas; unir y separar mesas no se permiten. CU-14: cada mozo cierra su propio turno. |
| v0.2 | 2026-11-27 | Analista de sistemas | CU-09 con tres flujos independientes. Se agregan A-6 a A-8. |
| v0.1 | 2026-11-27 | Analista de sistemas | Primer borrador de casos de uso. 20 casos de uso con actores, precondiciones, flujos y postcondiciones. |

**Referencias:** requerimientos v0.25 (`docs/requerimientos_beer_house.md`), flujos del mesero v0.9 (`docs/flujos_operacion_mesero_beer_house.md`), decisiones v0.7 (`docs/decisiones_beer_house.md`). Los números RF, RNF y P se refieren a esos documentos.

## 1. Actores

| Actor | Descripción | Roles que lo representan |
|---|---|---|
| Mesero | Atiende mesas y cuentas de barra, cobra y cierra su turno. | Mesero |
| Barra | Ve las comandas de barra y sirve cerveza. Hoy lo cubren los mozos. | Barra |
| Cocinero | Ve las comandas de cocina y las marca como preparadas. | Cocina |
| Gerente | Control total de la operatoria: abre y cierra el turno general, precios, menú, reportes y bitácora. | Gerente |
| Administrador | Operaciones técnicas: alta de usuarios y asignación de roles. No opera el local. | Administrador |
| Sistema | Ejecuta reglas, cálculos y registros automáticos. | — |

Un usuario puede tener varios roles, elige uno al iniciar sesión (CU-22) y puede cambiar su rol activo (CU-18), con los permisos del rol elegido.

## 2. Resumen

| ID | Caso de uso | Actor principal | Requerimientos |
|---|---|---|---|
| CU-01 | Iniciar turno de mozo | Mesero | RF-21, RF-22 |
| CU-02 | Abrir cuenta de mesa | Mesero | RF-01, RF-02 |
| CU-03 | Abrir cuenta de barra | Mesero | RF-04 |
| CU-04 | Tomar pedido | Mesero | RF-05, RF-06, RF-09, RF-12 |
| CU-05 | Preparar comanda de cocina | Cocinero | RF-07, RF-08 |
| CU-06 | Entregar ítem | Mesero, Barra | RF-07, RF-08 |
| CU-07 | Anular ítem | Mesero, Gerente | RF-10, RF-30 |
| CU-08 | Aplicar descuento o cortesía | Mesero, Gerente | RF-17, RF-26, RF-30 |
| CU-09 | Mover cuenta a otra mesa | Mesero | RF-03 |
| CU-10 | Solicitar cuenta | Mesero | RF-01, RF-15, RF-19 |
| CU-11 | Dividir y cobrar cuenta | Mesero | RF-16, RF-18, RF-20 |
| CU-12 | Reabrir y corregir cuenta cerrada | Mesero, Gerente | RF-18, RF-30 |
| CU-13 | Marcar cerveza fuera de servicio | Mesero, Gerente | RF-12 |
| CU-14 | Cerrar turno de mozo | Mesero | RF-22, RF-23, RF-27 |
| CU-15 | Consultar reportes de ventas | Gerente | RF-24, RF-25, RF-26 |
| CU-16 | Gestionar menú y precios | Gerente | RF-11, RF-13, RF-14 |
| CU-17 | Gestionar usuarios y roles | Administrador | RF-28, RF-29 |
| CU-18 | Cambiar rol activo | Cualquier usuario con más de un rol | RF-31 |
| CU-19 | Consultar bitácora | Gerente | RF-30 |
| CU-20 | Operar durante un corte de luz o internet | Mesero, Gerente | RNF-01, RNF-02, P-22 |
| CU-21 | Abrir y cerrar turno general | Gerente | RF-21 |
| CU-22 | Iniciar y cerrar sesión | Cualquier usuario | RF-28, RF-32, RF-33, RF-34, RF-35, RF-36, RF-30 |
| CU-23 | Registrar cuenta en deuda | Gerente | RF-37 |

---

## CU-01: Iniciar turno de mozo

- **Actor principal:** Mesero.
- **Precondición:** el turno general del local está abierto por el gerente (CU-21). El mesero tiene sesión iniciada con rol activo mesero (CU-22).
- **Flujo principal:**
  1. El mesero ingresa el fondo inicial de caja de su turno.
  2. El sistema abre el turno del mozo, dentro del turno general, y lo registra en la bitácora. Si el mozo ya tiene un turno abierto de una sesión anterior (RF-34), el sistema lo retoma en lugar de abrir uno nuevo.
- **Flujos alternativos:**
  - 0a. El turno general no está abierto: el sistema no permite abrir turnos de mozo.
  - 0b. El mesero no tiene sesión con rol activo mesero: el sistema pide iniciar sesión o cambiar de rol (CU-18).
- **Postcondición:** el turno del mozo está abierto y puede tomar mesas y cobrar.
- **Reglas:** el fondo inicial es mayor o igual a cero. Cada mozo tiene su propio turno.

## CU-02: Abrir cuenta de mesa

- **Actor principal:** Mesero.
- **Precondición:** turno del mozo abierto (CU-01). La mesa está libre.
- **Flujo principal:**
  1. El mesero ve el plano por zona (interior o exterior).
  2. Elige una mesa libre.
  3. Ingresa la cantidad de comensales.
  4. El sistema abre la cuenta y marca la mesa como ocupada.
- **Flujos alternativos:**
  - 2a. La mesa no está libre: el sistema no permite seleccionarla.
  - 3a. Cantidad menor o igual a cero: el sistema pide corregirla.
- **Postcondición:** la mesa está ocupada con una cuenta abierta.

## CU-03: Abrir cuenta de barra

- **Actor principal:** Mesero.
- **Precondición:** turno del mozo abierto (CU-01).
- **Flujo principal:**
  1. El mesero elige "nueva cuenta de barra".
  2. Ingresa un nombre o número corto para la cuenta.
  3. El sistema abre la cuenta y la muestra en la lista de cuentas abiertas.
- **Flujos alternativos:**
  - 2a. El nombre ya existe en una cuenta abierta: el sistema pide otro.
- **Postcondición:** hay una cuenta de barra abierta, propia de ese cliente (RF-04).

## CU-04: Tomar pedido

- **Actor principal:** Mesero.
- **Precondición:** cuenta abierta (CU-02 o CU-03).
- **Flujo principal:**
  1. El mesero elige una categoría (cervezas de barril o comidas).
  2. Elige el producto, el tamaño de servicio si corresponde, la cantidad y los modificadores.
  3. Confirma. El sistema asigna cada ítem a su estación (RF-06).
  4. Las comandas de cocina aparecen en la pantalla de cocina (CU-05). Las de barra aparecen en el dispositivo del mozo.
- **Flujos alternativos:**
  - 2a. Producto agotado o cerveza fuera de servicio: el sistema no permite elegirlo (RF-12, RF-13).
  - 4a. Pedido mixto: el sistema separa cada parte por estación.
  - 3a. Segunda ronda: se agrega a la misma cuenta, sin perder el historial (RF-09).
- **Postcondición:** los ítems quedan pendientes en su estación y suman al total de la cuenta.
- **Nota:** no hay combos. Cada producto se pide por separado (S-04).

## CU-05: Preparar comanda de cocina

- **Actor principal:** Cocinero.
- **Precondición:** hay ítems de cocina pendientes.
- **Flujo principal:**
  1. La pantalla de cocina muestra las comandas pendientes, con el tiempo de espera (RF-08).
  2. El cocinero marca el ítem como preparado.
  3. El sistema avisa al mesero que el ítem está listo.
- **Flujos alternativos:**
  - 2a. El ítem fue anulado mientras se preparaba: la pantalla muestra el aviso de anulación (CU-07).
- **Postcondición:** el ítem está preparado y listo para entregar.

## CU-06: Entregar ítem

- **Actor principal:** Mesero (o Barra para cerveza).
- **Precondición:** el ítem está preparado (cocina) o pendiente (barra).
- **Flujo principal:**
  1. El mesero ve el ítem en su dispositivo (RF-07, P-20).
  2. Lo entrega en la mesa o en la barra.
  3. Marca el ítem como entregado (RF-08).
- **Postcondición:** el ítem está entregado y queda registrado con hora.

## CU-07: Anular ítem

- **Actor principal:** Mesero o Gerente.
- **Precondición:** la cuenta no está cerrada (Q-12).
- **Flujo principal:**
  1. El actor elige el ítem y selecciona anular.
  2. Ingresa el motivo (obligatorio).
  3. El sistema pide confirmación explícita.
  4. El actor confirma. El ítem queda anulado y se excluye del total.
  5. Si el ítem ya fue enviado a cocina o barra, el sistema notifica la anulación a esa estación (decisión 1, flujo 4).
  6. El sistema registra la anulación en la bitácora (RF-30).
- **Flujos alternativos:**
  - 3a. El actor cancela la confirmación: no se anula nada.
- **Regla:** se anula el ítem completo. Si la cantidad era mayor que uno, se vuelve a pedir la cantidad correcta (Q-13).
- **Postcondición:** el ítem anulado no suma al total. La anulación queda registrada.

## CU-08: Aplicar descuento o cortesía

- **Actor principal:** Mesero o Gerente.
- **Precondición:** cuenta abierta.
- **Flujo principal:**
  1. El actor elige la cuenta o un ítem y selecciona descuento o cortesía.
  2. Para un descuento, ingresa el monto o porcentaje. Para una cortesía, el sistema aplica el 100 % sobre el ítem o sobre la cuenta completa, según lo que se eligió.
  3. Ingresa el motivo (obligatorio).
  4. El sistema actualiza el total y registra el descuento o la cortesía en la bitácora (RF-30).
- **Flujos alternativos:**
  - 1a. Cortesía sobre la cuenta completa: el total neto queda en cero. Se reporta por separado (RF-26).
- **Reglas:**
  - No hay umbral de monto que requiera confirmación adicional (P-15).
  - Una cortesía sobre un ítem requiere ese ítem; una cortesía sobre la cuenta no lo requiere (S-03, opción 3).
  - Una cortesía sobre la cuenta cubre el monto que había al aplicarla; las rondas posteriores se cobran normal (Q-17).
  - Si el descuento deja el neto por debajo de lo pagado, el sistema lo impide con error (Q-16).
- **Postcondición:** el total de la cuenta refleja el descuento o la cortesía.

## CU-09: Mover cuenta a otra mesa

- **Actor principal:** Mesero.
- **Precondición:** cuenta abierta en una mesa. Existe al menos una mesa libre.
- **Flujo principal:**
  1. El mesero elige la cuenta y selecciona mover.
  2. Elige una mesa libre como destino.
  3. El sistema traslada la cuenta con todos sus ítems y comensales.
  4. La mesa de origen queda libre y la de destino queda ocupada.
  5. El sistema registra el movimiento en el historial de la cuenta, con fecha, hora y mesero.
- **Flujos alternativos:**
  - 2a. La mesa destino está ocupada: el sistema no la permite.
- **Reglas:** no se permite unir ni separar mesas (RF-03).
- **Postcondición:** la cuenta está en la mesa destino. La mesa de origen está libre.

## CU-10: Solicitar cuenta

- **Actor principal:** Mesero.
- **Precondición:** cuenta abierta con al menos un ítem.
- **Flujo principal:**
  1. El cliente pide la cuenta.
  2. El mesero revisa los ítems (RF-15).
  3. Marca la mesa como "pidió cuenta". No se agregan ítems nuevos sin una nueva ronda.
  4. El sistema muestra el resumen en pantalla (RF-19).
- **Regla:** una ronda nueva devuelve la cuenta a `abierta` (Q-11).
- **Postcondición:** la mesa está en estado "pidió cuenta".

## CU-11: Dividir y cobrar cuenta

- **Actor principal:** Mesero.
- **Precondición:** cuenta en estado "pidió cuenta" o "por cobrar".
- **Flujo principal:**
  1. Si hace falta, el mesero divide la cuenta: por ítem, en partes iguales o por persona (RF-16).
  2. Para cada parte, elige el medio de pago declarado: efectivo, QR o transferencia (RF-18).
  3. En efectivo, ingresa el monto recibido. El sistema calcula y muestra el vuelto (decisión 2, flujo 7).
  4. El sistema actualiza el saldo. Cuando la suma de pagos iguala el total, cierra la cuenta.
  5. El sistema libera la mesa o cierra la cuenta de barra.
- **Flujos alternativos:**
  - 4a. Pago parcial: la cuenta queda "por cobrar" con el saldo pendiente registrado (decisión 3, flujo 7). Si el cliente se va sin pagar, el gerente la pasa a `deuda` (RF-37, Q-04): sale de la mesa y no bloquea el cierre de turnos.
  - 3a. Efectivo menor al monto a cobrar: el sistema no permite el registro.
  - 2a. Pago que supera el saldo pendiente: el sistema no lo permite, salvo el efectivo con vuelto.
- **Postcondición:** la venta queda registrada con sus medios de pago y vuelto. La cuenta está cerrada o con saldo pendiente registrado.
- **Nota:** el sistema no procesa ni valida el pago (RF-18). Los importes tienen centavos (D-03).

## CU-12: Reabrir y corregir cuenta cerrada

- **Actor principal:** Mesero o Gerente.
- **Precondición:** la cuenta está cerrada. Puede tener pagos registrados (A-1 cerrado).
- **Flujo principal:**
  1. El actor busca la cuenta cerrada y selecciona reabrir.
  2. Ingresa el motivo (obligatorio).
  3. El sistema verifica que la mesa esté libre o que la cuenta sea de barra.
  4. La cuenta vuelve a estado `abierta` y la mesa queda ocupada (Q-44). El historial de pagos se conserva.
  5. El actor corrige la cuenta. Para corregir un cobro, anula el pago registrado, con motivo obligatorio, y vuelve a registrar los medios de pago correctos (RF-18).
  6. El actor cierra la cuenta de nuevo (CU-11).
  7. El sistema registra en la bitácora la reapertura, cada anulación de pago y el nuevo cierre, con usuario, fecha y motivo (RF-30).
- **Flujos alternativos:**
  - 3a. La mesa está ocupada por otra cuenta: el sistema no permite la reapertura hasta que la mesa esté libre.
  - 3b. Sólo se reabren cuentas de turnos abiertos: el turno general y el turno de caja de la cuenta (Q-21).
- **Reglas:**
  - Sólo mozo o gerente pueden reabrir.
  - Una anulación de pago no borra el registro original: queda como anulado, con motivo (A-11 cerrado).
- **Postcondición:** la cuenta está corregida y cerrada, o abierta para seguir trabajando. La bitácora tiene el historial completo.

## CU-13: Marcar cerveza fuera de servicio

- **Actor principal:** Mesero o Gerente.
- **Precondición:** la cerveza existe en el catálogo.
- **Flujo principal:**
  1. El actor elige la cerveza o el tirador y selecciona "fuera de servicio".
  2. El sistema la marca. No se registran cantidades (RF-12).
  3. Al reactivarla, vuelve a estar disponible en la toma de pedidos.
- **Postcondición:** la cerveza no se puede pedir mientras está fuera de servicio.

## CU-14: Cerrar turno de mozo

- **Actor principal:** Mesero.
- **Precondición:** el turno del mozo está abierto.
- **Flujo principal:**
  1. Si el mozo tiene cuentas abiertas, las transfiere a otro mozo en turno o al gerente, indicando a cuál (CU-14.1).
  2. El mesero abre el cierre de su turno (RF-23).
  3. Ingresa el efectivo contado, y las cifras de QR y transferencia que muestra su aplicación de cobro.
  4. El sistema compara lo esperado con lo declarado, por medio de pago, y muestra el cuadre.
  5. El mesero confirma. El reporte de cierre queda visible en pantalla (RF-27).
  6. El sistema cierra el turno del mozo y lo registra en la bitácora.
- **Flujos alternativos:**
  - 1a. Hay cuentas abiertas (abierta, pidió cuenta o por cobrar) y no hay quién las reciba: el sistema no permite cerrar el turno. Las cuentas en deuda no bloquean el cierre (Q-06, RF-37).
- **Postcondición:** el turno del mozo está cerrado. Cada mozo cierra el suyo, dentro del turno general.

### CU-14.1: Transferir cuentas abiertas

- **Actor principal:** Mesero.
- **Precondición:** el mozo tiene cuentas abiertas a su nombre. Hay otro mozo con turno abierto o el gerente con turno de caja abierto (Q-05).
- **Flujo principal:**
  1. El sistema lista las cuentas abiertas del mozo.
  2. El mesero elige la cuenta y el receptor: un mozo en turno o el gerente.
  3. El sistema transfiere la cuenta al receptor y lo registra en el historial de la cuenta.
  4. El sistema registra la transferencia en la bitácora (RF-30).
- **Postcondición:** las cuentas quedan a nombre del receptor.

## CU-15: Consultar reportes de ventas

- **Actor principal:** Gerente.
- **Precondición:** el gerente tiene sesión iniciada con rol activo gerente (CU-22).
- **Flujo principal:**
  1. El gerente elige el período: día, semana o mes.
  2. Elige el corte: por categoría, por producto, por medio de pago, por usuario.
  3. El sistema muestra las ventas, anulaciones, descuentos y cortesías (RF-24 a RF-26).
- **Flujos alternativos:**
  - Un usuario que no es gerente intenta el acceso: el sistema no lo muestra.
- **Postcondición:** el gerente ve el reporte en pantalla.

## CU-16: Gestionar menú y precios

- **Actor principal:** Gerente.
- **Precondición:** el gerente tiene sesión iniciada con rol activo gerente (CU-22).
- **Flujo principal:**
  1. El gerente crea, modifica o desactiva categorías, productos, cervezas y tamaños. En la carga inicial, ingresa el catálogo completo (P-02, RF-11, RF-13).
  2. Para cambios de precio, define el nuevo valor o el porcentaje, y la fecha de vigencia (RF-14).
  3. El sistema muestra una vista previa con el precio anterior y el nuevo.
  4. El gerente confirma. El sistema guarda el historial y registra la acción en la bitácora.
- **Flujos alternativos:**
  - 3a. Un precio resultante es menor o igual a cero: el sistema no lo permite.
  - 2a. Fecha de vigencia anterior a hoy: el sistema no la acepta.
- **Reglas:** un cambio de precio no afecta las cuentas ya abiertas. Aplica a los pedidos nuevos desde el turno general siguiente a la vigencia (Q-25). El administrador no tiene acceso a este caso de uso.
- **Postcondición:** el menú refleja los cambios y el historial queda guardado.

## CU-17: Gestionar usuarios y roles

- **Actor principal:** Administrador.
- **Precondición:** el administrador tiene sesión iniciada (CU-22).
- **Flujo principal:**
  1. El administrador crea un usuario con nombre y PIN de 4 dígitos (RF-28).
  2. Asigna uno o más roles: mesero, barra, cocina o gerente (RF-29).
  3. El sistema registra la acción en la bitácora.
- **Flujos alternativos:**
  - 2a. Intenta quitar el rol al último administrador activo: el sistema no lo permite.
  - 2b. Intenta asignar el rol administrador a un usuario operativo: el sistema no lo permite, porque el administrador es sólo técnico (decisión de P-24).
  - Dos usuarios con el mismo PIN: permitido (Q-28).
- **Otras acciones (Q-27):** el administrador cambia el PIN de un usuario, quita roles y desactiva usuarios, con registro en bitácora. No desactiva a un usuario con turno abierto; si tiene sesión abierta, la sesión se cierra.
- **Postcondición:** el usuario puede ingresar con sus roles asignados.

## CU-18: Cambiar rol activo

- **Actor principal:** Cualquier usuario con más de un rol asignado (no aplica al administrador).
- **Precondición:** el usuario tiene sesión iniciada (CU-22) y más de un rol asignado.
- **Flujo principal:**
  1. El usuario elige el rol al que quiere cambiar, de los que tiene asignados.
  2. El sistema cambia el rol activo sin pedir aprobación, sin pedir PIN y sin límite de duración. **El usuario pasa a operar con los permisos del rol nuevo.**
  3. El sistema registra el cambio en la bitácora con rol anterior, rol nuevo, fecha y hora (RF-31).
- **Flujos alternativos:**
  - 1a. Intenta elegir un rol que no tiene asignado: el sistema no lo permite.
- **Reglas:**
  - El rol activo que se elige al iniciar sesión (RF-33) es el punto de partida; este caso lo modifica durante la sesión.
  - Los permisos dependen del rol activo en cada acción, no del rol con el que se inició sesión (A-5 cerrado).
- **Postcondición:** el usuario trabaja con el nuevo rol activo y sus permisos.

## CU-19: Consultar bitácora

- **Actor principal:** Gerente.
- **Precondición:** el gerente tiene sesión iniciada con rol activo gerente (CU-22).
- **Flujo principal:**
  1. El gerente elige el período y, opcionalmente, un usuario, un dispositivo o un tipo de acción.
  2. El sistema muestra los registros: anulaciones, anulaciones de pagos, descuentos, cortesías, cambios de precio, reaperturas, transferencias de cuentas, cierres, cambios de rol, inicios y cierres de sesión, intentos fallidos de PIN, límites de intentos alcanzados, altas de usuario y carga de menú (RF-30).
- **Postcondición:** el gerente ve los registros del período.

## CU-20: Operar durante un corte de luz o internet

- **Actor principal:** Mesero, Gerente.
- **Estado:** **resuelto** (P-22, opción A). Durante un corte no se opera y no se registran pedidos ni cobros.
- **Flujo principal:**
  1. El cliente muestra un aviso de falta de conexión (RNF-01).
  2. El personal no registra pedidos ni cobros hasta que se recupere la conexión. Los pedidos confirmados antes del corte no se pierden.
  3. Al recuperarse la conexión, el sistema vuelve a operar desde el estado guardado en el servidor.
- **Nota:** el local asume que durante el corte no se registra nada (RNF-02).

## CU-21: Abrir y cerrar turno general

- **Actor principal:** Gerente.
- **Precondición:** el gerente tiene sesión iniciada con rol activo gerente (CU-22).
- **Flujo principal (apertura):**
  1. El gerente abre el turno general del local.
  2. El sistema lo registra en la bitácora. El gerente también abre su turno de caja, con fondo inicial (Q-05).
- **Flujo principal (cierre):**
  1. El gerente cierra el turno general una vez que todos los turnos de mozo están cerrados.
  2. El sistema verifica que no haya cuentas abiertas (abierta, pidió cuenta o por cobrar) ni turnos de mozo o de caja abiertos. Las cuentas en deuda no bloquean el cierre (Q-06).
  3. El sistema cierra el turno general y lo registra en la bitácora.
- **Flujos alternativos:**
  - 2a. Hay turnos de mozo abiertos o cuentas abiertas: el sistema no permite el cierre y muestra cuáles son.
- **Postcondición:** el turno general está abierto o cerrado.

## CU-22: Iniciar y cerrar sesión

- **Actor principal:** Cualquier usuario con cuenta creada (CU-17).
- **Precondición:** el usuario tiene una cuenta con nombre, PIN de 4 dígitos y al menos un rol asignado (RF-28, RF-29).

**Inicio de sesión (flujo principal):**
1. El usuario elige su nombre en la lista de usuarios, o escribe su nombre.
2. La aplicación envía el identificador de dispositivo del navegador junto con el nombre y el PIN.
3. Antes de validar el PIN, el sistema cuenta los intentos fallidos de ese dispositivo y de ese usuario en los **últimos 60 minutos**. Si el dispositivo llegó a 10, o el usuario llegó a 10, rechaza el intento y registra `limite_intentos_pin` (RF-32).
4. Ingresa su PIN. El sistema lo valida. Si es correcto, pasa al paso 5.
5. El sistema muestra los roles asignados al usuario y **obliga a elegir uno como rol activo** antes de operar (RF-33). No se puede avanzar sin elegir.
6. Si el usuario tiene un solo rol, el sistema lo activa automáticamente (RF-33, confirmado en A-13).
7. Si ya existe una sesión activa del usuario en otro dispositivo, el sistema la invalida y registra el motivo `nueva_sesion` (RF-36).
8. El sistema abre la sesión con el rol activo, registra el inicio en la bitácora (RF-30) y fija el vencimiento a 1 hora (RF-35).

**Inicio de sesión (flujos alternativos):**
- 4a. PIN incorrecto: el sistema informa el error y permite volver a intentar. **Los intentos fallidos no penalizan al usuario** (RF-32). Cada intento fallido se registra en la bitácora con el identificador del dispositivo y, si el usuario existe, con su `usuario_id` (RF-30).
- 3a. Se alcanzan 10 intentos fallidos en los últimos 60 minutos desde el mismo dispositivo, o sobre el mismo usuario: el sistema rechaza nuevos intentos. El bloqueo se libera cuando los intentos de los últimos 60 minutos bajan de 10 (A-18 cerrado).
- 2a. El usuario no existe en la lista: el sistema informa que no se encontró.

**Vencimiento por inactividad (RF-35):**
- Cada interacción del usuario renueva el plazo de 1 hora. Las consultas automáticas de actualización de pantalla no lo renuevan.
- Al vencer, el sistema cierra la sesión con motivo `vencimiento`, registra el cierre en la bitácora y vuelve a la pantalla de inicio. El turno de mozo queda abierto (RF-34).
- El cliente avisa 5 minutos antes del vencimiento; tocar "seguir" renueva la sesión (Q-29). No conserva acciones sin confirmar.

**Cierre de sesión (flujo principal):**
1. El usuario elige cerrar sesión.
2. Si tiene turno de mozo abierto, puede cerrar la sesión igualmente. El turno queda registrado como abierto y se retoma al volver a iniciar sesión (RF-34).
3. El sistema cierra la sesión con motivo `manual` y vuelve a la pantalla de inicio.
4. El sistema registra el cierre en la bitácora (RF-30).

**Reglas:**
- Un usuario no puede operar sin rol activo (RF-33).
- Sólo puede haber una sesión activa por usuario (RF-36).
- El rol activo elegido al iniciar sesión se puede cambiar durante la sesión con CU-18, y los permisos cambian con él.
- Al volver a entrar, el usuario vuelve a elegir su rol activo.

**Postcondición:** la sesión está abierta con un rol activo, o cerrada con su motivo registrado en la bitácora.

---

## CU-23: Registrar cuenta en deuda

- **Actor principal:** Gerente.
- **Precondición:** la cuenta tiene saldo pendiente y el cliente se fue sin pagar.
- **Flujo principal:**
  1. El gerente elige la cuenta y selecciona "pasar a deuda".
  2. Ingresa el motivo (obligatorio) y confirma.
  3. El sistema pasa la cuenta a `deuda`, la saca de la mesa (que queda libre) y registra la acción en la bitácora (`cuenta_a_deuda`).
  4. La deuda aparece en la lista de deudas y en el reporte de saldos (RF-26, RF-37).
- **Reglas:** la deuda no bloquea el cierre de turnos (Q-06). El cobro posterior de una deuda queda pendiente de definir (Q-45).
- **Postcondición:** la mesa está libre y la deuda queda registrada.

---

## 3. Puntos abiertos

Pendientes en `exchanges/respuestas_consultas_beer_house.md`: Q-32, Q-37, Q-40, Q-45, Q-46 y Q-47.

**Cerrados:**
- A-1: se permite reabrir una cuenta con pagos registrados para corregirla. (CU-12.)
- A-2: cada mozo es responsable de su turno, dentro del turno general. (CU-14.)
- A-3: CU-20 resuelto con la opción A (P-22). (CU-20.)
- A-4: la bitácora es visible sólo para el gerente. (CU-19.)
- A-5: el cambio de rol modifica los permisos. (CU-18, RF-31.)
- A-6 y A-7: no se permite separar ni unir mesas. (CU-09.)
- A-8: RF-03 actualizado. Sólo se permite mover una cuenta a otra mesa libre.
- A-9: el turno general lo abre y cierra el gerente. (CU-21.)
- A-10: las cuentas abiertas se transfieren a otro mozo en turno, indicando cuál. (CU-14.1.)
- A-11: la anulación de un pago en cuenta reabierta deja el pago como anulado, sin borrarlo. (CU-12.)
- A-12: la transferencia puede hacerla un mozo en turno o el gerente. (CU-14.1.)
- A-13: un usuario con un solo rol lo activa automáticamente, y puede cerrar la sesión con su turno abierto. (CU-22.)
- A-14: los intentos fallidos de PIN se registran en la bitácora. (CU-22.)
- A-15: sesión de 1 hora de inactividad y sesión única con invalidación. (CU-22.)
- A-16: el tope de intentos se cuenta por dispositivo, no por IP. (CU-22, P-31.)
- A-17: tope de intentos por usuario, con los mismos valores que el tope por dispositivo. (CU-22.)
- A-18: ventana de bloqueo de 60 minutos, móvil. Se libera cuando los intentos de la última hora bajan de 10. (CU-22, RF-32.)
- S-03: cortesía sobre un ítem o sobre la cuenta, con motivo, opción 3. (CU-08.)
- S-04: no hay combos. (CU-04.)
- P-02: el gerente carga el catálogo inicial. (CU-16.)

## 4. Próximos pasos

1. Validar los casos de uso con el dueño, con prioridad en CU-11, CU-12, CU-14 y CU-22.
2. Traducir los casos de uso a pantallas (prototipo) y a pruebas de aceptación.
