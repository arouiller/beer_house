# Juan Griego Beer House — Documento de requerimientos

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-27 | Claude (analista funcional)  | Versión inicial, elaborada a partir de la primera ronda de consultas con el dueño (Q-01 a Q-30). |
| 1.1.0   | 2026-11-27 | Claude (analista funcional)  | Resuelve P-02 (todos los roles pueden cobrar), P-03 (cobro con varios medios), P-04 (movimientos de caja pasan a obligatorios), P-06 (se agregan descuentos de cortesía: RF-COB-10, RN-16), P-09 (sin recargos) y P-11 (hosting contratado). Actualiza matriz de permisos, RN-14, RNF-01, RNF-10 y RF-REP-05. Agrega P-13 y P-14. |
| 1.2.0   | 2026-11-27 | Claude (analista funcional)  | Resuelve P-05 (nombres amistosos en barra), P-07 (QR con precios), P-08 (medidas editables por el gerente), P-10 (sin reporte por mozo), P-12 (conservación indefinida), P-13 (todos aplican descuentos, sin tope de porcentaje) y P-14 (hosting compartido). Por P-14, las pantallas se actualizan a pedido del usuario y no solas: se modifican RF-COM-04, RF-COM-06, RF-COM-08, RF-QR-02, RNF-01, RNF-05 y RNF-08, y se agregan RF-COM-09 y RNF-17. Agrega P-15. |
| 1.2.1   | 2026-11-27 | Claude (analista funcional)  | Resuelve P-01: el dueño aprueba la matriz de permisos de §4.3 sin cambios. P-15 queda abierto: se reconsiderará más adelante. |
| 1.3.0   | 2026-11-27 | Claude (analista funcional)  | Aplica QA-09 y QA-12 (consultas de arquitectura, ronda 1): reapertura con anulación de pagos y descuentos (RF-COB-08, nueva RN-18); primer gerente por carga inicial y cambio obligatorio de contraseña temporal (RF-ACC-06, RF-ACC-07, nuevos RF-ACC-09 y RF-ACC-10). |
| 1.4.0   | 2026-11-27 | Claude (analista funcional)  | Aplica QA-05: resuelve P-15, con actualización automática cada 30 segundos en comandas de barra y cocina y en el listado de mesas (RF-COM-04, RF-COM-06, nuevo RF-COM-10, RNF-05, §3.2, introducción de §5.6). Aplica QA-02: RNF-12 pasa a 7 días de retención. Aplica QA-03: RNF-07, con hasta 6 dispositivos internos en paralelo. |
| 1.5.0   | 2026-11-27 | Claude (analista funcional)  | Aplica QA-06 (redondeo de la división, RF-ATE-09), QA-07 y QA-08 (combinación y redondeo de descuentos, precios con centavos: RF-CAR-03, RF-COB-10, RN-16, RNF-13), QA-10 (inactividad de 6 horas, RF-ACC-08), QA-11 (sesión por persona en dispositivos compartidos, S-04, nueva RN-19), QA-13 (contraseña de al menos 8 caracteres, RNF-09), QA-14 (franja horaria por cobro y por pedido, RF-REP-04) y QA-15 (auditoría de toda modificación, RNF-10; los deseables pasan a la primera entrega salvo RF-REP-04 a 06, que van a la segunda). QA-02: RNF-12 suma la copia mensual que descarga el gerente. QA-03: RNF-07 suma el máximo de 53 clientes simultáneos. Las cuentas de barra también se actualizan solas (RF-COM-10, RNF-05). |
| 1.5.1   | 2026-11-28 | Claude (analista funcional)  | Aplica QA-27 (consultas de arquitectura, ronda 2): la fila P-15 de §9.1 menciona el listado de cuentas de barra, y RF-COM-09 vuelve a quedar antes que RF-COM-10 en §5.6. Sin cambios de significado. |
| 1.6.0   | 2026-11-28 | Claude (analista funcional)  | Aplica QA-26 en parte: el intervalo de actualización automática lo cambia el Gerente (RF-COM-10, nueva fila en la matriz de §4.3, nuevo RF-ACC-11). Los valores admitidos quedan en el nuevo P-16. Aplica QA-28: las tablets fijas quedan con la pantalla encendida durante el servicio (S-04, RNF-05). |
| 1.7.0   | 2026-11-28 | Claude (analista funcional)  | Aplica QA-23: la carga inicial genera todos los datos iniciales, incluido el primer gerente con una contraseña temporal escrita en el script, y también el sitio de testing (RF-ACC-10). Resuelve P-16 (QA-26): el intervalo admite apagado o de 15 a 120 segundos, con aviso por encima de 30 (RF-COM-10). |
| 1.7.1   | 2026-11-28 | Claude (analista funcional)  | §1: numeración y distribución confirmadas de las mesas (1 a 6 interior, 7 a 12 exterior) y banquetas de la barra (P-05). |
| 1.7.2   | 2026-11-28 | Claude (analista funcional)  | RF-ACC-10: la contraseña temporal la genera el técnico y el script la guarda solo cifrada, en línea con 05 DA-18 (1.3.0). Sin cambios de significado. |
| 1.8.0   | 2026-11-28 | Claude (analista funcional)  | Aplica QA-31, opción (c): la contraseña temporal del primer gerente de producción la define el dueño y queda como única excepción al mínimo de 8 caracteres. El dueño asume el riesgo, que se mitiga con el primer ingreso inmediato (RNF-09, RF-ACC-10, nueva RN-20). |
| 1.8.1   | 2026-11-28 | Claude (analista funcional)  | RF-QR-03: aclara que el QR se genera con la dirección vigente del sitio, sin ingreso manual, y que se reimprime si cambia la dirección (QA-24). |
| 1.9.0   | 2026-11-28 | Claude (analista funcional)  | Aplica D-1 (punto del diseñador, decidido por el dueño): el Cocinero deja de poder cobrar y de aplicar descuentos (§4.1, matriz de §4.3, RN-17, RF-COB-10). D-2: el listado de mesas del gerente en notebook queda como en celular para la primera versión; no cambia ningún requerimiento. |
| 1.10.0  | 2026-11-28 | Claude (analista funcional)  | Aplica los puntos del diseñador en la entrega de prototipos 2: D-3, decisión del dueño (lo no disponible no se reinicia solo, RF-CAR-06); D-5 (las presentaciones se desactivan, RN-15); D-6 (reactivar usuarios) y D-7 (nombre de usuario en minúsculas, sin distinguir mayúsculas al entrar), ambos en RF-ACC-06. RF-COB-10 suma los motivos rápidos de descuento aprobados por el dueño. |
| 1.11.0  | 2026-11-28 | Claude (analista funcional)  | Aplica D-4, decisión del dueño: los productos van en orden alfabético dentro de cada categoría, como alternativa inicial (RF-CAR-01). Agrega P-17, que se revisa después de la prueba inicial. |
| 1.12.0  | 2026-11-28 | Claude (analista funcional)  | Aplica DV-01, decisión del dueño (respuesta del desarrollador al pedido de versión funcional): los ítems sin entregar de una cuenta cobrada siguen su preparación y entrega (RN-10, RF-COB-05). Agrega P-18, sobre cómo se ve un ítem listo de una cuenta ya cobrada. |
| 1.13.0  | 2026-11-28 | Claude (analista funcional)  | Resuelve P-18, opción C elegida por el dueño: nuevo RF-COM-11, franja "Para entregar" en los listados de mesas y de cuentas de barra. |

