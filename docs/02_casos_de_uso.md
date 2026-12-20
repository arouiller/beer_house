# Juan Griego Beer House — Casos de uso

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-27 | Claude (analista funcional)  | Versión inicial: CU-01 a CU-19. |
| 1.1.0   | 2026-11-27 | Claude (analista funcional)  | CU-16: cualquier rol cobra (P-02) y se agrega el descuento de cortesía (P-06). CU-18: los movimientos de caja ya forman parte del arqueo (P-04). Agrega CU-20 Registrar movimiento de caja. |
| 1.2.0   | 2026-11-27 | Claude (analista funcional)  | Por P-14 (hosting compartido), las pantallas se actualizan a pedido: se ajustan CU-04, CU-05, CU-09, CU-11 y CU-12, y se agrega el flujo de datos desactualizados. CU-09: nombre amistoso de la cuenta de barra y cambio de nombre (P-05). CU-16: descuento de cualquier porcentaje (P-13). |
| 1.2.1   | 2026-11-27 | Claude (analista funcional)  | La matriz de permisos pasa de propuesta a aprobada (P-01): se actualizan la referencia de §1 y CU-05. |
| 1.3.0   | 2026-11-27 | Claude (analista funcional)  | Aplica QA-09 (CU-17: al reabrir se anulan pagos y descuentos) y QA-12 (CU-01: cambio obligatorio de contraseña temporal; CU-03: contraseña temporal al crear y primer gerente por carga inicial). |
| 1.4.0   | 2026-11-27 | Claude (analista funcional)  | Aplica QA-05 (P-15): comandas de barra y cocina y listado de mesas se actualizan solos cada 30 segundos. Se ajustan §1, CU-11 y CU-12. |
| 1.5.0   | 2026-11-27 | Claude (analista funcional)  | Las cuentas de barra también se actualizan solas (§1, CU-12). CU-01 y CU-03: contraseña de al menos 8 caracteres (QA-13) y sesión por persona en dispositivos compartidos (QA-11). CU-15: regla de redondeo de la división (QA-06). CU-16: combinación y redondeo de descuentos (QA-07, QA-08). CU-15, CU-17 y CU-19: se quitan las marcas de "deseable" según QA-15, y la franja horaria tiene dos vistas (QA-14). |
| 1.6.0   | 2026-11-28 | Claude (analista funcional)  | Agrega CU-21 Configurar parámetros del sistema (QA-26: lo hace el Gerente). |
| 1.7.0   | 2026-11-28 | Claude (analista funcional)  | CU-03: el primer gerente y los datos iniciales los genera el script de carga inicial (QA-23). CU-21: rango del intervalo y aviso por encima de 30 segundos (P-16). |
| 1.8.0   | 2026-11-28 | Claude (analista funcional)  | CU-03: la contraseña temporal del primer gerente de producción es una excepción al mínimo de 8 caracteres y debe cambiarse apenas se publica producción (QA-31, RN-20). |
| 1.9.0   | 2026-11-28 | Claude (analista funcional)  | Aplica QA-32 (consultas de arquitectura, ronda 4): CU-06, paso 3, con las reglas del diseñador para los productos no disponibles en la carta QR (QA-16): se marcan y no se ocultan. |
| 1.10.0  | 2026-11-28 | Claude (analista funcional)  | Aplica D-1: CU-16 lo hacen el Gerente, el Mozo y el Barman; el Cocinero no cobra (RN-17). |
| 1.11.0  | 2026-11-28 | Claude (analista funcional)  | Aplica los puntos del diseñador en la entrega de prototipos 2. D-7: CU-01 1a y CU-03 3a y 3d. D-6: CU-03 2c. D-5: CU-04 4c. D-3: regla en CU-05. CU-03 3e: la contraseña temporal se muestra una sola vez, según el prototipo aprobado. |
| 1.12.0  | 2026-11-28 | Claude (analista funcional)  | Aplica DV-01: CU-11 2b, CU-12 3a y CU-16 2a, sobre ítems sin entregar en cuentas cobradas. |
| 1.13.0  | 2026-11-28 | Claude (analista funcional)  | Resuelve P-18 (opción C): CU-12 1a y 3a, con la entrega desde la franja "Para entregar" (RF-COM-11). |
| 2.0.0   | 2026-11-29 | Claude (analista funcional)  | Cambio de operatoria decidido por el dueño (01 P-19 a P-22). Desaparece el actor Barman: sus casos pasan al Mozo (§1, §2, CU-01, CU-05, CU-09, CU-10, CU-12, CU-13, CU-15). CU-10: confirmación con "Ya entregado" y "Cobrar este pedido" (P-20). CU-11 queda solo para cocina. CU-12 suma la entrega de bebidas desde la franja "Para preparar en barra" (RF-COM-12). CU-13: cualquier mozo anula en cualquier estado, con devolución o crédito si el ítem está pagado (P-21, P-22). CU-15: la división es solo en partes iguales sobre el saldo. **CU-16 pasa a ser Registrar un pago**, por ítem. Nuevos **CU-22 Cerrar cuenta** y **CU-23 Anular un pago**. CU-17: no se anula una cuenta con dinero cobrado, y la reapertura anula solo el cierre. CU-18: el arqueo resta las devoluciones. CU-19: el reporte de anulaciones pasa a la primera entrega. CU-21 3b sin barra. |
| 2.1.0   | 2026-11-29 | Claude (analista funcional)  | Aplica las respuestas a la ronda 6 de arquitectura y a DV-07, decididas por el dueño. QA-36: CU-13 3a, importe que se devuelve o acredita. QA-37: CU-13 1b y CU-16 3a, reparto proporcional del descuento al separar un ítem. QA-38: CU-23 2a, cuándo no se anula un pago, y nuevo **CU-24 Corregir el medio de pago**. DV-07: CU-22 1a, "Cerrar cuenta sin consumo" por el Mozo o el Gerente. |
| 2.2.0   | 2026-11-29 | Claude (analista funcional)  | Aplica la entrega de prototipos 3, aprobada por el dueño: motivos rápidos en CU-23 y CU-24; CU-16 2 y 2b, no se proponen ítems si el último pedido ya está pagado; CU-16 5b y CU-22 5, el crédito se ofrece con "Usar $ X de crédito" y no se aplica solo. |
| 2.3.0   | 2026-11-29 | Claude (analista funcional)  | Adapta los casos de uso a lo construido en testing por pedido del dueño (01 P-23). CU-01 y CU-03: el ingreso es con PIN de solo números, de al menos 4; nuevos CU-01 2c y 2d, bloqueo a los 10 intentos fallidos seguidos (RN-25), y restablecer el PIN desbloquea (CU-03 2b). CU-10, paso 3: el doble toque sobre un producto resta uno. |
| 2.4.0   | 2026-11-29 | Claude (analista funcional)  | CU-19 suma, para la segunda entrega, Ventas por día, Detalle por día e Historial de rendimiento (01 P-24, RF-REP-07 a 09): paso 2 por día de operación, y nuevos alternativos 2a (historial), 2b (del día a su detalle) y 3a (rango sin jornadas). |
| 2.5.0   | 2026-12-03 | Claude (analista funcional)  | Mesas con nombre y alias (01 P-25). La mesa con nombre reemplaza a la cuenta de barra en todo el documento, salvo en el historial. CU-09: flujo de mesa con nombre, 2a con nombres y alias únicos, nuevo 3b (alias de una mesa numerada) y regla de nombre y alias temporales. CU-14 pasa a "Mover cuenta de mesa o asignar una mesa con nombre", con el nuevo 1a. |
| 2.6.0   | 2026-12-03 | Claude (analista funcional)  | El alias de una mesa numerada es RF-ATE-11 (CU-09, observación del arquitecto). Aplica QA-40, decisión del dueño: CU-17, paso 3 de reabrir, la cuenta recupera su mesa y su nombre, o queda como mesa con nombre; nuevos alternativos 2a y 2b, que piden un nombre con una sugerencia. |
| 2.6.1   | 2026-12-03 | Claude (analista funcional)  | CU-19 2a: el período anterior del historial sigue 01 RF-REP-09 y 04 §3 (D-9), y se muestran las fechas de los dos períodos. |
| 2.7.0   | 2026-12-20 | Claude (analista funcional)  | Venta de growlers y préstamo de envases (01 P-26). Nuevos **CU-25 Vender growlers en el mostrador**, **CU-26 Registrar la devolución o la pérdida de un envase** y **CU-27 Gestionar el inventario de envases**. CU-04 4d (presentación growler), CU-10 5d (growler en una cuenta, con el envase), CU-13 3b (anular un growler prestado) y CU-19 (reporte de growlers). |

