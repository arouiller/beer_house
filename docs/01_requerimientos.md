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
| 2.0.0   | 2026-11-29 | Claude (analista funcional)  | Cambio de operatoria decidido por el dueño después de la puesta en marcha (P-19 a P-22). **P-19:** Mozo y Barman se funden en el rol Mozo (§4.1, matriz de §4.3, RF-ATE-02, RN-17, S-02, S-05). **P-20:** las bebidas se confirman como "Ya entregado" o van a la nueva franja "Para preparar en barra", y deja de existir la pantalla de comandas de barra (§2, §5.6, RF-ATE-04, RF-COM-01 a 10, nuevo RF-COM-12, RF-ACC-08, RNF-05, RN-19, S-04). **P-21:** cualquier mozo anula cualquier ítem (RN-08, RF-ATE-07, matriz). **P-22:** pagos a cuenta por ítem, crédito de la cuenta, devoluciones en efectivo y cierre manual de la cuenta, que pasa de Cobrada a Cerrada (§2, §3, §5.7 reescrita, nuevos RF-COB-12 a 15, RF-ATE-06, 08 y 09, RF-SAL-02, RF-CAJ-03 y 04, §5.9, RN-04, 05, 07, 09, 10, 14, 16, 18, nuevas RN-21 a 24, RNF-08, 10 y 14, glosario). RF-REP-05 pasa a la primera entrega. §1: el sistema ya está en uso. |
| 2.1.0   | 2026-11-29 | Claude (analista funcional)  | Aplica las respuestas a la ronda 6 de arquitectura y a DV-07. QA-35: §1, el local operó con el sitio de testing, producción no tiene datos y el negocio queda parado hasta la 2.0.0 (decisión del dueño). QA-36, decisión del dueño: al anular un ítem pagado se devuelve o acredita lo pagado menos lo ya acreditado por su descuento (RF-COB-13). QA-37, opción A: al separar un ítem, su descuento se reparte en proporción a la cantidad (RF-COB-01, RF-ATE-07, RF-COB-10, RN-16). QA-38, opción B: no se anula un pago si alguno de sus ítems se anuló o tiene descuento a cuenta (RF-COB-12, RN-22), y se agrega "Corregir el medio de pago" (nuevo RF-COB-16, matriz, RNF-10, RF-REP-05). DV-07, opción A: el Mozo puede cerrar una cuenta sin consumo (RF-COB-07, matriz). |
| 2.2.0   | 2026-11-29 | Claude (analista funcional)  | Aplica la entrega de prototipos 3, aprobada por el dueño: motivos rápidos para anular un pago y para corregir el medio (RF-COB-12, RF-COB-16); el cobro no propone ítems si el último pedido ya está pagado (RF-COB-01); el crédito no se usa solo y se ofrece con "Usar $ X de crédito" (RF-COB-02). |
| 2.3.0   | 2026-11-29 | Claude (analista funcional)  | Adapta los requerimientos a lo construido en testing por pedido del dueño (P-23). El ingreso pasa a ser con **PIN de solo números, de al menos 4**, para todos (RNF-09, RF-ACC-01, 06, 07, 09 y 10). Nueva RN-25: bloqueo a los 10 intentos fallidos seguidos; quien tiene el rol Gerente espera 30 minutos (DV-13, opción A). RN-20 queda sin efecto. Glosario: PIN. |
| 2.4.0   | 2026-11-29 | Claude (analista funcional)  | Pedido del dueño para la segunda entrega (P-24): reportes por **día de operación**, que agrupa las jornadas de un mismo día, y **historial de rendimiento** con gráficos. RN-03: el día de una jornada es la fecha en que se abrió, o el día anterior si se abrió antes de las 06:00. Nuevos RF-REP-07 (ventas por día), RF-REP-08 (detalle por día) y RF-REP-09 (historial), todos E2. §2, §3.1, introducción de §5 y de §5.9, glosario. |
| 2.5.0   | 2026-12-03 | Claude (analista funcional)  | Pedido del dueño para la versión en curso (P-25): la cuenta de barra pasa a ser la **mesa con nombre**, que también sirve para grupos sin mesa y se puede asignar a una mesa numerada libre (RF-ATE-02, RF-ATE-08). Nuevo RF-ATE-10, alias de una mesa numerada, y nueva RN-26, que hace temporales el nombre y el alias. "Cuenta de barra" pasa a "mesa con nombre" en todo el documento, salvo en el historial. Matriz de §4.3, RF-COM-02, RNF-10, glosario. |
| 2.5.1   | 2026-12-03 | Claude (analista funcional)  | Observación del arquitecto: el alias de una mesa numerada se había numerado RF-ATE-10, que ya era "pidió la cuenta". Pasa a ser **RF-ATE-11**, y va después de RF-ATE-10 (P-25). Sin cambios de significado. |
| 2.6.0   | 2026-12-03 | Claude (analista funcional)  | Aplica QA-40, decisión del dueño: al reabrir una cuenta que queda sin mesa y sin nombre, o cuyo nombre o alias ya está en uso, el sistema pide un nombre con una sugerencia (RN-26). |
| 2.6.1   | 2026-12-03 | Claude (analista funcional)  | Aplica las consultas del diseñador en la entrega de prototipos 4. RF-REP-09 (d): D-9, decisión del dueño, el período anterior de "este mes" y "este año" es el mismo tramo del mes o del año anterior; D-10, el ticket promedio por día de la semana es ventas ÷ cuentas. Aclaraciones; el cálculo está en 04 §3. |
| 2.7.0   | 2026-12-20 | Claude (analista funcional)  | Pedido del dueño para la versión en curso (P-26): **venta de growlers** y préstamo de envases. Nuevo módulo `GRW` (§3.1, nueva §5.10, RF-GRW-01 a 07), RF-CAR-08 (presentación growler), RF-REP-10 (reporte de growlers) y RF-REP-01 (ventas de mostrador aparte). Nuevas RN-27 (growlers y préstamos) y RN-28 (venta de mostrador). §2, §3.2 (excepción al take away; los préstamos guardan solo el nombre), matriz de §4.3, RNF-10, glosario. |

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
| Situación actual | El local operó en vivo con el **sitio de testing**, con la versión funcional hasta la etapa 4. Esa experiencia llevó a revisar la operatoria (versión 2.0.0). **Producción no tiene datos.** Los datos de operación de testing (jornadas, cuentas, pedidos, pagos y movimientos de caja) se descartan, y se conservan los usuarios y la carta. El negocio queda parado hasta que esté la 2.0.0 (QA-35, decisión del dueño). |
| Equipamiento | Celulares, tablets y notebooks. **No hay impresoras** de tickets ni de comandas. |
| Plazo | Lo antes posible. |

## 2. Objetivo del sistema

Reemplazar el cuaderno por un sistema de gestión web que permita:

1. Tomar pedidos en mesa y en barra desde un celular o tablet.
2. Hacer llegar a la cocina, sin papel, cada pedido de comida e indicar cuándo está listo. Registrar las bebidas, que normalmente sirve en el momento quien las pide, y mostrar a los demás mozos las que tiene que preparar otro (P-20).
3. Llevar la cuenta de cada mesa o cliente de barra, cobrarla por partes a medida que se pide o toda al final, y cerrarla cuando el cliente se va (P-22).
4. Controlar la caja de cada noche, con apertura, cierre y arqueo.
5. Ofrecer a los clientes la carta mediante un código QR.
6. Dar al gerente reportes de ventas, productos más vendidos y litros vendidos por variedad, por jornada y por día, y el historial de rendimiento del negocio.
7. Vender growlers fuera de las mesas y saber quién tiene los envases que presta el local, y desde cuándo (P-26).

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
| Comandas (`COM`) | Comanda de cocina con estados de preparación y aviso de "listo". Franjas de bebidas para preparar y de ítems para entregar. |
| Cobro (`COB`) | Pagos por ítem a lo largo de la noche, crédito de la cuenta, devoluciones y cierre de la cuenta. |
| Caja y jornada (`CAJ`) | Apertura y cierre de la jornada, arqueo. |
| Reportes (`REP`) | Ventas, productos más vendidos, litros por variedad, anulaciones y descuentos. Ventas y detalle por día, e historial de rendimiento con gráficos (segunda entrega). |
| Growlers (`GRW`) | Venta de growlers en el mostrador, préstamo de envases del local con su seguimiento, devoluciones, pérdidas e inventario de envases (P-26). |

### 3.2 Fuera de alcance

| Tema | Fuente |
|------|--------|
| Stock de barriles, insumos y productos | Q-02, Q-23 |
| Compras y proveedores | Q-02, Q-24 |
| Reservas | Q-02, Q-21 |
| Take away y delivery, salvo la venta de growlers (§5.10) | Q-02, Q-20, P-26 |
| Registro de clientes y fidelización. Los préstamos de growlers guardan solo el nombre y apellido de quien se lleva el envase, sin un registro de clientes (P-26). | Q-02, Q-22 |
| Control de personal, horarios y asistencia | Q-02, Q-26 |
| Facturación electrónica y comprobantes fiscales | Q-18 |
| Impresión de tickets o comandas | Q-14 |
| Promociones, happy hour, combos | Q-10 |
| Señas o pagos que no correspondan a ítems pedidos | Q-15, P-22 |
| Registro de propinas | Q-16 |
| Pedidos hechos por el propio cliente desde la carta QR | Supuesto S-05 |
| Funcionamiento sin conexión a internet | Q-27 |
| Actualización instantánea de pantallas (conexión permanente con el servidor) | P-14 (hosting compartido). Se reemplaza por una actualización automática cada 30 segundos en algunas pantallas (P-15, RF-COM-10). |
| Reporte de ventas por mozo o por usuario | P-10 |