---

## 1. Contexto del negocio

| Aspecto | Descripción |
|---------|-------------|
| Nombre | Juan Griego |
| Rubro | Beer house: venta de cerveza tirada, otras bebidas y comida básica. |
| Ubicación | Cerrito, Entre Ríos, Argentina. |
| Días y horario | Jueves, viernes y sábados, de 19:30 a 02:00 del día siguiente. |
| Personal | Aproximadamente 4 personas. Cada persona puede tener varios roles. |
| Salón | 12 mesas: de la 1 a la 6 en el interior y de la 7 a la 12 en el exterior. Una barra con unas 5 banquetas. |
| Carta | Cerveza tirada (variedades y medidas en etapa de prueba, cambiarán con el tiempo), otras bebidas, y comida básica: hamburguesas, papas fritas, empanadas, pizzas. |
| Promociones | No hay. |
| Condición fiscal | Monotributo. El sistema **no** emite facturas ni comprobantes fiscales. |
| Situación actual | La operación se registra en un cuaderno. No hay datos para migrar. |
| Equipamiento | Celulares, tablets y notebooks. **No hay impresoras** de tickets ni de comandas. |
| Plazo | Lo antes posible. |

## 2. Objetivo del sistema

Reemplazar el cuaderno por un sistema de gestión web que permita:

1. Tomar pedidos en mesa y en barra desde un celular o tablet.
2. Hacer llegar cada pedido, sin papel, a quien lo prepara (barra o cocina) e indicar cuándo está listo.
3. Llevar la cuenta de cada mesa o cliente de barra y cobrarla al final.
4. Controlar la caja de cada noche, con apertura, cierre y arqueo.
5. Ofrecer a los clientes la carta mediante un código QR.
6. Dar al gerente reportes de ventas, productos más vendidos y litros vendidos por variedad.

## 3. Alcance

### 3.1 Incluido (primera versión)

Todo lo incluido forma parte de la primera versión (Q-03).

| Módulo | Descripción breve |
|--------|-------------------|
| Acceso y usuarios (`ACC`) | Inicio de sesión, selección de rol, gestión de usuarios y roles. |
| Carta (`CAR`) | Gestión de categorías, productos, presentaciones y precios. |
| Carta pública por QR (`QR`) | Página de solo lectura para los clientes. |
| Salón (`SAL`) | Mesas, sectores y barra. |
| Atención y cuentas (`ATE`) | Apertura de cuentas, carga de pedidos, consulta y división informativa. |
| Comandas (`COM`) | Envío de ítems a barra o cocina, estados de preparación y aviso de "listo". |
| Cobro (`COB`) | Cierre de la cuenta con registro del medio de pago. |
| Caja y jornada (`CAJ`) | Apertura y cierre de la jornada, arqueo. |
| Reportes (`REP`) | Ventas, productos más vendidos, litros por variedad. |

### 3.2 Fuera de alcance

| Tema | Fuente |
|------|--------|
| Stock de barriles, insumos y productos | Q-02, Q-23 |
| Compras y proveedores | Q-02, Q-24 |
| Reservas | Q-02, Q-21 |
| Take away y delivery | Q-02, Q-20 |
| Registro de clientes y fidelización | Q-02, Q-22 |
| Control de personal, horarios y asistencia | Q-02, Q-26 |
| Facturación electrónica y comprobantes fiscales | Q-18 |
| Impresión de tickets o comandas | Q-14 |
| Promociones, happy hour, combos | Q-10 |
| Pagos parciales (cobrar una parte de la cuenta antes del cierre) | Q-16 |
| Registro de propinas | Q-16 |
| Pedidos hechos por el propio cliente desde la carta QR | Supuesto S-05 |
| Funcionamiento sin conexión a internet | Q-27 |
| Actualización instantánea de pantallas (conexión permanente con el servidor) | P-14 (hosting compartido). Se reemplaza por una actualización automática cada 30 segundos en algunas pantallas (P-15, RF-COM-10). |
| Reporte de ventas por mozo o por usuario | P-10 |

## 4. Roles y usuarios

### 4.1 Roles

| Rol | Responsabilidad principal |
|-----|---------------------------|
| **Gerente** | Administra usuarios, carta, mesas y precios. Abre y cierra la caja (Q-19). Consulta reportes. |
| **Mozo** | Atiende las mesas: abre cuentas, carga pedidos, entrega lo preparado, pide la cuenta. |
| **Barman** | Prepara las bebidas (comandas de barra) y atiende a los clientes de la barra: abre sus cuentas y carga sus pedidos (Q-04). |
| **Cocinero** | Prepara la comida (comandas de cocina). |

No hay otros roles (Q-12). Pueden cobrar una cuenta el Gerente, el Mozo y el Barman; el Cocinero no (P-02, D-1); el gerente sigue siendo el responsable de la caja: la abre, registra los movimientos y la cierra con arqueo.

### 4.2 Usuarios con varios roles

