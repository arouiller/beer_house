# Juan Griego (beer house): modelo entidad-relación (DER)

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.14 | 2026-11-27 | Especialista en bases de datos | Tercera ronda (Q-70, Q-74): R-01 y R-02 usan los estados que ocupan mesa o nombre de barra; textos de turno de caja en glosario, entidades y relación R5. |
| v0.13 | 2026-11-27 | Especialista en bases de datos | Renombrada TURNO_MOZO a TURNO_CAJA (Q-67): tabla, columnas `turno_caja_id` y acciones `apertura_turno_caja` y `cierre_turno_caja`. Referencias a `docs/` actualizadas. |
| v0.12 | 2026-11-27 | Especialista en bases de datos | Matriz por entidad (sección 7) alineada con D-06 tras la segunda ronda (Q-65). |
| v0.11 | 2026-11-27 | Especialista en bases de datos | Respuestas del dueño aplicadas (Q-01 a Q-31): estado `deuda` de CUENTA (RF-37), turno de caja del gerente, MOVIMIENTO_CAJA sólo en efectivo, cobros QR y transferencia por cuenta de mozo, día operativo y precios, PIN no único (R-20 quitada), reglas R-28 y R-29, acciones `cuenta_a_deuda`, `cambio_pin` y `desactivacion_usuario` en bitácora. Referencias a `docs/`. |
| v0.10 | 2026-11-27 | Especialista en bases de datos | Versión de MariaDB verificada con `SELECT VERSION();`: `11.8.9-MariaDB-log` (V-01 cerrado). Referencias actualizadas: requerimientos v0.23, casos de uso v0.11, flujos del mesero v0.7, decisiones v0.5. |
| v0.9 | 2026-11-27 | Especialista en bases de datos | Decisiones del dueño aplicadas: **sin combos** (S-04): se elimina `PRODUCTO.tipo`. **Cortesía** sobre ítem o sobre cuenta (S-03, opción 3). **Matriz de permisos** aprobada (D-06), con descuentos para el mesero. **Tope de intentos móvil de 60 minutos** (A-18, R-24). **El gerente carga el menú** (P-02, sección 7). **Montos con centavos** (D-03). |
| v0.8 | 2026-11-27 | Especialista en bases de datos | **Motor: MariaDB 11.8.9**, en lugar de MySQL 8. `json` como `LONGTEXT` con `JSON_VALID`. `boolean` como `TINYINT(1)`. `CHECK` desde MariaDB 10.2.1. V-01 resuelto. |
| v0.7 | 2026-11-27 | Especialista en bases de datos | Cambio de rol con cambio de permisos (A-5 cerrado). R-07 evalúa cada acción contra `SESION.rol_activo_id`. |
| v0.6 | 2026-11-27 | Especialista en bases de datos | Tope de intentos por usuario (P-32 aceptada). R-24 cuenta `pin_fallido` por `origen` y por `usuario_id`. |
| v0.5 | 2026-11-27 | Especialista en bases de datos | Columnas generadas con `UNIQUE`. Fechas en UTC. Disparador de bitácora. R-26. |
| v0.4 | 2026-11-27 | Especialista en bases de datos | El origen de los intentos fallidos de PIN es el identificador de dispositivo, no la IP (P-31). |
| v0.3 | 2026-11-27 | Especialista en bases de datos | Alineado con requerimientos v0.20 y casos de uso v0.8. |
| v0.2 | 2026-11-27 | Especialista en bases de datos | `sesion_id` opcional en BITACORA. Relación R27 y regla R-22. |
| v0.1 | 2026-11-27 | Especialista en bases de datos | Primer DER derivado de requerimientos v0.19, casos de uso v0.7 y flujos del mesero v0.6. |

**Fuentes:** `docs/requerimientos_beer_house.md` (v0.25), `docs/casos_de_uso_beer_house.md` (v0.13), `docs/flujos_operacion_mesero_beer_house.md` (v0.9), `docs/decisiones_beer_house.md` (v0.8).

**Estado:** propuesta aprobada por el dueño en sus puntos de negocio. Pendiente sólo la validación técnica del analista (sección 9).

---

## 1. Convenciones del modelo

| Convención | Definición |
|---|---|
| Motor | **MariaDB 11.8.9**, confirmado por el dueño y verificado con `SELECT VERSION();`: `11.8.9-MariaDB-log`. Las restricciones `CHECK` se aplican desde MariaDB 10.2.1. |
| Motor de almacenamiento | InnoDB en todas las tablas. |
| Claves primarias | `id` entero autoincremental (`INT UNSIGNED`). `BITACORA` usa `BIGINT UNSIGNED`. Las tablas de unión usan clave compuesta. |
| Nombres | snake_case, sin tildes, en español. Los nombres de entidades van en MAYÚSCULAS. |
| Montos | `DECIMAL(12,2)`, con centavos, en pesos argentinos (ARS, RF-20). La moneda se guarda en `CUENTA.moneda`, con valor fijo `ARS`. Nunca punto flotante (D-03). |
| Fechas y horas | `DATETIME(0)` almacenado en UTC. Se convierte a `America/Argentina/Buenos_Aires` en la aplicación. No se usa `TIMESTAMP` para registros de negocio. Las fechas sin hora usan `DATE`. |
| Booleanos | `TINYINT(1)` con valores `0` o `1`. Se describen como `boolean` en este documento. |
| JSON | `LONGTEXT` con restricción `CHECK (JSON_VALID(columna))`. MariaDB no tiene tipo JSON nativo. |
| Enumeraciones | Campos `VARCHAR` con restricción `CHECK` con los valores listados. |
| Borrado | No se borran registros de ventas, pagos, movimientos de caja ni bitácora (RF-18, RNF-09). Se usan estados o bandera `activo`. |
| Auditoría | Toda entidad transaccional registra quién y cuándo la creó o modificó (RNF-09). |
| Snapshot de precio | El precio se copia al ítem del pedido al momento de pedirlo (CU-16). |
| Estado de mesa | No se almacena. Se deriva del estado de la cuenta abierta de esa mesa (3.3). |
| Credenciales | `pin_hash` guarda el hash de un PIN numérico de 4 dígitos (RF-28). Nunca el PIN en texto plano. |
| Índices únicos condicionales | No hay índices parciales. Se usan columnas generadas `STORED` que valen el identificador cuando la condición se cumple y `NULL` cuando no. Un `UNIQUE` admite varios `NULL`. Ver sección 5. |

---

## 2. Glosario

