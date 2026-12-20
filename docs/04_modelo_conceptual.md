# Juan Griego Beer House — Modelo conceptual

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-27 | Claude (analista funcional)  | Versión inicial del modelo conceptual. |
| 1.1.0   | 2026-11-27 | Claude (analista funcional)  | Agrega la entidad DESCUENTO (P-06). MOVIMIENTO_CAJA deja de ser deseable (P-04). PAGO registra usuario y rol (P-02). Actualiza los cálculos derivados. |
| 1.1.1   | 2026-11-27 | Claude (analista funcional)  | CUENTA: la referencia de barra pasa a llamarse nombre amistoso y puede cambiarse (P-05). Agrega la conservación indefinida de los datos (P-12). |
| 1.2.0   | 2026-11-27 | Claude (analista funcional)  | Aplica QA-09: PAGO y DESCUENTO con atributos de anulación, y cálculos derivados que excluyen lo anulado. Aplica QA-12: USUARIO con la marca de contraseña temporal. |
| 1.2.1   | 2026-11-27 | Claude (analista funcional)  | Aplica QA-03: el dueño confirma hasta 6 dispositivos internos en paralelo (§4). |
| 1.3.0   | 2026-11-27 | Claude (analista funcional)  | Aplica QA-07 y QA-08: combinación, base y redondeo de los descuentos (DESCUENTO, §3). Aplica QA-03: máximo de 53 clientes simultáneos, sin noches especiales, y máximo derivado de cuentas abiertas a la vez (§4). Aplica QA-06: cálculo de la división en partes iguales (§3). |
| 1.4.0   | 2026-11-28 | Claude (analista funcional)  | Agrega la entidad CONFIGURACION (QA-26, RF-ACC-11) y la §5, Datos iniciales, que genera el script de carga inicial en producción y en testing (QA-23, RF-ACC-10). |
| 1.4.1   | 2026-11-28 | Claude (analista funcional)  | §5: el dueño confirma la distribución de mesas (1 a 6 en Interior, 7 a 12 en Exterior) y que la carta la carga el gerente. |
| 1.4.2   | 2026-11-28 | Claude (analista funcional)  | Aplica QA-30 (consultas de arquitectura, ronda 3): las filas "Productos activos en la carta", "Banquetas en la barra" y "Conservación de datos" vuelven a la tabla de §4. §5, fila USUARIO: la contraseña temporal la genera el técnico y el script la guarda solo cifrada, en línea con 05 DA-18. Sin cambios de significado. |
| 1.4.3   | 2026-11-28 | Claude (analista funcional)  | §5, fila USUARIO: la contraseña temporal del primer gerente la define el dueño, como excepción (QA-31, RN-20). |
| 1.4.4   | 2026-11-28 | Claude (analista funcional)  | PAGO: los registran el Gerente, el Mozo o el Barman; el Cocinero no cobra (D-1, RN-17). |
| 1.5.0   | 2026-11-28 | Claude (analista funcional)  | PRESENTACION: se desactiva, no se elimina (D-5), y la disponibilidad no se reinicia sola (D-3). USUARIO: reactivación (D-6) y nombre de usuario en minúsculas, único sin distinguir mayúsculas (D-7). |
| 1.6.0   | 2026-11-28 | Claude (analista funcional)  | §5: la carga inicial de testing trae solo los datos de la tabla, sin carta ni otros usuarios, y se repite vaciando la base (DV-03, decisión del dueño). |
| 2.0.0   | 2026-11-29 | Claude (analista funcional)  | Cambio de operatoria decidido por el dueño (01 P-19 a P-22). ROL: el Barman se funde en el Mozo y queda desactivado (P-19). CUENTA: estado Cerrada en lugar de Cobrada, y cierre en lugar de cobro (P-22). ITEM: pago que lo cubre, separación por pago o anulación parcial, destino del importe al anular un ítem pagado, y bebidas que pasan de Pendiente a Entregado o nacen Entregadas (P-20, P-22). PAGO pasa a ser el acto de pago, de tipo A cuenta o Cierre, con la nueva PAGO_MEDIO para sus medios, incluido el crédito de la cuenta. DESCUENTO: a cuenta cuando es sobre un ítem pagado. Nueva entidad DEVOLUCION. §3: total consumido, saldo pendiente, crédito, ventas netas de devoluciones y efectivo esperado con devoluciones. §5: roles iniciales. Nueva §6, paso de la versión 1.x a la 2.0.0 en producción. |
| 2.1.0   | 2026-11-29 | Claude (analista funcional)  | Aplica las respuestas a la ronda 6 de arquitectura y a DV-07, decididas por el dueño. QA-35: §6 pasa a ser el paso de la 1.x a la 2.0.0 en el sitio de testing; producción no tiene datos, y los datos de operación de testing se descartan. QA-36: §3, nuevo cálculo de lo que se devuelve o acredita al anular un ítem pagado, que corrige el crédito. QA-37: ITEM y DESCUENTO, reparto proporcional del descuento al separar. QA-38: PAGO, cuándo no se anula, y PAGO_MEDIO con la corrección del medio. DV-07: CUENTA, anulación "sin consumo". |
| 2.2.0   | 2026-11-29 | Claude (analista funcional)  | Adapta el modelo a lo construido en testing por pedido del dueño (01 P-23). USUARIO: PIN en lugar de contraseña, intentos fallidos seguidos y bloqueo (RN-25). §5: el PIN temporal del primer gerente de producción ya no es una excepción (RN-20). |
| 2.3.0   | 2026-11-29 | Claude (analista funcional)  | Reportes por día e historial (01 P-24). JORNADA: pertenece a un día de operación, que se calcula. §3: día de operación, sumas y ticket promedio de un día o período, cantidad por producto en un día, promedio por día de la semana y diferencia con el período anterior. |
| 2.4.0   | 2026-12-03 | Claude (analista funcional)  | Mesas con nombre y alias (01 P-25). CUENTA: sin el atributo tipo (Mesa / Barra); la mesa queda vacía mientras es una mesa con nombre, y el nombre amistoso pasa a ser el nombre o alias, único entre las cuentas abiertas, que se conserva para el historial pero deja de mostrarse al cerrar (RN-26). |
| 2.5.0   | 2026-12-03 | Claude (analista funcional)  | Aplica las consultas del diseñador en la entrega de prototipos 4. D-9, decisión del dueño: §3, nueva fila "Período anterior", que depende del atajo elegido. D-10: §3, el ticket promedio por día de la semana es ventas ÷ cuentas de esos días. |
| 2.6.0   | 2026-12-20 | Claude (analista funcional)  | Venta de growlers y préstamo de envases (01 P-26). PRESENTACION: es growler. CUENTA: de mostrador, para la venta de mostrador, que nace Cerrada. ITEM: envase (propio o prestado). Nuevas entidades PRESTAMO_ENVASE y MOVIMIENTO_ENVASES, también en el diagrama. §3: ticket promedio sin las ventas de mostrador, ventas de mostrador, envases prestados, total y disponibles, días de un préstamo y growlers vendidos. |