- Un usuario puede tener asignados uno o más roles.
- Al iniciar sesión, el usuario **elige con qué rol va a trabajar**. El rol elegido (rol activo) determina las operaciones disponibles (Q-13).
- El usuario puede cambiar de rol activo sin cerrar sesión, siempre entre los roles que tiene asignados (supuesto S-01).
- Toda operación queda registrada con el usuario y el rol activo con el que se hizo.

### 4.3 Matriz de permisos

Matriz **aprobada** por el dueño una vez cerradas las funcionalidades (Q-11, P-01). Un Barman o un Cocinero solo puede cambiar la disponibilidad y el estado de preparación de los productos de su propio sector.

| Operación | Gerente | Mozo | Barman | Cocinero |
|-----------|:-------:|:----:|:------:|:--------:|
| Gestionar usuarios y roles | ✔ | | | |
| Gestionar carta y precios | ✔ | | | |
| Marcar un producto como no disponible | ✔ | | ✔ | ✔ |
| Gestionar mesas y sectores | ✔ | | | |
| Abrir y cerrar la jornada (caja) | ✔ | | | |
| Abrir cuenta de mesa | ✔ | ✔ | | |
| Abrir cuenta de barra y cambiarle el nombre | ✔ | | ✔ | |
| Cargar pedidos en una cuenta | ✔ | ✔ | ✔ | |
| Ver la pantalla de comandas de barra | ✔ | | ✔ | |
| Ver la pantalla de comandas de cocina | ✔ | | | ✔ |
| Cambiar el estado de un ítem en preparación | ✔ | | ✔ (barra) | ✔ (cocina) |
| Marcar un ítem como entregado | ✔ | ✔ | ✔ | |
| Anular un ítem todavía no preparado | ✔ | ✔ | ✔ | |
| Anular un ítem ya preparado o entregado | ✔ | | | |
| Mover una cuenta a otra mesa | ✔ | ✔ | | |
| Ver la cuenta y calcular la división | ✔ | ✔ | ✔ | |
| Cobrar una cuenta (P-02, D-1) | ✔ | ✔ | ✔ | |
| Aplicar un descuento de cortesía, de cualquier porcentaje (P-13, D-1) | ✔ | ✔ | ✔ | |
| Anular una cuenta completa | ✔ | | | |
| Registrar movimientos de caja (retiros y gastos) | ✔ | | | |
| Configurar parámetros del sistema (tiempo de inactividad, intervalo de actualización automática) | ✔ | | | |
| Consultar reportes | ✔ | | | |

## 5. Requerimientos funcionales

Prioridad: **M** = obligatorio en la primera entrega · **E2** = segunda entrega, que no requiere cambios en la base de datos (QA-15).

Los requerimientos que en versiones anteriores eran deseables (**D**) entran todos en la primera entrega, salvo RF-REP-04 a RF-REP-06 (QA-15).

### 5.1 Acceso y usuarios (`ACC`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-ACC-01 | El sistema debe permitir iniciar sesión con usuario y contraseña. | M |
| RF-ACC-02 | Tras iniciar sesión, si el usuario tiene más de un rol, el sistema debe pedirle que elija el rol activo. Si tiene un solo rol, lo asigna automáticamente. | M |
| RF-ACC-03 | El sistema debe mostrar siempre, en pantalla, el usuario y el rol activo. | M |
| RF-ACC-04 | El usuario debe poder cambiar de rol activo, entre sus roles asignados, sin cerrar sesión. | M |
| RF-ACC-05 | El sistema debe mostrar y habilitar solo las operaciones permitidas al rol activo, y rechazar cualquier operación no permitida aunque se intente por otra vía. | M |
| RF-ACC-06 | El gerente debe poder crear, modificar y desactivar usuarios, y asignarles uno o más roles. Al crearlo, le asigna una contraseña temporal (RF-ACC-09). Un usuario desactivado no puede iniciar sesión, pero su historial se conserva, y el gerente puede **reactivarlo**: vuelve a entrar con su contraseña anterior (D-6). El **nombre de usuario** se guarda en minúsculas y sin espacios, y al ingresar no importa si se escribe con mayúsculas; por eso no pueden existir dos usuarios que solo difieran en mayúsculas (D-7). | M |
| RF-ACC-07 | El gerente debe poder restablecer la contraseña de un usuario, asignándole una contraseña temporal. El usuario debe poder cambiar la propia. | M |
| RF-ACC-08 | El sistema debe cerrar la sesión tras un período de inactividad. El valor inicial es **6 horas**, igual para todos los dispositivos, incluidos los fijos de barra y cocina, y el gerente puede cambiarlo. La actualización automática de pantallas (RF-COM-10) no cuenta como actividad (QA-10). | M |
| RF-ACC-09 | Toda contraseña **temporal** (la inicial de un usuario nuevo o la restablecida por el gerente) obliga al usuario a elegir una nueva en su primer ingreso, antes de poder operar (QA-12). | M |
| RF-ACC-10 | Un **script de carga inicial**, preparado por el responsable técnico, debe generar todos los datos iniciales de una base vacía (QA-12, QA-23): el **primer usuario Gerente**, con contraseña temporal (RF-ACC-09); los roles; los medios de pago; los sectores del salón; las mesas, y los valores iniciales de configuración. El detalle está en 04 §5. En producción, la contraseña temporal del primer gerente la **define el dueño** y es una excepción al mínimo de RNF-09 (RN-20, QA-31). El técnico la conoce hasta que el gerente la cambia, y el script la guarda solo cifrada (05 DA-18). En el sitio de **testing**, el mismo script genera los datos con valores que define el técnico. La carta y los demás usuarios los carga el gerente desde el sistema (RF-CAR, RF-ACC-06). | M |
| RF-ACC-11 | El Gerente debe contar con una pantalla de **configuración del sistema** donde cambiar el tiempo de inactividad (RF-ACC-08) y el intervalo de actualización automática (RF-COM-10). Cada cambio queda auditado (RNF-10) (QA-26). | M |