---

## 1. Actores

| Actor | Descripción |
|-------|-------------|
| Gerente | Usuario con rol activo Gerente. |
| Mozo | Usuario con rol activo Mozo. Desde la versión 2.0.0 reúne las tareas del antiguo Barman (01 P-19). |
| Cocinero | Usuario con rol activo Cocinero. |
| Usuario | Cualquier usuario interno, sin importar el rol. |
| Cliente | Persona que consume en el local. Solo interactúa con la carta QR. |
| Sistema | El propio sistema, cuando actúa sin intervención (por ejemplo, avisos). |

Los permisos de cada operación siguen la matriz aprobada en [01_requerimientos.md §4.3](01_requerimientos.md). Las mesas numeradas y las mesas con nombre se operan igual: donde un caso de uso dice "la mesa", vale también para la mesa con nombre. Desde la versión 2.5.0, la mesa con nombre reemplaza a la cuenta de barra (01 P-25).

**Actualización de pantallas.** El hosting es compartido (P-14), así que no hay actualización instantánea. La comanda de cocina y los listados de mesas y de mesas con nombre, con sus franjas, se actualizan solos cada 30 segundos (RF-COM-10). En cualquier pantalla, lo que hacen otros usuarios se ve también al abrirla, al tocar "Actualizar" o después de una operación propia (RF-COM-06). En todos los casos de uso rige este flujo alternativo común:

- **FA-DESACT. Datos desactualizados**: si el usuario intenta una operación sobre algo que cambió desde su última actualización (una mesa que otro ocupó, un ítem anulado, ya pagado o ya preparado, una bebida que otro ya entregó, una cuenta ya cerrada), el sistema la rechaza, explica qué cambió y actualiza la pantalla (RF-COM-09).

## 2. Mapa de casos de uso

| CU | Nombre | Actor principal | Requerimientos |
|----|--------|-----------------|----------------|
| CU-01 | Iniciar sesión y elegir rol | Usuario | RF-ACC-01 a 03 |
| CU-02 | Cambiar de rol activo | Usuario | RF-ACC-04 |
| CU-03 | Gestionar usuarios | Gerente | RF-ACC-06, 07 |
| CU-04 | Gestionar carta | Gerente | RF-CAR-01 a 05, 07, 08 |
| CU-05 | Cambiar disponibilidad de un producto | Gerente, Mozo, Cocinero | RF-CAR-06 |
| CU-06 | Consultar carta QR | Cliente | RF-QR-01 a 05 |
| CU-07 | Gestionar mesas y sectores | Gerente | RF-SAL-01, 04 |
| CU-08 | Abrir jornada | Gerente | RF-CAJ-01, 02 |
| CU-09 | Abrir cuenta | Mozo | RF-ATE-01, 02, 11 |
| CU-10 | Cargar pedido | Mozo | RF-ATE-03 a 05, RF-COM-01, RF-GRW-02 |
| CU-11 | Preparar comanda de cocina | Cocinero | RF-COM-02, 03, 04 |
| CU-12 | Entregar ítems | Mozo | RF-COM-04, 05, 11, 12 |
| CU-13 | Anular ítem | Mozo, Gerente | RF-ATE-07, RF-COM-07, RF-COB-13, 15 |
| CU-14 | Mover cuenta de mesa o asignar una mesa con nombre | Mozo | RF-ATE-08 |
| CU-15 | Consultar cuenta y dividir el saldo | Mozo | RF-ATE-06, 09, 10 |
| CU-16 | Registrar un pago | Gerente, Mozo | RF-COB-01 a 04, 09 a 11, 14 |
| CU-17 | Anular o reabrir cuenta | Gerente | RF-COB-07, 08 |
| CU-18 | Cerrar jornada con arqueo | Gerente | RF-CAJ-03 a 07 |
| CU-19 | Consultar reportes | Gerente | RF-REP-01 a 10, RF-CAJ-08 |
| CU-20 | Registrar movimiento de caja | Gerente | RF-CAJ-07 |
| CU-21 | Configurar parámetros del sistema | Gerente | RF-ACC-08, RF-ACC-11, RF-COM-10 |
| CU-22 | Cerrar cuenta | Gerente, Mozo | RF-COB-03 a 07, 10, 14, 15 |
| CU-23 | Anular un pago | Gerente, Mozo | RF-COB-12 |
| CU-24 | Corregir el medio de pago | Gerente, Mozo | RF-COB-16 |
| CU-25 | Vender growlers en el mostrador | Gerente, Mozo | RF-GRW-01 a 03 |
| CU-26 | Registrar la devolución o la pérdida de un envase | Gerente, Mozo | RF-GRW-04, 05, 07 |
| CU-27 | Gestionar el inventario de envases | Gerente, Mozo | RF-GRW-06 |

---

## 3. Especificación

### CU-01 Iniciar sesión y elegir rol

- **Actor**: Usuario.
- **Precondición**: el usuario existe y está activo.
- **Flujo principal**:
  1. El usuario ingresa usuario y PIN (RNF-09).
  2. El sistema valida las credenciales.
  3. Si el usuario tiene más de un rol, el sistema muestra sus roles y el usuario elige uno.
  4. El sistema inicia la sesión con ese rol activo y muestra la pantalla de inicio del rol: el listado de mesas (Mozo), la comanda de cocina (Cocinero) o el panel de la jornada (Gerente).