---

Este modelo describe las **entidades del negocio** y sus relaciones. No es un diseño de base de datos: tipos, claves, índices y normalización los define el arquitecto o el desarrollador.

## 1. Diagrama

```mermaid
erDiagram
    USUARIO ||--o{ USUARIO_ROL : tiene
    ROL ||--o{ USUARIO_ROL : asignado
    USUARIO ||--o{ SESION : inicia
    ROL ||--o{ SESION : "rol activo"

    SECTOR_SALON ||--o{ MESA : agrupa
    CATEGORIA ||--o{ PRODUCTO : agrupa
    PRODUCTO ||--|{ PRESENTACION : "se vende como"

    JORNADA ||--o{ CUENTA : contiene
    MESA ||--o{ CUENTA : "se atiende en"
    CUENTA ||--o{ PEDIDO : recibe
    PEDIDO ||--|{ ITEM : contiene
    PRESENTACION ||--o{ ITEM : "pedida como"
    CUENTA ||--o{ PAGO : "se paga con"
    PAGO |o--o{ ITEM : cubre
    PAGO ||--|{ PAGO_MEDIO : "se compone de"
    MEDIO_PAGO ||--o{ PAGO_MEDIO : usado
    CUENTA ||--o{ DESCUENTO : "recibe"
    ITEM |o--o{ DESCUENTO : "puede recibir"
    CUENTA ||--o{ DEVOLUCION : "devuelve"
    ITEM |o--o{ DEVOLUCION : "origen posible"
    ITEM ||--o{ PRESTAMO_ENVASE : "growler con envase prestado"
    USUARIO ||--o{ MOVIMIENTO_ENVASES : registra
    JORNADA ||--o{ MOVIMIENTO_CAJA : registra
    JORNADA ||--o{ ARQUEO_DETALLE : "cierra con"
    MEDIO_PAGO ||--o{ ARQUEO_DETALLE : "por medio"

    USUARIO ||--o{ PEDIDO : carga
    USUARIO ||--o{ REGISTRO_AUDITORIA : genera
```