| Término | Significado en el modelo |
|---|---|
| Mesa | Lugar físico numerado, en zona interior o exterior. |
| Cuenta | Consumo de un cliente. Puede ser de mesa o de barra. Es la unidad de cobro. |
| Cuenta de barra | Cuenta de un cliente sin mesa, identificada por un nombre o número corto (RF-04). |
| Ronda | Envío de pedidos a la vez dentro de una cuenta. La primera ronda tiene número 1, la segunda número 2, y así (RF-09). |
| Ítem de pedido | Una línea de producto pedida dentro de una ronda. |
| Comanda | Ítems de una ronda agrupados por estación (barra o cocina). No es una entidad: es una vista. |
| Estación | Destino de un producto: `barra` (cerveza) o `cocina` (comidas). Lo define el producto (RF-06). |
| Turno general | Jornada del local. La abre y cierra el gerente (RF-21, CU-21). |
| Turno de caja (TURNO_CAJA) | Turno de un mesero o del gerente, dentro del turno general. Tiene fondo inicial y cierre con cuadre (RF-21, RF-23, Q-05, Q-67). |
| Cuadre | Comparación entre lo esperado y lo declarado en cada medio de pago al cerrar el turno de caja. |
| Pago declarado | Cobro que registra el mozo con su medio declarado. El sistema no lo procesa ni valida (RF-18). |
| Cortesía | Descuento del 100 % sobre un ítem o sobre la cuenta completa, con motivo obligatorio (RF-26). |
| Saldo pendiente | Monto que queda sin cobrar cuando la cuenta pasa a "por cobrar" (flujo 7, decisión 3). |
| Deuda | Cuenta de un cliente que se fue sin pagar. Sale de la mesa, que queda libre, y queda en la lista de deudas (RF-37). |
| Rol activo | Rol con el que opera el usuario en la sesión. Determina los permisos de cada acción (RF-33, RF-31). |
| Sesión única | Sólo una sesión activa por usuario. Iniciar en otro dispositivo invalida la anterior (RF-36). |
| Vencimiento | Cierre automático de la sesión tras 1 hora sin interacción (RF-35). |
| Identificador de dispositivo | Valor que genera la aplicación y guarda en el navegador. Identifica el origen de los intentos de PIN (RF-32). No es la IP ni identifica a una persona. |
| Bitácora | Registro inmutable de acciones sensibles. Sólo lo consulta el gerente (RF-30). |

---

## 3. Entidades

Convención de la tabla de atributos: **PK** clave primaria, **FK** clave foránea, **UK** valor único, **Oblig.** obligatorio.

### 3.1 Seguridad y usuarios

#### USUARIO

Persona que opera o administra la aplicación. Puede tener uno o más roles asignados (RF-29, RF-31).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| nombre | text | sí | UK. Nombre con el que el usuario elige su cuenta al iniciar sesión. |
| pin_hash | text | sí | Hash de un PIN numérico de 4 dígitos (RF-28). La unicidad del PIN entre usuarios activos la valida la aplicación (R-20). |
| activo | boolean | sí | Si es falso, el usuario no puede iniciar sesión. No se borra. |
| creado_en | datetime | sí | Fecha de alta. |
| creado_por | int | no | FK a USUARIO. Administrador que dio de alta la cuenta. |

#### ROL

Catálogo fijo de roles del sistema (RF-29).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| codigo | text | sí | UK. Valores: `administrador`, `gerente`, `mesero`, `barra`, `cocina`. |
| nombre | text | sí | Nombre para mostrar. |

#### USUARIO_ROL

Asignación de roles a usuarios. Un usuario puede tener varios roles (RF-31). El rol `administrador` no puede combinarse con roles operativos (R-06).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| usuario_id | int | sí | PK compuesta. FK a USUARIO. |
| rol_id | int | sí | PK compuesta. FK a ROL. |
| asignado_en | datetime | sí | Fecha de la asignación. |
| asignado_por | int | sí | FK a USUARIO. Administrador que hizo la asignación. |

#### SESION

Sesión de un usuario en un dispositivo, con su rol activo (RF-33 a RF-36, CU-22). Sólo puede haber una sesión abierta por usuario (R-23). El rol activo determina los permisos de cada acción (R-07).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| usuario_id | int | sí | FK a USUARIO. |
| rol_activo_id | int | sí | FK a ROL. Rol activo actual. Cambia con CU-18. Su historial está en BITACORA. |
| dispositivo | text | sí | Identificador de dispositivo que generó la aplicación en el navegador. Mismo valor que `BITACORA.origen`. |
| inicio_en | datetime | sí | Inicio de la sesión. |
| ultima_interaccion_en | datetime | sí | Última acción del usuario. Las consultas de polling no la actualizan (R-25). El vencimiento es `ultima_interaccion_en + 1 hora` (RF-35). |
| cierre_en | datetime | no | Nulo mientras la sesión está abierta. |
| motivo_cierre | text | no | `manual`, `vencimiento` o `nueva_sesion`. Se completa al cerrar (RF-35, RF-36). |
| usuario_sesion_abierta | int | calculado | Columna generada: `usuario_id` si `cierre_en IS NULL`, si no `NULL`. Tiene índice `UNIQUE` (R-23). |

#### BITACORA

Registro de acciones sensibles (RF-30). Sólo de inserción. La consulta es exclusiva del gerente (A-4).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | bigint | sí | PK. |
| fecha_hora | datetime | sí | Momento de la acción, en UTC. |
| usuario_id | int | no | FK a USUARIO. En `pin_fallido` y `limite_intentos_pin` se completa si el nombre intentado corresponde a un usuario existente. |
| sesion_id | int | no | FK a SESION. Nulo en intentos fallidos de PIN y en acciones sin sesión. |
| origen | text | no | Identificador de dispositivo desde el que se hizo el intento. Obligatorio en `pin_fallido` y `limite_intentos_pin`. Es un dato personal. |
| accion | text | sí | Valores: `anulacion_item`, `anulacion_pago`, `descuento`, `cortesia`, `cambio_precio`, `reapertura_cuenta`, `transferencia_cuenta`, `movimiento_mesa`, `apertura_turno_general`, `cierre_turno_general`, `apertura_turno_caja`, `cierre_turno_caja`, `movimiento_caja`, `cambio_rol`, `inicio_sesion`, `cierre_sesion`, `pin_fallido`, `limite_intentos_pin`, `sesion_invalidada`, `alta_usuario`, `asignacion_rol`, `carga_menu`, `cuenta_a_deuda`, `cambio_pin`, `desactivacion_usuario`. |
| entidad | text | no | Nombre de la entidad afectada. |
| entidad_id | bigint | no | Id de la entidad afectada. |
| motivo | text | no | Motivo, cuando la acción lo exige. |
| detalle | json | no | `LONGTEXT` con `CHECK (JSON_VALID(detalle))`. En `cambio_rol` guarda rol anterior y nuevo. En `pin_fallido` guarda el nombre intentado. En `limite_intentos_pin` guarda el tipo de tope (dispositivo o usuario), la ventana de 60 minutos y la cantidad de intentos. En `sesion_invalidada` guarda el dispositivo nuevo. |

### 3.2 Caja y turnos

#### TURNO_GENERAL