- **Alternativos**:
  - 1a. El nombre de usuario se compara sin distinguir mayúsculas: "Martin" y "martin" entran como el mismo usuario (D-7).
  - 2a. Credenciales incorrectas o usuario inactivo: el sistema informa el error sin indicar cuál de los dos datos falló.
  - 3a. El usuario tiene un solo rol: se asigna sin preguntar.
  - 2b. El PIN es temporal, o el usuario entró con una contraseña con letras de antes del PIN (RF-ACC-09): antes de continuar, el sistema pide un PIN nuevo, de solo números, de al menos 4 (RNF-09) y distinto del temporal, y luego sigue en el paso 3.
  - 2c. Es el décimo intento fallido seguido: el usuario queda bloqueado (RN-25). Si no tiene el rol Gerente, el sistema le dice que le pida al gerente que le restablezca el PIN (CU-03 2b). Si tiene el rol Gerente, le dice cuántos minutos esperar para volver a probar (30 al bloquearse).
  - 2d. El usuario está bloqueado: el sistema no prueba el PIN, ni siquiera si es el correcto, y repite el aviso de 2c.
- **Regla operativa**: en la tablet fija de cocina, cada persona inicia sesión con su propio usuario al tomar el puesto, y la anterior cierra la suya (RN-19).
- **Postcondición**: sesión iniciada; se registra el inicio de sesión y el rol elegido.

### CU-02 Cambiar de rol activo

- **Actor**: Usuario con más de un rol.
- **Flujo principal**:
  1. El usuario elige "Cambiar rol".
  2. El sistema muestra sus otros roles.
  3. El usuario elige uno; el sistema cambia el rol activo y muestra la pantalla de inicio de ese rol.
- **Postcondición**: rol activo cambiado y auditado. Las operaciones siguientes se registran con el nuevo rol.

### CU-03 Gestionar usuarios

- **Actor**: Gerente.
- **Flujo principal**:
  1. El gerente ve el listado de usuarios con sus roles y estado, incluido si está bloqueado (RN-25).
  2. Crea un usuario (nombre, usuario, PIN temporal, uno o más roles) o modifica uno existente. El usuario nuevo debe cambiar el PIN en su primer ingreso (CU-01 2b).
  3. El sistema guarda los cambios.
- **Alternativos**:
  - 2a. Desactivar un usuario: deja de poder iniciar sesión; su historial se conserva. Si tenía sesión abierta, se cierra.
  - 2c. Reactivar un usuario desactivado: vuelve a poder iniciar sesión con su PIN anterior. Si no lo recuerda, el gerente se lo restablece (2b) (D-6).
  - 3d. Al guardar, el nombre de usuario se pasa a minúsculas; si tiene espacios, el sistema lo rechaza (D-7).
  - 3e. Después de crear un usuario o restablecer su PIN, el sistema muestra **una sola vez** el usuario y el PIN temporal, para que el gerente se lo dé en persona o por mensaje directo. Después no se puede volver a ver, porque se guarda cifrado.
  - 2b. Restablecer el PIN: el sistema sugiere un PIN temporal al azar, de 4 números que no sean obvios, y el gerente lo confirma o escribe otro (RF-ACC-07). Si el usuario estaba bloqueado, queda desbloqueado (RN-25).
  - 3a. El nombre de usuario ya existe, sin distinguir mayúsculas: el sistema lo rechaza.
  - 3b. Usuario sin ningún rol: el sistema lo rechaza.
  - 3c. PIN temporal con algo que no sea un número, o de menos de 4 números: el sistema lo rechaza (RNF-09).
- **Regla**: el sistema no permite desactivar ni quitarle el rol Gerente al último gerente activo.
- **Precondición inicial**: el primer gerente no se crea con este caso de uso. Lo genera el script de carga inicial junto con los demás datos iniciales (RF-ACC-10, 04 §5). En su primer ingreso debe cambiar el PIN temporal (CU-01 2b). En producción, ese PIN temporal lo define el dueño y cumple el mismo mínimo que todos. El primer ingreso se hace apenas se publica producción (RN-20).

### CU-04 Gestionar carta

- **Actor**: Gerente.
- **Flujo principal**:
  1. El gerente ve la carta por categorías.
  2. Crea o modifica una categoría (nombre, orden, activa).
  3. Crea o modifica un producto: nombre, descripción, categoría, sector de preparación, foto, si es cerveza tirada, activo.
  4. Agrega o modifica presentaciones: nombre, precio y, si es cerveza tirada, volumen en ml.
  5. El sistema guarda los cambios. Se ven en la toma de pedidos al actualizar la pantalla y en la carta QR al abrirla o recargarla.
- **Alternativos**:
  - 3a. Producto sin presentaciones: el sistema no permite activarlo.
  - 4a. Cerveza tirada sin volumen en alguna presentación: el sistema lo rechaza.
  - 4b. Cambio de precio: aplica solo a pedidos futuros (RN-06).
  - 4c. Quitar una presentación ya guardada: se desactiva, no se borra, y puede reactivarse. Una presentación agregada y todavía no guardada se descarta (RN-15, D-5).
  - 4d. Presentación de growler, en una cerveza tirada: el gerente la marca como **growler** (por ejemplo, "Growler", 2.000 ml). Desde ese momento se puede vender en el mostrador, y al pedirla se pregunta por el envase (RF-CAR-08, CU-25).
- **Postcondición**: cambio de precio auditado.

### CU-05 Cambiar disponibilidad de un producto

- **Actor**: Gerente, Mozo o Cocinero.
- **Flujo principal**:
  1. El usuario busca el producto o la presentación.
  2. Lo marca como "No disponible" o "Disponible".
  3. El sistema guarda el cambio. Desde ese momento el producto no se puede pedir, aunque la pantalla de otro usuario todavía lo muestre disponible (FA-DESACT, CU-10 5a).
- **Alternativos**:
  - 2a. El Mozo solo puede cambiar productos de barra, y el Cocinero solo los de cocina (matriz de 01 §4.3).
- **Regla**: lo no disponible sigue así hasta que alguien lo vuelve a habilitar. No se reinicia solo al abrir la jornada (RF-CAR-06, D-3).

### CU-06 Consultar carta QR

- **Actor**: Cliente.
- **Flujo principal**:
  1. El cliente escanea el QR de la mesa o la barra.
  2. El sistema muestra la carta pública: categorías, productos activos, descripción, foto, presentaciones y precios.
  3. Los productos no disponibles **se muestran marcados, no se ocultan** (decisión del diseñador, QA-16):

     | Caso | Cómo se muestra |
     |------|-----------------|
     | Producto no disponible | Queda en su lugar, sin pasar al final. Nombre, descripción y precios atenuados, con la etiqueta de texto "Agotado por hoy". |
     | Solo una presentación no disponible | El producto se ve normal. La línea de esa presentación va atenuada, con "agotada" en lugar del precio. |
     | Categoría con todos sus productos no disponibles | La categoría se sigue mostrando, con sus productos marcados. |
     | Producto o categoría inactivos (RN-15) | No se muestran: son una baja, no una falta momentánea. |

     La marca nunca depende solo del color: siempre lleva texto.