## 2. Entidades

### Acceso

| Entidad | Atributos principales | Notas |
|---------|----------------------|-------|
| **USUARIO** | nombre, nombre de usuario, PIN (hash), PIN temporal (sí/no), intentos fallidos seguidos, bloqueo (hasta que le restablezcan el PIN, o hasta una fecha y hora), activo | Nunca se elimina (RN-15); se desactiva y puede reactivarse (D-6). Con PIN temporal, o con una contraseña con letras de antes del PIN, debe elegir un PIN al ingresar (RF-ACC-09). A los 10 intentos fallidos seguidos queda bloqueado: hasta que el gerente le restablece el PIN o, si tiene el rol Gerente, por 30 minutos (RN-25). El nombre de usuario se guarda en minúsculas, sin espacios, y es único sin distinguir mayúsculas (D-7). |
| **ROL** | nombre: Gerente, Mozo, Cocinero; activo | Catálogo fijo. Desde la versión 2.0.0, el rol **Barman** queda desactivado: no se asigna ni se elige, pero los registros anteriores lo conservan (P-19, §6). |
| **USUARIO_ROL** | usuario, rol | Un usuario tiene uno o más roles activos. |
| **SESION** | usuario, rol activo, inicio, último uso | El rol activo puede cambiar durante la sesión (S-01). |

### Carta

| Entidad | Atributos principales | Notas |
|---------|----------------------|-------|
| **CATEGORIA** | nombre, orden, activa | |
| **PRODUCTO** | nombre, descripción, categoría, sector de preparación (barra / cocina), es cerveza tirada, foto, activo, disponible | Cada variedad de cerveza es un producto con "es cerveza tirada" = sí. El sector define el circuito del ítem: barra (bebida, sin estados de preparación) o cocina (P-20). |
| **PRESENTACION** | producto, nombre, precio, volumen en ml (obligatorio si es cerveza tirada), es growler (sí/no, solo en cerveza tirada), orden, activa, disponible | Las presentaciones growler se venden en el mostrador y piden el envase al pedirse (RF-CAR-08, P-26). Todo producto activo tiene al menos una activa. No se elimina: se desactiva y puede reactivarse, porque los ítems pedidos la referencian (RN-15, D-5). "Disponible" no se reinicia solo (D-3). |

### Salón

| Entidad | Atributos principales | Notas |
|---------|----------------------|-------|
| **SECTOR_SALON** | nombre (Interior, Exterior), orden, activo | |
| **MESA** | número o nombre, sector, activa | Estado libre/ocupada derivado de si tiene una cuenta abierta. |

### Operación