Jornada del local. La abre y la cierra el gerente (RF-21, A-9).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| fecha | date | sí | Fecha de apertura del turno: día operativo (Q-25). |
| estado | text | sí | `abierto` o `cerrado`. |
| abierto_por | int | sí | FK a USUARIO (gerente). |
| abierto_en | datetime | sí | Apertura. |
| cerrado_por | int | no | FK a USUARIO (gerente). |
| cerrado_en | datetime | no | Cierre. |
| abierto_unico | tinyint | calculado | Columna generada: `1` si `estado = 'abierto'`, si no `NULL`. `UNIQUE` (R-05, R-26). |

#### TURNO_CAJA

Turno de un mesero o del gerente dentro del turno general, con fondo inicial (RF-21, RF-23, CU-01, CU-14).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| turno_general_id | int | sí | FK a TURNO_GENERAL. |
| usuario_id | int | sí | FK a USUARIO. Rol `mesero`, o `gerente` para su turno de caja (Q-05). |
| fondo_inicial | dec(12,2) | sí | Efectivo con el que inicia el turno. Mayor o igual a cero. |
| estado | text | sí | `abierto` o `cerrado`. |
| abierto_en | datetime | sí | Apertura. |
| cerrado_en | datetime | no | Cierre. |
| usuario_turno_abierto | int | calculado | Columna generada: `usuario_id` si `estado = 'abierto'`, si no `NULL`. `UNIQUE` (R-04). |

#### MOVIMIENTO_CAJA

Ingresos, retiros y gastos durante un turno de caja (RF-22).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| turno_caja_id | int | sí | FK a TURNO_CAJA. |
| tipo | text | sí | `ingreso`, `retiro` o `gasto`. |
| medio | text | sí | `efectivo`. Sólo efectivo (Q-23). |
| monto | dec(12,2) | sí | Mayor que cero. |
| concepto | text | sí | Descripción del movimiento. |
| registrado_por | int | sí | FK a USUARIO. |
| registrado_en | datetime | sí | Momento del registro. |

#### CUADRE_MEDIO

Resultado del cierre de turno, por medio de pago (RF-23, CU-14).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| turno_caja_id | int | sí | FK a TURNO_CAJA. UK junto con medio. |
| medio | text | sí | `efectivo`, `qr` o `transferencia`. |
| esperado | dec(12,2) | sí | Calculado por el sistema (fórmula abajo). |
| declarado | dec(12,2) | sí | Lo contado (efectivo) o lo que muestra la app de cobro (QR y transferencia). |
| diferencia | dec(12,2) | sí | `declarado - esperado`. |

Fórmula de `esperado`:
- Efectivo = fondo_inicial + Σ monto_aplicado de pagos vigentes en efectivo + Σ ingresos en efectivo − Σ retiros en efectivo − Σ gastos en efectivo.
- QR o transferencia = Σ monto_aplicado de pagos vigentes de ese medio en las cuentas del mozo (Q-24). Los movimientos de caja son sólo en efectivo (Q-23).

### 3.3 Mesas y cuentas

#### MESA

Mesa física del local. Hay 12 mesas en dos zonas (RF-01, P-01).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| numero | int | sí | UK. Número visible de la mesa. |
| zona | text | sí | `interior` o `exterior`. |
| activa | boolean | sí | Si es falso, la mesa no aparece en el plano. |

El estado de la mesa se deriva de su cuenta abierta. Sin cuenta en `abierta`, `pidio_cuenta` ni `por_cobrar`: **libre**. Con cuenta en `abierta`: **ocupada**. Con cuenta en `pidio_cuenta`: **pidió cuenta**. Con cuenta en `por_cobrar`: **por cobrar** (RF-01). Una cuenta en `deuda` no ocupa la mesa (RF-37).

#### CUENTA

Consumo de un cliente. Es la unidad de pedido y de cobro, tanto en mesas como en barra (RF-02, RF-04, CU-02, CU-03).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| tipo | text | sí | `mesa` o `barra`. |
| mesa_id | int | condicional | FK a MESA. Obligatoria si `tipo = mesa`. Nula si `tipo = barra`. |
| nombre_barra | text | condicional | Nombre o número corto del cliente. Obligatorio si `tipo = barra`. |
| comensales | int | condicional | Mayor que cero si `tipo = mesa`. |
| mesero_id | int | sí | FK a USUARIO. Responsable actual de la cuenta. Puede cambiar (CU-14.1). |
| turno_caja_id | int | sí | FK a TURNO_CAJA. Turno en el que se abrió. |
| estado | text | sí | `abierta`, `pidio_cuenta`, `por_cobrar`, `deuda` o `cerrada`. `deuda` saca la cuenta de la mesa y no bloquea cierres (RF-37, Q-04, Q-06). |
| moneda | char(3) | sí | Valor fijo `ARS`. |
| abierta_en | datetime | sí | Apertura. |
| cerrada_en | datetime | no | Cierre. |
| cerrada_por | int | no | FK a USUARIO. |
| mesa_abierta | int | calculado | Columna generada: `mesa_id` si `estado IN ('abierta','pidio_cuenta','por_cobrar')`, si no `NULL`. `UNIQUE` (R-01). |
| barra_nombre_abierto | text | calculado | Columna generada: `nombre_barra` si `tipo = 'barra'` y `estado IN ('abierta','pidio_cuenta','por_cobrar')`, si no `NULL`. `UNIQUE` (R-02). |

Atributos calculados, no almacenados: `total_bruto` (suma de ítems no anulados), `total_descuentos` (descuentos y cortesías), `total_neto` (bruto menos descuentos), `total_pagado` (suma de pagos vigentes) y `saldo` (neto menos pagado).

#### HISTORIAL_CUENTA

Movimientos de una cuenta que no son pedidos ni pagos: cambio de mesa, transferencia entre meseros y reapertura (RF-03, RF-18, CU-09, CU-12, CU-14.1).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| cuenta_id | int | sí | FK a CUENTA. |
| tipo | text | sí | `movimiento_mesa`, `transferencia_mesero` o `reapertura`. |
| usuario_id | int | sí | FK a USUARIO. Quien hizo la acción. |
| fecha_hora | datetime | sí | Momento de la acción, en UTC. |
| motivo | text | condicional | Obligatorio en `reapertura`. |
| mesa_origen_id | int | no | FK a MESA. Usado en `movimiento_mesa`. |
| mesa_destino_id | int | no | FK a MESA. Usado en `movimiento_mesa`. |
| mesero_origen_id | int | no | FK a USUARIO. Usado en `transferencia_mesero`. |
| mesero_destino_id | int | no | FK a USUARIO. Usado en `transferencia_mesero`. Un mesero en turno o un gerente en turno. |

### 3.4 Pedidos

#### RONDA

