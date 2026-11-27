# Juan Griego (beer house): levantamiento de requerimientos

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.25 | 2026-11-27 | Analista de sistemas | Segunda ronda (Q-66, Q-67): RF-22 solo en efectivo, gerente con turno de caja en la sección 4, cuenta en deuda en el modelo conceptual, RF-30 completado con cambio de PIN, desactivación de usuarios y paso a deuda. |
| v0.24 | 2026-11-27 | Analista de sistemas | Respuestas del dueño aplicadas (Q-01 a Q-31): reapertura por mozo y gerente (RF-18), mozo marca preparado en barra (RF-08), cuenta en deuda (RF-37), turno de caja del gerente (RF-21), cobros QR y transferencia por mozo (RF-18), redondeo (RF-14, RF-20), reapertura solo en turnos abiertos, administración de usuarios (RF-29), aviso de vencimiento (RF-35), cada tirador es un producto (RF-12). Referencias a `docs/`. |
| v0.23 | 2026-11-27 | Analista de sistemas | **Tope de intentos fallidos de PIN con ventana móvil de 60 minutos** (A-18 cerrado): 10 intentos en los últimos 60 minutos, por dispositivo y por usuario. El bloqueo se libera cuando los intentos bajan de 10 (RF-32). **Cortesía** sobre un ítem o sobre la cuenta completa, con motivo (S-03, opción 3; RF-17). **Sin combos** (S-04; RF-13). **El gerente carga el menú y los precios** (P-02; RF-14). **Montos con centavos** (D-03; RF-20). Se cierran P-02, P-04 y A-18. |
| v0.22 | 2026-11-27 | Analista de sistemas | **Cambio de rol:** el usuario opera con los permisos del rol que selecciona (confirmado; A-5 cerrado). Se quita el supuesto de RF-31. **Tope de intentos por usuario aceptado** (P-32). **Respaldo diferido a una fase posterior** por decisión del dueño: RNF-07 no se cumple en esta fase, riesgo confirmado. Se cierra P-30 en esa parte. |
| v0.21 | 2026-11-27 | Analista de sistemas | El tope de intentos fallidos de PIN se cuenta por **dispositivo**, no por IP. P-31 respondida. Se agrega RF-32 con el identificador de dispositivo generado por la aplicación y guardado en el navegador. |
| v0.20 | 2026-11-27 | Analista de sistemas | Respuestas del dueño incorporadas. RF-28: PIN numérico de 4 dígitos. RF-32: sin penalización por intentos fallidos. Nuevo RF-35: sesión que vence a 1 hora de la última interacción. Nuevo RF-36: una sola sesión activa por usuario. RF-07 y RNF-04: web responsiva en la primera etapa. RNF-02 y P-22: opción A. RNF-07: retención de 6 meses y RPO de 24 horas. |
| v0.19 | 2026-11-27 | Analista de sistemas | Nuevo RNF-11: todas las funciones deben poder manejarse desde un celular. Solicitado por el dueño. |
| v0.18 | 2026-11-27 | Analista de sistemas | Los intentos fallidos de PIN se registran en la bitácora (RF-30, RF-32). Un usuario con un solo rol lo activa automáticamente (RF-33). Un mozo con turno abierto puede cerrar la sesión sin cerrar el turno (RF-34). |
| v0.17 | 2026-11-27 | Analista de sistemas | Los intentos fallidos de PIN no se penalizan (RF-32). Al iniciar sesión, el usuario elige su rol activo (RF-33). |
| v0.16 | 2026-11-27 | Analista de sistemas | Servidor en la nube (decisión del dueño). RF-23: transferencia de cuentas abiertas al cerrar el turno. Anulación de un pago en cuenta reabierta: queda como anulado, con motivo. |
| v0.15 | 2026-11-27 | Analista de sistemas | Turno general lo abre y cierra el gerente. Reapertura de cuenta con pagos registrados para corregirla (RF-18). Bitácora exclusiva del gerente (RF-30). |
| v0.14 | 2026-11-27 | Analista de sistemas | RF-03: mover una cuenta a otra mesa libre. No se permite unir ni separar mesas. Cierre de turno por mozo (RF-21, RF-23). |
| v0.13 | 2026-11-27 | Analista de sistemas | Permisos confirmados por el dueño. Administrador: sólo técnico. Gerente: control total de la operatoria. Mesero: anulaciones y descuentos. Reportes y bitácora sólo para el gerente. |
| v0.12 | 2026-11-27 | Analista de sistemas | Definidos los roles de gerente y administrador. |
| v0.11 | 2026-11-27 | Analista de sistemas | RF-31 corregido: el cambio es entre los roles asignados a un mismo usuario, sin límite de duración, y el rol de administrador no participa. |
| v0.10 | 2026-11-27 | Analista de sistemas | Nuevo RF-31: cambio de roles con registro en bitácora. Roles ampliados a administrador, gerente, mesero, barra y cocina. |
| v0.9 | 2026-11-27 | Analista de sistemas | RF-04 precisado: cada cliente de barra sin mesa tiene su propia cuenta. |
| v0.8 | 2026-11-27 | Analista de sistemas | El local no tiene UPS ni generador (P-22). No hay impresoras (RF-27). |
| v0.7 | 2026-11-27 | Analista de sistemas | Clientes: celulares y tablets Android en la primera etapa. Pantalla de cocina confirmada; pantalla de barra descartada. Sin migración de datos. Reservas y pedido por QR fuera de la v1. |
| v0.6 | 2026-11-27 | Analista de sistemas | 12 mesas en dos zonas. Operación jueves a sábado de 19:30 a 02:00. Menú mínimo. Precios sólo en pesos. Medios de pago efectivo, QR y transferencia. |
| v0.5 | 2026-11-27 | Analista de sistemas | El sistema funciona sólo con internet. Se elimina la facturación. |
| v0.4 | 2026-11-27 | Analista de sistemas | Sin impresión de comandas ni recibos. Anulaciones sin autorización del administrador. Se eliminan propinas. El sistema registra lo declarado, sin procesar cobros. |
| v0.3 | 2026-11-27 | Analista de sistemas | Ubicación: Cerrito, Entre Ríos, Argentina. Moneda: pesos argentinos (ARS). |
| v0.2 | 2026-11-27 | Analista de sistemas | Se elimina todo lo relacionado con inventario. |
| v0.1 | 2026-11-27 | Analista de sistemas | Primer borrador del levantamiento de requerimientos. |