### 5.2 Carta (`CAR`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-CAR-01 | El gerente debe poder crear, modificar, ordenar y desactivar **categorías** de la carta (por ejemplo: Cervezas tiradas, Otras bebidas, Hamburguesas, Pizzas, Empanadas, Papas). Dentro de cada categoría, los productos se muestran en **orden alfabético**, en la toma de pedidos y en la carta QR, sin ordenamiento manual. En la pantalla de carta del gerente, los inactivos van al final. Es la alternativa inicial: se revisa después de la prueba inicial (D-4, P-17). | M |
| RF-CAR-02 | El gerente debe poder crear, modificar y desactivar **productos**, con nombre, descripción opcional, categoría, sector de preparación (barra o cocina) y foto opcional. | M |
| RF-CAR-03 | Cada producto debe tener una o más **presentaciones**, cada una con nombre y precio (por ejemplo: Pinta, Media pinta; Empanada unidad, Docena). Un producto con una sola presentación se muestra sin elegir presentación. El precio admite centavos, pero la pantalla de carga sugiere pesos enteros (QA-08). | M |
| RF-CAR-04 | Un producto puede marcarse como **cerveza tirada**. En ese caso cada presentación debe indicar su volumen en mililitros, que se usa para el reporte de litros por variedad. | M |
| RF-CAR-05 | Las variedades de cerveza, sus medidas y sus volúmenes deben poder ser modificados por el **Gerente** en cualquier momento, sin intervención técnica, ya que están en etapa de prueba (Q-06, Q-07, P-08). | M |
| RF-CAR-06 | Los roles habilitados (ver matriz) deben poder marcar un producto o una presentación como **no disponible** temporalmente (por ejemplo, se terminó un barril). Un producto no disponible no puede pedirse y se muestra como tal en la carta QR. **Sigue no disponible hasta que alguien lo vuelve a habilitar**: no se reinicia solo al abrir una jornada (D-3, decisión del dueño). | M |
| RF-CAR-07 | Un cambio de precio aplica solo a los ítems que se pidan desde ese momento; los ítems ya cargados conservan el precio con que se pidieron (RN-06). | M |

### 5.3 Carta pública por QR (`QR`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-QR-01 | El sistema debe ofrecer una página pública, sin inicio de sesión, que muestre la carta: categorías, productos activos, descripciones, presentaciones y precios. | M |
| RF-QR-02 | La carta pública debe mostrar, cada vez que se abre o se recarga, la carta vigente del sistema con precios (P-07) y disponibilidad. | M |
| RF-QR-03 | El sistema debe permitir al gerente descargar el código QR que apunta a la carta pública, para imprimirlo y colocarlo en las mesas y la barra. El sistema lo genera con la **dirección vigente del sitio**, sin que el gerente la ingrese (QA-24). Si cambia la dirección (por ejemplo, de la temporal al dominio propio), el QR debe descargarse e imprimirse de nuevo. | M |
| RF-QR-04 | La carta pública es de solo lectura: el cliente no puede hacer pedidos desde ella (S-05). | M |
| RF-QR-05 | La carta pública debe mostrar el logo y la identidad visual del local, a proveer más adelante (Q-29). | M |

### 5.4 Salón (`SAL`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-SAL-01 | El gerente debe poder definir **sectores** (inicialmente: Interior y Exterior) y **mesas** con número o nombre y sector. | M |
| RF-SAL-02 | El sistema debe mostrar un **mapa o listado de mesas** agrupado por sector, con el estado de cada una (libre / ocupada) y, si está ocupada, el total consumido y si tiene ítems listos para entregar. | M |
| RF-SAL-03 | El sistema debe mostrar un listado de las **cuentas de barra** abiertas, con el mismo nivel de información. | M |
| RF-SAL-04 | El gerente debe poder desactivar una mesa (por ejemplo, el exterior en una noche de lluvia) sin perder su historial. | M |

### 5.5 Atención y cuentas (`ATE`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-ATE-01 | El sistema debe permitir abrir una **cuenta de mesa** sobre una mesa libre. Una mesa tiene como máximo una cuenta abierta (RN-02). | M |
| RF-ATE-02 | El sistema debe permitir abrir una **cuenta de barra**, individual por cliente, identificada con un **nombre amistoso** que elige el barman (por ejemplo, "Lucas", "Gorra roja", "Banqueta 3"). El barman puede cambiar el nombre mientras la cuenta esté abierta. La barra tiene unas 5 banquetas (P-05), pero el sistema no limita la cantidad de cuentas de barra abiertas. | M |
| RF-ATE-03 | En una cuenta abierta, el usuario debe poder **cargar un pedido**: elegir productos y presentaciones de la carta disponible, indicar cantidad y, opcionalmente, una observación por ítem (por ejemplo, "sin cebolla"). | M |
| RF-ATE-04 | El pedido se arma como borrador y se **confirma** de una vez. Al confirmar, cada ítem se envía al sector que lo prepara (ver `COM`). Antes de confirmar se puede modificar libremente. | M |
| RF-ATE-05 | El sistema debe registrar en cada ítem quién lo cargó, con qué rol y a qué hora. | M |
| RF-ATE-06 | El usuario debe poder **consultar la cuenta**: ítems, cantidades, precios, estado de cada ítem y total. | M |
| RF-ATE-07 | El usuario debe poder **anular un ítem** indicando un motivo. Si el ítem ya fue preparado o entregado, la anulación requiere el rol Gerente (RN-08). El ítem anulado no suma al total pero queda registrado. | M |
| RF-ATE-08 | El usuario debe poder **mover una cuenta** de una mesa a otra mesa libre. | M |
| RF-ATE-09 | El usuario debe poder **calcular la división** de la cuenta para que cada persona sepa cuánto pagar. La división es **solo informativa**: no genera pagos separados ni cambia la cuenta (Q-16). Modalidades: (a) en partes iguales entre N personas; (b) por ítems, asignando cada ítem a una persona. En partes iguales, el total se reparte en centavos y los centavos que sobran se suman, de a uno, a las primeras personas, de modo que la suma da siempre el total. Ejemplo: $ 10.000 entre 3 = $ 3.333,34 + $ 3.333,33 + $ 3.333,33. Si el total no tiene centavos, se reparte en pesos enteros con el mismo criterio (QA-06). | M |
| RF-ATE-10 | El mozo debe poder marcar una cuenta como **"pidió la cuenta"**, para que quien cobra lo vea en el listado de mesas. | M |

### 5.6 Comandas (`COM`)

Como no hay impresoras (Q-14), las comandas son **pantallas** en un dispositivo de barra y otro de cocina.