Los pagos parciales, fuera de alcance hasta la versión 1.13.0 (Q-16), forman parte del alcance desde la 2.0.0 como pagos por ítem (P-22).

## 4. Roles y usuarios

### 4.1 Roles

| Rol | Responsabilidad principal |
|-----|---------------------------|
| **Gerente** | Administra usuarios, carta, mesas y precios. Abre y cierra la caja (Q-19). Consulta reportes. |
| **Mozo** | Atiende las mesas y la barra: abre cuentas de mesas numeradas y mesas con nombre, carga pedidos, prepara y sirve las bebidas, entrega la comida, registra los pagos y cierra las cuentas. Desde la versión 2.0.0 reúne las tareas del antiguo rol Barman (P-19). |
| **Cocinero** | Prepara la comida (comanda de cocina). |

No hay otros roles (Q-12). Hasta la versión 1.13.0 existía un rol **Barman** separado. Sus usuarios pasan al rol Mozo, el rol Barman queda desactivado y los registros anteriores conservan el rol con el que se hicieron (P-19, RN-15).

Pueden cobrar una cuenta el Gerente y el Mozo; el Cocinero no (P-02, D-1). El gerente sigue siendo el responsable de la caja: la abre, registra los movimientos y la cierra con arqueo.

### 4.2 Usuarios con varios roles

- Un usuario puede tener asignados uno o más roles.
- Al iniciar sesión, el usuario **elige con qué rol va a trabajar**. El rol elegido (rol activo) determina las operaciones disponibles (Q-13).
- El usuario puede cambiar de rol activo sin cerrar sesión, siempre entre los roles que tiene asignados (supuesto S-01).
- Toda operación queda registrada con el usuario y el rol activo con el que se hizo.

### 4.3 Matriz de permisos

Matriz **aprobada** por el dueño (Q-11, P-01) y actualizada en la versión 2.0.0 con la fusión de roles (P-19), la operatoria de bebidas (P-20), la anulación (P-21) y los pagos por ítem (P-22). El Mozo solo cambia la disponibilidad de los productos de barra, y el Cocinero la de los de cocina.

| Operación | Gerente | Mozo | Cocinero |
|-----------|:-------:|:----:|:--------:|
| Gestionar usuarios y roles | ✔ | | |
| Gestionar carta y precios | ✔ | | |
| Marcar un producto como no disponible | ✔ | ✔ (barra) | ✔ (cocina) |
| Gestionar mesas y sectores | ✔ | | |
| Abrir y cerrar la jornada (caja) | ✔ | | |
| Abrir cuenta de mesa | ✔ | ✔ | |
| Abrir una mesa con nombre, cambiarle el nombre y asignarla a una mesa numerada libre | ✔ | ✔ | |
| Poner, cambiar o quitar el alias de una mesa numerada | ✔ | ✔ | |
| Cargar pedidos en una cuenta | ✔ | ✔ | |
| Ver la franja "Para preparar en barra" y entregar desde ella | ✔ | ✔ | |
| Ver la pantalla de comandas de cocina | ✔ | | ✔ |
| Cambiar el estado de un ítem de cocina en preparación | ✔ | | ✔ |
| Marcar un ítem como entregado | ✔ | ✔ | |
| Anular un ítem, en cualquier estado (P-21) | ✔ | ✔ | |
| Mover una cuenta a otra mesa | ✔ | ✔ | |
| Ver la cuenta y calcular la división | ✔ | ✔ | |
| Registrar un pago y cerrar una cuenta (P-02, D-1, P-22) | ✔ | ✔ | |
| Anular un pago o corregir su medio de pago, con la cuenta abierta (P-22, QA-38) | ✔ | ✔ | |
| Aplicar un descuento de cortesía, de cualquier porcentaje (P-13, D-1) | ✔ | ✔ | |
| Anular una cuenta completa | ✔ | | |
| Cerrar una cuenta sin consumo (DV-07) | ✔ | ✔ | |
| Reabrir una cuenta cerrada | ✔ | | |
| Registrar movimientos de caja (retiros y gastos) | ✔ | | |
| Configurar parámetros del sistema (tiempo de inactividad, intervalo de actualización automática) | ✔ | | |
| Consultar reportes | ✔ | | |
| Vender growlers en el mostrador (P-26) | ✔ | ✔ | |
| Prestar un envase, registrar su devolución o su pérdida, y ver los préstamos (P-26) | ✔ | ✔ | |
| Registrar altas y bajas en el inventario de envases (P-26) | ✔ | ✔ | |

## 5. Requerimientos funcionales

Prioridad: **M** = obligatorio en la primera entrega · **E2** = segunda entrega, que no requiere cambios en la base de datos (QA-15).

Los requerimientos que en versiones anteriores eran deseables (**D**) entran todos en la primera entrega, salvo RF-REP-04 y RF-REP-06 (QA-15). RF-REP-05 pasa a la primera entrega en la versión 2.0.0 (P-22). RF-REP-07 a 09 se suman a la segunda entrega en la versión 2.4.0 (P-24).

### 5.1 Acceso y usuarios (`ACC`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-ACC-01 | El sistema debe permitir iniciar sesión con usuario y PIN (RNF-09). | M |
| RF-ACC-02 | Tras iniciar sesión, si el usuario tiene más de un rol, el sistema debe pedirle que elija el rol activo. Si tiene un solo rol, lo asigna automáticamente. | M |
| RF-ACC-03 | El sistema debe mostrar siempre, en pantalla, el usuario y el rol activo. | M |
| RF-ACC-04 | El usuario debe poder cambiar de rol activo, entre sus roles asignados, sin cerrar sesión. | M |
| RF-ACC-05 | El sistema debe mostrar y habilitar solo las operaciones permitidas al rol activo, y rechazar cualquier operación no permitida aunque se intente por otra vía. | M |
| RF-ACC-06 | El gerente debe poder crear, modificar y desactivar usuarios, y asignarles uno o más roles. Al crearlo, le asigna un PIN temporal (RF-ACC-07, RF-ACC-09). Un usuario desactivado no puede iniciar sesión, pero su historial se conserva, y el gerente puede **reactivarlo**: vuelve a entrar con su PIN anterior (D-6). El **nombre de usuario** se guarda en minúsculas y sin espacios, y al ingresar no importa si se escribe con mayúsculas; por eso no pueden existir dos usuarios que solo difieran en mayúsculas (D-7). | M |
| RF-ACC-07 | El gerente debe poder restablecer el PIN de un usuario, asignándole un PIN temporal. El sistema sugiere uno al azar, de 4 números que no sean obvios (ni 0000 ni 1234). Restablecer el PIN también **desbloquea** al usuario (RN-25). El usuario debe poder cambiar el propio. | M |
| RF-ACC-08 | El sistema debe cerrar la sesión tras un período de inactividad. El valor inicial es **6 horas**, igual para todos los dispositivos, incluido el fijo de cocina, y el gerente puede cambiarlo. La actualización automática de pantallas (RF-COM-10) no cuenta como actividad (QA-10). | M |
| RF-ACC-09 | Todo PIN **temporal** (el inicial de un usuario nuevo o el restablecido por el gerente) obliga al usuario a elegir uno nuevo, distinto del temporal, en su primer ingreso y antes de poder operar (QA-12). Lo mismo vale para quien todavía tiene una **contraseña con letras** de antes del PIN: entra una vez con ella y elige su PIN (P-23). | M |
| RF-ACC-10 | Un **script de carga inicial**, preparado por el responsable técnico, debe generar todos los datos iniciales de una base vacía (QA-12, QA-23): el **primer usuario Gerente**, con PIN temporal (RF-ACC-09); los roles; los medios de pago; los sectores del salón; las mesas, y los valores iniciales de configuración. El detalle está en 04 §5. En producción, el PIN temporal del primer gerente lo **define el dueño** (QA-31) y cumple RNF-09 como cualquier otro (RN-20). El técnico lo conoce hasta que el gerente lo cambia, y el script lo guarda solo cifrado (05 DA-18). En el sitio de **testing**, el mismo script genera los datos con valores que define el técnico. La carta y los demás usuarios los carga el gerente desde el sistema (RF-CAR, RF-ACC-06). | M |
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
| RF-CAR-08 | El gerente debe poder marcar una presentación de cerveza tirada como **growler** (hoy, "Growler" de 2 litros en cada variedad, ya cargada en la carta). Tiene precio y volumen como cualquier presentación. El precio es el mismo si el envase es del cliente o prestado. La marca define qué se puede vender en el mostrador (RF-GRW-01) y en qué ítems se pregunta por el envase (RF-GRW-02) (P-26). | M |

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
| RF-SAL-02 | El sistema debe mostrar un **mapa o listado de mesas** agrupado por sector, con el estado de cada una (libre / ocupada) y, si está ocupada, el total consumido, el **saldo pendiente**, el **crédito de la cuenta** si tiene, y si tiene ítems listos para entregar (P-22). | M |
| RF-SAL-03 | El sistema debe mostrar un listado de las **mesas con nombre** abiertas, con el mismo nivel de información. | M |
| RF-SAL-04 | El gerente debe poder desactivar una mesa (por ejemplo, el exterior en una noche de lluvia) sin perder su historial. | M |