- **Regla**: no requiere sesión ni permite pedir.

### CU-07 Gestionar mesas y sectores

- **Actor**: Gerente.
- **Flujo principal**:
  1. El gerente crea o modifica sectores del salón (Interior, Exterior).
  2. Crea o modifica mesas: número o nombre, sector, activa.
- **Alternativos**:
  - 2a. Desactivar una mesa con cuenta abierta: el sistema lo impide.

### CU-08 Abrir jornada

- **Actor**: Gerente.
- **Precondición**: no hay ninguna jornada abierta.
- **Flujo principal**:
  1. El gerente elige "Abrir jornada".
  2. Ingresa el efectivo inicial de la caja.
  3. El sistema abre la jornada con la fecha y la hora actuales.
- **Alternativos**:
  - 1a. Ya hay una jornada abierta (por ejemplo, la anterior no se cerró): el sistema lo informa y ofrece ir a cerrarla (CU-18).
- **Postcondición**: jornada abierta; se habilitan la apertura de cuentas y la carga de pedidos.

### CU-09 Abrir cuenta

- **Actor**: Mozo.
- **Precondición**: jornada abierta.
- **Flujo principal (mesa)**:
  1. El mozo elige una mesa libre en el listado de mesas.
  2. Confirma "Abrir cuenta".
  3. El sistema crea la cuenta asociada a la mesa y la marca como ocupada.
  4. Continúa en CU-10.
- **Flujo principal (mesa con nombre)**: para un cliente de la barra o un grupo que todavía no tiene mesa (01 P-25).
  1. El mozo elige "Nueva mesa con nombre".
  2. Ingresa un nombre para el cliente o el grupo (por ejemplo, "Lucas", "Gorra roja" o "Grupo de Ana").
  3. El sistema crea la mesa con nombre.
  4. Continúa en CU-10.
- **Alternativos**:
  - 1a. La mesa ya fue ocupada por otro usuario después de la última actualización: el sistema no crea una cuenta nueva, avisa y ofrece abrir la cuenta existente (RN-02, FA-DESACT).
  - 2a. El nombre ya lo usa otra cuenta abierta, como nombre o como alias, sin distinguir mayúsculas: el sistema avisa y pide otro (RN-26).
  - 3a. Cambiar el nombre (mesa con nombre), en cualquier momento posterior: con la cuenta abierta, el mozo elige "Cambiar nombre" e ingresa uno nuevo, con la misma validación de 2a. El historial conserva la cuenta como una sola.
  - 3b. Poner, cambiar o quitar el alias (mesa numerada), en cualquier momento con la cuenta abierta: el mozo elige "Alias" y escribe uno, por ejemplo "Cumple Sofi", o lo borra. Rige la validación de 2a. La mesa se muestra como "Mesa 4 · Cumple Sofi" en los listados, el detalle, la comanda de cocina y las franjas (RF-ATE-11).
- **Regla**: el nombre y el alias son temporales. Al cerrar o anular la cuenta dejan de mostrarse, y la mesa queda libre y sin alias (RN-26).
- **Nota operativa**: si un cliente de una mesa pide en la barra, el mozo carga el pedido en la cuenta de esa mesa, y la abre si todavía no tiene (01 P-22).

### CU-10 Cargar pedido

- **Actor**: Mozo.
- **Precondición**: cuenta abierta.
- **Flujo principal**:
  1. El usuario abre la cuenta y elige "Agregar pedido".
  2. Navega la carta por categorías o busca un producto.
  3. Elige producto y presentación (si hay más de una), cantidad y, opcionalmente, una observación. Cada toque sobre un producto suma uno; un **doble toque** resta uno, sin bajar de cero. En el resumen del borrador, la cantidad también se cambia con − y +.
  4. Repite el paso 3 hasta completar el pedido. El sistema muestra el resumen y el subtotal.
  5. Si el pedido tiene bebidas, el sistema muestra la opción **"Ya entregado"**, marcada por defecto (RF-ATE-04). El usuario confirma el pedido.
  6. El sistema congela precio y volumen de cada ítem y actualiza el total de la cuenta. Los ítems de cocina van a la comanda de cocina como Pendientes. Las bebidas quedan **Entregadas** (RF-COM-01).
  7. El sistema ofrece **"Cobrar este pedido"**. Si el cliente paga en el momento, continúa en CU-16 con los ítems de este pedido. Si no, la cuenta sigue abierta sin cambios.
  8. El usuario sirve las bebidas.
- **Alternativos**:
  - 3a. Producto no disponible: no puede elegirse (RN-11).
  - 4a. El usuario quita o modifica ítems del borrador antes de confirmar: no se envía nada a los sectores.
  - 5a. Un producto pasó a no disponible mientras se armaba el borrador: el sistema lo informa, lo quita del borrador y pide confirmar de nuevo.
  - 5b. Se perdió la conexión: el sistema avisa que el pedido no se envió y conserva el borrador para reintentar (RNF-02).
  - 5c. El usuario no sabe tirar cerveza, o no puede preparar la bebida en el momento: desmarca "Ya entregado". En el paso 6, las bebidas quedan **Pendientes** en la franja "Para preparar en barra", para que las prepare otro mozo (RF-COM-12, CU-12). El usuario no hace el paso 8.
  - 5d. El pedido tiene growlers (01 P-26): antes de confirmar, el sistema pide para cada uno si el envase es **del cliente** o **prestado**. Para los prestados pide el nombre y apellido de quien se lo lleva, y al confirmar registra un préstamo por envase (RF-GRW-02). Si el cliente trae un envase prestado para llenarlo, el usuario registra antes su devolución (CU-26).
- **Regla operativa**: la bebida se carga **en el momento**, al servirla, no después (01 P-20).
- **Postcondición**: ítems confirmados. La comida está visible en la cocina, y las bebidas están entregadas o en la franja "Para preparar en barra".

### CU-11 Preparar comanda de cocina

- **Actor**: Cocinero.
- **Flujo principal**:
  1. La pantalla de cocina se actualiza sola cada 30 segundos, y el usuario puede tocar "Actualizar" para no esperar (RF-COM-10). El sistema muestra los ítems pendientes, agrupados por pedido y ordenados del más antiguo al más nuevo, y resalta los nuevos desde la actualización anterior (RF-COM-08).
  2. Marca un ítem, o el pedido completo, como En preparación.
  3. Al terminar, lo marca como Listo.
  4. El sistema registra el estado. La mesa o cuenta aparece con "ítems listos" cuando el mozo actualice su pantalla.
- **Alternativos**:
  - 1a. Hay anulaciones desde la actualización anterior: los ítems anulados desaparecen y se muestra el aviso de anulación hasta que el usuario lo descarte.
  - 2a. El ítem fue anulado después de la última actualización: el sistema rechaza el cambio de estado y lo informa (FA-DESACT).
  - 2b. El ítem pertenece a una cuenta que ya se cerró: se prepara igual y la comanda lo muestra con la marca "cerrada" (RN-10, DV-01).
  - 3a. El usuario marcó Listo por error: puede volverlo a En preparación mientras no se haya entregado.