Como el hosting es **compartido** (P-14), no hay actualización instantánea. Las pantallas de **comandas de barra, comandas de cocina, listado de mesas y listado de cuentas de barra** se actualizan solas **cada 30 segundos** (P-15, RF-COM-10). Todas las pantallas, incluidas esas, se actualizan además al abrirlas, al tocar "Actualizar" y después de cada operación del propio usuario.

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-COM-01 | Al confirmar un pedido, el sistema debe enviar cada ítem a la pantalla del sector de preparación de su producto: **barra** o **cocina**. | M |
| RF-COM-02 | La pantalla de cada sector debe mostrar los ítems pendientes, agrupados por pedido, con: mesa o cuenta de barra, producto, presentación, cantidad, observación, quién lo pidió y hace cuánto tiempo se pidió. Orden: el más antiguo primero. | M |
| RF-COM-03 | El responsable del sector debe poder cambiar el estado de cada ítem, o de todo el pedido junto: **Pendiente → En preparación → Listo**. | M |
| RF-COM-04 | Cuando un ítem está **Listo**, el listado de mesas, el de cuentas de barra y el detalle de la cuenta deben mostrarlo con un indicador visible en la siguiente actualización, sea automática (listado de mesas y de cuentas de barra, RF-COM-10) o manual. | M |
| RF-COM-05 | Quien entrega debe poder marcar el ítem como **Entregado**. | M |
| RF-COM-06 | Las pantallas de comandas, el listado de mesas, el de cuentas de barra y el detalle de cuenta deben tener un botón **"Actualizar"** grande y siempre visible, y mostrar la hora de la última actualización (por ejemplo, "Actualizado hace 2 min"). | M |
| RF-COM-07 | Si se anula un ítem que está pendiente o en preparación, en la siguiente actualización debe desaparecer de la pantalla del sector y mostrarse un aviso de la anulación hasta que el responsable lo descarte. | M |
| RF-COM-08 | Al actualizar, la pantalla del sector debe resaltar los ítems nuevos desde la actualización anterior. | M |
| RF-COM-09 | Si el usuario intenta una operación sobre datos que cambiaron desde su última actualización (por ejemplo, preparar un ítem ya anulado o abrir una mesa que otro ocupó), el sistema debe rechazarla, explicar qué cambió y actualizar la pantalla (RNF-08). | M |
| RF-COM-10 | Las pantallas de **comandas de barra**, **comandas de cocina**, **listado de mesas** y **listado de cuentas de barra** deben actualizarse automáticamente cada **30 segundos**, sin acción del usuario y sin perder lo que esté haciendo. El intervalo lo cambia el **Gerente** desde la configuración del sistema (RF-ACC-11), y la función puede apagarse sin modificar las pantallas (P-15, QA-05, QA-26). Valores admitidos: **apagado, o entre 15 y 120 segundos**. Si se elige más de 30 segundos, la pantalla avisa que los cambios van a tardar más en verse y que deja de cumplirse RNF-05 (P-16). | M |
| RF-COM-11 | Los listados de mesas y de cuentas de barra deben mostrar, arriba, una franja **"Para entregar"** con los ítems **Listos** de cuentas ya **cobradas** de la jornada abierta, identificados por mesa o nombre de barra con la marca "cobrada" (por ejemplo, "Mesa 4 (cobrada): 1 hamburguesa"). Desde la franja se marcan como Entregados. Cada ítem desaparece al entregarse, y la franja solo aparece cuando hay alguno. No altera el estado de la mesa, que puede tener una cuenta nueva abierta. Se actualiza como los listados (RF-COM-10) (P-18, DV-01). | M |

### 5.7 Cobro (`COB`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-COB-01 | El sistema debe permitir **cobrar una cuenta** abierta: muestra el total y registra el medio de pago. | M |
| RF-COB-02 | Medios de pago: **Efectivo, Débito, QR, Mercado Pago, Transferencia** (Q-17). El gerente debe poder activar o desactivar medios de pago. | M |
| RF-COB-03 | Una cuenta puede cobrarse con **más de un medio de pago en el mismo acto de cobro** (por ejemplo, parte en efectivo y parte por QR, tras dividir la cuenta). La suma de los importes debe ser igual al total a cobrar. | M |
| RF-COB-04 | Si el pago es en efectivo, el sistema debe permitir ingresar el monto entregado y calcular el vuelto (informativo). | M |
| RF-COB-05 | Al cobrar, la cuenta pasa a **Cobrada**, deja de admitir cambios que alteren la cuenta y la mesa queda libre. Los ítems que quedaron sin entregar siguen su preparación y entrega (RN-10, DV-01). | M |
| RF-COB-06 | No se puede cobrar una cuenta con ítems sin entregar sin una confirmación explícita (RN-09). | M |
| RF-COB-07 | El gerente debe poder **anular una cuenta completa** abierta (por ejemplo, abierta por error), indicando un motivo. | M |
| RF-COB-08 | El gerente debe poder **reabrir una cuenta cobrada** de la jornada en curso para corregir un error de cobro, indicando un motivo. Los pagos y descuentos de ese cobro quedan anulados (RN-18). La operación queda auditada. | M |
| RF-COB-09 | El sistema debe mostrar el detalle de la cuenta en pantalla para que el cliente lo vea. No es un comprobante fiscal y no se imprime. | M |
| RF-COB-10 | El usuario que cobra (Gerente, Mozo o Barman, RN-17) debe poder aplicar un **descuento de cortesía** antes de confirmar el cobro, sin tope de porcentaje (P-13): (a) sobre la cuenta completa, como porcentaje o importe fijo; o (b) sobre un ítem, incluso al 100 % (por ejemplo, "invitamos esta ronda"). El motivo es obligatorio, con opciones rápidas: **Invitación de la casa, Demora, Error del local y Otro**; "Otro" pide escribirlo (aprobado por el dueño en prototipos 2). Una cuenta puede tener a la vez descuentos por ítem (como máximo uno por ítem) y **un único** descuento sobre la cuenta. El porcentaje sobre la cuenta se calcula sobre el total **después** de los descuentos por ítem (QA-07). El importe de un descuento porcentual se redondea al centavo más cercano (QA-08). El sistema muestra el total bruto, los descuentos y el total a cobrar (RN-16). | M |
| RF-COB-11 | El sistema **no** aplica recargos por medio de pago: el total a cobrar es el mismo cualquiera sea el medio (P-09). | M |