### 5.5 Atención y cuentas (`ATE`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-ATE-01 | El sistema debe permitir abrir una **cuenta de mesa** sobre una mesa libre. Una mesa tiene como máximo una cuenta abierta (RN-02). | M |
| RF-ATE-02 | El sistema debe permitir abrir una **mesa con nombre**: una cuenta sin mesa del salón, identificada con un **nombre** que elige el mozo (por ejemplo, "Lucas", "Gorra roja", "Banqueta 3", "Grupo de Ana"). Sirve para los clientes de la barra y para cualquier cliente o grupo que todavía no tiene mesa. Reemplaza a la "cuenta de barra" de versiones anteriores (P-25). El mozo puede cambiar el nombre mientras la cuenta esté abierta. El sistema no limita la cantidad de mesas con nombre abiertas. Una mesa con nombre admite toda la operatoria de una mesa numerada, incluido el cierre, y puede **asignarse a una mesa numerada libre** (RF-ATE-08) (P-22, P-25). | M |
| RF-ATE-03 | En una cuenta abierta, el usuario debe poder **cargar un pedido**: elegir productos y presentaciones de la carta disponible, indicar cantidad y, opcionalmente, una observación por ítem (por ejemplo, "sin cebolla"). | M |
| RF-ATE-04 | El pedido se arma como borrador y se **confirma** de una vez. Antes de confirmar se puede modificar libremente. Si el pedido tiene ítems de barra (bebidas), la confirmación ofrece la opción **"Ya entregado"**, **marcada por defecto**: con ella, las bebidas quedan Entregadas al confirmar, porque las sirve en el momento quien las cargó. Si se desmarca, las bebidas quedan Pendientes en la franja "Para preparar en barra" (RF-COM-12) para que las prepare otro mozo. Los ítems de cocina van siempre a la comanda de cocina (RF-COM-01) (P-20). Después de confirmar, el sistema ofrece **"Cobrar este pedido"** (RF-COB-01). | M |
| RF-ATE-05 | El sistema debe registrar en cada ítem quién lo cargó, con qué rol y a qué hora. | M |
| RF-ATE-06 | El usuario debe poder **consultar la cuenta**: ítems, cantidades, precios, estado de cada ítem, si está **pagado** o **sin pagar**, y los importes de la cuenta: total consumido, pagado, crédito de la cuenta y saldo pendiente (P-22). | M |
| RF-ATE-07 | El usuario debe poder **anular un ítem**, en cualquier estado, indicando un motivo (RN-08, P-21). Puede anular solo una parte de la cantidad; si el ítem tiene descuento, se reparte entre las dos partes como dice RF-COB-10. El ítem anulado no suma al total pero queda registrado. Si el ítem ya estaba pagado, se aplica RF-COB-13. | M |
| RF-ATE-08 | El usuario debe poder **mover una cuenta** de una mesa a otra mesa libre. La cuenta se lleva sus pagos, su crédito y su alias, si tiene. También debe poder **asignar una mesa con nombre a una mesa numerada libre**: la cuenta pasa a esa mesa, que muestra su número y, como **alias**, el nombre que tenía (por ejemplo, "Mesa 4 · Grupo de Ana"). No se puede asignar a una mesa ocupada. Una cuenta que ya está en una mesa numerada no vuelve a ser mesa con nombre (P-25). | M |
| RF-ATE-09 | El usuario debe poder **calcular la división** del **saldo pendiente** en partes iguales entre N personas, para que cada una sepa cuánto pagar. La división es **solo informativa**: no registra pagos ni cambia la cuenta (RN-07). El saldo se reparte en centavos y los centavos que sobran se suman, de a uno, a las primeras personas, de modo que la suma da siempre el saldo. Ejemplo: $ 10.000 entre 3 = $ 3.333,34 + $ 3.333,33 + $ 3.333,33. Si el saldo no tiene centavos, se reparte en pesos enteros con el mismo criterio (QA-06). La división por ítems de versiones anteriores se reemplaza por el pago por ítems (RF-COB-01, P-22). | M |
| RF-ATE-10 | El mozo debe poder marcar una cuenta como **"pidió la cuenta"**, para que quien la cierra lo vea en el listado de mesas. | M |
| RF-ATE-11 | El usuario debe poder **poner, cambiar o quitar un alias** a la cuenta abierta de una mesa numerada (por ejemplo, "Mesa 4 · Cumple Sofi"). La mesa sigue identificándose por su número, y el alias se muestra junto a él en los listados, en el detalle de la cuenta, en la comanda de cocina y en las franjas. El alias es de la cuenta, no de la mesa: desaparece al cerrarla o anularla (RN-26, P-25). | M |

### 5.6 Comandas (`COM`)

Como no hay impresoras (Q-14), la comanda de cocina es una **pantalla** en un dispositivo fijo de la cocina.

Las bebidas (ítems de barra) **no tienen pantalla de comandas** desde la versión 2.0.0. Normalmente las sirve en el momento quien las carga ("Ya entregado", RF-ATE-04). Si tiene que prepararlas otro mozo, aparecen en la franja "Para preparar en barra" de los listados (RF-COM-12) (P-20).

Como el hosting es **compartido** (P-14), no hay actualización instantánea. Las pantallas de **comandas de cocina, listado de mesas y listado de mesas con nombre**, con sus franjas, se actualizan solas **cada 30 segundos** (P-15, RF-COM-10). Todas las pantallas, incluidas esas, se actualizan además al abrirlas, al tocar "Actualizar" y después de cada operación del propio usuario.

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-COM-01 | Al confirmar un pedido, el sistema debe enviar cada ítem de **cocina** a la pantalla de comandas de cocina, como Pendiente. Cada ítem de **barra** queda Entregado, si se confirmó con "Ya entregado", o Pendiente en la franja "Para preparar en barra" (RF-ATE-04, RF-COM-12) (P-20). | M |
| RF-COM-02 | La pantalla de comandas de cocina debe mostrar los ítems pendientes, agrupados por pedido, con: número de mesa (y su alias, si tiene) o nombre de la mesa con nombre, producto, presentación, cantidad, observación, quién lo pidió y hace cuánto tiempo se pidió. Orden: el más antiguo primero. | M |
| RF-COM-03 | El cocinero debe poder cambiar el estado de cada ítem de cocina, o de todo el pedido junto: **Pendiente → En preparación → Listo**. Los ítems de barra no pasan por estos estados: van de Pendiente a Entregado (RF-COM-12). | M |
| RF-COM-04 | Cuando un ítem está **Listo**, el listado de mesas, el de mesas con nombre y el detalle de la cuenta deben mostrarlo con un indicador visible en la siguiente actualización, sea automática (listado de mesas y de mesas con nombre, RF-COM-10) o manual. | M |
| RF-COM-05 | Quien entrega debe poder marcar el ítem como **Entregado**. | M |
| RF-COM-06 | La pantalla de comandas de cocina, el listado de mesas, el de mesas con nombre y el detalle de cuenta deben tener un botón **"Actualizar"** grande y siempre visible, y mostrar la hora de la última actualización (por ejemplo, "Actualizado hace 2 min"). | M |
| RF-COM-07 | Si se anula un ítem de cocina que está pendiente o en preparación, en la siguiente actualización debe desaparecer de la pantalla de cocina y mostrarse un aviso de la anulación hasta que el cocinero lo descarte. Un ítem de barra anulado sale de la franja "Para preparar en barra" sin aviso. | M |
| RF-COM-08 | Al actualizar, la pantalla de comandas de cocina debe resaltar los ítems nuevos desde la actualización anterior. | M |
| RF-COM-09 | Si el usuario intenta una operación sobre datos que cambiaron desde su última actualización (por ejemplo, preparar un ítem ya anulado, entregar una bebida que otro ya entregó o abrir una mesa que otro ocupó), el sistema debe rechazarla, explicar qué cambió y actualizar la pantalla (RNF-08). | M |
| RF-COM-10 | Las pantallas de **comandas de cocina**, **listado de mesas** y **listado de mesas con nombre**, con sus franjas (RF-COM-11, RF-COM-12), deben actualizarse automáticamente cada **30 segundos**, sin acción del usuario y sin perder lo que esté haciendo. El intervalo lo cambia el **Gerente** desde la configuración del sistema (RF-ACC-11), y la función puede apagarse sin modificar las pantallas (P-15, QA-05, QA-26). Valores admitidos: **apagado, o entre 15 y 120 segundos**. Si se elige más de 30 segundos, la pantalla avisa que los cambios van a tardar más en verse y que deja de cumplirse RNF-05 (P-16). | M |
| RF-COM-11 | Los listados de mesas y de mesas con nombre deben mostrar, arriba, una franja **"Para entregar"** con los ítems **Listos** de cuentas ya **cerradas** de la jornada abierta, identificados por nÃºmero de mesa o por nombre con la marca "cerrada" (por ejemplo, "Mesa 4 (cerrada): 1 hamburguesa"). Desde la franja se marcan como Entregados. Cada ítem desaparece al entregarse, y la franja solo aparece cuando hay alguno. No altera el estado de la mesa, que puede tener una cuenta nueva abierta. Se actualiza como los listados (RF-COM-10) (P-18, DV-01). | M |
| RF-COM-12 | Los listados de mesas y de mesas con nombre deben mostrar, arriba, una franja **"Para preparar en barra"** con los ítems de barra **Pendientes** de la jornada abierta, identificados por nÃºmero de mesa o por nombre, con producto, presentación, cantidad, observación, quién lo pidió y hace cuánto (por ejemplo, "Mesa 4: 2 pintas IPA · hace 1 min"). La ven todos los mozos y el gerente: el sistema no distingue quién sabe tirar cerveza. Quien prepara la bebida la lleva y la marca como **Entregada** desde la franja, sin estados intermedios. Si dos mozos la marcan, el sistema acepta solo al primero y al segundo le informa (RF-COM-09); para no prepararla dos veces, se coordinan de palabra. Cada ítem sale de la franja al entregarse o anularse, y la franja solo aparece cuando hay alguno. Se actualiza como los listados (RF-COM-10) (P-20). | M |

