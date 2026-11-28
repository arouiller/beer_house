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

---

## 1. Actores

| Actor | Descripción |
|-------|-------------|
| Gerente | Usuario con rol activo Gerente. |
| Mozo | Usuario con rol activo Mozo. |
| Barman | Usuario con rol activo Barman. |
| Cocinero | Usuario con rol activo Cocinero. |
| Usuario | Cualquier usuario interno, sin importar el rol. |
| Cliente | Persona que consume en el local. Solo interactúa con la carta QR. |
| Sistema | El propio sistema, cuando actúa sin intervención (por ejemplo, avisos). |

Los permisos de cada operación siguen la matriz aprobada en [01_requerimientos.md §4.3](01_requerimientos.md). Donde un caso de uso nombra a "Mozo / Barman", se entiende "el usuario que atiende la cuenta".

**Actualización de pantallas.** El hosting es compartido (P-14), así que no hay actualización instantánea. Las comandas de barra y cocina y los listados de mesas y de cuentas de barra se actualizan solos cada 30 segundos (RF-COM-10). En cualquier pantalla, lo que hacen otros usuarios se ve también al abrirla, al tocar "Actualizar" o después de una operación propia (RF-COM-06). En todos los casos de uso rige este flujo alternativo común:

- **FA-DESACT. Datos desactualizados**: si el usuario intenta una operación sobre algo que cambió desde su última actualización (una mesa que otro ocupó, un ítem anulado o ya preparado, una cuenta ya cobrada), el sistema la rechaza, explica qué cambió y actualiza la pantalla (RF-COM-09).

## 2. Mapa de casos de uso

| CU | Nombre | Actor principal | Requerimientos |
|----|--------|-----------------|----------------|
| CU-01 | Iniciar sesión y elegir rol | Usuario | RF-ACC-01 a 03 |
| CU-02 | Cambiar de rol activo | Usuario | RF-ACC-04 |
| CU-03 | Gestionar usuarios | Gerente | RF-ACC-06, 07 |
| CU-04 | Gestionar carta | Gerente | RF-CAR-01 a 05, 07 |
| CU-05 | Cambiar disponibilidad de un producto | Gerente, Barman, Cocinero | RF-CAR-06 |
| CU-06 | Consultar carta QR | Cliente | RF-QR-01 a 05 |
| CU-07 | Gestionar mesas y sectores | Gerente | RF-SAL-01, 04 |
| CU-08 | Abrir jornada | Gerente | RF-CAJ-01, 02 |
| CU-09 | Abrir cuenta | Mozo, Barman | RF-ATE-01, 02 |
| CU-10 | Cargar pedido | Mozo, Barman | RF-ATE-03 a 05, RF-COM-01 |
| CU-11 | Preparar comanda | Barman, Cocinero | RF-COM-02, 03, 04 |
| CU-12 | Entregar ítems | Mozo, Barman | RF-COM-04, 05, 11 |
| CU-13 | Anular ítem | Mozo, Barman, Gerente | RF-ATE-07, RF-COM-07 |
| CU-14 | Mover cuenta de mesa | Mozo | RF-ATE-08 |
| CU-15 | Consultar y dividir cuenta | Mozo, Barman | RF-ATE-06, 09, 10 |
| CU-16 | Cobrar cuenta | Gerente, Mozo, Barman | RF-COB-01 a 06, 09 a 11 |
| CU-17 | Anular o reabrir cuenta | Gerente | RF-COB-07, 08 |
| CU-18 | Cerrar jornada con arqueo | Gerente | RF-CAJ-03 a 07 |
| CU-19 | Consultar reportes | Gerente | RF-REP-01 a 06, RF-CAJ-08 |
| CU-20 | Registrar movimiento de caja | Gerente | RF-CAJ-07 |
| CU-21 | Configurar parámetros del sistema | Gerente | RF-ACC-08, RF-ACC-11, RF-COM-10 |

---

## 3. Especificación

### CU-01 Iniciar sesión y elegir rol