### 5.8 Caja y jornada (`CAJ`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-CAJ-01 | El gerente debe poder **abrir la jornada** registrando el efectivo inicial de la caja. | M |
| RF-CAJ-02 | Mientras no haya una jornada abierta, no se pueden abrir cuentas ni cargar pedidos (RN-01). | M |
| RF-CAJ-03 | El gerente debe poder ver, en cualquier momento de la jornada, el resumen de caja: total cobrado por medio de pago, cantidad de cuentas cobradas, cuentas abiertas y su total. | M |
| RF-CAJ-04 | El gerente debe poder **cerrar la jornada** con arqueo: el sistema muestra el esperado por medio de pago; el gerente ingresa lo contado o verificado de cada medio; el sistema calcula y registra las diferencias, con una observación opcional. | M |
| RF-CAJ-05 | No se puede cerrar la jornada con cuentas abiertas (RN-04). | M |
| RF-CAJ-06 | Una jornada cerrada no puede modificarse. | M |
| RF-CAJ-07 | El gerente debe poder registrar **movimientos manuales de efectivo** (retiros y gastos menores) con importe y motivo, que se descuentan del efectivo esperado en el arqueo (P-04). | M |
| RF-CAJ-08 | El gerente debe poder consultar las jornadas anteriores con su arqueo. | M |

### 5.9 Reportes (`REP`)

Todos los reportes se calculan sobre **cuentas cobradas** y **excluyen los ítems anulados**. Las ventas se informan netas de descuentos de cortesía, y también se muestra el total de descuentos. Se filtran por jornada o por rango de jornadas (RN-03).

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-REP-01 | **Ventas**: total vendido, cantidad de cuentas, ticket promedio, desglose por medio de pago y por jornada. | M |
| RF-REP-02 | **Productos más vendidos**: ranking por cantidad y por importe, filtrable por categoría. | M |
| RF-REP-03 | **Litros por variedad**: litros vendidos de cada cerveza tirada, calculados como cantidad × volumen de la presentación; también desglosados por presentación. | M |
| RF-REP-04 | **Ventas por franja horaria** dentro de la jornada, por hora, con dos vistas: (a) importes cobrados según la **hora de cobro**, coherente con RN-03; (b) cantidad de ítems según la **hora de confirmación del pedido**, para ver la carga de trabajo de barra y cocina (QA-14). | E2 |
| RF-REP-05 | **Anulaciones y descuentos**: listado de ítems y cuentas anulados y de descuentos de cortesía aplicados, con usuario, motivo, importe y hora. | E2 |
| RF-REP-06 | Exportación de los reportes a CSV o planilla. | E2 |

## 6. Requerimientos no funcionales

| ID | Categoría | Requerimiento |
|----|-----------|---------------|
| RNF-01 | Arquitectura | Aplicación web cliente-servidor, alojada en la nube en **Hostinger** (Q-01). El hosting ya está contratado (P-11) y es un **plan compartido** (P-14): la solución debe funcionar dentro de sus límites, sin procesos permanentes ni conexiones abiertas con el servidor. |
| RNF-02 | Conectividad | Funciona solo con conexión a internet (Q-27). Si se pierde la conexión, el sistema debe avisarlo claramente y no aceptar operaciones que luego no pueda registrar. |
| RNF-03 | Dispositivos | Debe usarse desde **celulares, tablets y notebooks** mediante el navegador, sin instalar aplicaciones. Diseño *mobile first*: la toma de pedidos debe ser cómoda con una mano en un celular. |
| RNF-04 | Navegadores | Versiones actuales de Chrome (Android), Safari (iOS) y Chrome o Edge en notebook. |
| RNF-05 | Actualización | No hay actualización instantánea (P-14). En comandas de barra y cocina y en los listados de mesas y de cuentas de barra, un cambio hecho por otro usuario debe verse en **30 segundos o menos** sin acción del usuario (RF-COM-10). Al tocar "Actualizar", cualquier pantalla debe mostrar el estado vigente en **menos de 2 segundos** con conexión 4G. Ninguna actualización debe hacer perder lo que el usuario estaba haciendo (por ejemplo, un pedido en borrador). En las tablets fijas, el plazo de 30 segundos se cumple solo con la pantalla encendida (S-04, QA-28). |
| RNF-06 | Rendimiento | Las operaciones habituales (abrir cuenta, confirmar pedido, cambiar estado, cobrar) deben responder en menos de 2 segundos con conexión 4G. La carta QR debe cargar en menos de 3 segundos en 4G. |
| RNF-07 | Concurrencia | Debe soportar sin degradación **hasta 6 dispositivos internos en paralelo**, el máximo confirmado por el dueño (QA-03), y 60 visitantes simultáneos de la carta QR. El máximo de clientes en el local es de unos **53**: 12 mesas × 4 personas + 5 banquetas de barra. No hay noches especiales con más gente (QA-03). |
| RNF-08 | Consistencia | Como las pantallas pueden estar desactualizadas, el servidor debe validar el estado vigente en cada operación. Dos usuarios no pueden abrir a la vez una cuenta sobre la misma mesa, ni cobrar la misma cuenta dos veces, ni cambiar el estado de un ítem anulado. |
| RNF-09 | Seguridad | Acceso por HTTPS. Contraseñas de **al menos 8 caracteres**, sin otras exigencias, para que sean fáciles de escribir en el celular (QA-13). **Única excepción:** la contraseña temporal del primer gerente de producción, generada por la carga inicial (RN-20). Contraseñas almacenadas con hash seguro. Los permisos se validan en el servidor. La carta QR no expone datos internos. |
| RNF-10 | Auditoría | Se registra usuario, rol activo, fecha y hora de **toda operación que modifica datos** (QA-15), además del inicio y cierre de sesión y el cambio de rol. Incluye, entre otras: anulaciones, cobros, descuentos de cortesía, movimientos de caja, reapertura de cuentas, apertura y cierre de jornada, cambios de usuarios, cambios en la carta (precios, productos, presentaciones, categorías), cambios de disponibilidad, cambios en mesas, sectores y medios de pago, cambios de nombre de cuentas de barra, cuentas movidas de mesa y avisos de anulación descartados. |
| RNF-11 | Disponibilidad | Disponible durante el horario operativo (jueves a sábado, 19:30 a 02:00). Las tareas de mantenimiento se hacen fuera de ese horario. |
| RNF-12 | Respaldo | Copia de seguridad automática diaria de la base de datos, con retención de **7 días**, la del plan de hosting (QA-02). Además, **una vez por mes el gerente descarga una copia de la base** desde el panel del hosting y la guarda fuera del hosting (QA-02). Así se cubren los errores que se descubren después de los 7 días. |
| RNF-13 | Localización | Idioma español (Argentina). Zona horaria `America/Argentina/Buenos_Aires`. Moneda pesos argentinos (ARS), con separador de miles `.` y decimal `,`. Los importes se manejan con precisión de centavos (QA-08). |
| RNF-14 | Usabilidad | Uso en ambiente nocturno, con poca luz y en movimiento: botones grandes, buen contraste, pocos pasos por operación. Confirmación explícita antes de acciones irreversibles (cobrar, anular, cerrar jornada). |
| RNF-15 | Identidad visual | El logo y la identidad visual se proveerán más adelante (Q-29); el diseño debe permitir incorporarlos sin rehacer pantallas. |
| RNF-16 | Mantenibilidad | La carta, las mesas, los medios de pago y los usuarios se administran desde el propio sistema, sin intervención técnica. |
| RNF-17 | Conservación | Las ventas, cobros, jornadas y registros de auditoría se conservan **indefinidamente** (P-12) y deben poder consultarse en los reportes sin límite de antigüedad. |