### 5.7 Cobro (`COB`)

Desde la versión 2.0.0, una cuenta se paga **por ítem**: por partes, a medida que se pide, o toda al final. Queda abierta hasta que el mozo la **cierra** a mano, cuando el cliente se va (P-22).

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-COB-01 | El sistema debe permitir registrar un **pago** sobre una cuenta abierta, eligiendo los **ítems sin pagar** que cubre. Por defecto propone los del último pedido confirmado que sigan sin pagar; si ese pedido ya está pagado, no propone ninguno (prototipos 3, aprobado por el dueño). El usuario puede quitar o agregar ítems. De un ítem con cantidad mayor que 1 se puede pagar una parte: el sistema lo separa en una parte pagada y otra sin pagar, y si tiene descuento lo reparte entre las dos (RF-COB-10, QA-37). El importe del pago es la suma exacta de los ítems elegidos, después de sus descuentos por ítem. Después de confirmar un pedido, el sistema ofrece **"Cobrar este pedido"**, que abre el pago con esos ítems. Los ítems cubiertos quedan **pagados** (P-22). | M |
| RF-COB-02 | Medios de pago: **Efectivo, Débito, QR, Mercado Pago, Transferencia** (Q-17). El gerente debe poder activar o desactivar medios de pago. Si la cuenta tiene crédito (RF-COB-14), el pago ofrece además **"Crédito de la cuenta"**, que no es un medio de caja ni puede desactivarse. El usuario decide si lo usa y por cuánto, hasta el crédito disponible. El crédito **no se aplica solo**: el pago avisa que la cuenta tiene crédito a favor y ofrece **"Usar $ X de crédito"**, que lo carga como medio y deja el resto para otro medio (prototipos 3, aprobado por el dueño). | M |
| RF-COB-03 | Un pago puede hacerse con **más de un medio** (por ejemplo, parte con crédito de la cuenta y parte por QR). La suma de los importes debe ser igual al importe del pago. Lo mismo rige para el cobro del saldo al cerrar la cuenta. | M |
| RF-COB-04 | Si el pago es en efectivo, el sistema debe permitir ingresar el monto entregado y calcular el vuelto (informativo). | M |
| RF-COB-05 | El usuario debe poder **cerrar la cuenta** ("Cerrar cuenta") cuando el cliente se va. Mientras no se cierra, la cuenta sigue abierta y la mesa ocupada, aunque no quede nada sin pagar. Al cerrar, el sistema: (1) permite aplicar el descuento sobre la cuenta (RF-COB-10); (2) muestra el saldo pendiente y lo cobra con uno o más medios, incluido el crédito si el usuario lo elige, o cierra sin cobrar si el saldo es $ 0; (3) devuelve en efectivo el crédito que quede sin usar y lo que el descuento sobre la cuenta supere a lo que faltaba pagar (RF-COB-15); (4) pasa la cuenta a **Cerrada** y libera la mesa. Los ítems que quedaron sin entregar siguen su preparación y entrega (RN-10, DV-01). "Cerrada" reemplaza al estado "Cobrada", porque una cuenta puede cerrarse sin cobrar nada en ese momento (P-22). | M |
| RF-COB-06 | No se puede cerrar una cuenta con ítems sin entregar sin una confirmación explícita (RN-09). Los pagos a cuenta no piden esa confirmación. | M |
| RF-COB-07 | El gerente debe poder **anular una cuenta completa** abierta (por ejemplo, abierta por error), indicando un motivo. No se permite mientras la cuenta tenga dinero cobrado sin devolver (RN-24). Una cuenta abierta **sin ítems vigentes ni dinero cobrado sin devolver** (por ejemplo, una mesa abierta por error o con todo anulado) la puede terminar también el **Mozo**, con **"Cerrar cuenta sin consumo"**: queda Anulada con el motivo "Cuenta sin consumo", la mesa queda libre y la operación queda auditada (DV-07, decisión del dueño). | M |
| RF-COB-08 | El gerente debe poder **reabrir una cuenta cerrada** de la jornada en curso para corregir un error del cierre, indicando un motivo. Se anula solo lo hecho al cerrar: el cobro del saldo, el descuento sobre la cuenta y las devoluciones del cierre. Los pagos a cuenta anteriores siguen vigentes (RN-18, P-22). La operación queda auditada. | M |
| RF-COB-09 | El sistema debe mostrar el detalle de la cuenta en pantalla para que el cliente lo vea: ítems pagados y sin pagar, total consumido, pagado, crédito y saldo pendiente. No es un comprobante fiscal y no se imprime. | M |
| RF-COB-10 | El usuario que cobra (Gerente o Mozo, RN-17) debe poder aplicar un **descuento de cortesía**, sin tope de porcentaje (P-13): (a) **sobre un ítem**, incluso al 100 % (por ejemplo, "invitamos esta ronda"), en cualquier momento con la cuenta abierta. Si el ítem está sin pagar, reduce lo que falta pagar de ese ítem, y puede quitarse mientras el ítem siga sin pagar. Si el ítem ya está pagado, el importe del descuento queda **a cuenta**, como crédito (RF-COB-14). (b) **Sobre la cuenta completa**, como porcentaje o importe fijo, **solo al cerrarla**, calculado sobre todo lo consumido, pagado o no, después de los descuentos por ítem (QA-07, P-22). Primero reduce el saldo pendiente, y lo que sobra se devuelve en efectivo. El motivo es obligatorio, con opciones rápidas: **Invitación de la casa, Demora, Error del local y Otro**; "Otro" pide escribirlo (aprobado por el dueño en prototipos 2). Una cuenta puede tener a la vez descuentos por ítem (como máximo uno por ítem) y **un único** descuento sobre la cuenta. El importe de un descuento porcentual se redondea al centavo más cercano (QA-08). Si un ítem con descuento se separa, por pagar o anular parte de su cantidad, el descuento se reparte **en proporción a la cantidad**: un porcentaje queda igual en las dos partes, y un importe fijo se reparte según las unidades, con el centavo que sobra en la parte que sigue sin pagar o sin anular. Ejemplo: "3 empanadas" por $ 3.000 con $ 1.000 de descuento; al pagar 1, esa parte lleva $ 333,33 y las otras 2, $ 666,67 (QA-37, decisión del dueño). El sistema muestra el total bruto, los descuentos y el saldo pendiente (RN-16). | M |
| RF-COB-11 | El sistema **no** aplica recargos por medio de pago: el importe es el mismo cualquiera sea el medio (P-09). | M |
| RF-COB-12 | Con la cuenta abierta, el Gerente o el Mozo debe poder **anular un pago**, indicando un motivo, con opciones rápidas: **Se registró otro medio, Error de carga y Otro**; "Otro" pide escribirlo (aprobado por el dueño en prototipos 3). El pago queda anulado, no se borra y deja de sumar a la caja. Sus ítems vuelven a quedar sin pagar, y el crédito de la cuenta que se había usado en él vuelve a la cuenta. Después se pueden pagar de nuevo (RN-22, P-22). **No se puede anular** un pago si alguno de sus ítems se anuló después de pagarlo o tiene un descuento a cuenta, porque la devolución o el crédito ya salieron de ese pago. El sistema lo explica y ofrece corregir el medio de pago (RF-COB-16) (QA-38, decisión del dueño). | M |
| RF-COB-13 | Al anular un ítem pagado, o una parte de su cantidad, el usuario elige qué hacer con su importe: **"Devolver en efectivo"** (RF-COB-15) o **"Dejar a cuenta"**, que lo suma al crédito de la cuenta (RF-COB-14) (P-22). El importe es **lo que se pagó por él menos lo que ya se le acreditó por un descuento a cuenta**, para que el cliente recupere exactamente lo que pagó. Ejemplo: una pinta de $ 5.000 pagada, con un descuento posterior del 20 % ($ 1.000 a cuenta), al anularse devuelve o acredita $ 4.000 (QA-36, decisión del dueño). | M |
| RF-COB-14 | El **crédito de la cuenta** es dinero ya cobrado que el cliente tiene a favor. Se forma al anular un ítem pagado con "Dejar a cuenta" (RF-COB-13) y con los descuentos sobre ítems pagados (RF-COB-10). Se usa como medio de pago "Crédito de la cuenta" en pagos posteriores de la misma cuenta, si el usuario lo elige (RF-COB-02). Lo que no se usa se devuelve en efectivo al cerrar la cuenta (RF-COB-05). Se ve en el detalle de la cuenta y en los listados (RN-21, P-22). | M |
| RF-COB-15 | Toda **devolución** de dinero al cliente se hace **en efectivo**, cualquiera haya sido el medio con que se pagó. Queda registrada con importe, motivo, usuario, rol activo, fecha y hora, y se descuenta del efectivo esperado de la caja (RF-CAJ-04) y de las ventas (RN-23, P-22). | M |
| RF-COB-16 | Con la cuenta abierta, el Gerente o el Mozo debe poder **corregir el medio de pago** de un pago, indicando un motivo, con las mismas opciones rápidas que para anular un pago: **Se registró otro medio, Error de carga y Otro**; "Otro" pide escribirlo (aprobado por el dueño en prototipos 3). Cambia solo los medios y sus importes, que deben seguir sumando el importe del pago; no anula el pago ni toca sus ítems, así que sirve aunque alguno de sus ítems se haya anulado o tenga descuento a cuenta. Queda auditada, con los medios anteriores y los nuevos, y figura en el reporte de anulaciones (RF-REP-05) (QA-38, decisión del dueño). | M |

