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
    CUENTA ||--o{ PAGO : "se cobra con"
    CUENTA ||--o{ DESCUENTO : "recibe"
    ITEM |o--o{ DESCUENTO : "puede recibir"
    MEDIO_PAGO ||--o{ PAGO : usado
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
| **USUARIO** | nombre, nombre de usuario, contraseña (hash), contraseña temporal (sí/no), activo | Nunca se elimina (RN-15); se desactiva y puede reactivarse (D-6). Con contraseña temporal, debe cambiarla al ingresar (RF-ACC-09). El nombre de usuario se guarda en minúsculas, sin espacios, y es único sin distinguir mayúsculas (D-7). |
| **ROL** | nombre: Gerente, Mozo, Barman, Cocinero | Catálogo fijo en la primera versión. |
| **USUARIO_ROL** | usuario, rol | Un usuario tiene uno o más roles. |
| **SESION** | usuario, rol activo, inicio, último uso | El rol activo puede cambiar durante la sesión (S-01). |

### Carta

| Entidad | Atributos principales | Notas |
|---------|----------------------|-------|
| **CATEGORIA** | nombre, orden, activa | |
| **PRODUCTO** | nombre, descripción, categoría, sector de preparación (barra / cocina), es cerveza tirada, foto, activo, disponible | Cada variedad de cerveza es un producto con "es cerveza tirada" = sí. |
| **PRESENTACION** | producto, nombre, precio, volumen en ml (obligatorio si es cerveza tirada), orden, activa, disponible | Todo producto activo tiene al menos una activa. No se elimina: se desactiva y puede reactivarse, porque los ítems pedidos la referencian (RN-15, D-5). "Disponible" no se reinicia solo (D-3). |

### Salón

| Entidad | Atributos principales | Notas |
|---------|----------------------|-------|
| **SECTOR_SALON** | nombre (Interior, Exterior), orden, activo | |
| **MESA** | número o nombre, sector, activa | Estado libre/ocupada derivado de si tiene una cuenta abierta. |

### Operación

| Entidad | Atributos principales | Notas |
|---------|----------------------|-------|
| **JORNADA** | fecha (de apertura), apertura (fecha y hora, usuario), efectivo inicial, cierre (fecha y hora, usuario), estado (Abierta / Cerrada), observación del cierre | Solo una abierta (RN-01). |
| **CUENTA** | jornada, tipo (Mesa / Barra), mesa (si es de mesa), nombre amistoso (si es de barra; único entre las cuentas de barra abiertas, modificable mientras está abierta), estado (Abierta / Cobrada / Anulada), pidió la cuenta (sí/no), apertura (fecha, hora, usuario), cobro (fecha, hora, usuario), anulación (motivo, usuario) | El total se deriva de sus ítems no anulados. |
| **PEDIDO** | cuenta, usuario, rol activo, fecha y hora de confirmación | Agrupa los ítems confirmados juntos (una ronda). |
| **ITEM** | pedido, presentación, cantidad, **precio unitario congelado**, **volumen ml congelado**, nombre del producto y de la presentación al momento del pedido, sector de preparación, observación, estado (Pendiente / En preparación / Listo / Entregado / Anulado), hora de cada cambio de estado, motivo y usuario de anulación | Precio y volumen se congelan al confirmar (RN-06, RN-13). Los ítems en borrador no se persisten. |
| **DESCUENTO** | cuenta, ítem (opcional: vacío si es sobre la cuenta), tipo (Porcentaje / Importe), valor, importe resultante, motivo, usuario, rol activo, fecha y hora, anulación (sí/no, fecha y hora, usuario, motivo) | Descuento de cortesía (RF-COB-10, RN-16). Se fija al confirmar el cobro. Se anula si la cuenta se reabre (RN-18). Por cuenta: como máximo uno sin ítem (sobre la cuenta) y uno por cada ítem (QA-07). El importe resultante se guarda redondeado al centavo (QA-08). |
| **PAGO** | cuenta, medio de pago, importe, monto recibido (efectivo, opcional), usuario, rol activo, anulación (sí/no, fecha y hora, usuario, motivo) | Una cuenta cobrada tiene uno o más pagos no anulados que suman el total a cobrar. Los registran el Gerente, el Mozo o el Barman (RN-17). Se anula si la cuenta se reabre (RN-18). |
| **MEDIO_PAGO** | nombre (Efectivo, Débito, QR, Mercado Pago, Transferencia), es efectivo, activo | |
| **MOVIMIENTO_CAJA** | jornada, tipo (Retiro / Gasto), importe, motivo, usuario, fecha y hora, anulado (sí/no, motivo) | RF-CAJ-07, CU-20. |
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

| Dato | Cálculo |
|------|---------|
| Total bruto de una cuenta | Σ (cantidad × precio unitario congelado) de sus ítems no anulados. |
| Subtotal tras descuentos por ítem | Total bruto − Σ importe de los descuentos por ítem no anulados. |
| Descuento sobre la cuenta | Si es porcentaje: redondeo al centavo de (subtotal tras descuentos por ítem × porcentaje), sin superar ese subtotal. Si es importe fijo: el importe, sin superar ese subtotal (QA-07, QA-08). |
| Total a cobrar | Subtotal tras descuentos por ítem − descuento sobre la cuenta no anulado. |
| División en partes iguales (N personas) | Cuota base = total a cobrar ÷ N, truncada al centavo (o al peso, si el total no tiene centavos). El resto se reparte de a un centavo (o un peso) entre las primeras personas (QA-06). Solo se muestra, no se guarda. |
| Ventas de una jornada | Σ total a cobrar de las cuentas **Cobradas** de la jornada (ventas netas). |
| Descuentos de una jornada | Σ importe de los descuentos no anulados de las cuentas Cobradas de la jornada. |
| Ventas por medio de pago | Σ importe de los pagos no anulados de las cuentas Cobradas, agrupados por medio. |
| Ticket promedio | Ventas ÷ cantidad de cuentas cobradas. |
| Productos más vendidos | Σ cantidad y Σ importe bruto (antes de descuentos) de ítems no anulados de cuentas cobradas, por producto o presentación. Los ítems con descuento del 100 % cuentan en la cantidad. |
| Litros por variedad | Σ (cantidad × volumen ml congelado) ÷ 1000 de ítems no anulados de cuentas cobradas, de productos de cerveza tirada. |
| Efectivo esperado al cierre | Efectivo inicial + Σ pagos en efectivo no anulados − Σ movimientos de caja no anulados. |
| Esperado de otros medios | Σ pagos no anulados de la jornada con ese medio. |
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
| Productos activos en la carta | 20 a 60 |
| Banquetas en la barra | 5 aproximadamente (P-05) |
| Conservación de datos | Indefinida (P-12, RNF-17) |

## 5. Datos iniciales

El script de carga inicial, que prepara el responsable técnico, genera estos datos sobre una base vacía (RF-ACC-10, QA-23). Si la base ya tiene datos, no se ejecuta.

| Entidad | Datos iniciales en producción | Fuente |
|---------|-------------------------------|--------|
| ROL | Gerente, Mozo, Barman, Cocinero | 01 §4.1 |
| USUARIO y USUARIO_ROL | Primer gerente, con los datos que provee el dueño, rol Gerente y contraseña temporal definida por el dueño (excepción al mínimo de 8 caracteres, RN-20), que el script guarda solo en forma cifrada (05 DA-18). Debe cambiarla en el primer ingreso, apenas se publica producción. | RF-ACC-09, RF-ACC-10 |
| MEDIO_PAGO | Efectivo (es efectivo), Débito, QR, Mercado Pago, Transferencia, todos activos | RF-COB-02 |
| SECTOR_SALON | Interior, Exterior | RF-SAL-01 |
| MESA | 12 mesas: **1 a 6 en Interior** y **7 a 12 en Exterior**, todas activas | Q-04, confirmado por el dueño |
| CONFIGURACION | Inactividad: 6 horas. Intervalo de actualización: 30 segundos. | RF-ACC-08, RF-COM-10 |

**No se cargan en el script:** la carta (categorías, productos, presentaciones y precios) ni los demás usuarios. Los carga el gerente desde el sistema (CU-03, CU-04), según lo confirmó el dueño. Las cuentas, jornadas y demás datos de operación nacen del uso.

**Sitio de testing:** el mismo script genera **solo** los mismos tipos de datos de esta tabla, con valores que define el técnico, incluido un gerente de testing. **No trae carta ni otros usuarios**: el dueño hace la prueba como en producción, cargándolos él (DV-03, decisión del dueño). El técnico le pasa al dueño los datos del gerente de testing por mensaje directo, no por el repositorio. Para empezar de cero, el dueño vacía la base de testing desde el panel y la carga inicial vuelve a correr sola. Ningún dato de testing se carga en producción.