- **Nota**: desde la versión 2.0.0 no hay comanda de barra. Las bebidas se entregan según CU-10 y CU-12 (01 P-20).

### CU-12 Entregar ítems

- **Actor**: Mozo.
- **Flujo principal (comida)**:
  1. El usuario ve qué cuentas tienen ítems listos. Los listados de mesas y de mesas con nombre se actualizan solos cada 30 segundos (RF-COM-10).
  2. Los retira y los entrega en la mesa o la barra.
  3. Marca los ítems como Entregados (de a uno o todos los listos de la cuenta).
- **Flujo principal (bebida de la franja "Para preparar en barra")**:
  1. El usuario ve en la franja una bebida pendiente que cargó otro mozo, por ejemplo "Mesa 4: 2 pintas IPA · hace 1 min" (RF-COM-12).
  2. La prepara y la lleva a la mesa o la barra.
  3. La marca como Entregada desde la franja, sin estados intermedios. La bebida sale de la franja.
- **Alternativos**:
  - 1a. El ítem de comida pertenece a una cuenta ya cerrada: no aparece en la mesa, que puede estar libre o con otra cuenta, sino en la franja **"Para entregar"**, arriba del listado ("Mesa 4 (cerrada): 1 hamburguesa") (RF-COM-11).
  - 3a. Desde esa franja, el usuario lo marca como Entregado (RN-10, DV-01). El ítem sale de la franja, y la franja desaparece cuando no queda ninguno.
  - 3b. Bebida: otro mozo ya la marcó como Entregada después de la última actualización. El sistema rechaza la segunda entrega y lo informa (FA-DESACT). Para no prepararla dos veces, los mozos se coordinan de palabra.
- **Postcondición**: el indicador de la cuenta se apaga cuando no quedan ítems listos sin entregar.
- **Nota operativa**: un ítem listo o una bebida pendiente puede tardar hasta 30 segundos en aparecer en el listado. Ante un pedido urgente, quien lo cargó o lo preparó avisa de palabra.

### CU-13 Anular ítem

- **Actor**: Mozo o Gerente, en cualquier estado del ítem (RN-08, 01 P-21).
- **Precondición**: cuenta abierta.
- **Flujo principal**:
  1. El usuario elige un ítem de la cuenta y "Anular".
  2. Elige o escribe el motivo (por ejemplo: error de carga, el cliente cambió de idea, producto agotado, mal tirada).
  3. Confirma.
  4. El sistema marca el ítem como Anulado, recalcula el total y el saldo y, si correspondía, lo quita de la pantalla de cocina con aviso o de la franja "Para preparar en barra".
- **Alternativos**:
  - 1b. Si el ítem tiene cantidad mayor que 1, el usuario puede anular solo una parte de la cantidad. Si tiene descuento, el sistema lo reparte entre la parte anulada y la que sigue, en proporción a la cantidad (RF-COB-10, QA-37).
  - 3a. El ítem, o la parte anulada, ya está **pagado**: antes de confirmar, el usuario elige **"Devolver en efectivo"** o **"Dejar a cuenta"** (RF-COB-13). Con la primera, el sistema registra una devolución en efectivo, que resta de la caja (RF-COB-15). Con la segunda, suma el importe al crédito de la cuenta (RF-COB-14). El importe es lo que se pagó por el ítem menos lo que ya se le acreditó por un descuento a cuenta: una pinta de $ 5.000 pagada, con $ 1.000 de descuento a cuenta, devuelve o acredita $ 4.000 (QA-36).
  - 3b. El ítem es un growler con envase prestado: el sistema pregunta si el cliente se llevó el envase. Si no se lo llevó, el préstamo se anula; si se lo llevó, sigue Prestado (01 RN-27).
- **Postcondición**: anulación auditada, y la devolución o el crédito, si hubo. Todo figura en el reporte de anulaciones (RF-REP-05).

### CU-14 Mover cuenta de mesa o asignar una mesa con nombre

- **Actor**: Mozo.
- **Flujo principal**:
  1. El mozo abre la cuenta y elige "Mover a otra mesa".
  2. Elige una mesa libre.
  3. El sistema asocia la cuenta a la nueva mesa y libera la anterior. La cuenta se lleva sus pagos, su crédito y su alias, si tiene. Las comandas y franjas muestran la mesa nueva.
- **Alternativos**:
  - 1a. **Asignar una mesa con nombre a una mesa numerada**, por ejemplo cuando el grupo que esperaba en la barra pasa a una mesa: el mozo abre la mesa con nombre y elige "Asignar a una mesa". Sigue en el paso 2. En el paso 3, la cuenta pasa a la mesa numerada, que muestra su número y, como alias, el nombre que tenía ("Mesa 4 · Grupo de Ana"). La cuenta sale del listado de mesas con nombre y aparece en el de mesas (RF-ATE-08, 01 P-25).
  - 2a. La mesa de destino tiene una cuenta abierta: no se permite. La unión de cuentas está fuera de alcance.
- **Regla**: una cuenta que está en una mesa numerada no vuelve a ser mesa con nombre; solo puede moverse a otra mesa numerada libre.

### CU-15 Consultar cuenta y dividir el saldo

- **Actor**: Mozo.
- **Flujo principal**:
  1. El usuario abre la cuenta y ve sus ítems con estado, precio y si están pagados o sin pagar, y los importes: total consumido, pagado, crédito de la cuenta y saldo pendiente (RF-ATE-06).
  2. Elige "Dividir".
  3. Ingresa la cantidad de personas. El sistema muestra cuánto paga cada una del **saldo pendiente**. Los centavos que sobran se suman, de a uno, a las primeras personas, de modo que la suma da el saldo: $ 10.000 entre 3 = $ 3.333,34 + $ 3.333,33 + $ 3.333,33. Si el saldo no tiene centavos, se reparte en pesos enteros con el mismo criterio (RF-ATE-09).
  4. El usuario muestra el resultado al cliente.
  5. Opcionalmente marca la cuenta como "Pidió la cuenta".
- **Regla**: la división es solo informativa: no modifica la cuenta ni registra pagos (RN-07). Para que cada persona pague lo suyo, se registra un pago por persona con sus ítems (CU-16).

### CU-16 Registrar un pago

- **Actor**: Gerente o Mozo. El Cocinero no cobra (RN-17).
- **Precondición**: jornada abierta; cuenta abierta con al menos un ítem sin pagar.
- **Flujo principal**:
  1. El usuario elige "Cobrar" en la cuenta, o "Cobrar este pedido" al confirmar un pedido (CU-10, paso 7).
  2. El sistema muestra los ítems sin pagar, con los del último pedido confirmado ya elegidos (RF-COB-01). Ofrece atajos para elegir el último pedido, todo lo sin pagar o ninguno.
  3. El usuario quita o agrega ítems hasta dejar elegidos los que se pagan.
  4. El sistema muestra el importe del pago: la suma de los ítems elegidos, después de sus descuentos por ítem.
  5. El usuario elige el medio de pago e ingresa el importe (por defecto, el del pago).
  6. Si el pago es en efectivo, puede ingresar el monto recibido y el sistema muestra el vuelto.
  7. Confirma.
  8. El sistema registra el pago y marca los ítems como **pagados**. La cuenta sigue **abierta**, con su saldo actualizado.