### 5.8 Caja y jornada (`CAJ`)

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-CAJ-01 | El gerente debe poder **abrir la jornada** registrando el efectivo inicial de la caja. | M |
| RF-CAJ-02 | Mientras no haya una jornada abierta, no se pueden abrir cuentas ni cargar pedidos (RN-01). | M |
| RF-CAJ-03 | El gerente debe poder ver, en cualquier momento de la jornada, el resumen de caja: total cobrado por medio de pago, devoluciones en efectivo, cantidad de cuentas cerradas, y cuentas abiertas con su total consumido y su saldo pendiente. | M |
| RF-CAJ-04 | El gerente debe poder **cerrar la jornada** con arqueo: el sistema muestra el esperado por medio de pago; el gerente ingresa lo contado o verificado de cada medio; el sistema calcula y registra las diferencias, con una observación opcional. El efectivo esperado es el efectivo inicial, más los pagos en efectivo vigentes, menos las devoluciones en efectivo, menos los retiros y gastos (RF-CAJ-07). El crédito de la cuenta no es un medio de caja y no entra en el arqueo. | M |
| RF-CAJ-05 | No se puede cerrar la jornada con cuentas abiertas (RN-04). | M |
| RF-CAJ-06 | Una jornada cerrada no puede modificarse. | M |
| RF-CAJ-07 | El gerente debe poder registrar **movimientos manuales de efectivo** (retiros y gastos menores) con importe y motivo, que se descuentan del efectivo esperado en el arqueo (P-04). | M |
| RF-CAJ-08 | El gerente debe poder consultar las jornadas anteriores con su arqueo. | M |

### 5.9 Reportes (`REP`)

Todos los reportes se calculan sobre **cuentas cerradas** y **excluyen los ítems anulados**. Las ventas se informan netas de descuentos de cortesía y de devoluciones, y también se muestra el total de descuentos. Se filtran por jornada, por rango de jornadas o por **día de operación**, que junta todas las jornadas de un mismo día (RN-03).

| ID | Requerimiento | Prioridad |
|----|---------------|:---------:|
| RF-REP-01 | **Ventas**: total vendido, cantidad de cuentas cerradas, ticket promedio por cuenta cerrada, desglose por medio de pago y por jornada. El crédito de la cuenta no figura como medio de pago, y las devoluciones restan del efectivo. Las **ventas de mostrador** de growlers (RF-GRW-01) suman al total vendido y a los medios de pago, y se muestran también aparte, con su cantidad y su importe. No cuentan como cuentas cerradas ni entran en el ticket promedio, para no mezclar una venta para llevar con el consumo de una mesa (P-26). | M |
| RF-REP-02 | **Productos más vendidos**: ranking por cantidad y por importe, filtrable por categoría. | M |
| RF-REP-03 | **Litros por variedad**: litros vendidos de cada cerveza tirada, calculados como cantidad × volumen de la presentación; también desglosados por presentación. | M |
| RF-REP-04 | **Ventas por franja horaria** dentro de la jornada, por hora, con dos vistas: (a) importes cobrados según la **hora de cada pago**, coherente con RN-03; (b) cantidad de ítems según la **hora de confirmación del pedido**, para ver la carga de trabajo de barra y cocina (QA-14). | E2 |
| RF-REP-05 | **Anulaciones, devoluciones y descuentos**: listado de ítems y cuentas anulados (incluidas las cerradas sin consumo), pagos anulados, correcciones de medio de pago, devoluciones en efectivo, créditos generados y descuentos de cortesía, con usuario, motivo, importe y hora. Es el control de las anulaciones y devoluciones que puede hacer cualquier mozo (RN-08, RN-22). Pasa a la primera entrega (P-22). | M |
| RF-REP-06 | Exportación de los reportes a CSV o planilla. | E2 |
| RF-REP-07 | **Ventas por día**: para cada día de operación de un rango de fechas, juntando todas sus jornadas (RN-03), las mismas medidas que RF-REP-01: ventas netas, cantidad de cuentas cerradas, ticket promedio, total de descuentos y desglose por medio de pago. Muestra también cuántas jornadas agrupa cada día, con su hora de apertura y de cierre. Al pie, el total del rango (P-24). | E2 |
| RF-REP-08 | **Detalle por día**: para un día de operación, juntando todas sus jornadas (RN-03), la **cantidad vendida de cada producto y presentación** (por ejemplo, IPA Pinta: 40; IPA 1/2 pinta: 12), agrupada por categoría, con su importe bruto como en RF-REP-02 y, en la cerveza tirada, sus litros como en RF-REP-03. Los ítems con descuento del 100 % cuentan en la cantidad. Muestra subtotales por categoría, el total del día, el total de descuentos y las ventas netas del día, que coinciden con RF-REP-07 (P-24). | E2 |
| RF-REP-09 | **Historial de rendimiento**, con gráficos (P-24): (a) **agrupación** por día de operación, por semana (de lunes a domingo) o por mes; (b) **rango** con atajos (últimos 7 días, últimos 30 días, este mes, mes anterior, este año) o con fechas desde y hasta libres; (c) **medidas**: ventas netas, cantidad de cuentas cerradas, ticket promedio y litros de cerveza tirada, calculados como en RF-REP-01 y RF-REP-03; (d) **gráficos**: **evolución** de cada medida en el rango, en barras o línea; **comparación con el período anterior**, con la diferencia en porcentaje y las fechas de los dos períodos: "este mes" y "este año" se comparan con el mismo tramo del mes o del año anterior, "mes anterior" con el mes completo anterior, y los demás rangos con los días inmediatamente anteriores del mismo largo (04 §3, D-9, decisión del dueño), y **promedio por día de la semana** (cuánto se vende en promedio un jueves, un viernes y un sábado del rango; el ticket promedio, como ventas ÷ cuentas de esos días, D-10). Los días sin jornada no se muestran en la agrupación por día ni cuentan en los promedios. Cada gráfico lleva también los valores en una tabla. | E2 |
| RF-REP-10 | **Growlers**: en un rango de jornadas, cantidad, importe y litros de growlers vendidos, por variedad, separando los de envase propio y los de envase prestado, y los vendidos en el mostrador y en las cuentas de mesa. Incluye el estado de los envases (RF-GRW-06) y la lista de envases perdidos en el rango, con cliente, fecha y quién registró la pérdida (P-26). | M |

### 5.10 Growlers (`GRW`)

El local vende cerveza en **growlers**, envases de 2 litros, para llevar. Lo habitual es que el cliente traiga su envase; si no tiene, el local le **presta** uno, gratis, sin depósito ni plazo de devolución. La venta suele hacerse **en el mostrador**, por fuera de las mesas, aunque a veces se suma a la cuenta de una mesa (P-26).

| ID | Requerimiento | Prioridad |
|----|---------------|-----------|
| RF-GRW-01 | El Gerente o el Mozo debe poder registrar una **venta de mostrador**: una venta de growlers sin mesa ni nombre, con la jornada abierta (RN-01). Elige uno o más growlers (presentaciones marcadas como growler, RF-CAR-08), con su variedad y cantidad, e indica el **envase** de cada uno (RF-GRW-02). El cliente paga **en el momento**, con uno o más medios (RF-COB-03, RF-COB-04), y la venta queda cerrada: no deja ninguna cuenta abierta. Los growlers quedan Entregados, porque los llena quien los vende. Solo admite growlers; si el cliente también consume otra cosa, se abre una mesa con nombre (RN-28). | M |
| RF-GRW-02 | Al confirmar un growler, en el mostrador o en la cuenta de una mesa (RF-ATE-04), el sistema pide para cada unidad si el envase es **del cliente** o **prestado** por el local. Si es prestado, pide el **nombre y apellido** de quien se lo lleva y registra un **préstamo** por cada envase (RF-GRW-03). Lo cargado en la cuenta de una mesa es un ítem más de esa cuenta. | M |
| RF-GRW-03 | Cada **préstamo** registra: nombre y apellido del cliente, fecha y hora, quién lo prestó, la venta o el ítem del que salió, y su estado: **Prestado**, **Devuelto** o **Perdido**. Los datos del cliente se cargan en cada préstamo; no hay un registro de clientes. Por ahora los envases no están identificados: el sistema sabe cuántos tiene cada cliente, no cuáles. Más adelante cada envase tendrá un número único (P-26). | M |
| RF-GRW-04 | El Gerente o el Mozo debe poder registrar la **devolución** de un envase prestado, en cualquier jornada y aunque lo traiga otra persona: busca el préstamo por el nombre del cliente y lo marca como Devuelto, con fecha, hora y quién la registró. Si el cliente trae el envase prestado para llenarlo otra vez, se registra la devolución y la venta del llenado con un **préstamo nuevo** (RN-27). | M |
| RF-GRW-05 | El Gerente o el Mozo debe poder registrar la **pérdida** de un envase prestado (no lo devolvió, o lo devolvió roto), con una observación opcional. El préstamo queda Perdido y el envase sale del inventario. No se le cobra nada al cliente (RN-27). | M |
| RF-GRW-06 | El sistema debe mostrar el **estado de los envases** del local: total, prestados y disponibles (04 §3). El Gerente o el Mozo debe poder registrar **altas** (envases nuevos) y **bajas** (envases rotos o perdidos en el local), con cantidad y motivo. Si se presta un envase cuando no queda ninguno disponible, el sistema avisa y permite seguir, porque los envases todavía no están identificados y el inventario puede tener diferencias. | M |
| RF-GRW-07 | El sistema debe mostrar a todos los mozos y al gerente la lista de **préstamos sin devolver**: cliente, cantidad de envases, fecha del préstamo, **días que pasaron** y quién lo prestó, del más antiguo al más nuevo, con búsqueda por nombre. También el **historial de un cliente**, buscado por nombre: sus préstamos devueltos, perdidos y sin devolver. Como no hay registro de clientes, la búsqueda compara el nombre escrito, sin distinguir mayúsculas ni acentos. | M |