## 7. Reglas de negocio

| ID | Regla |
|----|-------|
| RN-01 | Solo puede haber **una jornada abierta** a la vez. Sin jornada abierta no se pueden abrir cuentas ni cargar pedidos. |
| RN-02 | Una mesa tiene como máximo **una cuenta abierta**. |
| RN-03 | Toda venta pertenece a la **jornada** en la que se cobró. La jornada se identifica por la fecha en que se abrió: lo vendido entre las 00:00 y las 02:00 del viernes pertenece a la jornada del jueves. |
| RN-04 | No se puede cerrar la jornada si quedan cuentas abiertas: deben cobrarse o anularse. |
| RN-05 | El pago se hace **al final**, en un único acto de cobro. No hay pagos parciales ni señas (Q-15, Q-16). |
| RN-06 | El precio de cada ítem se **congela** al confirmarse el pedido. Los cambios posteriores de precio no lo afectan. |
| RN-07 | La división de la cuenta es **informativa**: no altera el total ni genera cuentas separadas. |
| RN-08 | Anular un ítem requiere motivo. Si el ítem ya está Listo o Entregado, solo puede anularlo el Gerente. |
| RN-09 | Cobrar una cuenta con ítems que no están Entregados requiere una confirmación explícita; los ítems pendientes o en preparación se consideran consumidos salvo que se anulen. |
| RN-10 | Una cuenta Cobrada o Anulada no admite cambios, salvo la reapertura por el Gerente durante la jornada en curso (RF-COB-08). **Excepción (DV-01):** en una cuenta Cobrada, sus ítems sin entregar pueden seguir pasando a En preparación, Listo y Entregado, porque no cambian ningún importe. Siguen bloqueados los pedidos nuevos, las anulaciones, los descuentos y el cambio de nombre. La comanda muestra esos ítems con la marca "cobrada". Al cerrar la jornada, las comandas muestran solo la jornada abierta, así que los que hayan quedado sin entregar dejan de verse. |
| RN-11 | Un producto o presentación no disponible no puede agregarse a un pedido nuevo; los ítems ya confirmados no se ven afectados. |
| RN-12 | Cada producto tiene **un único sector de preparación** (barra o cocina). |
| RN-13 | Los litros vendidos se calculan con el volumen de la presentación **vigente al momento del pedido** (se congela junto con el precio). |
| RN-14 | No hay promociones ni recargos (Q-10, P-09). El total a cobrar es la suma de los ítems no anulados menos los descuentos de cortesía. |
| RN-15 | Los usuarios, productos, **presentaciones**, mesas y medios de pago no se eliminan: se desactivan, para conservar el historial, y pueden reactivarse. Una presentación desactivada no se ve ni se puede pedir. Solo se descarta del todo una presentación agregada en el editor que todavía no se guardó (D-5). |
| RN-16 | Un descuento de cortesía requiere motivo, queda auditado y no puede superar su base. La base de un descuento por ítem es el importe del ítem. La de un descuento sobre la cuenta es el total después de los descuentos por ítem. Hay como máximo un descuento por ítem y uno sobre la cuenta (QA-07). El redondeo al centavo nunca lleva el descuento por encima de su base (QA-08). No afecta la cantidad vendida ni los litros por variedad: solo el importe. |
| RN-17 | Pueden cobrar una cuenta, y aplicar descuentos de cortesía, los roles **Gerente, Mozo y Barman**. El **Cocinero no cobra**: su pantalla son las comandas de cocina y no accede a las cuentas (P-02; D-1, decisión del dueño). El cobro queda registrado con el usuario y el rol activo, y suma a la caja de la jornada abierta. |
| RN-18 | Al reabrir una cuenta cobrada, sus pagos y descuentos quedan **anulados** (fecha, hora, usuario y motivo) y dejan de sumar a la caja, al arqueo y a los reportes. No se borran. Al volver a cobrar, se registran pagos y descuentos nuevos (QA-09). |
| RN-19 | En los dispositivos compartidos (las tablets fijas de barra y cocina), cada persona inicia sesión con su propio usuario al tomar el puesto. Cuando cambia la persona, la anterior cierra sesión. Así la auditoría registra a quien realmente hizo cada operación (QA-11). |
| RN-20 | La contraseña temporal del **primer gerente de producción** la define el dueño y puede tener menos de 8 caracteres: es la única excepción a RNF-09. El dueño asume el riesgo de que alguien la adivine antes del primer ingreso (QA-31). Para reducirlo, el gerente ingresa y la cambia **apenas se publica producción**, antes de difundir la dirección o el QR. La contraseña nueva sí debe cumplir RNF-09 (CU-01 2b). La excepción no rige para ninguna otra contraseña, tampoco para las temporales que asigna el gerente. |