- **Actor**: Usuario.
- **Precondición**: el usuario existe y está activo.
- **Flujo principal**:
  1. El usuario ingresa usuario y contraseña.
  2. El sistema valida las credenciales.
  3. Si el usuario tiene más de un rol, el sistema muestra sus roles y el usuario elige uno.
  4. El sistema inicia la sesión con ese rol activo y muestra la pantalla de inicio del rol: el listado de mesas (Mozo), las comandas de barra y las cuentas de barra (Barman), las comandas de cocina (Cocinero) o el panel de la jornada (Gerente).
- **Alternativos**:
  - 1a. El nombre de usuario se compara sin distinguir mayúsculas: "Martin" y "martin" entran como el mismo usuario (D-7).
  - 2a. Credenciales incorrectas o usuario inactivo: el sistema informa el error sin indicar cuál de los dos datos falló.
  - 3a. El usuario tiene un solo rol: se asigna sin preguntar.
  - 2b. La contraseña es temporal (RF-ACC-09): antes de continuar, el sistema pide una contraseña nueva, de al menos 8 caracteres (RNF-09) y distinta de la temporal, y luego sigue en el paso 3.
- **Regla operativa**: en las tablets fijas de barra y cocina, cada persona inicia sesión con su propio usuario al tomar el puesto, y la anterior cierra la suya (RN-19).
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
  1. El gerente ve el listado de usuarios con sus roles y estado.
  2. Crea un usuario (nombre, usuario, contraseña temporal, uno o más roles) o modifica uno existente. El usuario nuevo debe cambiar la contraseña en su primer ingreso (CU-01 2b).
  3. El sistema guarda los cambios.
- **Alternativos**:
  - 2a. Desactivar un usuario: deja de poder iniciar sesión; su historial se conserva. Si tenía sesión abierta, se cierra.
  - 2c. Reactivar un usuario desactivado: vuelve a poder iniciar sesión con su contraseña anterior. Si no la recuerda, el gerente se la restablece (2b) (D-6).
  - 3d. Al guardar, el nombre de usuario se pasa a minúsculas; si tiene espacios, el sistema lo rechaza (D-7).
  - 3e. Después de crear un usuario o restablecer su contraseña, el sistema muestra **una sola vez** el usuario y la contraseña temporal, para que el gerente se la dé en persona o por mensaje directo. Después no se puede volver a ver, porque se guarda cifrada.
  - 2b. Restablecer la contraseña: el gerente define una nueva contraseña temporal.
  - 3a. El nombre de usuario ya existe, sin distinguir mayúsculas: el sistema lo rechaza.
  - 3b. Usuario sin ningún rol: el sistema lo rechaza.
  - 3c. Contraseña temporal de menos de 8 caracteres: el sistema la rechaza (RNF-09). Esta validación rige siempre para las contraseñas que asigna el gerente.
- **Regla**: el sistema no permite desactivar ni quitarle el rol Gerente al último gerente activo.
- **Precondición inicial**: el primer gerente no se crea con este caso de uso. Lo genera el script de carga inicial junto con los demás datos iniciales (RF-ACC-10, 04 §5). En su primer ingreso debe cambiar la contraseña temporal (CU-01 2b). En producción, esa contraseña temporal la define el dueño y puede ser más corta que el mínimo, por excepción. Por eso el primer ingreso se hace apenas se publica producción (RN-20).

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
- **Postcondición**: cambio de precio auditado.

### CU-05 Cambiar disponibilidad de un producto

- **Actor**: Gerente, Barman o Cocinero.
- **Flujo principal**:
  1. El usuario busca el producto o la presentación.
  2. Lo marca como "No disponible" o "Disponible".
  3. El sistema guarda el cambio. Desde ese momento el producto no se puede pedir, aunque la pantalla de otro usuario todavía lo muestre disponible (FA-DESACT, CU-10 5a).
- **Alternativos**:
  - 2a. Un Barman o Cocinero solo puede cambiar productos de su sector de preparación (matriz aprobada, P-01).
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

- **Actor**: Mozo (mesa) o Barman (barra).
- **Precondición**: jornada abierta.
- **Flujo principal (mesa)**:
  1. El mozo elige una mesa libre en el listado de mesas.
  2. Confirma "Abrir cuenta".
  3. El sistema crea la cuenta asociada a la mesa y la marca como ocupada.
  4. Continúa en CU-10.