## 6. Requerimientos no funcionales

| ID | Categoría | Requerimiento |
|----|-----------|---------------|
| RNF-01 | Arquitectura | Aplicación web cliente-servidor, alojada en la nube en **Hostinger** (Q-01). El hosting ya está contratado (P-11) y es un **plan compartido** (P-14): la solución debe funcionar dentro de sus límites, sin procesos permanentes ni conexiones abiertas con el servidor. |
| RNF-02 | Conectividad | Funciona solo con conexión a internet (Q-27). Si se pierde la conexión, el sistema debe avisarlo claramente y no aceptar operaciones que luego no pueda registrar. |
| RNF-03 | Dispositivos | Debe usarse desde **celulares, tablets y notebooks** mediante el navegador, sin instalar aplicaciones. Diseño *mobile first*: la toma de pedidos debe ser cómoda con una mano en un celular. |
| RNF-04 | Navegadores | Versiones actuales de Chrome (Android), Safari (iOS) y Chrome o Edge en notebook. |
| RNF-05 | Actualización | No hay actualización instantánea (P-14). En la comanda de cocina y en los listados de mesas y de mesas con nombre, con sus franjas, un cambio hecho por otro usuario debe verse en **30 segundos o menos** sin acción del usuario (RF-COM-10). Al tocar "Actualizar", cualquier pantalla debe mostrar el estado vigente en **menos de 2 segundos** con conexión 4G. Ninguna actualización debe hacer perder lo que el usuario estaba haciendo (por ejemplo, un pedido en borrador). En la tablet fija de cocina, el plazo de 30 segundos se cumple solo con la pantalla encendida (S-04, QA-28). |
| RNF-06 | Rendimiento | Las operaciones habituales (abrir cuenta, confirmar pedido, cambiar estado, registrar un pago, cerrar una cuenta) deben responder en menos de 2 segundos con conexión 4G. La carta QR debe cargar en menos de 3 segundos en 4G. |
| RNF-07 | Concurrencia | Debe soportar sin degradación **hasta 6 dispositivos internos en paralelo**, el máximo confirmado por el dueño (QA-03), y 60 visitantes simultáneos de la carta QR. El máximo de clientes en el local es de unos **53**: 12 mesas × 4 personas + 5 banquetas de barra. No hay noches especiales con más gente (QA-03). |
| RNF-08 | Consistencia | Como las pantallas pueden estar desactualizadas, el servidor debe validar el estado vigente en cada operación. Dos usuarios no pueden abrir a la vez una cuenta sobre la misma mesa, ni pagar dos veces el mismo ítem, ni cerrar dos veces la misma cuenta, ni entregar dos veces la misma bebida de la franja, ni cambiar el estado de un ítem anulado. |
| RNF-09 | Seguridad | Acceso por HTTPS. Se ingresa con un **PIN de solo números, de al menos 4**, para todos los usuarios, también el Gerente; quien quiera puede usar más. Reemplaza a la contraseña de al menos 8 caracteres (QA-13) por pedido del dueño, que aceptó el riesgo de un PIN corto (P-23). Ese riesgo lo acotan el **bloqueo** por intentos fallidos seguidos (RN-25) y el límite de intentos por usuario y por dispositivo (05 §8). PIN almacenados con hash seguro. Los permisos se validan en el servidor. La carta QR no expone datos internos. |
| RNF-10 | Auditoría | Se registra usuario, rol activo, fecha y hora de **toda operación que modifica datos** (QA-15), además del inicio y cierre de sesión y el cambio de rol. Incluye, entre otras: anulaciones, pagos y su anulación, correcciones de medio de pago, devoluciones, créditos de la cuenta, cierres de cuenta, descuentos de cortesía, movimientos de caja, reapertura de cuentas, apertura y cierre de jornada, cambios de usuarios, cambios en la carta (precios, productos, presentaciones, categorías), cambios de disponibilidad, cambios en mesas, sectores y medios de pago, cambios de nombre de mesas con nombre y de alias, mesas con nombre asignadas a una mesa numerada, cuentas movidas de mesa, avisos de anulación descartados, ventas de mostrador, y préstamos, devoluciones, pérdidas y movimientos del inventario de envases de growler. |
| RNF-11 | Disponibilidad | Disponible durante el horario operativo (jueves a sábado, 19:30 a 02:00). Las tareas de mantenimiento se hacen fuera de ese horario. |
| RNF-12 | Respaldo | Copia de seguridad automática diaria de la base de datos, con retención de **7 días**, la del plan de hosting (QA-02). Además, **una vez por mes el gerente descarga una copia de la base** desde el panel del hosting y la guarda fuera del hosting (QA-02). Así se cubren los errores que se descubren después de los 7 días. |
| RNF-13 | Localización | Idioma español (Argentina). Zona horaria `America/Argentina/Buenos_Aires`. Moneda pesos argentinos (ARS), con separador de miles `.` y decimal `,`. Los importes se manejan con precisión de centavos (QA-08). |
| RNF-14 | Usabilidad | Uso en ambiente nocturno, con poca luz y en movimiento: botones grandes, buen contraste, pocos pasos por operación. Confirmación explícita antes de acciones irreversibles (registrar un pago, anular, devolver, cerrar una cuenta, cerrar la jornada). |
| RNF-15 | Identidad visual | El logo y la identidad visual se proveerán más adelante (Q-29); el diseño debe permitir incorporarlos sin rehacer pantallas. |
| RNF-16 | Mantenibilidad | La carta, las mesas, los medios de pago y los usuarios se administran desde el propio sistema, sin intervención técnica. |
| RNF-17 | Conservación | Las ventas, cobros, jornadas y registros de auditoría se conservan **indefinidamente** (P-12) y deben poder consultarse en los reportes sin límite de antigüedad. |

## 7. Reglas de negocio