**Estado:** aprobado por el dueño. Las preguntas abiertas están en la sección 9.

## 1. Objetivo del sistema

Gestionar la operación diaria del beer house Juan Griego: tomar pedidos en mesa, mostrar comandas a cocina, registrar cobros y ventas, y dar reportes básicos de ventas al dueño.

## 2. Alcance

**Incluido (v1):**
- Mesas y pedidos desde mesa, en dos zonas (interior y exterior).
- Cambio de cuenta de mesa a otra mesa libre.
- Cuentas de barra para clientes sin mesa.
- Menú de cerveza tirada y comidas mínimas.
- Comandas mostradas en pantalla de cocina y en el dispositivo del mozo para la barra.
- Cuenta, división de cuenta, descuentos y cortesías, y registro de cobros.
- Turnos de cada mozo dentro de un turno general del local, con cierre de caja y reporte de cierre visible en pantalla.
- Reportes básicos de ventas.
- Inicio y cierre de sesión con usuario y PIN, y elección de rol al iniciar.
- Administración técnica de la aplicación: alta de usuarios y asignación de roles.
- Cambio de rol activo entre los roles asignados a cada usuario, con los permisos del rol elegido (RF-31).
- Cliente web responsiva, accesible desde celulares y tablets Android (RF-07, RNF-04).

**Excluido (v1, evaluar después):**
- Unir o separar mesas.
- Operación sin conexión a internet.
- Facturación electrónica (ARCA) y controlador fiscal.
- Impresión de comandas, de recibos y de reportes. No hay impresoras en el local.
- Propinas: configuración y cobro.
- Procesamiento de cobros: no hay integración con QR, POS ni pasarelas de pago.
- Inventario de cualquier tipo (barriles, insumos, recetas, costos).
- Delivery y pedidos en línea (incluye apps de delivery).
- Programa de fidelización.
- Reservas y lista de espera (no son necesarias).
- Contabilidad completa, liquidación de impuestos y sueldos.
- Combos. Cada producto se vende por separado.
- Respaldo externo de datos con retención de 6 meses. Se difiere a una fase posterior por decisión del dueño (RNF-07).