- **Alternativos**:
  - 2b. El último pedido ya está pagado: el sistema no elige ningún ítem, y el usuario elige los que se pagan (prototipos 3, aprobado por el dueño).
  - 2a. Descuento de cortesía sobre un ítem sin pagar (RF-COB-10 a): el usuario elige el ítem y "Aplicar descuento", indica porcentaje, importe o 100 %, y el motivo. El sistema recalcula el importe. Hay como máximo un descuento por ítem (RN-16), y puede quitarse mientras el ítem siga sin pagar.
  - 3a. Pago de parte de la cantidad: en un ítem con cantidad mayor que 1, el usuario indica cuántas unidades se pagan. El sistema separa el ítem en una parte pagada y otra sin pagar. Ejemplo: de "2 pintas IPA" se paga 1, y quedan "1 pinta IPA: pagada" y "1 pinta IPA: sin pagar". Si el ítem tiene descuento, se reparte en proporción a la cantidad, con el centavo que sobra en la parte sin pagar: de "3 empanadas" por $ 3.000 con $ 1.000 de descuento, la empanada que se paga lleva $ 333,33 y se cobra $ 666,67 (RF-COB-10, QA-37).
  - 3b. Cada persona paga lo suyo: se repite este caso de uso una vez por persona, eligiendo sus ítems.
  - 5a. Pago con varios medios: el usuario agrega más de un medio con su importe; el sistema muestra cuánto falta; solo se puede confirmar cuando la suma es igual al importe del pago (RF-COB-03).
  - 5b. La cuenta tiene crédito: el sistema avisa que hay crédito a favor y ofrece **"Usar $ X de crédito"**, además del medio "Crédito de la cuenta". El crédito **no se aplica solo**: el usuario decide si lo usa y por cuánto, y el resto lo cobra con otro medio. No se puede usar más crédito del disponible (RF-COB-02, RF-COB-14).
  - 5c. No se aplica ningún recargo por el medio elegido (RF-COB-11).
  - 7a. Otro usuario ya pagó alguno de los ítems elegidos, o se anuló alguno, después de que el usuario abrió la pantalla: el sistema rechaza el pago, muestra los ítems vigentes y pide elegir otra vez (RNF-08, FA-DESACT).
- **Postcondición**: pago registrado en la jornada abierta y auditado; ítems marcados como pagados.

### CU-17 Anular o reabrir cuenta

- **Actor**: Gerente.
- **Flujo principal (anular)**:
  1. El gerente abre una cuenta abierta y elige "Anular cuenta".
  2. Indica el motivo y confirma.
  3. El sistema anula la cuenta y sus ítems, quita los pendientes de la pantalla de cocina y de la franja "Para preparar en barra", y libera la mesa.
- **Flujo principal (reabrir)**:
  1. El gerente busca una cuenta cerrada de la jornada en curso y elige "Reabrir".
  2. Indica el motivo y confirma.
  3. El sistema anula solo lo hecho al cerrarla: el cobro del saldo, el descuento sobre la cuenta y las devoluciones del cierre, con fecha, hora, usuario y el motivo de la reapertura. Dejan de sumar a la caja y a los reportes. Los pagos a cuenta anteriores siguen vigentes, y el crédito devuelto al cerrar vuelve a la cuenta. La cuenta vuelve a Abierta (RN-18). Al cerrarla otra vez (CU-22) se registran cobro, descuento y devoluciones nuevos. La cuenta recupera su mesa y su nombre o alias (RN-26). Si la mesa tiene otra cuenta abierta, la cuenta reabierta queda sin mesa, como una mesa con nombre, que luego se puede asignar a una mesa libre (CU-14 1a).
- **Alternativos (reabrir)**, decididos por el dueño (QA-40):
  - 2a. La cuenta queda sin mesa y no tiene nombre ni alias: antes de confirmar, el sistema pide un nombre y sugiere uno, por ejemplo "Mesa 4 (reabierta)". El gerente puede cambiarlo.
  - 2b. Su nombre o alias ya lo usa otra cuenta abierta: antes de confirmar, el sistema pide otro y sugiere uno, por ejemplo "Grupo de Ana (2)". El gerente puede cambiarlo. Rige la misma validación de CU-09 2a.
- **Alternativos**:
  - 1a (anular). La cuenta tiene dinero cobrado sin devolver: el sistema no la anula, informa el importe y explica que antes hay que anular sus pagos (CU-23), anular sus ítems con devolución en efectivo (CU-13 3a) o cerrarla (CU-22) (RN-24).
- **Postcondición**: operación auditada.

### CU-18 Cerrar jornada con arqueo

- **Actor**: Gerente.
- **Precondición**: jornada abierta.
- **Flujo principal**:
  1. El gerente elige "Cerrar jornada".
  2. El sistema verifica que no haya cuentas abiertas.
  3. El sistema muestra, por medio de pago, el esperado. Para efectivo: inicial + pagos en efectivo vigentes − devoluciones en efectivo − retiros y gastos registrados (CU-20). El crédito de la cuenta no es un medio de caja y no aparece.
  4. El gerente ingresa lo contado en efectivo y lo verificado de cada medio electrónico.
  5. El sistema muestra las diferencias; el gerente puede agregar una observación.
  6. El gerente confirma.
  7. El sistema cierra la jornada; desde ese momento no admite cambios.
- **Alternativos**:
  - 2a. Hay cuentas abiertas: el sistema las lista y no permite continuar hasta cerrarlas o anularlas (RN-04).
- **Postcondición**: jornada cerrada con arqueo registrado; queda disponible en reportes.

### CU-19 Consultar reportes

- **Actor**: Gerente.
- **Flujo principal**:
  1. El gerente elige un reporte: Ventas, Productos más vendidos, Litros por variedad, o Anulaciones, devoluciones y descuentos (RF-REP-05). En la segunda entrega se suman: Franja horaria, con dos vistas (importes por hora de pago y cantidad de ítems por hora de pedido, RF-REP-04); Ventas por día (RF-REP-07); Detalle por día (RF-REP-08), e Historial de rendimiento (RF-REP-09). En la versión en curso se suma Growlers (RF-REP-10).
  2. Elige la jornada o el rango de jornadas. En los reportes por día elige un día de operación o un rango de fechas, y el sistema junta las jornadas de cada día (01 RN-03).
  3. El sistema muestra el reporte con totales y, donde aplique, un gráfico.
  4. Opcionalmente, lo exporta (segunda entrega, RF-REP-06).