| ID | Regla |
|----|-------|
| RN-01 | Solo puede haber **una jornada abierta** a la vez. Sin jornada abierta no se pueden abrir cuentas ni cargar pedidos. |
| RN-02 | Una mesa tiene como máximo **una cuenta abierta**. |
| RN-03 | Toda venta pertenece a la **jornada** en la que se cobró. La jornada se identifica por la fecha en que se abrió: lo vendido entre las 00:00 y las 02:00 del viernes pertenece a la jornada del jueves. Cada jornada pertenece a un **día de operación**: la fecha en que se abrió o, si se abrió entre las 00:00 y las 05:59, el día anterior. Así, una jornada que se cierra por error a las 00:30 del viernes y se vuelve a abrir sigue siendo parte del jueves. Un día de operación agrupa todas las jornadas que le pertenecen: las de una caja cerrada por error y vuelta a abrir, o las de distintos turnos (P-24). |
| RN-04 | No se puede cerrar la jornada si quedan cuentas abiertas: deben cerrarse o anularse. |
| RN-05 | Una cuenta se paga **por ítem**: por partes, mientras está abierta, o toda al cerrarla. Cada pago cubre ítems concretos, y su importe es la suma de esos ítems después de sus descuentos. No hay señas ni pagos que no correspondan a ítems (P-22). Hasta la versión 1.13.0, el pago era único y al final (Q-15, Q-16). |
| RN-06 | El precio de cada ítem se **congela** al confirmarse el pedido. Los cambios posteriores de precio no lo afectan. |
| RN-07 | La división de la cuenta es **informativa**: reparte el saldo pendiente en partes iguales, no altera la cuenta ni registra pagos (P-22). |
| RN-08 | Anular un ítem requiere motivo. Lo puede hacer el Gerente o cualquier Mozo, en cualquier estado del ítem, sea bebida o comida (P-21). Si el ítem está pagado, su importe se devuelve en efectivo o queda a cuenta (RF-COB-13). El dueño asume el riesgo de que algo se sirva, se anule y no se cobre. El control es el reporte de anulaciones (RF-REP-05). |
| RN-09 | Cerrar una cuenta con ítems que no están Entregados requiere una confirmación explícita; los ítems pendientes o en preparación se consideran consumidos salvo que se anulen. Los pagos a cuenta no requieren esa confirmación. |
| RN-10 | Una cuenta Cerrada o Anulada no admite cambios, salvo la reapertura por el Gerente durante la jornada en curso (RF-COB-08). **Excepción (DV-01):** en una cuenta Cerrada, sus ítems sin entregar pueden seguir pasando a En preparación, Listo y Entregado, porque no cambian ningún importe. Siguen bloqueados los pedidos nuevos, los pagos, las anulaciones, los descuentos y el cambio de nombre. La comanda muestra esos ítems con la marca "cerrada". Al cerrar la jornada, las comandas y las franjas muestran solo la jornada abierta, así que los que hayan quedado sin entregar dejan de verse. |
| RN-11 | Un producto o presentación no disponible no puede agregarse a un pedido nuevo; los ítems ya confirmados no se ven afectados. |
| RN-12 | Cada producto tiene **un único sector de preparación** (barra o cocina). |
| RN-13 | Los litros vendidos se calculan con el volumen de la presentación **vigente al momento del pedido** (se congela junto con el precio). |
| RN-14 | No hay promociones ni recargos (Q-10, P-09). El total consumido de una cuenta es la suma de los ítems no anulados menos los descuentos de cortesía. El **saldo pendiente** es lo que falta pagar de los ítems sin pagar, después de sus descuentos y, al cerrar, del descuento sobre la cuenta. |
| RN-15 | Los usuarios, roles, productos, **presentaciones**, mesas y medios de pago no se eliminan: se desactivan, para conservar el historial, y pueden reactivarse. Una presentación desactivada no se ve ni se puede pedir. Solo se descarta del todo una presentación agregada en el editor que todavía no se guardó (D-5). |
| RN-16 | Un descuento de cortesía requiere motivo, queda auditado y no puede superar su base. La base de un descuento por ítem es el importe del ítem. La de un descuento sobre la cuenta es el total consumido después de los descuentos por ítem, pagado o no. Hay como máximo un descuento por ítem y uno sobre la cuenta (QA-07). El redondeo al centavo nunca lleva el descuento por encima de su base (QA-08). El descuento sobre un ítem ya pagado queda como crédito de la cuenta, y lo que el descuento sobre la cuenta supera al saldo se devuelve en efectivo (P-22). Si un ítem con descuento se separa, el descuento se reparte en proporción a la cantidad (QA-37). No afecta la cantidad vendida ni los litros por variedad: solo el importe. |
| RN-17 | Pueden registrar pagos, cerrar cuentas y aplicar descuentos de cortesía los roles **Gerente y Mozo**. El **Cocinero no cobra**: su pantalla es la comanda de cocina y no accede a las cuentas (P-02; D-1, decisión del dueño; P-19). Cada pago queda registrado con el usuario y el rol activo, y suma a la caja de la jornada abierta. |
| RN-18 | Al reabrir una cuenta cerrada, se anula **solo lo hecho al cerrarla**: el cobro del saldo, el descuento sobre la cuenta y las devoluciones del cierre. Quedan **anulados** (fecha, hora, usuario y motivo) y dejan de sumar a la caja, al arqueo y a los reportes; no se borran. Los pagos a cuenta anteriores siguen vigentes, y el crédito devuelto al cerrar vuelve a la cuenta. Al volver a cerrarla, se registran cobro, descuento y devoluciones nuevos (QA-09, P-22). |
| RN-19 | En el dispositivo compartido (la tablet fija de cocina), cada persona inicia sesión con su propio usuario al tomar el puesto. Cuando cambia la persona, la anterior cierra sesión. Así la auditoría registra a quien realmente hizo cada operación (QA-11). |
| RN-20 | **Sin efecto desde la versión 2.3.0.** Era la excepción al mínimo de 8 caracteres para la contraseña temporal del primer gerente de producción (QA-31). Con el PIN (RNF-09) ya no hace falta: ese PIN temporal lo sigue definiendo el dueño, pero cumple el mismo mínimo que todos. El gerente sigue ingresando y cambiándolo **apenas se publica producción**, antes de difundir la dirección o el QR (P-23). |
| RN-21 | El **crédito de la cuenta** solo se usa en la misma cuenta. Ninguna cuenta se cierra con crédito: lo que no se usó se devuelve en efectivo al cerrarla (P-22). |
| RN-22 | El Gerente o cualquier Mozo puede anular un pago de una cuenta **abierta**, con motivo. El pago anulado no se borra y deja de sumar a la caja, al arqueo y a los reportes. No se anula un pago si alguno de sus ítems se anuló después de pagarlo o tiene un descuento a cuenta; en ese caso solo se puede corregir su medio de pago (RF-COB-16, QA-38). Lo cobrado al cerrar una cuenta solo se corrige reabriéndola (RN-18) (P-22). |
| RN-23 | Las **devoluciones** al cliente son siempre **en efectivo**, cualquiera haya sido el medio de pago. Restan del efectivo esperado de la jornada y de las ventas (P-22). |
| RN-24 | Una cuenta con **dinero cobrado sin devolver** (pagos vigentes menos devoluciones) no puede anularse. Antes hay que anular sus pagos (RF-COB-12), anular sus ítems con devolución en efectivo (RF-COB-13) o cerrarla (P-22). |
| RN-25 | Después de **10 intentos fallidos seguidos** de ingreso, el usuario queda **bloqueado**: mientras dura el bloqueo no entra ni con el PIN correcto. Un usuario sin el rol Gerente queda bloqueado hasta que el gerente le restablece el PIN (RF-ACC-07). Un usuario con el rol **Gerente** queda bloqueado **30 minutos** y después puede volver a intentar, para que el único gerente no quede afuera sin nadie que lo desbloquee (DV-13, opción A). Un ingreso correcto vuelve a cero la cuenta de intentos fallidos. La pantalla de ingreso avisa del bloqueo sin revelar si el PIN era correcto. El bloqueo y el desbloqueo quedan auditados (P-23). |
| RN-26 | El **nombre** de una mesa con nombre y el **alias** de una mesa numerada son de la **cuenta**, no de la mesa, y son una ayuda temporal para que el mozo identifique a los clientes. No se repiten entre las cuentas abiertas: un nombre o alias igual al de otra cuenta abierta, sin distinguir mayúsculas, se rechaza. Una mesa con nombre solo se asigna a una mesa numerada **libre** (RN-02), y conserva su nombre como alias. Al **cerrar o anular** la cuenta, el nombre o alias deja de mostrarse en los listados y en la mesa, que queda libre y sin alias. Solo sigue identificando los ítems sin entregar de esa cuenta en la comanda de cocina y en la franja "Para entregar" (RN-10), y queda en el historial de la cuenta y en la auditoría (RNF-10). Si la cuenta se reabre (RF-COB-08), recupera su nombre o alias (P-25). Si al reabrirla queda sin mesa, porque la mesa tiene otra cuenta abierta, pasa a ser una mesa con nombre. Si en ese caso no tiene nombre, o si su nombre o alias ya lo usa otra cuenta abierta, el sistema pide uno antes de reabrir y sugiere uno que el gerente puede cambiar, como "Mesa 4 (reabierta)" o "Grupo de Ana (2)" (QA-40, decisión del dueño). |
| RN-27 | **Growlers** (P-26). Hay un solo tamaño, de 2 litros, y cada llenado es de una sola variedad. El precio no cambia si el envase es del cliente o prestado. El local **no vende envases**: solo los presta, **gratis**, sin depósito, sin plazo y sin límite por cliente, aunque tenga otros préstamos sin devolver. Cada envase prestado es un préstamo. **No hay canje**: si el cliente trae el envase prestado para llenarlo, se registra su devolución y un préstamo nuevo, y los días se cuentan desde ese nuevo préstamo. Un envase perdido o roto se registra como pérdida, sin cobrarle nada al cliente. Si se anula el ítem de un growler con envase prestado, el sistema pregunta si el cliente se llevó el envase: si no se lo llevó, el préstamo se anula; si se lo llevó, sigue Prestado. |
| RN-28 | La **venta de mostrador** solo admite growlers, requiere la jornada abierta y se paga en el acto: se confirma y se cierra en una sola operación, y no queda abierta. Pertenece a la jornada en que se hizo (RN-03). Para corregirla, el gerente la reabre como cualquier cuenta cerrada (RF-COB-08); al no tener mesa ni nombre, el sistema le pide un nombre (RN-26) (P-26). |

## 8. Supuestos adoptados

Estos supuestos se adoptaron para completar la especificación. Si alguno no es correcto, se corrige en la próxima versión.