**Fase 2 (posterior a la v1):**
- Pedido desde la mesa por código QR, con el cliente como usuario del sistema.
- Notebook con Windows y Chrome como cliente.
- Aplicación nativa para Android, si el proyecto tiene éxito en la v1.

## 3. Contexto operativo

- Ubicación: Cerrito, Entre Ríos, Argentina.
- Etapa: prueba de concepto.
- Mesas: **12 mesas** en dos zonas, interior y exterior, con aproximadamente 6 mesas en cada una. Además hay barra de tiradores.
- Personal: **3 personas**. Dos trabajan detrás de la barra como mozos, y una trabaja exclusivamente en cocina.
- Oferta: cerveza de barril (tiradores) en varios tamaños y un menú mínimo: empanadas, hamburguesas y papas fritas.
- Hoy no hay sistema: todo se lleva en papel. No hay migración de datos. Menú, precios y mesas se cargan desde cero.
- No hay impresoras en el local.
- El sistema depende de internet. Hay cortes de luz e internet, aunque no son frecuentes. **No hay UPS ni generador.**

## 4. Actores y roles

| Rol | Responsabilidades principales | Cambio de rol (RF-31) |
|---|---|---|
| Gerente | Control total sobre la operatoria del negocio: abre y cierra el turno general, abre su propio turno de caja (Q-05), configura menú y precios, ve reportes y bitácora, y realiza todas las operaciones de los meseros. | Sí. |
| Administrador | Sólo técnico: alta de usuarios, asignación de roles y otras operaciones técnicas de la aplicación. No opera el local. | No participa. |
| Mesero (2 personas) | Toma pedidos, envía comandas, mueve cuentas entre mesas, pide cuenta, sirve cerveza en la barra. Registra cobros, divide cuentas, aplica descuentos y cortesías, anula ítems y cierra su turno. | Sí. |
| Barra | Ve las comandas de barra y sirve cerveza. Hoy lo cubren los mozos. | Sí. |
| Cocina (1 persona) | Ve las comandas de cocina y las marca como preparadas. Trabaja exclusivamente en cocina. | Sí. |
| Cliente | No interactúa con el sistema en v1 (**[SUPUESTO]**). | No aplica. |

Los roles y sus permisos se definen en la matriz aprobada en `docs/decisiones_beer_house.md` (D-06). Un usuario puede tener uno o más roles asignados y cambiar entre ellos, y al hacerlo cambian sus permisos (RF-31).

## 5. Requerimientos funcionales

### 5.1 Mesas y cuentas de barra
- RF-01: Mostrar el plano o lista de mesas con estado: libre, ocupada, pidió cuenta, por cobrar. Organizar las mesas por zona (interior y exterior).
- RF-02: Abrir una cuenta por mesa con número de comensales.
- RF-03: Mover una cuenta a otra mesa libre. **No se permite unir ni separar mesas.** Si la mesa destino está ocupada, el sistema no permite el movimiento.
- RF-04: Para clientes sin mesa, abrir una **cuenta de barra propia**, una por cliente. Cada cuenta se identifica con un nombre o número corto que asigna el mozo al abrirla. Su cobro, saldo pendiente y cierre siguen el mismo flujo que una mesa.

### 5.2 Pedidos y comandas
- RF-05: Tomar pedidos por ítem, con cantidad, modificadores (sin hielo, con limón, sin cebolla) y notas.
- RF-06: Enrutar automáticamente cada ítem a su estación: cerveza a barra, comida a cocina.
- RF-07: Mostrar las comandas de cocina en la pantalla de cocina. Las comandas de barra se muestran en el dispositivo del mozo; no hay pantalla de barra. No hay impresión de comandas.
- RF-08: Marcar ítems como preparado o entregado, y ver el tiempo de espera por comanda. Los ítems de barra los puede marcar como preparados el mozo, además del rol barra (Q-03). El aviso al mozo de un ítem listo es visual, con sonido opcional (Q-14).
- RF-09: Enviar una segunda ronda a la misma mesa sin perder el historial.
- RF-10: Anular un ítem con motivo. Pueden hacerlo los roles de mesero y gerente. El sistema pide confirmación explícita antes de aplicar la anulación, también después de enviar el ítem a cocina o barra. La anulación es del ítem completo; si la cantidad era mayor que uno, se vuelve a pedir la cantidad correcta (Q-13). Sólo se puede anular si la cuenta no está cerrada (Q-12).