- **Alternativos**:
  - 2a. Historial de rendimiento (RF-REP-09): el gerente elige la agrupación (día, semana o mes), el rango (un atajo o fechas libres) y la medida (ventas netas, cuentas cerradas, ticket promedio o litros). El sistema muestra la evolución, la comparación con el período anterior (01 RF-REP-09, 04 §3), con la diferencia en porcentaje y las fechas de los dos períodos, y el promedio por día de la semana, cada uno con su tabla de valores.
  - 2b. Desde Ventas por día, el gerente toca un día y ve su Detalle por día.
  - 3a. El rango no tiene ninguna jornada: el sistema lo informa y no muestra gráficos vacíos.
- **Regla**: solo cuentas cerradas; sin ítems anulados; ventas netas de descuentos y devoluciones (§5.9 de requerimientos).

### CU-20 Registrar movimiento de caja

- **Actor**: Gerente.
- **Precondición**: jornada abierta.
- **Flujo principal**:
  1. El gerente elige "Movimiento de caja".
  2. Elige el tipo (Retiro o Gasto), ingresa el importe y el motivo (por ejemplo, "compra de hielo", "retiro para resguardo").
  3. Confirma.
  4. El sistema registra el movimiento y actualiza el efectivo esperado de la jornada.
- **Alternativos**:
  - 2a. Importe en cero o negativo: el sistema lo rechaza.
  - 2b. El importe supera el efectivo esperado en caja: el sistema lo advierte y pide confirmación.
  - 3a. Movimiento cargado por error: el gerente puede anularlo con motivo mientras la jornada esté abierta; queda auditado.
- **Postcondición**: movimiento registrado y auditado; se considera en el arqueo (CU-18).

### CU-21 Configurar parámetros del sistema

- **Actor**: Gerente.
- **Flujo principal**:
  1. El gerente abre "Configuración".
  2. El sistema muestra los valores vigentes: tiempo de inactividad (inicialmente 6 horas, RF-ACC-08) e intervalo de actualización automática (inicialmente 30 segundos, RF-COM-10).
  3. El gerente modifica uno o ambos valores, o apaga la actualización automática.
  4. Confirma.
  5. El sistema guarda los cambios, que se aplican en cada dispositivo a partir de su siguiente actualización.
- **Alternativos**:
  - 3a. Valor fuera del rango admitido: el sistema lo rechaza. El intervalo admite apagado, o entre 15 y 120 segundos (RF-COM-10).
  - 3b. Intervalo mayor a 30 segundos: el sistema avisa que los cambios van a tardar más en verse en la cocina y en los listados de mesas y de mesas con nombre, y pide confirmación.
- **Postcondición**: cambio auditado, con el valor anterior y el nuevo (RNF-10).

### CU-22 Cerrar cuenta

- **Actor**: Gerente o Mozo. El Cocinero no cobra (RN-17).
- **Precondición**: jornada abierta; cuenta abierta.
- **Flujo principal**:
  1. Cuando el cliente se va, el usuario abre la cuenta y elige "Cerrar cuenta".
  2. El sistema muestra el detalle: ítems pagados y sin pagar, total consumido, pagado, crédito de la cuenta y saldo pendiente.
  3. Opcionalmente, el usuario aplica el **descuento sobre la cuenta** (2b).
  4. El sistema muestra lo que queda por cobrar y lo que hay que devolver en efectivo: el crédito que no se use y lo que el descuento sobre la cuenta supere a lo que faltaba pagar.
  5. Si queda saldo, el usuario lo cobra como en CU-16, pasos 5 y 6, con uno o más medios. Si hay crédito, se ofrece con "Usar $ X de crédito", igual que en CU-16 5b, y no se aplica solo; lo que no se use se devuelve en efectivo. Si el saldo es $ 0, no cobra nada.
  6. Confirma.
  7. El sistema registra el cobro del saldo, si lo hay, y la devolución en efectivo, si la hay (RF-COB-15). Pasa la cuenta a **Cerrada** y libera la mesa.
- **Alternativos**:
  - 2a. Hay ítems sin entregar: el sistema lo advierte y pide confirmación (RN-09); el usuario puede volver y anularlos (CU-13). Si cierra igual, esos ítems siguen en la comanda de cocina con la marca "cerrada" hasta que se entregan (RN-10, DV-01).
  - 2b. Descuento sobre la cuenta (RF-COB-10 b): el usuario elige "Descuento sobre la cuenta", indica porcentaje o importe y el motivo. Puede hacerlo quien cierra, con cualquier porcentaje (P-13, RN-17). Reglas (RN-16):
    - se calcula sobre **todo lo consumido**, pagado o no, después de los descuentos por ítem;
    - primero reduce lo que falta pagar, y lo que sobra se devuelve en efectivo;
    - hay uno solo por cuenta, y los descuentos porcentuales se redondean al centavo más cercano;
    - ejemplo: la mesa consumió $ 30.000, pagó $ 25.000 y le faltan $ 5.000. Un 10 % sobre la cuenta son $ 3.000: se cobran $ 2.000. Si ya hubiera pagado todo, se le devolverían $ 3.000 en efectivo.
  - 2c. Descuento sobre un ítem: si está sin pagar, como en CU-16 2a. Si ya está pagado, su importe queda como crédito de la cuenta (RF-COB-10 a).
  - 1a. La cuenta no tiene ítems vigentes ni dinero cobrado sin devolver (por ejemplo, una mesa abierta por error o con todo anulado): en lugar de "Cerrar cuenta", el sistema ofrece **"Cerrar cuenta sin consumo"**. La cuenta queda Anulada con el motivo "Cuenta sin consumo", la mesa queda libre y la operación queda auditada. Lo puede hacer el Mozo o el Gerente, sin pasar por CU-17 (RF-COB-07, DV-07).
  - 6a. Otro usuario ya cerró la cuenta: el sistema rechaza el segundo cierre (RNF-08, FA-DESACT).
  - 6b. Se agregaron ítems o pagos a la cuenta después de que el usuario abrió la pantalla de cierre: el sistema rechaza el cierre, muestra el saldo nuevo y pide confirmar otra vez.
- **Postcondición**: cuenta Cerrada; cobro, descuento y devolución registrados en la jornada abierta y auditados. La cuenta no queda con crédito (RN-21).

### CU-23 Anular un pago

- **Actor**: Gerente o Mozo (RN-22).
- **Precondición**: cuenta abierta con al menos un pago vigente.
- **Flujo principal**:
  1. El usuario abre la cuenta y ve sus pagos, con medio, importe, ítems, usuario y hora.
  2. Elige un pago y "Anular pago".
  3. Elige el motivo: **Se registró otro medio, Error de carga u Otro**; "Otro" pide escribirlo (aprobado por el dueño en prototipos 3).
  4. Confirma.
  5. El sistema anula el pago, que no se borra y deja de sumar a la caja. Sus ítems vuelven a quedar sin pagar, y el crédito de la cuenta usado en él vuelve a la cuenta (RF-COB-12).
  6. Si corresponde, el usuario registra el pago correcto (CU-16).