- **Flujo principal (barra)**:
  1. El barman elige "Nueva cuenta de barra".
  2. Ingresa un nombre amistoso para el cliente (por ejemplo, "Lucas" o "Gorra roja").
  3. El sistema crea la cuenta de barra.
  4. Continúa en CU-10.
- **Alternativos**:
  - 1a. La mesa ya fue ocupada por otro usuario después de la última actualización: el sistema no crea una cuenta nueva, avisa y ofrece abrir la cuenta existente (RN-02, FA-DESACT).
  - 2a. Nombre repetido entre las cuentas de barra abiertas: el sistema avisa y pide otro.
  - 3a. Cambiar el nombre (barra), en cualquier momento posterior: con la cuenta abierta, el barman elige "Cambiar nombre" e ingresa uno nuevo, con la misma validación de 2a. El historial conserva la cuenta como una sola.

### CU-10 Cargar pedido

- **Actor**: Mozo o Barman.
- **Precondición**: cuenta abierta.
- **Flujo principal**:
  1. El usuario abre la cuenta y elige "Agregar pedido".
  2. Navega la carta por categorías o busca un producto.
  3. Elige producto y presentación (si hay más de una), cantidad y, opcionalmente, una observación.
  4. Repite el paso 3 hasta completar el pedido. El sistema muestra el resumen y el subtotal.
  5. El usuario confirma el pedido.
  6. El sistema congela precio y volumen de cada ítem, envía cada ítem a la pantalla de su sector de preparación en estado Pendiente y actualiza el total de la cuenta.
- **Alternativos**:
  - 3a. Producto no disponible: no puede elegirse (RN-11).
  - 4a. El usuario quita o modifica ítems del borrador antes de confirmar: no se envía nada a los sectores.
  - 5a. Un producto pasó a no disponible mientras se armaba el borrador: el sistema lo informa, lo quita del borrador y pide confirmar de nuevo.
  - 5b. Se perdió la conexión: el sistema avisa que el pedido no se envió y conserva el borrador para reintentar (RNF-02).
- **Postcondición**: ítems confirmados y visibles en la barra o la cocina.

### CU-11 Preparar comanda

- **Actor**: Barman (sector barra) o Cocinero (sector cocina).
- **Flujo principal**:
  1. La pantalla del sector se actualiza sola cada 30 segundos, y el usuario puede tocar "Actualizar" para no esperar (RF-COM-10). El sistema muestra los ítems pendientes, agrupados por pedido y ordenados del más antiguo al más nuevo, y resalta los nuevos desde la actualización anterior (RF-COM-08).
  2. Marca un ítem, o el pedido completo, como En preparación.
  3. Al terminar, lo marca como Listo.
  4. El sistema registra el estado. La mesa o cuenta aparece con "ítems listos" cuando el mozo o barman actualice su pantalla.
- **Alternativos**:
  - 1a. Hay anulaciones desde la actualización anterior: los ítems anulados desaparecen y se muestra el aviso de anulación hasta que el usuario lo descarte.
  - 2a. El ítem fue anulado después de la última actualización: el sistema rechaza el cambio de estado y lo informa (FA-DESACT).
  - 2b. El ítem pertenece a una cuenta que ya se cobró: se prepara igual y la comanda lo muestra con la marca "cobrada" (RN-10, DV-01).
  - 3a. El usuario marcó Listo por error: puede volverlo a En preparación mientras no se haya entregado.

### CU-12 Entregar ítems

- **Actor**: Mozo o Barman.
- **Flujo principal**:
  1. El usuario ve qué cuentas tienen ítems listos. Los listados de mesas y de cuentas de barra se actualizan solos cada 30 segundos (RF-COM-10).
  2. Los retira y los entrega en la mesa o la barra.
  3. Marca los ítems como Entregados (de a uno o todos los listos de la cuenta).
- **Alternativos**:
  - 1a. El ítem pertenece a una cuenta ya cobrada: no aparece en la mesa, que puede estar libre o con otra cuenta, sino en la franja **"Para entregar"**, arriba del listado ("Mesa 4 (cobrada): 1 hamburguesa") (RF-COM-11).
  - 3a. Desde esa franja, el usuario lo marca como Entregado (RN-10, DV-01). El ítem sale de la franja, y la franja desaparece cuando no queda ninguno.