### 5.3 Cerveza tirada
- RF-11: Catálogo de cervezas de barril con tamaños de servicio (por ejemplo, 250 ml, 500 ml, 1 L o jarra) y precio por tamaño. El catálogo concreto lo carga el gerente desde la aplicación (P-02).
- RF-12: Marcar una cerveza o tirador como "fuera de servicio" y reactivarlo, sin registrar cantidades. Cada tirador es un producto; la marca de fuera de servicio se aplica al tirador (S-05, Q-31).

### 5.4 Menú y comidas
- RF-13: Menú con categorías, productos, precios y disponibilidad (agotado hoy). **No hay combos:** cada producto se vende por separado (S-04). Menú mínimo inicial: empanadas, hamburguesas y papas fritas.
- RF-14: Cambios de precio con fecha de vigencia, historial y registro de quién los hizo. Un precio nuevo entra en vigencia con el turno general siguiente (Q-25). Los precios pueden cambiar con frecuencia por inflación, así que la actualización masiva por porcentaje ayuda. El redondeo es al centavo, mitad hacia arriba, sin redondeo a múltiplos de 10 (Q-18). **Sólo el gerente puede cambiar precios y configurar el menú, incluida su carga inicial (P-02).** El administrador no tiene acceso al menú (R-06).

### 5.5 Cuenta y cobro
- RF-15: Ver la cuenta en tiempo real por mesa o por cuenta de barra.
- RF-16: Dividir cuenta: por ítem, en partes iguales, o por persona. La división es sólo una ayuda de pantalla; lo que queda registrado son los pagos (Q-19). En partes iguales, el centavo sobrante va a la primera parte (Q-18).
- RF-17: Aplicar descuentos con motivo. Pueden hacerlo los roles de mesero y gerente. No hay umbral de monto que requiera confirmación adicional. También se puede aplicar una **cortesía** (descuento del 100 %) sobre un ítem o sobre la cuenta completa, con motivo obligatorio (S-03, opción 3). Las cortesías se reportan por separado (RF-26). Una cortesía sobre la cuenta cubre el monto que había al aplicarla; las rondas posteriores se cobran normal (Q-17). No se permite una operación que deje el neto por debajo de lo pagado (Q-16).
- RF-18: Registrar el cobro de la cuenta con uno o varios medios de pago declarados por el mozo: efectivo, QR, transferencia. En efectivo, el sistema calcula el vuelto. El sistema no procesa ni valida el pago. Aplica igual a mesas y a cuentas de barra. Los cobros con QR y transferencia se registran en la cuenta del mozo responsable (Q-24).
- RF-18 (corrección): una cuenta cerrada puede reabrirse para corregirla, aunque tenga pagos registrados (mozo o gerente, con motivo obligatorio). Dentro de la cuenta reabierta, se puede anular un pago registrado, con motivo. El pago anulado queda registrado como tal, sin borrarse, y se vuelven a registrar los cobros correctos. Cada anulación de pago queda en la bitácora (RF-30).
- RF-19: Mostrar en pantalla el resumen de la cuenta antes de cerrarla.
- RF-20: Precios y cobros sólo en pesos argentinos (ARS), **con centavos** (D-03). No se muestran valores de referencia en dólar.

### 5.6 Caja y turnos
- RF-21: El turno general del local lo abre y cierra el gerente (P-25). Cada mozo abre su turno con fondo inicial dentro del turno general. El gerente también abre su propio turno de caja, con fondo inicial, dentro del turno general (Q-05).
- RF-22: Registrar movimientos de caja: ingresos, retiros, gastos. Sólo en efectivo (Q-23).
- RF-23: Cada mozo cierra su propio turno con cuadre entre lo esperado y lo contado, por medio de pago. Antes de cerrar, si tiene cuentas abiertas, las transfiere a otro mozo en turno o al gerente, indicando a cuál. Las cuentas abiertas son las que están en estado abierta, pidió cuenta o por cobrar; las cuentas en deuda no bloquean el cierre (Q-06, RF-37). Si no hay nadie en turno que pueda recibir las cuentas abiertas, el sistema no permite el cierre.