- **Alternativos**:
  - 1a. La cuenta ya está cerrada: el pago no se anula desde aquí. Lo cobrado al cerrar se corrige reabriendo la cuenta (CU-17), y los pagos a cuenta anteriores, una vez reabierta, con este caso de uso.
  - 2a. Alguno de los ítems del pago se anuló después de pagarlo, o tiene un descuento a cuenta: el sistema no permite anular el pago, explica por qué y ofrece corregir su medio de pago (CU-24) (RF-COB-12, QA-38).
  - 2b. Si solo se equivocó el medio de pago, conviene corregirlo (CU-24) en lugar de anular el pago y registrarlo de nuevo.
- **Postcondición**: anulación auditada; figura en el reporte de anulaciones (RF-REP-05).

### CU-24 Corregir el medio de pago

- **Actor**: Gerente o Mozo (RF-COB-16).
- **Precondición**: cuenta abierta con al menos un pago vigente.
- **Flujo principal**:
  1. El usuario abre la cuenta y ve sus pagos, con medio, importe, ítems, usuario y hora.
  2. Elige un pago y "Corregir medio de pago".
  3. Indica los medios correctos y sus importes, que deben sumar el importe del pago (RF-COB-03). Ejemplo: un pago de $ 10.000 registrado con QR pasa a $ 10.000 en efectivo.
  4. Elige el motivo: **Se registró otro medio, Error de carga u Otro**; "Otro" pide escribirlo (aprobado por el dueño en prototipos 3).
  5. Confirma.
  6. El sistema cambia los medios del pago. El pago, su importe y sus ítems no cambian. La caja y el arqueo pasan a contar el pago en los medios nuevos.
- **Alternativos**:
  - 3a. La suma de los importes no es igual al importe del pago: el sistema no permite confirmar.
  - 3b. Entre los medios originales estaba el crédito de la cuenta: el importe en crédito no se corrige, porque no es un medio de caja; solo se corrigen los demás medios.
  - 5a. Otro usuario anuló o corrigió el pago después de que el usuario abrió la pantalla: el sistema rechaza la corrección y muestra el estado vigente (FA-DESACT).
  - 1a. La cuenta ya está cerrada: el medio no se corrige desde aquí. Se reabre la cuenta (CU-17).
- **Regla**: sirve aunque alguno de los ítems del pago se haya anulado o tenga descuento a cuenta, porque no toca los ítems (QA-38).
- **Postcondición**: corrección auditada, con los medios anteriores y los nuevos; figura en el reporte de anulaciones (RF-REP-05).

### CU-25 Vender growlers en el mostrador

- **Actor**: Gerente o Mozo.
- **Precondición**: jornada abierta (01 RN-28).
- **Flujo principal**:
  1. El usuario elige "Venta de mostrador".
  2. Elige los growlers: variedad y cantidad. Solo aparecen las presentaciones marcadas como growler (RF-CAR-08).
  3. Para cada growler indica el envase: **del cliente** o **prestado**. Para los prestados escribe el nombre y apellido de quien se lo lleva (RF-GRW-02).
  4. El sistema muestra el total.
  5. El usuario registra el pago con uno o más medios y, si es en efectivo, el monto entregado para calcular el vuelto (RF-COB-03, RF-COB-04).
  6. Confirma. El sistema registra la venta, ya cerrada, con los growlers Entregados, y un préstamo por cada envase prestado (RF-GRW-03).
  7. El usuario llena los growlers y se los da al cliente.
- **Alternativos**:
  - 1a. No hay jornada abierta: el sistema no permite vender (RN-01).
  - 2a. El cliente quiere además algo que no es un growler: no se puede agregar a la venta de mostrador. El usuario abre una mesa con nombre (CU-09) y carga todo en esa cuenta, con el growler como un ítem más (CU-10 5d).
  - 3a. El cliente trae un envase que le prestaron para llenarlo otra vez: el usuario registra primero su devolución (CU-26) y, en el paso 3, lo indica como prestado, lo que genera un préstamo nuevo (RN-27).
  - 3b. No queda ningún envase disponible en el inventario: el sistema avisa y permite seguir (RF-GRW-06).
  - 5a. La suma de los medios no es igual al total: el sistema no permite confirmar.
  - 6a. Un growler pasó a no disponible mientras se armaba la venta: el sistema lo informa, lo quita y pide confirmar de nuevo (RN-11).
- **Regla**: la venta no queda abierta. Para corregirla, el gerente la reabre como una cuenta cerrada (CU-17), y el sistema le pide un nombre (01 RN-28).
- **Postcondición**: venta y préstamos auditados. La venta suma a la caja de la jornada y a los reportes, aparte de las cuentas (RF-REP-01, RF-REP-10).

### CU-26 Registrar la devolución o la pérdida de un envase

- **Actor**: Gerente o Mozo.
- **Flujo principal (devolución)**:
  1. El usuario abre "Growlers prestados". El sistema muestra los préstamos sin devolver: cliente, envases, fecha y días que pasaron, del más antiguo al más nuevo (RF-GRW-07).
  2. Busca al cliente por nombre.
  3. Elige el préstamo y "Devuelto". Si el cliente tiene varios envases prestados, marca solo los que devuelve.
  4. El sistema registra la devolución con fecha, hora y quién la registró, y el envase vuelve a estar disponible.
- **Flujo principal (pérdida)**:
  1. Igual que los pasos 1 y 2 de la devolución.
  2. Elige el préstamo y "Perdido", con una observación opcional (por ejemplo, "lo devolvió roto").
  3. El sistema registra la pérdida, sin cobrarle nada al cliente, y el envase sale del inventario (RF-GRW-05, RN-27).
- **Alternativos**:
  - 2a. Historial de un cliente: el usuario busca un nombre y el sistema muestra sus préstamos devueltos, perdidos y sin devolver. La búsqueda no distingue mayúsculas ni acentos; como no hay registro de clientes, dos personas con el mismo nombre aparecen juntas.
  - 3a. Otro usuario ya registró la devolución o la pérdida después de la última actualización: el sistema lo informa y muestra el estado vigente (FA-DESACT).
  - 3b. Se registró una devolución o una pérdida por error: el usuario la deshace, y el préstamo vuelve a Prestado. Queda auditado.
- **Regla**: la devolución puede hacerla otra persona, en cualquier jornada, y la registra cualquier mozo (01 P-26).
- **Postcondición**: préstamo Devuelto o Perdido, auditado.

### CU-27 Gestionar el inventario de envases

- **Actor**: Gerente o Mozo.
- **Flujo principal**:
  1. El usuario abre "Envases". El sistema muestra el total de envases del local, cuántos están prestados y cuántos disponibles (RF-GRW-06).
  2. Registra un **alta** (envases nuevos) o una **baja** (envases rotos o perdidos en el local, sin préstamo), con cantidad y motivo.
  3. El sistema actualiza el total.
- **Alternativos**:
  - 2a. La baja dejaría menos envases que los prestados: el sistema avisa y permite seguir, porque los envases todavía no están identificados.
- **Nota**: más adelante cada envase tendrá un número único. Por ahora el inventario cuenta envases, sin distinguirlos (RF-GRW-03).
- **Postcondición**: movimiento de inventario auditado.