## 8. Supuestos adoptados

Estos supuestos se adoptaron para completar la especificación. Si alguno no es correcto, se corrige en la próxima versión.

| ID | Supuesto |
|----|----------|
| S-01 | El usuario puede cambiar de rol activo durante el turno sin cerrar sesión (por ejemplo, el gerente que también hace de mozo). |
| S-02 | El barman carga los pedidos de los clientes de barra y además prepara todas las bebidas, incluidas las pedidas en las mesas. |
| S-03 | Las bebidas no tiradas (gaseosas, vino, etc.) se preparan o sirven en barra. |
| S-04 | Hay un dispositivo fijo en barra y otro en cocina que muestran las comandas. Cada persona usa su propio usuario en ellos (RN-19). Durante el servicio quedan enchufados y con el apagado automático de pantalla desactivado, porque con la pantalla apagada no se actualizan (QA-28, confirmado por el dueño). |
| S-05 | La carta QR es solo de consulta; el cliente pide al mozo o al barman. |
| S-06 | Hay un único QR para todo el local (no uno por mesa), ya que el cliente no pide desde la carta. |
| S-07 | La carta QR muestra precios y disponibilidad (confirmado en P-07). |

## 9. Puntos abiertos

| ID | Tema | Pregunta | Propuesta mientras tanto |
|----|------|----------|--------------------------|
| P-17 | Carta | ¿El orden alfabético de los productos dentro de cada categoría es el definitivo, o el gerente necesita ordenarlos a mano (por ejemplo, las cervezas de la más suave a la más fuerte)? | Orden alfabético (RF-CAR-01, D-4). El dueño lo decide después de la prueba inicial de la versión funcional. |

### 9.1 Puntos resueltos

| ID | Resolución | Versión |
|----|------------|---------|
| P-02 | Todos los roles pueden cobrar una cuenta (RN-17). En 1.9.0 se le quita el permiso al Cocinero (D-1). | 1.1.0 |
| P-03 | Una cuenta puede cobrarse con varios medios en el mismo acto (RF-COB-03). | 1.1.0 |
| P-04 | Se registran retiros y gastos menores de efectivo (RF-CAJ-07, obligatorio). | 1.1.0 |
| P-06 | Se permiten descuentos de cortesía (RF-COB-10, RN-16). | 1.1.0 |
| P-09 | No se permiten recargos por medio de pago (RF-COB-11). | 1.1.0 |
| P-11 | El hosting en Hostinger ya está contratado. El tipo de plan queda en P-14. | 1.1.0 |
| P-05 | La barra tiene unas 5 banquetas; el barman asigna nombres amistosos a las cuentas de barra (RF-ATE-02). | 1.2.0 |
| P-07 | La carta QR muestra precios (RF-QR-02). | 1.2.0 |
| P-08 | Las medidas y volúmenes de la cerveza los edita el Gerente (RF-CAR-05). | 1.2.0 |
| P-10 | No se incluye reporte de ventas por mozo (§3.2). | 1.2.0 |
| P-12 | Los datos se conservan indefinidamente (RNF-17). | 1.2.0 |
| P-13 | Todos los roles pueden aplicar descuentos de cortesía, de cualquier porcentaje (RF-COB-10). En 1.9.0, solo los roles que cobran: el Cocinero no (D-1). | 1.2.0 |
| P-14 | El plan es compartido: no hay actualización instantánea (RF-COM-06, RNF-05). En la versión 1.4.0 se complementa con la actualización automática cada 30 segundos (P-15). | 1.2.0 |
| P-01 | Se aprueba la matriz de permisos de §4.3 sin cambios. | 1.2.1 |
| P-15 | Se activa la actualización automática cada 30 segundos en comandas de barra y cocina y en el listado de mesas (RF-COM-10, QA-05). En 1.5.0 se suma el listado de cuentas de barra. | 1.4.0 |
| P-16 | El intervalo de actualización automática admite apagado o de 15 a 120 segundos, con aviso por encima de 30 (RF-COM-10, QA-26). | 1.7.0 |
| P-18 | Los ítems listos de cuentas ya cobradas se muestran en una franja "Para entregar", aparte del estado de las mesas (opción C, RF-COM-11). | 1.13.0 |

## 10. Glosario

| Término | Definición |
|---------|------------|
| Jornada | Período de trabajo de una noche, desde que el gerente abre la caja hasta que la cierra con arqueo. Puede pasar la medianoche. |
| Cuenta | Registro del consumo de una mesa o de un cliente de barra, desde que se abre hasta que se cobra o se anula. |
| Cuenta de mesa | Cuenta asociada a una mesa del salón. |
| Cuenta de barra | Cuenta individual de un cliente sentado en la barra, identificada por un nombre amistoso que elige el barman. |
| Pedido | Conjunto de ítems que se confirma de una vez en una cuenta. Una cuenta puede tener varios pedidos (rondas). |
| Ítem | Línea de un pedido: producto, presentación, cantidad, precio congelado, observación y estado. |
| Comanda | Vista, en la pantalla de un sector, de los ítems de un pedido que ese sector debe preparar. |
| Sector de preparación | Lugar donde se prepara un producto: **barra** o **cocina**. |
| Sector del salón | Zona donde están las mesas: Interior o Exterior. No confundir con sector de preparación. |
| Presentación | Variante de venta de un producto, con su propio precio y, en cerveza tirada, su volumen (por ejemplo, Pinta 500 ml). |
| Variedad | Cada cerveza tirada distinta (por ejemplo, IPA, Honey, Stout). En el sistema, cada variedad es un producto marcado como cerveza tirada. |
| Rol activo | Rol con el que el usuario está trabajando en ese momento; define qué puede hacer. |
| Arqueo | Comparación, al cerrar la jornada, entre lo que el sistema espera por medio de pago y lo contado o verificado. |
| Anulación | Baja de un ítem o de una cuenta con motivo registrado. No se borra: queda en el historial. |
| Descuento de cortesía | Reducción del importe de una cuenta o de un ítem, decidida por el local (por ejemplo, invitar una ronda), con motivo registrado. No es una promoción. |
| Movimiento de caja | Retiro o gasto menor de efectivo durante la jornada, con importe y motivo. |
| Carta QR | Página pública con la carta, a la que el cliente accede escaneando un código QR. |