### 5.7 Reportes
- RF-24: Ventas del día, semana y mes, por categoría, producto y medio de pago declarado. **Acceso: sólo gerente.**
- RF-25: Productos más y menos vendidos. **Acceso: sólo gerente.**
- RF-26: Anulaciones, descuentos y cortesías por usuario. **Acceso: sólo gerente.**
- RF-27: Reporte de cierre de turno visible en pantalla. Su impresión es opcional y no está incluida en la v1, porque no hay impresoras en el local. El cierre de turno lo ve el mozo que lo realiza y el gerente.

### 5.8 Usuarios, sesión y seguridad
- RF-28: Usuarios con **PIN numérico de 4 dígitos** para entrar rápido en turnos. No se usan contraseñas.
- RF-29: Permisos por rol (sección 4). La alta de usuarios, la asignación y quita de roles, el cambio de PIN y la desactivación de usuarios son exclusivos del administrador (Q-27). No se desactiva a un usuario con turno abierto; si tiene sesión abierta, la sesión se cierra.
- RF-30: Bitácora de acciones sensibles: anulaciones, anulaciones de pagos, descuentos, cortesías, cambios de precio, reaperturas de cuentas, transferencias de cuentas entre mozos o gerente, cierre de caja, cambios de rol, inicio y cierre de sesión con rol elegido, intentos fallidos de PIN, límites de intentos alcanzados, alta de usuarios, asignación de roles, cambio de PIN, desactivación de usuarios, cuentas pasadas a deuda y carga de menú. Los movimientos de mesa y las transferencias de cuenta quedan en la bitácora y en el historial de la cuenta (Q-15). **Acceso: sólo gerente.**
- RF-31: **Cambio de rol activo.** Cada usuario puede tener asignados uno o más roles de los siguientes: mesero, barra, cocina y gerente. Desde la aplicación, el usuario puede cambiar su rol activo entre los roles asignados, en cualquier momento y sin límite de duración. **El usuario opera con los permisos del rol que selecciona.** El cambio no requiere la aprobación de otra persona ni volver a ingresar el PIN. El rol de administrador no participa de este cambio. Cada cambio queda en la bitácora con usuario, rol anterior, rol nuevo, fecha y hora (RF-30).
- RF-32: **Intentos fallidos de PIN.** Un PIN incorrecto no penaliza al usuario: el sistema informa el error y permite reintentar, sin esperas ni bloqueo de la cuenta. Cada intento fallido se registra en la bitácora (RF-30). Hay dos topes, ambos de **10 intentos fallidos en los últimos 60 minutos** (ventana móvil, A-18 cerrado):
  - **Tope por dispositivo:** desde un mismo dispositivo. El dispositivo se identifica con un identificador que la aplicación genera la primera vez que se abre en el navegador y guarda en él.
  - **Tope por usuario (confirmado por el dueño, P-32):** sobre un mismo usuario, sin importar el dispositivo desde el que se intenta.

  **No se usa la dirección IP**, para no bloquear a todo el personal cuando el local comparte una misma IP. Al alcanzar cualquiera de los topes, el sistema rechaza nuevos intentos desde ese dispositivo o sobre ese usuario, y registra el evento en la bitácora (`limite_intentos_pin`). El bloqueo se libera cuando los intentos de los últimos 60 minutos bajan de 10. **[RIESGO]** Un atacante que prueba nombres de usuario distintos, o que borra el identificador del navegador, sigue pudiendo repartir intentos. El personal debe saber que, si se equivoca de PIN varias veces, queda bloqueado hasta que sus intentos salgan de la ventana de 60 minutos.