Envío de pedidos dentro de una cuenta (RF-09, CU-04).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| cuenta_id | int | sí | FK a CUENTA. |
| numero | int | sí | Mayor o igual a 1. UK junto con cuenta_id. |
| creada_por | int | sí | FK a USUARIO. |
| creada_en | datetime | sí | Momento del envío. |
| clave_idempotencia | varchar(64) | sí | Clave que envía el cliente para evitar duplicados (AD-09 de la arquitectura). UK. |

#### ITEM_PEDIDO

Línea de producto pedida. Es la unidad que se anula, se prepara y se entrega (RF-05, RF-08, RF-10).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| ronda_id | int | sí | FK a RONDA. La cuenta se obtiene por RONDA. |
| producto_tamano_id | int | sí | FK a PRODUCTO_TAMANO. |
| cantidad | int | sí | Mayor que cero. |
| precio_unitario | dec(12,2) | sí | Snapshot del precio vigente al momento del pedido (R-08). |
| notas | text | no | Notas libres del mozo. |
| estado | text | sí | `pendiente`, `preparado`, `entregado` o `anulado`. |
| pedido_en | datetime | sí | Momento del pedido. |
| preparado_en | datetime | no | Cuando la estación lo marca como preparado. |
| entregado_en | datetime | no | Cuando el mozo lo entrega. |
| anulado_por | int | no | FK a USUARIO. |
| anulado_en | datetime | no | Momento de la anulación. |
| motivo_anulacion | text | condicional | Obligatorio si `estado = anulado`. |

El tiempo de espera de una comanda se obtiene como `preparado_en − pedido_en` (RF-08).

### 3.5 Menú

#### CATEGORIA

Agrupación del menú: cervezas de barril, comidas (RF-13).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| nombre | text | sí | UK. |
| orden | int | sí | Orden de visualización. |
| activa | boolean | sí | Si es falso, no aparece en la toma de pedidos. |

#### PRODUCTO

Producto del menú (RF-11, RF-13). **No hay combos** (S-04): todo producto se vende por separado.

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| categoria_id | int | sí | FK a CATEGORIA. |
| nombre | text | sí | Nombre del producto. |
| estacion | text | sí | `barra` o `cocina`. Determina dónde se muestra la comanda (RF-06). |
| disponible | boolean | sí | Falso si está agotado (RF-13) o fuera de servicio (RF-12). |
| activo | boolean | sí | Si es falso, no se muestra en el menú. |
| creado_en | datetime | sí | Alta. |

#### PRODUCTO_TAMANO

Tamaño de servicio de un producto, con su propio precio (RF-11). Todo producto tiene al menos un tamaño. Para las comidas se usa el tamaño `Único`.

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| producto_id | int | sí | FK a PRODUCTO. UK junto con nombre. |
| nombre | text | sí | Por ejemplo `250 ml`, `500 ml`, `Jarra` o `Único`. |
| volumen_ml | int | no | Volumen, si aplica. |
| activo | boolean | sí | Si es falso, no se puede pedir. |

#### PRECIO

Historial de precios de cada tamaño. Un cambio de precio es un registro nuevo, no una modificación (RF-14, CU-16).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| producto_tamano_id | int | sí | FK a PRODUCTO_TAMANO. |
| monto | dec(12,2) | sí | Mayor que cero (CU-16, flujo alternativo 3a). |
| vigente_desde | date | sí | No puede ser anterior a la fecha de carga (CU-16, flujo alternativo 2a). |
| creado_por | int | sí | FK a USUARIO (gerente). |
| creado_en | datetime | sí | Momento de la carga. |

El precio vigente es el registro con mayor `vigente_desde` que no supera la fecha de apertura del turno general vigente. Un precio nuevo entra con el turno general siguiente (Q-25).

#### MODIFICADOR

Opciones de personalización de un producto, como "sin hielo", "con limón" o "sin cebolla" (RF-05).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| nombre | text | sí | UK. |
| activo | boolean | sí | Si es falso, no se ofrece. |

#### PRODUCTO_MODIFICADOR

Modificadores permitidos para cada producto (N a N).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| producto_id | int | sí | PK compuesta. FK a PRODUCTO. |
| modificador_id | int | sí | PK compuesta. FK a MODIFICADOR. |

#### ITEM_MODIFICADOR

Modificadores aplicados a un ítem concreto (N a N).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| item_pedido_id | int | sí | PK compuesta. FK a ITEM_PEDIDO. |
| modificador_id | int | sí | PK compuesta. FK a MODIFICADOR. |

### 3.6 Descuentos y cobros

#### DESCUENTO

Descuento o cortesía sobre la cuenta o sobre un ítem, con motivo (RF-17, RF-26, CU-08). Una cortesía es un descuento del 100 %.

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| cuenta_id | int | sí | FK a CUENTA. |
| item_pedido_id | int | condicional | FK a ITEM_PEDIDO. Obligatorio si el descuento es sobre un ítem. Nulo si es sobre la cuenta completa. |
| tipo | text | sí | `monto`, `porcentaje` o `cortesia`. |
| valor | dec(12,2) | condicional | Monto o porcentaje ingresado. Nulo en `cortesia`. |
| monto_aplicado | dec(12,2) | sí | Monto descontado en pesos. Mayor o igual a cero. En `cortesia` es el total del ítem o de la cuenta. |
| motivo | text | sí | Obligatorio. |
| aplicado_por | int | sí | FK a USUARIO. Mesero o gerente (D-06, fila 11 y 12). |
| aplicado_en | datetime | sí | Momento del descuento. |

Una cortesía sobre la cuenta (`item_pedido_id` nulo, `tipo = cortesia`) deja el total neto en cero. Se reporta por separado (RF-26). Cubre el monto que había al aplicarla; las rondas posteriores se cobran normal (Q-17).

#### PAGO_DECLARADO

Cobro registrado por el mozo con su medio declarado. No se procesa ni se valida (RF-18, CU-11). Un pago anulado queda en la tabla y no se borra.

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| cuenta_id | int | sí | FK a CUENTA. |
| turno_caja_id | int | sí | FK a TURNO_CAJA en el que se cobró. Alimenta el cuadre. |
| medio | text | sí | `efectivo`, `qr` o `transferencia`. |
| monto_recibido | dec(12,2) | sí | Lo que entregó el cliente. En QR y transferencia coincide con `monto_aplicado`. |
| monto_aplicado | dec(12,2) | sí | Monto que cubre el saldo. Mayor que cero. |
| vuelto | dec(12,2) | sí | `monto_recibido − monto_aplicado`. Sólo en efectivo; en los demás medios vale cero (R-11). Informativo. |
| estado | text | sí | `vigente` o `anulado`. |
| registrado_por | int | sí | FK a USUARIO. |
| registrado_en | datetime | sí | Momento del registro. |
| anulado_por | int | no | FK a USUARIO. |
| anulado_en | datetime | no | Momento de la anulación. |
| motivo_anulacion | text | condicional | Obligatorio si `estado = anulado` (RF-18). |

#### SALDO_PENDIENTE