| ID | Supuesto |
|----|----------|
| S-01 | El usuario puede cambiar de rol activo durante el turno sin cerrar sesión (por ejemplo, el gerente que también hace de mozo). |
| S-02 | Normalmente, el mozo que toma un pedido de bebidas las prepara y las sirve en el momento. Cuando no sabe tirar cerveza, deja la bebida para que la prepare otro mozo (P-20, confirmado por el dueño). |
| S-03 | Las bebidas no tiradas (gaseosas, vino, etc.) se preparan o sirven en barra. |
| S-04 | Hay un dispositivo fijo en la cocina que muestra la comanda. Cada persona usa su propio usuario en él (RN-19). Durante el servicio queda enchufado y con el apagado automático de pantalla desactivado, porque con la pantalla apagada no se actualiza (QA-28, confirmado por el dueño). Desde la versión 2.0.0 no hay dispositivo fijo de barra: las bebidas pendientes se ven en el celular de cada mozo (P-20). |
| S-05 | La carta QR es solo de consulta; el cliente le pide al mozo, en la mesa o en la barra. |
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
| P-05 | La barra tiene unas 5 banquetas; el barman asigna nombres amistosos a las cuentas de barra (RF-ATE-02). Desde 2.0.0 lo hace el mozo (P-19). | 1.2.0 |
| P-07 | La carta QR muestra precios (RF-QR-02). | 1.2.0 |
| P-08 | Las medidas y volúmenes de la cerveza los edita el Gerente (RF-CAR-05). | 1.2.0 |
| P-10 | No se incluye reporte de ventas por mozo (§3.2). | 1.2.0 |
| P-12 | Los datos se conservan indefinidamente (RNF-17). | 1.2.0 |
| P-13 | Todos los roles pueden aplicar descuentos de cortesía, de cualquier porcentaje (RF-COB-10). En 1.9.0, solo los roles que cobran: el Cocinero no (D-1). | 1.2.0 |
| P-14 | El plan es compartido: no hay actualización instantánea (RF-COM-06, RNF-05). En la versión 1.4.0 se complementa con la actualización automática cada 30 segundos (P-15). | 1.2.0 |
| P-01 | Se aprueba la matriz de permisos de §4.3 sin cambios. | 1.2.1 |
| P-15 | Se activa la actualización automática cada 30 segundos en comandas de barra y cocina y en el listado de mesas (RF-COM-10, QA-05). En 1.5.0 se suma el listado de cuentas de barra. En 2.0.0 deja de existir la comanda de barra (P-20). | 1.4.0 |
| P-16 | El intervalo de actualización automática admite apagado o de 15 a 120 segundos, con aviso por encima de 30 (RF-COM-10, QA-26). | 1.7.0 |
| P-18 | Los ítems listos de cuentas ya cobradas se muestran en una franja "Para entregar", aparte del estado de las mesas (opción C, RF-COM-11). | 1.13.0 |
| P-19 | Decisión del dueño después de la puesta en marcha: **Mozo y Barman se funden en un solo rol, Mozo**, con todos los permisos de ambos. Los usuarios actuales pasan al rol Mozo, el rol Barman se desactiva y el historial conserva los roles con que se hizo cada operación (§4.1, §4.3). | 2.0.0 |
| P-20 | Decisión del dueño: las bebidas se confirman con **"Ya entregado"**, marcado por defecto, porque lo habitual es que las sirva en el momento quien las carga. Si el mozo no sabe tirar, lo desmarca y la bebida va a la franja **"Para preparar en barra"**, que ven todos los mozos; quien la prepara la marca Entregada, sin estados intermedios, y la coordinación es de palabra. **Deja de existir la pantalla de comandas de barra**, y la tablet fija queda solo en la cocina. La comida no cambia (RF-ATE-04, RF-COM-01, RF-COM-12). | 2.0.0 |
| P-21 | Decisión del dueño: **cualquier mozo anula cualquier ítem**, bebida o comida, en cualquier estado, con motivo y auditoría. El dueño asume el riesgo; el control es el reporte de anulaciones (RN-08). | 2.0.0 |
| P-22 | Decisión del dueño, porque los clientes suelen pagar por adelantado lo que piden: **pagos a cuenta por ítem**, con pago de parte de la cantidad, crédito de la cuenta usado como medio de pago a elección del mozo, devoluciones siempre en efectivo, descuento por ítem pagado a cuenta, descuento sobre la cuenta al cerrar, división informativa sobre el saldo, **cierre manual** (estado Cerrada), reapertura que anula solo el cierre, anulación de pagos por cualquier mozo y cuentas con dinero cobrado que no se anulan. Mesas y barra operan igual. El reporte de anulaciones pasa a la primera entrega (§5.7, RN-05, RN-21 a RN-24, RF-REP-05). | 2.0.0 |
| P-23 | Pedido del dueño al desarrollador durante la 2.0.0, ya en testing: se ingresa con **PIN de solo números, de al menos 4**, para todos, también el Gerente, con **bloqueo** a los 10 intentos fallidos seguidos. Quien tiene el rol Gerente espera 30 minutos en lugar de quedar bloqueado hasta que lo desbloqueen (DV-13, opción A). El dueño aceptó el riesgo de un PIN corto. RN-20 queda sin efecto (RNF-09, RF-ACC-07, RF-ACC-09, RN-25). | 2.3.0 |
| P-24 | Pedido del dueño para la segunda entrega: **reportes por día**, que juntan las jornadas de un mismo día (las de una caja cerrada por error y vuelta a abrir, o las de distintos turnos), y un **historial de rendimiento** con gráficos. El día de una jornada es la fecha en que se abrió, o el día anterior si se abrió antes de las 06:00. El detalle por día muestra la cantidad vendida de cada producto y presentación. El historial se agrupa por día, semana o mes, con evolución, comparación con el período anterior y promedio por día de la semana; las demás opciones quedan para más adelante (RN-03, RF-REP-07 a 09). | 2.4.0 |
| P-25 | Pedido del dueño para la versión en curso (2.0.0): **mesas con nombre**, que reemplazan a las cuentas de barra y sirven también para los grupos que todavía no tienen mesa. Tienen toda la operatoria de una mesa numerada, incluido el cierre, y pueden asignarse a una mesa numerada **libre**, que muestra su número y el nombre como alias. Los mozos pueden poner o cambiar el **alias** de una mesa numerada. El nombre y el alias son temporales y desaparecen al cerrar la cuenta (RF-ATE-02, RF-ATE-08, RF-ATE-11, RN-26). | 2.5.0 |
| P-26 | Pedido del dueño para la versión en curso (2.0.0): **venta de growlers** y seguimiento de los **envases prestados**. Growler único de 2 litros, ya cargado en la carta, al mismo precio con envase propio o prestado. Venta de mostrador solo de growlers, pagada en el momento y solo con la jornada abierta; también se puede cargar en la cuenta de una mesa. Préstamo gratis, sin depósito, plazo ni límite, con nombre y apellido del cliente en cada préstamo, sin registro de clientes. Sin canje: llenar un envase prestado es devolución más préstamo nuevo. Las pérdidas se registran sin cobro. Inventario de envases, todavía sin identificarlos uno por uno. Todo lo hacen el Mozo y el Gerente (§5.10, RF-CAR-08, RF-REP-10, RN-27, RN-28). | 2.7.0 |

## 10. Glosario

| Término | Definición |
|---------|------------|
| Jornada | Período de trabajo de una noche, desde que el gerente abre la caja hasta que la cierra con arqueo. Puede pasar la medianoche. |
| Día de operación | Día al que pertenecen una o más jornadas, para los reportes por día y el historial: la fecha en que se abrió cada jornada, o el día anterior si se abrió antes de las 06:00 (RN-03). |
| Cuenta | Registro del consumo de una mesa o de un cliente de barra, desde que se abre hasta que se cierra o se anula. |
| Cuenta de mesa | Cuenta asociada a una mesa del salón. |
| Mesa con nombre | Cuenta sin mesa del salón, identificada por un nombre que elige el mozo: un cliente de la barra o un grupo que todavía no tiene mesa. Se opera igual que una mesa numerada y puede asignarse a una mesa numerada libre. Reemplaza a la "cuenta de barra" de versiones anteriores (P-25). |
| Alias | Nombre temporal que el mozo le pone a la cuenta abierta de una mesa numerada, o que conserva una mesa con nombre al asignarse a una mesa numerada. Desaparece al cerrar o anular la cuenta (RN-26). |
| Growler | Envase de 2 litros en el que el local vende cerveza tirada para llevar. Es una presentación de cada cerveza tirada (RF-CAR-08). |
| Venta de mostrador | Venta de growlers sin mesa ni nombre, que se cobra en el momento y queda cerrada (RF-GRW-01, RN-28). |
| Préstamo de envase | Registro de un growler del local que se lleva un cliente que no trajo el suyo, con su nombre y apellido. Está Prestado hasta que se registra su devolución o su pérdida (RF-GRW-03). |
| Pedido | Conjunto de ítems que se confirma de una vez en una cuenta. Una cuenta puede tener varios pedidos (rondas). |
| Ítem | Línea de un pedido: producto, presentación, cantidad, precio congelado, observación, estado y si está pagado. |
| Ya entregado | Opción al confirmar un pedido con bebidas, marcada por defecto: las bebidas quedan Entregadas porque las sirve en el momento quien las cargó. |
| Franja "Para preparar en barra" | Sección arriba de los listados de mesas y de mesas con nombre con las bebidas pendientes que tiene que preparar algún mozo. |
| Comanda | Vista, en la pantalla de cocina, de los ítems de un pedido que la cocina debe preparar. Las bebidas no tienen comanda desde la versión 2.0.0. |
| Sector de preparación | Lugar donde se prepara un producto: **barra** o **cocina**. |
| Sector del salón | Zona donde están las mesas: Interior o Exterior. No confundir con sector de preparación. |
| Presentación | Variante de venta de un producto, con su propio precio y, en cerveza tirada, su volumen (por ejemplo, Pinta 500 ml). |
| Variedad | Cada cerveza tirada distinta (por ejemplo, IPA, Honey, Stout). En el sistema, cada variedad es un producto marcado como cerveza tirada. |
| Rol activo | Rol con el que el usuario está trabajando en ese momento; define qué puede hacer. |
| PIN | Clave de ingreso de cada usuario: solo números, al menos 4 (RNF-09). Reemplaza a la contraseña desde la versión 2.3.0. |
| Pago | Cobro de uno o más ítems sin pagar de una cuenta abierta, con uno o más medios. Puede hacerse en cualquier momento de la noche o al cerrar la cuenta. |
| Saldo pendiente | Lo que falta pagar de una cuenta: los ítems sin pagar, después de sus descuentos y, al cerrar, del descuento sobre la cuenta. |
| Crédito de la cuenta | Dinero ya cobrado que el cliente tiene a favor en su cuenta, por un ítem pagado que se anuló o se descontó. Se usa en pagos posteriores o se devuelve en efectivo al cerrar. |
| Devolución | Entrega de dinero al cliente, siempre en efectivo, que resta de la caja. |
| Cerrar la cuenta | Operación con la que el mozo termina la cuenta cuando el cliente se va: aplica el descuento sobre la cuenta, cobra el saldo, devuelve el crédito y libera la mesa. |
| Arqueo | Comparación, al cerrar la jornada, entre lo que el sistema espera por medio de pago y lo contado o verificado. |
| Anulación | Baja de un ítem, un pago o una cuenta con motivo registrado. No se borra: queda en el historial. |
| Descuento de cortesía | Reducción del importe de una cuenta o de un ítem, decidida por el local (por ejemplo, invitar una ronda), con motivo registrado. No es una promoción. |
| Movimiento de caja | Retiro o gasto menor de efectivo durante la jornada, con importe y motivo. |
| Carta QR | Página pública con la carta, a la que el cliente accede escaneando un código QR. |