- RF-33: **Elección de rol al iniciar sesión.** Al iniciar sesión, el usuario debe elegir su rol activo entre los roles asignados antes de operar. No se puede operar sin rol activo. Si el usuario tiene un solo rol, el sistema lo activa automáticamente. **Confirmado por el dueño.**
- RF-34: **Cierre de sesión con turno abierto.** Un mozo puede cerrar la sesión aunque tenga su turno abierto. El turno queda registrado como abierto y puede retomarse al volver a iniciar sesión. **Confirmado por el dueño.**
- RF-35: **Vencimiento de sesión por inactividad.** La sesión vence a **1 hora** de la última interacción del usuario. Cada acción renueva ese plazo. Al vencer, el sistema cierra la sesión, lo registra en la bitácora con motivo `vencimiento` y el turno abierto no se cierra (RF-34). **Confirmado por el dueño.** La pantalla de cocina sigue la misma regla y, al vencer, muestra un aviso visible de sesión cerrada (Q-30). Las consultas automáticas de actualización de pantalla no renuevan el plazo. Un aviso aparece 5 minutos antes del vencimiento; tocar "seguir" renueva la sesión (Q-29).
- RF-36: **Sesión única.** Un usuario sólo puede tener una sesión activa. Si inicia sesión en otro dispositivo, la sesión anterior queda invalidada, se registra con motivo `nueva_sesion` y el dispositivo anterior informa el cierre. Los pedidos y cobros ya confirmados no se pierden.
- RF-37: **Cuentas en deuda.** Cuando el cliente se va sin pagar, el gerente pasa la cuenta a estado deuda, con motivo obligatorio. La cuenta sale de la mesa, que queda libre, y pasa a la lista de deudas. Las deudas no bloquean el cierre de turnos (Q-04, Q-06). El cobro posterior de una deuda queda pendiente de definir (Q-45).
- RF-38: **Reporte de saldos y deudas**, sólo para el gerente, con los saldos pendientes y las deudas (Q-26).

## 6. Arquitectura y requerimientos no funcionales

**Arquitectura cliente/servidor:**
- Un servidor central guarda los datos (mesas, cuentas, pedidos, cobros, usuarios) y es la única fuente de verdad.
- El servidor está en la nube (decisión del dueño).
- Los clientes consumen el servidor por internet. En la primera etapa, una web responsiva usada desde celulares y tablets Android. En una etapa posterior, notebook con Windows y navegador Chrome.
- La pantalla de cocina es un cliente en tablet o celular fijo en la cocina. Los mozos ven las comandas de barra en su propio dispositivo.
- Todos los clientes necesitan conexión permanente. No hay almacenamiento local para operar sin internet.
- Las pantallas se actualizan consultando al servidor a intervalos fijos, no con una conexión abierta permanente. El intervalo exacto se ajusta en la prueba de concepto.

**Requerimientos no funcionales:**
- RNF-01 Dependencia de internet: el sistema requiere conexión para operar. Ante una caída, cada cliente debe mostrar un aviso claro, no perder los pedidos ya confirmados y reanudar al recuperar la conexión.
- RNF-02 Continuidad ante cortes de luz: el local no tiene UPS ni generador, así que un corte de luz deja sin conexión a los clientes locales. El servidor en la nube no pierde datos por un corte en el local. **El local asume que durante un corte no se registran pedidos ni cobros (opción A, P-22).**
- RNF-03 Usabilidad: un mesero nuevo debe poder tomar un pedido tras una breve capacitación. Botones grandes, pocos pasos.
- RNF-04 Dispositivos: en la primera etapa, celulares y tablets Android de gama media, usando la web responsiva. En una etapa posterior, notebook con Windows y navegador Chrome. **[SUPUESTO]**
- RNF-05 Rendimiento: confirmar un pedido en menos de 2 segundos en condiciones normales de red.
- RNF-06 Idioma y moneda: español rioplatense, pesos argentinos (ARS).
- RNF-07 Respaldo: copia de seguridad diaria automática y recuperable. **Retención de 6 meses. Pérdida máxima aceptable de datos (RPO): 24 horas.** **Diferido a una fase posterior por decisión del dueño.** En esta fase no se cumple la retención de 6 meses ni el respaldo externo: el dueño asume el riesgo de pérdida de datos ante una falla del servicio de alojamiento. Se confirma por escrito antes de la operación. El plan de alojamiento incluye respaldos diarios de la plataforma, pero su retención y su restauración no están bajo control del equipo, así que no reemplazan este requisito.
- RNF-08 Costo: bajo costo mensual de operación y de licencias. **[SUPUESTO]**
- RNF-09 Trazabilidad: toda venta, anulación y movimiento de caja queda registrado con fecha, hora y usuario.
- RNF-10 Disponibilidad: el sistema debe estar disponible durante el horario de operación. La referencia es jueves a sábado de 19:30 a 02:00 (hora local). El mantenimiento se programa fuera de esa franja.
- RNF-11 Operación desde celular: todas las funciones deben poder usarse desde un celular, aunque algunas estén pensadas para tablet o notebook. La disposición de los componentes se adapta a la pantalla del celular, sin que se pierda ninguna función. **Solicitado por el dueño.**
- RNF-12 Entrega: el sistema se entrega a un tercero con especificación completa (requerimientos, casos de uso, DER, arquitectura, diseño para el desarrollador, contrato de API, script de base de datos, criterios de aceptación y procedimientos de despliegue, y de respaldo cuando se retome).