Registro obligatorio del saldo que queda cuando una cuenta pasa a `por_cobrar` por pago parcial o por cliente que se retira sin pagar (flujo 7, decisión 3).

| Atributo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| id | int | sí | PK. |
| cuenta_id | int | sí | FK a CUENTA. |
| monto | dec(12,2) | sí | Saldo pendiente al momento del registro. Mayor que cero. |
| registrado_por | int | sí | FK a USUARIO. |
| registrado_en | datetime | sí | Momento del registro. |

El saldo vigente de la cuenta se calcula como `total_neto − Σ pagos vigentes`. Esta tabla deja constancia de cada registro obligatorio.

---

## 4. Relaciones

| # | Relación | Cardinalidad | Descripción |
|---|---|---|---|
| R1 | USUARIO – USUARIO_ROL – ROL | 1 a N, N a 1 | Un usuario tiene uno o más roles; un rol lo tienen muchos usuarios. |
| R2 | USUARIO – SESION | 1 a N | Muchas sesiones a lo largo del tiempo, pero una sola abierta (R-23). |
| R3 | ROL – SESION | 1 a N | Cada sesión tiene un rol activo, que determina los permisos (R-07). |
| R4 | USUARIO – BITACORA | 1 a N (opcional) | Nulo en intentos fallidos con usuario desconocido. |
| R5 | TURNO_GENERAL – TURNO_CAJA | 1 a N | El turno general contiene los turnos de caja. |
| R6 | USUARIO – TURNO_CAJA | 1 a N | Muchos turnos a lo largo del tiempo, pero sólo uno abierto a la vez (R-04). |
| R7 | TURNO_CAJA – MOVIMIENTO_CAJA | 1 a N | Movimientos de caja del turno. |
| R8 | TURNO_CAJA – CUADRE_MEDIO | 1 a N | Un cuadre por medio de pago al cerrar el turno. |
| R9 | TURNO_CAJA – PAGO_DECLARADO | 1 a N | Pagos cobrados durante el turno. |
| R10 | MESA – CUENTA | 1 a N (opcional) | Muchas cuentas en el tiempo, pero una sola no cerrada a la vez (R-01). Las cuentas de barra no tienen mesa. |
| R11 | USUARIO – CUENTA | 1 a N | Mesero responsable de la cuenta. |
| R12 | TURNO_CAJA – CUENTA | 1 a N | Turno en el que se abrió la cuenta. |
| R13 | CUENTA – HISTORIAL_CUENTA | 1 a N | Cambios de mesa, transferencias y reaperturas. |
| R14 | CUENTA – RONDA | 1 a N | Rondas de pedidos de la cuenta. |
| R15 | RONDA – ITEM_PEDIDO | 1 a N | Ítems de cada ronda. |
| R16 | PRODUCTO_TAMANO – ITEM_PEDIDO | 1 a N | Tamaño pedido en cada ítem. |
| R17 | CATEGORIA – PRODUCTO | 1 a N | Agrupación del menú. |
| R18 | PRODUCTO – PRODUCTO_TAMANO | 1 a N | Tamaños o variantes de precio de cada producto. |
| R19 | PRODUCTO_TAMANO – PRECIO | 1 a N | Historial de precios. |
| R20 | PRODUCTO – MODIFICADOR | N a N | Modificadores permitidos (PRODUCTO_MODIFICADOR). |
| R21 | ITEM_PEDIDO – MODIFICADOR | N a N | Modificadores aplicados (ITEM_MODIFICADOR). |
| R22 | CUENTA – DESCUENTO | 1 a N | Descuentos y cortesías sobre la cuenta o sobre ítems. |
| R23 | ITEM_PEDIDO – DESCUENTO | 1 a N (opcional) | Descuento o cortesía sobre un ítem concreto. |
| R24 | CUENTA – PAGO_DECLARADO | 1 a N | Cobros de la cuenta. |
| R25 | CUENTA – SALDO_PENDIENTE | 1 a N | Registros de saldo pendiente. |
| R26 | USUARIO – (creado_por, aplicado_por, registrado_por, etc.) | 1 a N | Auditoría de todas las entidades transaccionales (RNF-09). |
| R27 | SESION – BITACORA | 1 a N (opcional) | Nulo en intentos fallidos de PIN y en acciones sin sesión. |

---

## 5. Reglas de integridad

Estas reglas deben cumplirse en la base de datos (restricciones, índices únicos sobre columnas generadas o disparadores) o, cuando no sea posible, en la capa de aplicación.