- **Postcondición**: el indicador de la cuenta se apaga cuando no quedan ítems listos sin entregar.
- **Nota operativa**: un ítem listo puede tardar hasta 30 segundos en aparecer en el listado. Ante un pedido urgente, el barman o el cocinero puede avisar de palabra.

### CU-13 Anular ítem

- **Actor**: Mozo o Barman (ítem Pendiente o En preparación); Gerente (cualquier estado).
- **Precondición**: cuenta abierta.
- **Flujo principal**:
  1. El usuario elige un ítem de la cuenta y "Anular".
  2. Elige o escribe el motivo (por ejemplo: error de carga, el cliente cambió de idea, producto agotado).
  3. Confirma.
  4. El sistema marca el ítem como Anulado, recalcula el total y, si correspondía, lo quita de la pantalla del sector con aviso.
- **Alternativos**:
  - 1a. El ítem está Listo o Entregado y el rol activo no es Gerente: el sistema no permite anular e indica que debe hacerlo el gerente (RN-08).
  - 1b. Si el ítem tiene cantidad mayor que 1, el usuario puede anular solo una parte de la cantidad.
- **Postcondición**: anulación auditada.

### CU-14 Mover cuenta de mesa

- **Actor**: Mozo.
- **Flujo principal**:
  1. El mozo abre la cuenta y elige "Mover a otra mesa".
  2. Elige una mesa libre.
  3. El sistema asocia la cuenta a la nueva mesa y libera la anterior. Las comandas pendientes muestran la mesa nueva.
- **Alternativos**:
  - 2a. La mesa de destino tiene una cuenta abierta: no se permite. La unión de cuentas está fuera de alcance.

### CU-15 Consultar y dividir cuenta

- **Actor**: Mozo o Barman.
- **Flujo principal**:
  1. El usuario abre la cuenta y ve sus ítems con estado y precio, y el total.
  2. Elige "Dividir".
  3. Elige la modalidad:
     - a. Partes iguales: ingresa la cantidad de personas; el sistema muestra cuánto paga cada una. Los centavos que sobran se suman, de a uno, a las primeras personas, de modo que la suma da el total: $ 10.000 entre 3 = $ 3.333,34 + $ 3.333,33 + $ 3.333,33. Si el total no tiene centavos, se reparte en pesos enteros con el mismo criterio (RF-ATE-09).
     - b. Por ítems: asigna cada ítem a una persona; el sistema muestra el subtotal de cada persona.
  4. El usuario muestra el resultado al cliente.
  5. Opcionalmente marca la cuenta como "Pidió la cuenta".
- **Regla**: la división no modifica la cuenta ni se guarda como pagos separados (RN-07).

### CU-16 Cobrar cuenta

- **Actor**: Gerente, Mozo o Barman. El Cocinero no cobra (RN-17).
- **Precondición**: jornada abierta; cuenta abierta con al menos un ítem no anulado.
- **Flujo principal**:
  1. El usuario abre la cuenta y elige "Cobrar".
  2. El sistema muestra el detalle, el total bruto, los descuentos (si hay) y el total a cobrar.
  3. El usuario elige el medio de pago e ingresa el importe (por defecto, el total a cobrar).
  4. Si el pago es en efectivo, puede ingresar el monto recibido y el sistema muestra el vuelto.
  5. Confirma.
  6. El sistema registra el cobro, pasa la cuenta a Cobrada y libera la mesa.