## 7. Integraciones y requisitos externos

- Pantalla de cocina: cliente del servidor, en tablet o celular fijo ubicado en la cocina (P-11 confirmada).
- Impresoras: no hay en el local ni están en el alcance de la v1.
- Cobros: no hay integración con QR, POS ni pasarelas de pago. El sistema sólo registra lo declarado por el mozo (RF-18).
- Facturación: fuera de alcance. No hay integración con ARCA ni con controlador fiscal.
- Migración de datos: no aplica. No hay sistema previo.
- Hosting: Hostinger Business, con Node.js (confirmado). Base de datos MariaDB 11.8.9 (verificada con `SELECT VERSION();`).

## 8. Datos principales (modelo conceptual)

- Mesa (número, zona interior o exterior, estado)
- Cuenta (mesa o cuenta de barra con nombre o número corto, mesero, comensales, estado (incluido deuda, RF-37), totales, moneda ARS, historial de reaperturas y transferencias)
- Pedido / Ítem de pedido (cuenta, producto, cantidad, modificadores, estación, estado, anulación con motivo y usuario)
- Producto (categoría, nombre, precio, tamaños, estación, disponibilidad, historial de precios). Sin combos.
- Descuento o cortesía (cuenta o ítem, tipo, monto, motivo, usuario)
- Pago declarado (cuenta, medio: efectivo, QR o transferencia; monto; vuelto si corresponde; usuario que registra; estado: vigente o anulado, con motivo)
- Turno general (fecha, apertura y cierre por el gerente) y turno de mozo (mozo, fondo inicial, movimientos, cierre, cuadre, estado abierto o cerrado), vinculado al turno general
- Usuario (nombre, PIN de 4 dígitos, roles asignados, rol activo elegido al iniciar sesión)
- Sesión (usuario, rol activo, inicio, última interacción, cierre por vencimiento, cierre manual o invalidación por nueva sesión, dispositivo)
- Bitácora (acción, usuario, identificador de dispositivo, fecha, detalle; incluye cambios de rol, intentos fallidos de PIN y límites alcanzados)

## 9. Preguntas abiertas para el dueño