| Regla | Descripción | Implementación en MariaDB | Origen |
|---|---|---|---|
| R-01 | Una mesa tiene como máximo una cuenta en estado `abierta`, `pidio_cuenta` o `por_cobrar`. Una cuenta en `deuda` no ocupa mesa (R-28). | Columna generada `CUENTA.mesa_abierta` con `UNIQUE`. | RF-02, CU-02 |
| R-02 | El `nombre_barra` es único entre cuentas de barra en estado `abierta`, `pidio_cuenta` o `por_cobrar`. | Columna generada `CUENTA.barra_nombre_abierto` con `UNIQUE`. | RF-04, CU-03 |
| R-03 | Si `tipo = mesa`, `mesa_id` y `comensales > 0` son obligatorios y `nombre_barra` es nulo. Si `tipo = barra`, `nombre_barra` es obligatorio y `mesa_id` es nulo. | `CHECK` en CUENTA. | RF-02, RF-04 |
| R-04 | Un usuario tiene como máximo un TURNO_CAJA abierto. | Columna generada `TURNO_CAJA.usuario_turno_abierto` con `UNIQUE`. | RF-21, CU-01 |
| R-05 | Sólo hay un TURNO_GENERAL abierto. Un TURNO_CAJA sólo se abre dentro de un turno general abierto. El turno general sólo se cierra si no quedan turnos de caja ni cuentas abiertas. | Columna generada `TURNO_GENERAL.abierto_unico` con `UNIQUE`. Lo demás, en la aplicación. | RF-21, CU-21 |
| R-06 | El rol `administrador` no puede combinarse con roles operativos (`mesero`, `barra`, `cocina`, `gerente`). | Aplicación. | CU-17, flujo 2b |
| R-07 | El rol activo de una SESION debe pertenecer a los roles asignados al usuario en USUARIO_ROL. Cada acción se autoriza según el permiso del rol activo de la SESION (A-5 cerrado). La matriz aprobada está en la sección 7. | Aplicación (clave compuesta en USUARIO_ROL + FK). | RF-33, RF-31, CU-18 |
| R-08 | El `precio_unitario` de un ítem se copia del precio vigente al momento del pedido y no cambia después. | Aplicación. | CU-16 |
| R-09 | El `vigente_desde` de un PRECIO no puede ser anterior a la fecha de carga. Entra en vigencia con el turno general siguiente (Q-25). | Aplicación. | CU-16, flujo 2a |
| R-10 | Un PAGO_DECLARADO nunca se borra. Si se anula, `estado = anulado` y `motivo_anulacion` es obligatorio. | `CHECK` y disparador de borrado. | RF-18, A-11 |
| R-11 | En efectivo, `monto_recibido >= monto_aplicado` y `vuelto = monto_recibido − monto_aplicado`. En QR y transferencia, `monto_recibido = monto_aplicado` y `vuelto = 0`. | `CHECK` en PAGO_DECLARADO. | RF-18, flujo 7 |
| R-12 | La suma de `monto_aplicado` de pagos vigentes no supera el `total_neto` de la cuenta, y ninguna anulación o descuento puede dejar el neto por debajo de lo pagado (Q-16). | Aplicación, dentro de la transacción de cobro. | CU-11, flujo alternativo 2a |
| R-13 | Una cuenta pasa a `cerrada` sólo cuando su saldo es cero. | Aplicación, dentro de la transacción de cobro. | CU-11, paso 4 |
| R-14 | Un ítem sólo puede anularse si su cuenta no está cerrada, y requiere `motivo_anulacion` y confirmación explícita. | `CHECK` de motivo y aplicación para el estado de la cuenta. | RF-10, CU-07 |
| R-15 | Un ítem anulado no suma al `total_bruto`. | Aplicación (cálculo). | RF-10 |
| R-16 | La transferencia de cuenta sólo puede hacerse a un usuario con TURNO_CAJA abierto, mesero o gerente (Q-05). | Aplicación. | A-12, CU-14.1 |
| R-17 | Un TURNO_CAJA no se cierra mientras tenga cuentas en estado `abierta`, `pidio_cuenta` o `por_cobrar` a nombre de su usuario. Las cuentas en deuda no bloquean (Q-06, Q-22). | Aplicación, dentro de la transacción de cierre. | RF-23, flujo 9 |
| R-18 | `CUENTA.mesa_id` sólo puede cambiar a una mesa libre. No hay operaciones de unir ni separar mesas. | Aplicación, con R-01 como respaldo. | RF-03, A-6, A-7 |
| R-19 | Una reapertura de cuenta requiere mesa libre (si es de mesa) y `motivo` obligatorio. | Aplicación y `CHECK` del motivo en HISTORIAL_CUENTA. | CU-12, flujo 3a |
| R-20 | Quitada (Q-28). El PIN no necesita ser único: el inicio de sesión usa nombre y PIN. | — | Q-28 |
| R-21 | BITACORA es de sólo inserción. Ningún rol puede modificarla ni borrarla. | Disparadores `BEFORE UPDATE` y `BEFORE DELETE` que emiten `SIGNAL`, más permisos de la cuenta de aplicación sin `UPDATE` ni `DELETE`. | RF-30, RNF-09 |
| R-22 | Si `BITACORA.sesion_id` tiene valor, la sesión pertenece al mismo `usuario_id` del registro. | Aplicación. | RF-30, RF-31 |
| R-23 | Un usuario tiene como máximo una SESION abierta. Al iniciar una sesión nueva, la anterior se cierra con `motivo_cierre = nueva_sesion` en la misma transacción. | Columna generada `SESION.usuario_sesion_abierta` con `UNIQUE`. | RF-36, CU-22 |
| R-24 | **Tope de intentos (A-18, cerrado):** un dispositivo (`BITACORA.origen`) y un usuario (`BITACORA.usuario_id`) no pueden tener más de 10 registros `pin_fallido` en los últimos 60 minutos. Ventana móvil: el bloqueo se libera cuando los intentos de los últimos 60 minutos bajan de 10. Al alcanzar el tope, el intento se rechaza y se registra `limite_intentos_pin`. | Consultas sobre `BITACORA(accion, origen, fecha_hora)` y `BITACORA(accion, usuario_id, fecha_hora)`. Se aplica en la aplicación. | RF-32, P-32, A-18 |
| R-25 | Una SESION se cierra con `motivo_cierre = vencimiento` cuando `ultima_interaccion_en` tiene más de 1 hora. Las consultas de polling no actualizan `ultima_interaccion_en`. | Verificación en cada solicitud. Sin procesos en segundo plano (Hostinger Business). | RF-35, CU-22 |
| R-26 | Un solo TURNO_GENERAL abierto a la vez. | Igual que R-05, mismo índice. | RF-21, CU-21 |
| R-27 | **Cortesía (S-03, cerrado):** una cortesía sobre un ítem tiene `item_pedido_id` obligatorio. Una cortesía sobre la cuenta tiene `item_pedido_id` nulo. Ambas requieren `motivo`. | `CHECK` en DESCUENTO y aplicación. | RF-17, RF-26 |
| R-28 | Una cuenta en `deuda` no ocupa mesa, no bloquea cierres de turno y puede cobrarse después. Cobro posterior pendiente (Q-45). | Aplicación y columnas generadas `mesa_abierta` y `barra_nombre_abierto`. | RF-37, Q-04, Q-06 |
| R-29 | Sólo se reabren cuentas de turnos abiertos (turno general y turno de caja). | Aplicación. | Q-21, CU-12 |

**Nota sobre columnas generadas:** cada columna generada es `STORED`, y su valor depende sólo de columnas del mismo registro. Se crean en el DDL junto con su índice `UNIQUE`. No se escriben desde la aplicación. MariaDB las soporta desde la versión 10.2.

**Nota sobre `CHECK`:** MariaDB aplica las restricciones `CHECK` desde la versión 10.2.1. El agente verifica en la prueba de concepto que se rechazan valores inválidos.

---

## 6. Trazabilidad: requerimientos a entidades

| Requerimiento | Entidades principales |
|---|---|
| RF-01, RF-02, RF-03 (mesas, cuenta, cambio de mesa) | MESA, CUENTA, HISTORIAL_CUENTA |
| RF-04 (cuentas de barra) | CUENTA (tipo barra) |
| RF-05, RF-06, RF-08, RF-09 (pedidos, estaciones, rondas) | RONDA, ITEM_PEDIDO, ITEM_MODIFICADOR, PRODUCTO, PRODUCTO_TAMANO |
| RF-07 (comandas) | Vista sobre ITEM_PEDIDO filtrada por PRODUCTO.estacion |
| RF-10 (anulación de ítem) | ITEM_PEDIDO, BITACORA |
| RF-11, RF-12, RF-13, RF-14 (menú, precios, disponibilidad) | CATEGORIA, PRODUCTO, PRODUCTO_TAMANO, PRECIO, BITACORA |
| RF-15, RF-16, RF-18, RF-19, RF-20 (cuenta, división, cobro) | CUENTA, PAGO_DECLARADO, SALDO_PENDIENTE |
| RF-17, RF-26 (descuentos y cortesías) | DESCUENTO, BITACORA |
| RF-18 (reapertura y anulación de pago) | CUENTA, HISTORIAL_CUENTA, PAGO_DECLARADO, BITACORA |
| RF-21, RF-22, RF-23, RF-27 (turnos, caja, cuadre) | TURNO_GENERAL, TURNO_CAJA, MOVIMIENTO_CAJA, CUADRE_MEDIO |
| RF-24, RF-25 (reportes) | Consultas sobre PAGO_DECLARADO, ITEM_PEDIDO, DESCUENTO, PRODUCTO |
| RF-28, RF-29 (usuarios y permisos) | USUARIO, ROL, USUARIO_ROL |
| RF-30 (bitácora) | BITACORA, SESION (vía `sesion_id`) |
| RF-31 (cambio de rol con cambio de permisos) | SESION (`rol_activo_id`), BITACORA (`cambio_rol`) |
| RF-32 (intentos fallidos de PIN, tope móvil de 60 minutos por dispositivo y por usuario) | BITACORA (`pin_fallido`, `limite_intentos_pin`, `origen`, `usuario_id`) |
| RF-33, RF-34 (elección de rol, cierre con turno abierto) | SESION, TURNO_CAJA |
| RF-35 (vencimiento por inactividad) | SESION (`ultima_interaccion_en`, `motivo_cierre`) |
| RF-36 (sesión única) | SESION (R-23), BITACORA (`sesion_invalidada`) |
| RNF-09 (trazabilidad) | Campos de auditoría en todas las entidades y BITACORA |