| Entidad | Atributos principales | Notas |
|---------|----------------------|-------|
| **JORNADA** | fecha (de apertura), apertura (fecha y hora, usuario), efectivo inicial, cierre (fecha y hora, usuario), estado (Abierta / Cerrada), observación del cierre | Solo una abierta (RN-01). Pertenece a un **día de operación**, que se calcula y no se carga (§3, RN-03). |
| **CUENTA** | jornada, mesa (vacía mientras es una mesa con nombre), nombre o alias (obligatorio sin mesa, opcional con mesa; único sin distinguir mayúsculas entre las cuentas abiertas; modificable mientras está abierta), de mostrador (sí/no), estado (Abierta / Cerrada / Anulada), pidió la cuenta (sí/no), apertura (fecha, hora, usuario), cierre (fecha, hora, usuario), anulación (motivo, usuario) | Una cuenta **sin mesa** es una **mesa con nombre**, que reemplaza a la cuenta de barra de versiones anteriores. Una cuenta **con mesa** es de una mesa numerada, y su nombre, si tiene, es su **alias** (P-25). Las dos se operan igual (P-22). Una mesa con nombre puede pasar a tener mesa, asignándose a una mesa numerada libre, y su nombre queda como alias. Una cuenta con mesa no vuelve a quedar sin mesa (RF-ATE-08). El nombre o alias se conserva en la cuenta cerrada o anulada para el historial y la auditoría, pero deja de mostrarse en la operación (RN-26). Sigue Abierta hasta que se cierra a mano, aunque no tenga nada sin pagar (RF-COB-05). "Cerrada" reemplaza a "Cobrada". Una cuenta sin ítems vigentes ni dinero cobrado sin devolver puede quedar Anulada con el motivo "Cuenta sin consumo", por el Mozo o el Gerente (RF-COB-07, DV-07). Una **venta de mostrador** es una cuenta sin mesa ni nombre que solo tiene growlers y nace Cerrada, con su pago (RF-GRW-01, RN-28). No cuenta como cuenta cerrada en los reportes. Si el gerente la reabre, toma un nombre y queda como mesa con nombre (RN-26). |
| **PEDIDO** | cuenta, usuario, rol activo, fecha y hora de confirmación, ya entregado (sí/no) | Agrupa los ítems confirmados juntos (una ronda). "Ya entregado" registra la opción elegida al confirmar y solo afecta a los ítems de barra (RF-ATE-04). |
| **ITEM** | pedido, presentación, cantidad, **precio unitario congelado**, **volumen ml congelado**, nombre del producto y de la presentación al momento del pedido, sector de preparación, observación, estado (Pendiente / En preparación / Listo / Entregado / Anulado), hora de cada cambio de estado y usuario que lo entregó, **pago** que lo cubre (vacío si está sin pagar), ítem de origen (si surgió de separar otro), motivo y usuario de anulación, destino del importe al anularlo pagado (Devolución / Crédito), envase (Propio / Prestado, solo en growlers) | Precio y volumen se congelan al confirmar (RN-06, RN-13). Los ítems en borrador no se persisten. Los de barra van de Pendiente a Entregado, o nacen Entregados con "Ya entregado"; los de cocina siguen todos los estados (P-20). Al pagar o anular **parte de la cantidad**, el ítem se separa en dos con los mismos datos y la cantidad repartida (RF-COB-01, CU-13 1b). Si tiene descuento, el descuento también se separa, en proporción a la cantidad (DESCUENTO, QA-37). Un ítem está pagado si lo cubre un pago no anulado. |
| **DESCUENTO** | cuenta, ítem (opcional: vacío si es sobre la cuenta), tipo (Porcentaje / Importe), valor, importe resultante, a cuenta (sí/no), motivo, usuario, rol activo, fecha y hora, anulación (sí/no, fecha y hora, usuario, motivo) | Descuento de cortesía (RF-COB-10, RN-16). Por cuenta: como máximo uno sin ítem (sobre la cuenta) y uno por cada ítem (QA-07). El importe resultante se guarda redondeado al centavo (QA-08). El de un ítem sin pagar reduce lo que falta pagar de ese ítem. El de un ítem ya pagado es **a cuenta**: su importe pasa al crédito de la cuenta. El descuento sobre la cuenta se fija al cerrarla y se anula si la cuenta se reabre (RN-18). Si el ítem se separa, su descuento se reparte entre las dos partes en proporción a la cantidad: un porcentaje queda igual en ambas, y un importe fijo se reparte por unidades, con el centavo que sobra en la parte que sigue sin pagar o sin anular (QA-37). |
| **PAGO** | cuenta, tipo (A cuenta / Cierre), importe, usuario, rol activo, fecha y hora, anulación (sí/no, fecha y hora, usuario, motivo) | Acto de pago de uno o más ítems (RF-COB-01). "A cuenta" se registra con la cuenta abierta; "Cierre" es el cobro del saldo al cerrar (RF-COB-05). El importe es la suma de los ítems que cubre, después de sus descuentos por ítem; en el de cierre, menos el descuento sobre la cuenta. Los registran el Gerente o el Mozo (RN-17). Un pago a cuenta lo anula el Gerente o el Mozo con la cuenta abierta (RN-22), salvo que alguno de sus ítems se haya anulado después o tenga un descuento a cuenta (QA-38); el de cierre se anula al reabrir la cuenta (RN-18). Al anularse, sus ítems vuelven a quedar sin pagar. |
| **PAGO_MEDIO** | pago, medio de pago o **crédito de la cuenta**, importe, monto recibido (efectivo, opcional) | Un pago puede usar varios medios, cuya suma es el importe del pago (RF-COB-03). El crédito de la cuenta no es un medio de caja: no entra en el arqueo ni en las ventas por medio (RF-COB-02). Con la cuenta abierta, los medios de caja de un pago se pueden **corregir** sin anular el pago ni tocar sus ítems, con motivo y con los medios anteriores registrados (RF-COB-16, QA-38). Cómo se guarda la corrección lo define el arquitecto. |
| **DEVOLUCION** | cuenta, jornada, importe, origen (Anulación de ítem pagado / Crédito sin usar al cierre / Exceso del descuento sobre la cuenta), ítem (si el origen es una anulación), motivo, usuario, rol activo, fecha y hora, anulación (sí/no, fecha y hora, usuario, motivo) | Siempre **en efectivo** (RN-23). Resta del efectivo esperado y de las ventas. Las de origen cierre se anulan si la cuenta se reabre (RN-18). |
| **MEDIO_PAGO** | nombre (Efectivo, Débito, QR, Mercado Pago, Transferencia), es efectivo, activo | |
| **MOVIMIENTO_CAJA** | jornada, tipo (Retiro / Gasto), importe, motivo, usuario, fecha y hora, anulado (sí/no, motivo) | RF-CAJ-07, CU-20. |
| **PRESTAMO_ENVASE** | ítem del growler que lo originó, nombre y apellido del cliente, fecha y hora, usuario y rol que lo prestó, estado (Prestado / Devuelto / Perdido / Anulado), devolución (fecha, hora, usuario), pérdida (fecha, hora, usuario, observación) | Un préstamo por cada envase del local que se lleva un cliente (RF-GRW-03, RN-27). El cliente es solo un nombre: no hay entidad cliente. Se anula si se anula el ítem y el cliente no se llevó el envase. Una devolución o una pérdida registradas por error se deshacen y vuelven a Prestado, con auditoría (CU-26 3b). Más adelante tendrá el número del envase (P-26). |
| **MOVIMIENTO_ENVASES** | tipo (Alta / Baja), cantidad, motivo, usuario, fecha y hora | Altas (envases nuevos) y bajas (rotos o perdidos en el local) del inventario de envases (RF-GRW-06). Las pérdidas de envases prestados se registran en PRESTAMO_ENVASE, no aquí. |
| **ARQUEO_DETALLE** | jornada, medio de pago, esperado, contado, diferencia | Se genera al cerrar la jornada. |