- **Alternativos**:
  - 2a. Hay ítems sin entregar: el sistema lo advierte y pide confirmación (RN-09); el usuario puede volver y anularlos (CU-13). Si cobra igual, esos ítems siguen en la comanda con la marca "cobrada" hasta que se entregan (RN-10, DV-01).
  - 2b. Descuento de cortesía (RF-COB-10): el usuario elige "Aplicar descuento", indica si es sobre la cuenta (porcentaje o importe) o sobre un ítem (porcentaje, importe o 100 %), y escribe el motivo. Puede hacerlo quien cobra, con cualquier porcentaje (P-13, RN-17). El sistema recalcula el total a cobrar. Reglas (RN-16, RF-COB-10):
    - como máximo un descuento por ítem y uno sobre la cuenta, que pueden convivir;
    - el porcentaje sobre la cuenta se calcula sobre el total después de los descuentos por ítem. Ejemplo: cuenta de $ 20.000 con una ronda de $ 5.000 invitada al 100 % y 10 % sobre la cuenta: el 10 % es $ 1.500 y el total a cobrar es $ 13.500;
    - los descuentos porcentuales se redondean al centavo más cercano;
    - si un descuento supera su base, el sistema lo rechaza. El descuento puede quitarse mientras no se confirme el cobro.
  - 3a. Pago con varios medios: el usuario agrega más de un medio con su importe; el sistema muestra cuánto falta; solo se puede confirmar cuando la suma es igual al total a cobrar (RF-COB-03).
  - 3b. No se aplica ningún recargo por el medio elegido (RF-COB-11).
  - 5a. Otro usuario ya cobró la cuenta: el sistema rechaza el segundo cobro (RNF-08, FA-DESACT).
  - 5b. Se agregaron ítems a la cuenta después de que el usuario abrió la pantalla de cobro: el sistema rechaza el cobro, muestra el total nuevo y pide confirmar otra vez.
  - 1a. Cuenta sin ítems: no se cobra; se anula (CU-17).
- **Postcondición**: cobro y descuentos registrados en la jornada abierta y auditados.

### CU-17 Anular o reabrir cuenta

- **Actor**: Gerente.
- **Flujo principal (anular)**:
  1. El gerente abre una cuenta abierta y elige "Anular cuenta".
  2. Indica el motivo y confirma.
  3. El sistema anula la cuenta y sus ítems pendientes, quita esos ítems de las pantallas y libera la mesa.
- **Flujo principal (reabrir)**:
  1. El gerente busca una cuenta cobrada de la jornada en curso y elige "Reabrir".
  2. Indica el motivo y confirma.
  3. El sistema anula los pagos y descuentos de ese cobro (con fecha, hora, usuario y el motivo de la reapertura), que dejan de sumar a la caja y a los reportes, y vuelve la cuenta a Abierta (RN-18). Al cobrarla otra vez (CU-16) se cargan pagos y descuentos nuevos. Si la mesa tiene otra cuenta abierta, la cuenta reabierta queda sin mesa hasta que se cobre.
- **Postcondición**: operación auditada.

### CU-18 Cerrar jornada con arqueo

- **Actor**: Gerente.
- **Precondición**: jornada abierta.
- **Flujo principal**:
  1. El gerente elige "Cerrar jornada".
  2. El sistema verifica que no haya cuentas abiertas.
  3. El sistema muestra, por medio de pago, el esperado. Para efectivo: inicial + cobros en efectivo − retiros y gastos registrados (CU-20).
  4. El gerente ingresa lo contado en efectivo y lo verificado de cada medio electrónico.
  5. El sistema muestra las diferencias; el gerente puede agregar una observación.
  6. El gerente confirma.
  7. El sistema cierra la jornada; desde ese momento no admite cambios.
- **Alternativos**:
  - 2a. Hay cuentas abiertas: el sistema las lista y no permite continuar hasta cobrarlas o anularlas (RN-04).
- **Postcondición**: jornada cerrada con arqueo registrado; queda disponible en reportes.

### CU-19 Consultar reportes

- **Actor**: Gerente.
- **Flujo principal**:
  1. El gerente elige un reporte: Ventas, Productos más vendidos, Litros por variedad. En la segunda entrega se suman Franja horaria, con dos vistas (importes por hora de cobro y cantidad de ítems por hora de pedido, RF-REP-04), y Anulaciones y descuentos.
  2. Elige la jornada o el rango de jornadas.
  3. El sistema muestra el reporte con totales y, donde aplique, un gráfico.
  4. Opcionalmente, lo exporta (segunda entrega, RF-REP-06).
- **Regla**: solo cuentas cobradas; sin ítems anulados; ventas netas de descuentos (§5.9 de requerimientos).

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
  - 3b. Intervalo mayor a 30 segundos: el sistema avisa que los cambios van a tardar más en verse en barra, cocina, mesas y cuentas de barra, y pide confirmación.
- **Postcondición**: cambio auditado, con el valor anterior y el nuevo (RNF-10).