---

## 7. Permisos por entidad (matriz aprobada, D-06)

La matriz por acción aprobada por el dueño está en `docs/decisiones_beer_house.md`. Este cuadro resume el acceso por entidad y es consistente con ella.

| Entidad | Gerente | Administrador | Mesero | Barra | Cocina |
|---|---|---|---|---|---|
| USUARIO, USUARIO_ROL, ROL | Lectura | Alta, asignación y quita de roles, cambio de PIN y desactivación (fila 22) | Propio | Propio | Propio |
| BITACORA | Lectura total | Sin acceso | Sin acceso | Sin acceso | Sin acceso |
| TURNO_GENERAL | Apertura y cierre | Sin acceso | Lectura | Sin acceso | Sin acceso |
| TURNO_CAJA, MOVIMIENTO_CAJA, CUADRE_MEDIO | Lectura total; turno de caja propio (Q-05) | Sin acceso | Propios | Sin acceso | Sin acceso |
| MESA, CUENTA, HISTORIAL_CUENTA | Total; gestión de mesas (fila 33) y paso a deuda (fila 34) | Sin acceso | Operación (abrir, mover, transferir, reabrir con motivo) | Consulta de cuentas de barra | Sin acceso |
| RONDA, ITEM_PEDIDO | Total | Sin acceso | Confirmar, entregar y marcar preparado (ítems de barra, Q-03); anular con motivo | Marcar preparado (ítems de barra) | Marcar preparado (ítems de cocina) |
| CATEGORIA, PRODUCTO, PRODUCTO_TAMANO, PRECIO, MODIFICADOR | Total (carga el menú, P-02) | Sin acceso | Lectura | Lectura | Lectura |
| DESCUENTO | Total | Sin acceso | Crear, con motivo (incluye cortesía) | Sin acceso | Sin acceso |
| PAGO_DECLARADO, SALDO_PENDIENTE | Total | Sin acceso | Crear; anular con motivo | Sin acceso | Sin acceso |

Los permisos son de la capa de aplicación y se evalúan según el rol activo de la sesión (R-07).

---

## 8. Decisiones de modelado y supuestos

| ID | Tema | Decisión |
|---|---|---|
| S-01 | Estado de mesa | No se almacena. Se deriva de la cuenta abierta. |
| S-02 | Precio en el pedido | Se copia el precio al pedir (snapshot). |
| S-03 | Cortesía | **Cerrado: opción 3.** Cortesía sobre un ítem o sobre la cuenta completa, con motivo obligatorio. Se modela como DESCUENTO con `tipo = cortesia`. Se reporta por separado (RF-26). |
| S-04 | Combos | **Cerrado: no hay combos.** Se eliminó `PRODUCTO.tipo`. Cada producto se vende por separado. |
| S-05 | Cerveza y tamaños | Cada tirador es un PRODUCTO de la categoría cervezas, con sus tamaños como PRODUCTO_TAMANO. |
| S-06 | Comidas sin tamaños | Cada comida tiene un único PRODUCTO_TAMANO llamado `Único`. |
| S-07 | Pagos | Declarativos. No hay integración con QR, POS ni pasarelas (RF-18, sección 7). |
| S-08 | Vuelto | Se calcula sólo como dato informativo. |
| S-09 | Eliminación | No hay borrados físicos de transacciones. Se usan estados y banderas. |
| S-10 | Rol activo y permisos | El cambio de rol cambia los permisos (A-5 cerrado). |
| S-11 | Impresión | No hay tablas de impresión. Los reportes se ven en pantalla (RF-27, P-21). |
| S-12 | Facturación | Fuera de alcance. |
| S-13 | Reservas, QR y delivery | Fuera de alcance de la v1. |
| S-14 | Sesión | Vence por inactividad de 1 hora. Una sola sesión abierta por usuario. El polling no la renueva. |
| S-15 | Tope de intentos | **Cerrado: ventana móvil de 60 minutos** (A-18). Se cuenta desde `BITACORA` por `origen` y por `usuario_id`. No se usa la IP. |
| S-16 | Motor MariaDB | Sin índices parciales. Sin `TIMESTAMP` para registros de negocio. Sin JSON nativo: `LONGTEXT` con `JSON_VALID`. |
| S-17 | Catálogo | **Cerrado (P-02):** el gerente carga el menú y los precios desde la aplicación. |
| S-18 | Deuda | Cuenta impaga: estado `deuda` (RF-37, Q-04). |
| S-19 | Caja del gerente | Turno de caja propio (Q-05). |
| S-20 | Cobros QR y transferencia | Por cuenta de mozo (Q-24). Movimientos de caja sólo en efectivo (Q-23). |
| S-21 | Redondeo | Al centavo, mitad hacia arriba (Q-18). |

---

## 9. Puntos abiertos y verificaciones

| ID | Tema | Estado |
|---|---|---|
| V-01 | Versión de la base | **Verificada** con `SELECT VERSION();`: `11.8.9-MariaDB-log`. |
| V-02 | Acceso a la base desde la aplicación en Hostinger Business | **[VERIFICAR]** en la prueba de concepto. Sin impacto en el modelo. |
| V-03 | Compatibilidad de `mysql2` con MariaDB 11.8 | **[VERIFICAR]** en la prueba de concepto. Sin impacto en el modelo. |

Pendientes de negocio con impacto en el DER: Q-45 (cobro o baja de deudas) y Q-46 (cambio de PIN por el propio usuario).