### Configuración

| Entidad | Atributos principales | Notas |
|---------|----------------------|-------|
| **CONFIGURACION** | tiempo de inactividad (minutos), intervalo de actualización automática (segundos, o apagado) | Un único registro. Lo modifica el Gerente (RF-ACC-11, CU-21). Intervalo: apagado, o de 15 a 120 segundos (RF-COM-10). |

### Auditoría

| Entidad | Atributos principales | Notas |
|---------|----------------------|-------|
| **REGISTRO_AUDITORIA** | fecha y hora, usuario, rol activo, operación, entidad afectada, detalle (valor anterior y nuevo cuando aplique), motivo | Cubre las operaciones listadas en RNF-10. |

## 3. Cálculos derivados

En todos los cálculos se excluye lo anulado: ítems, pagos, descuentos y devoluciones.

| Dato | Cálculo |
|------|---------|
| Importe de un ítem | Cantidad × precio unitario congelado. |
| Importe a pagar de un ítem | Importe del ítem − su descuento por ítem, si no es a cuenta. |
| Total bruto de una cuenta | Σ importe de sus ítems no anulados. |
| Subtotal tras descuentos por ítem | Total bruto − Σ importe de los descuentos por ítem. |
| Descuento sobre la cuenta | Si es porcentaje: redondeo al centavo de (subtotal tras descuentos por ítem × porcentaje), sin superar ese subtotal. Si es importe fijo: el importe, sin superar ese subtotal (QA-07, QA-08). Se calcula sobre todo lo consumido, pagado o no (P-22). |
| Total consumido | Subtotal tras descuentos por ítem − descuento sobre la cuenta. |
| Pagado | Σ importe de los pagos de la cuenta. |
| Importe a devolver o acreditar al anular un ítem pagado | Importe a pagar del ítem (lo que se pagó por él) − su descuento a cuenta, si tiene. Así el cliente recupera exactamente lo que pagó: lo que ya se le acreditó por el descuento no se vuelve a dar (QA-36). Rige para "Devolver en efectivo" y para "Dejar a cuenta". |
| Crédito de la cuenta | Σ importe a devolver o acreditar de los ítems pagados que se anularon con destino Crédito + Σ descuentos a cuenta − Σ crédito usado en PAGO_MEDIO − Σ devoluciones de origen "crédito sin usar". |
| Sin pagar | Σ importe a pagar de los ítems no anulados que no cubre ningún pago. |
| Saldo pendiente | Sin pagar − descuento sobre la cuenta (al cerrar), sin bajar de cero (RN-14). |
| Devolución al cerrar | Crédito de la cuenta que quede sin usar + lo que el descuento sobre la cuenta supere a lo sin pagar (RF-COB-05). |
| División en partes iguales (N personas) | Cuota base = saldo pendiente ÷ N, truncada al centavo (o al peso, si el saldo no tiene centavos). El resto se reparte de a un centavo (o un peso) entre las primeras personas (QA-06). Solo se muestra, no se guarda (RN-07). |
| Ventas de una jornada | Σ total consumido de las cuentas **Cerradas** de la jornada. Equivale a Σ pagos con medios de caja − Σ devoluciones de esas cuentas (ventas netas). |
| Descuentos de una jornada | Σ importe de los descuentos de las cuentas Cerradas de la jornada. |
| Ventas por medio de pago | Σ importe de PAGO_MEDIO de las cuentas Cerradas, agrupado por medio, sin el crédito de la cuenta. Las devoluciones restan del efectivo. |
| Ticket promedio | Ventas ÷ cantidad de cuentas cerradas. Ni las ventas ni las cuentas incluyen las ventas de mostrador (RF-REP-01, P-26). |
| Ventas de mostrador de una jornada | Cantidad e importe de las ventas de mostrador de la jornada. Suman al total vendido y a los medios de pago (RF-REP-01). |
| Envases prestados | Cantidad de préstamos en estado Prestado (RF-GRW-06). |
| Total de envases | Σ cantidad de las altas − Σ cantidad de las bajas − cantidad de préstamos Perdidos (RF-GRW-06). |
| Envases disponibles | Total de envases − envases prestados. Puede dar negativo mientras los envases no estén identificados: el sistema avisa, no lo impide (RF-GRW-06). |
| Días de un préstamo | Días entre la fecha del préstamo y hoy (RF-GRW-07). |
| Growlers vendidos | Σ cantidad, Σ importe y Σ litros de ítems no anulados de presentaciones growler, de cuentas cerradas y ventas de mostrador, por variedad, por envase (propio o prestado) y por lugar de venta (mostrador o cuenta) (RF-REP-10). |
| Productos más vendidos | Σ cantidad y Σ importe bruto (antes de descuentos) de ítems no anulados de cuentas cerradas, por producto o presentación. Los ítems con descuento del 100 % cuentan en la cantidad. |
| Litros por variedad | Σ (cantidad × volumen ml congelado) ÷ 1000 de ítems no anulados de cuentas cerradas, de productos de cerveza tirada. |
| Día de operación de una jornada | Fecha de la apertura de la jornada; si la hora de apertura es de 00:00 a 05:59, el día anterior (RN-03, P-24). |
| Ventas, cuentas cerradas, descuentos y litros de un día o de un período | Las mismas sumas que para una jornada, sobre todas las jornadas cuyo día de operación cae en el día o en el período. La semana va de lunes a domingo (RF-REP-07 a 09). |
| Ticket promedio de un día o de un período | Ventas del día o del período ÷ cuentas cerradas del día o del período. No es el promedio de los tickets de cada jornada. |
| Cantidad vendida por producto y presentación en un día | Como "Productos más vendidos", sobre las jornadas del día de operación (RF-REP-08). |
| Promedio por día de la semana | Para cada día de la semana, tomando los días de operación del rango que caen en ese día: ventas netas, cuentas cerradas y litros = Σ medida de esos días ÷ cantidad de esos días; **ticket promedio** = Σ ventas de esos días ÷ Σ cuentas cerradas de esos días, no el promedio de los tickets de cada día (D-10). Los días sin jornada no cuentan (RF-REP-09). |
| Período anterior | Depende del rango elegido (D-9, decisión del dueño). **Este mes:** el mismo tramo del mes anterior (al 29/11, del 1/10 al 29/10); si el mes anterior es más corto, el tramo termina en su último día (al 31/3, del 1/2 al 28/2). **Mes anterior:** el mes completo anterior a ese. **Este año:** el mismo tramo del año anterior (al 29/11, del 1/1 al 29/11 del año pasado; al 29/2, hasta el 28/2). **Últimos 7 días, últimos 30 días y fechas libres:** los días inmediatamente anteriores, del mismo largo. La pantalla muestra siempre las fechas de los dos períodos (RF-REP-09). |
| Diferencia con el período anterior | (Valor del período − valor del período anterior) ÷ valor del período anterior × 100. Si el período anterior no tiene jornadas, no se calcula y se informa "sin datos para comparar" (RF-REP-09). |
| Efectivo esperado al cierre | Efectivo inicial + Σ PAGO_MEDIO en efectivo de la jornada − Σ devoluciones de la jornada − Σ movimientos de caja. |
| Esperado de otros medios | Σ PAGO_MEDIO de la jornada con ese medio. |
| Estado de una mesa | Ocupada si tiene una cuenta Abierta; si no, Libre. |