**Respondidas**
- P-01: 12 mesas en dos zonas, interior y exterior, aproximadamente 6 en cada una. (Sección 3.)
- P-02: **El gerente carga el menú y los precios desde la aplicación.** El administrador no tiene acceso al menú. (RF-11, RF-14.)
- P-03: Dos mozos que atienden la barra y un cocinero exclusivo. (Sección 4.)
- P-04: **Cerrada.** El horario y el pico de demanda no son necesarios para la definición. La carga real se mide en la prueba de concepto. (RNF-10.)
- P-05: Menú mínimo: empanadas, hamburguesas y papas fritas.
- P-06: Precios sólo en pesos. (RF-20.)
- P-07: Medios de pago: efectivo, QR y transferencia. (RF-18.)
- P-10: Usuarios con celulares y tablets Android. Notebook con Windows y Chrome en una etapa posterior. (RNF-04.)
- P-11: Sí, cocina tiene un lugar fijo para una tablet o pantalla. (RF-07.)
- P-12: No hay UPS ni generador. Hay cortes de luz e internet, aunque no son frecuentes. (Sección 3, RNF-02.)
- P-13: Hoy se trabaja sólo con papel. (Sección 3.)
- P-15: Anulaciones y descuentos: mesero y gerente. No hay umbral de monto. (RF-10, RF-17.)
- P-16: No son necesarias reservas ni lista de espera. (Sección 2.)
- P-17: Pedido por QR desde la mesa es una opción, pero para una segunda etapa. (Sección 2, fase 2.)
- P-18: El reporte de cierre de turno debe poder verse. Imprimirlo es opcional. (RF-27.)
- P-19: Los mozos cobran y cierran caja. (RF-18, RF-23.)
- P-20: Alcanza con que el mozo vea la comanda en su dispositivo; no hace falta pantalla de barra. (RF-07.)
- P-21: No hay impresoras. Los reportes deben verse en pantalla. (Sección 7, RF-27.)
- P-22: El local no registra pedidos ni cobros durante un corte de luz o internet (opción A). (RNF-02.)
- P-23: Gerente: responsable de toda la operatoria del local. Administrador: permisos técnicos de la aplicación. (Sección 4.)
- P-24: Permisos operativos. Administrador: sólo técnico. Gerente: control total sobre la operatoria, incluidos precios, menú y reportes. (RF-14, RF-24 a RF-26, RF-29.)
- P-25: El turno general lo abre y cierra el gerente. (RF-21.)
- P-26: Ubicación del servidor: en la nube. (Sección 6.)
- P-27: Usuario con un solo rol: se activa automáticamente al iniciar sesión. (RF-33.)
- P-28: La sesión vence a 1 hora de la última interacción. Una sola sesión activa por usuario. (RF-35, RF-36.)
- P-29: Todas las funciones deben poder usarse desde un celular, con la disposición adaptada. (RNF-11.)
- P-30: Retención de respaldos de 6 meses. Pérdida máxima aceptada: 24 horas. **La retención y el respaldo externo se difieren a una fase posterior** (RNF-07). Riesgo confirmado por el dueño.
- P-31: El tope de intentos de PIN se cuenta por dispositivo, no por IP. (RF-32.)
- P-32: Tope de intentos por usuario, sin penalizarlo, aceptado. (RF-32.)
- Q-01 a Q-31 de `exchanges/consultas_documentacion_beer_house.md`: respuestas del dueño aplicadas en la v0.24. Pendientes: Q-32, Q-37, Q-40, Q-45, Q-46 y Q-47 (ver `exchanges/respuestas_consultas_beer_house.md`).
- A-5: Cambio de rol: el usuario opera con los permisos del rol que selecciona. (RF-31.)
- A-18: **Cerrada.** Tope de 10 intentos fallidos en los últimos 60 minutos, con ventana móvil. (RF-32.)
- S-03: **Cerrada.** Cortesía sobre un ítem o sobre la cuenta completa, con motivo obligatorio. (RF-17, RF-26.)
- S-04: **Cerrada.** No hay combos. (RF-13.)
- D-03: **Cerrada.** Montos con centavos. (RF-20.)
- Intentos fallidos de PIN: no penalizan al usuario. Tope de 10 en los últimos 60 minutos por dispositivo y por usuario. (RF-32.)
- PIN: numérico de 4 dígitos. (RF-28.)
- Elección de rol al iniciar sesión: obligatoria. (RF-33.)
- Cierre de sesión con turno abierto: permitido; el turno queda abierto. (RF-34.)
- Cuentas de barra: cada cliente sin mesa tiene su propia cuenta. (RF-04.)
- Cambio de rol activo entre los roles asignados a cada usuario, sin límite de duración, sin aprobación de otra persona, sin nuevo PIN y sin participación del administrador. (RF-31.)
- Unir y separar mesas: no se permiten. Sólo se mueve una cuenta a otra mesa libre. (RF-03.)
- Cierre de turno por mozo, dentro del turno general. Cada mozo es responsable de su turno. (RF-21, RF-23.)
- Cuentas abiertas al cerrar el turno: se transfieren a otro mozo en turno o al gerente, indicando a cuál. (RF-23.)
- Corrección de cuentas: se permite reabrir una cuenta con pagos registrados para corregirla, y el pago anulado queda registrado sin borrarse. (RF-18.)
- Bitácora: acceso sólo para el gerente. (RF-30.)

**Pendientes**
- P-08: Sin respuesta: el negocio está en etapa inicial y no puede responder todavía.
- P-14: Problemas actuales. Dependen de la prueba de concepto; aún no se sabe.

## 10. Próximos pasos

1. Validar RNF-11 con una prueba en celular de las pantallas de mesas, pedido y cierre de turno.
2. Hacer un recorrido de observación en horario de servicio para medir tiempos y flujo real (P-14).
3. Priorizar requerimientos (MoSCoW) y cerrar el alcance de la v1.
4. Redactar pruebas de aceptación y definir el prototipo de pantallas.