Resueltos en v0.10: V-01 (versión verificada).
Resueltos en v0.9: S-03 (cortesía), S-04 (combos), P-02 (catálogo), A-18 (ventana del tope), D-03 (centavos), D-06 (matriz de permisos).
Resueltos en v0.8: V-01 (motor MariaDB 11.8.9).
Resueltos en v0.7: A-5 (cambio de rol con cambio de permisos).
Resueltos en v0.6: P-32 (tope por usuario).
Resueltos en v0.4: P-31 (origen por dispositivo).

---

## 10. Diagrama entidad-relación

Se puede renderizar en GitHub, en el visor de Mermaid o en cualquier editor compatible.

```mermaid
erDiagram
    %% Seguridad y usuarios
    USUARIO {
        int id PK
        text nombre UK
        text pin_hash
        boolean activo
    }
    ROL {
        int id PK
        text codigo UK
        text nombre
    }
    USUARIO_ROL {
        int usuario_id PK, FK
        int rol_id PK, FK
        datetime asignado_en
    }
    SESION {
        int id PK
        int usuario_id FK
        int rol_activo_id FK
        text dispositivo
        datetime inicio_en
        datetime ultima_interaccion_en
        datetime cierre_en
        text motivo_cierre
    }
    BITACORA {
        bigint id PK
        datetime fecha_hora
        int usuario_id FK
        int sesion_id FK
        text origen
        text accion
        text motivo
        json detalle
    }

    %% Caja y turnos
    TURNO_GENERAL {
        int id PK
        date fecha
        text estado
        int abierto_por FK
        int cerrado_por FK
    }
    TURNO_CAJA {
        int id PK
        int turno_general_id FK
        int usuario_id FK
        dec fondo_inicial
        text estado
    }
    MOVIMIENTO_CAJA {
        int id PK
        int turno_caja_id FK
        text tipo
        text medio
        dec monto
    }
    CUADRE_MEDIO {
        int id PK
        int turno_caja_id FK
        text medio UK
        dec esperado
        dec declarado
        dec diferencia
    }

    %% Mesas y cuentas
    MESA {
        int id PK
        int numero UK
        text zona
        boolean activa
    }
    CUENTA {
        int id PK
        text tipo
        int mesa_id FK
        text nombre_barra
        int comensales
        int mesero_id FK
        int turno_caja_id FK
        text estado
        char moneda
    }
    HISTORIAL_CUENTA {
        int id PK
        int cuenta_id FK
        text tipo
        int usuario_id FK
        datetime fecha_hora
        text motivo
    }

    %% Pedidos
    RONDA {
        int id PK
        int cuenta_id FK
        int numero UK
        int creada_por FK
        datetime creada_en
        text clave_idempotencia UK
    }
    ITEM_PEDIDO {
        int id PK
        int ronda_id FK
        int producto_tamano_id FK
        int cantidad
        dec precio_unitario
        text estado
        text motivo_anulacion
    }

    %% Menú
    CATEGORIA {
        int id PK
        text nombre UK
        int orden
        boolean activa
    }
    PRODUCTO {
        int id PK
        int categoria_id FK
        text nombre
        text estacion
        boolean disponible
        boolean activo
    }
    PRODUCTO_TAMANO {
        int id PK
        int producto_id FK
        text nombre UK
        int volumen_ml
        boolean activo
    }
    PRECIO {
        int id PK
        int producto_tamano_id FK
        dec monto
        date vigente_desde
        int creado_por FK
    }
    MODIFICADOR {
        int id PK
        text nombre UK
        boolean activo
    }
    PRODUCTO_MODIFICADOR {
        int producto_id PK, FK
        int modificador_id PK, FK
    }
    ITEM_MODIFICADOR {
        int item_pedido_id PK, FK
        int modificador_id PK, FK
    }

    %% Cobros y descuentos
    DESCUENTO {
        int id PK
        int cuenta_id FK
        int item_pedido_id FK
        text tipo
        dec monto_aplicado
        text motivo
    }
    PAGO_DECLARADO {
        int id PK
        int cuenta_id FK
        int turno_caja_id FK
        text medio
        dec monto_recibido
        dec monto_aplicado
        dec vuelto
        text estado
        text motivo_anulacion
    }
    SALDO_PENDIENTE {
        int id PK
        int cuenta_id FK
        dec monto
        int registrado_por FK
        datetime registrado_en
    }

    %% Relaciones
    USUARIO ||--o{ USUARIO_ROL : "tiene"
    ROL ||--o{ USUARIO_ROL : "asignado en"
    USUARIO ||--o{ SESION : "inicia"
    ROL ||--o{ SESION : "rol activo"
    USUARIO |o--o{ BITACORA : "registra"
    SESION |o--o{ BITACORA : "origina"

    TURNO_GENERAL ||--o{ TURNO_CAJA : "contiene"
    USUARIO ||--o{ TURNO_CAJA : "abre"
    TURNO_CAJA ||--o{ MOVIMIENTO_CAJA : "registra"
    TURNO_CAJA ||--|{ CUADRE_MEDIO : "cierra con"
    TURNO_CAJA ||--o{ PAGO_DECLARADO : "agrupa cobros"

    MESA |o--o{ CUENTA : "ocupa (una no cerrada)"
    USUARIO ||--o{ CUENTA : "responsable"
    TURNO_CAJA ||--o{ CUENTA : "abierta en"
    CUENTA ||--o{ HISTORIAL_CUENTA : "tiene"

    CUENTA ||--o{ RONDA : "tiene"
    RONDA ||--|{ ITEM_PEDIDO : "contiene"
    PRODUCTO_TAMANO ||--o{ ITEM_PEDIDO : "se pide como"

    CATEGORIA ||--o{ PRODUCTO : "agrupa"
    PRODUCTO ||--|{ PRODUCTO_TAMANO : "ofrece"
    PRODUCTO_TAMANO ||--o{ PRECIO : "historial de"
    PRODUCTO ||--o{ PRODUCTO_MODIFICADOR : "admite"
    MODIFICADOR ||--o{ PRODUCTO_MODIFICADOR : "en"
    ITEM_PEDIDO ||--o{ ITEM_MODIFICADOR : "tiene"
    MODIFICADOR ||--o{ ITEM_MODIFICADOR : "aplicado"
    USUARIO ||--o{ PRECIO : "crea"

    CUENTA ||--o{ DESCUENTO : "tiene"
    ITEM_PEDIDO |o--o{ DESCUENTO : "aplica a"
    CUENTA ||--o{ PAGO_DECLARADO : "cobrada con"
    CUENTA ||--o{ SALDO_PENDIENTE : "registra"
```

---

## 11. Próximos pasos

1. Verificar en Hostinger el acceso a la base desde la aplicación (V-02) y la compatibilidad de `mysql2` (V-03). La versión ya está verificada.
2. Validar el DER con el analista de sistemas.
3. Generar el DDL de MariaDB 11.8 a partir de la sección 3 y las reglas de la sección 5. El DDL es `001_inicial.sql` en el repositorio.