## 4. Volúmenes estimados

Referencia para el dimensionamiento. El dueño confirmó el máximo de dispositivos en paralelo y el máximo de clientes, y que no hay noches especiales (QA-03). Los demás valores son estimaciones.

| Dato | Estimación |
|------|------------|
| Jornadas por semana | 3 |
| Cuentas por jornada | 30 a 80 |
| Ítems por cuenta | 3 a 15 |
| Dispositivos internos en paralelo | Hasta 6 (confirmado, QA-03) |
| Clientes simultáneos | Máximo unos 53: 12 mesas × 4 + 5 banquetas (confirmado, QA-03). Sin noches especiales. |
| Cuentas abiertas a la vez | Máximo unas 17: 12 de mesa + 5 de barra (derivado del máximo de clientes). |
| Pagos por cuenta | Hasta uno por pedido, más el del cierre, porque los clientes suelen pagar lo que piden (derivado de P-22). |
| Productos activos en la carta | 20 a 60 |
| Banquetas en la barra | 5 aproximadamente (P-05) |
| Conservación de datos | Indefinida (P-12, RNF-17) |

## 5. Datos iniciales

El script de carga inicial, que prepara el responsable técnico, genera estos datos sobre una base vacía (RF-ACC-10, QA-23). Si la base ya tiene datos, no se ejecuta.

| Entidad | Datos iniciales en producción | Fuente |
|---------|-------------------------------|--------|
| ROL | Gerente, Mozo, Cocinero | 01 §4.1 (P-19) |
| USUARIO y USUARIO_ROL | Primer gerente, con los datos que provee el dueño, rol Gerente y PIN temporal definido por el dueño, con el mismo mínimo que todos (RNF-09, RN-20), que el script guarda solo en forma cifrada (05 DA-18). Debe cambiarlo en el primer ingreso, apenas se publica producción. | RF-ACC-09, RF-ACC-10 |
| MEDIO_PAGO | Efectivo (es efectivo), Débito, QR, Mercado Pago, Transferencia, todos activos | RF-COB-02 |
| SECTOR_SALON | Interior, Exterior | RF-SAL-01 |
| MESA | 12 mesas: **1 a 6 en Interior** y **7 a 12 en Exterior**, todas activas | Q-04, confirmado por el dueño |
| CONFIGURACION | Inactividad: 6 horas. Intervalo de actualización: 30 segundos. | RF-ACC-08, RF-COM-10 |

**No se cargan en el script:** la carta (categorías, productos, presentaciones y precios) ni los demás usuarios. Los carga el gerente desde el sistema (CU-03, CU-04), según lo confirmó el dueño. Las cuentas, jornadas y demás datos de operación nacen del uso.

**Sitio de testing:** el mismo script genera **solo** los mismos tipos de datos de esta tabla, con valores que define el técnico, incluido un gerente de testing. **No trae carta ni otros usuarios**: el dueño hace la prueba como en producción, cargándolos él (DV-03, decisión del dueño). El técnico le pasa al dueño los datos del gerente de testing por mensaje directo, no por el repositorio. Para empezar de cero, el dueño vacía la base de testing desde el panel y la carga inicial vuelve a correr sola. Ningún dato de testing se carga en producción.

## 6. Paso de la versión 1.x a la 2.0.0 en el sitio de testing

**Producción no tiene datos**: se crea recién con la 2.0.0, sobre una base vacía (QA-35). El local operó con el **sitio de testing**, que es el único con datos de la 1.x. Por decisión del dueño, en testing:

- **se descartan los datos de operación**: jornadas, cuentas, pedidos, ítems, pagos, descuentos, movimientos de caja y arqueos;
- **se conservan** los usuarios, la carta, las mesas, los sectores, los medios de pago y la configuración;
- los usuarios pasan a los roles nuevos como dice la tabla.

| Dato existente | Cómo queda |
|----------------|------------|
| Usuarios con rol Barman | Pasan a tener el rol Mozo. Si ya lo tenían, conservan solo ese (P-19). |
| Rol Barman | Queda desactivado (RN-15). No se borra, porque lo referencian sesiones y auditoría. |
| Registros hechos con el rol Barman que se conservan | No se modifican: siguen diciendo "Barman" (P-19). |

**Cómo** se hace la migración lo definen el arquitecto y el desarrollador (05 DA-25).
