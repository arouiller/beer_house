# Juan Griego (beer house): registro de decisiones

Registro de respuestas del dueño, decisiones y verificaciones de la plataforma. Cada decisión queda con fecha y con el documento que debe reflejarla. Las contraseñas nunca se registran aquí.

## Control de versiones

| Versión | Fecha | Cambios |
|---|---|---|
| v0.5 | 2026-11-27 | Datos de conexión informados por el dueño: host `srv688.hstgr.io`, usuario de aplicación `u582091346_juangriego`, sin entradas en Remote MySQL, límite de conexiones del plan **100**. Prueba de conexión pendiente con la aplicación. |
| v0.4 | 2026-11-27 | Verificación de versión: `SELECT VERSION();` devuelve `11.8.9-MariaDB-log` (V-01 verificado). |
| v0.3 | 2026-11-27 | Cerradas A-18, P-02 y S-03. |
| v0.2 | 2026-11-27 | D-06 cerrada: matriz de permisos aprobada, con descuentos para el mesero (fila 11). |
| v0.1 | 2026-11-27 | Primer registro. |

## Verificaciones de plataforma

| ID | Tema | Resultado | Fuente | Aplicar en |
|---|---|---|---|---|
| V-01 | Versión de MariaDB | **Verificada:** `11.8.9-MariaDB-log`. | `SELECT VERSION();` en el entorno del dueño | DER (1 y 9), arquitectura (8 y 9), diseño (2) |
| V-02 | Conexión de la aplicación a la base desde el mismo sitio | Datos informados: host `srv688.hstgr.io`, usuario `u582091346_juangriego`, Remote MySQL sin entradas. **Pendiente de prueba** con la aplicación. **Pendiente de confirmar** si el host de conexión desde el mismo sitio es `srv688.hstgr.io` o `localhost`/socket: `srv688.hstgr.io` es el nombre del servidor para conexiones remotas. | Dueño | DER (9), diseño (6.3) |
| V-03 | Compatibilidad de `mysql2` con MariaDB 11.8.9 | Pendiente de prueba de concepto. | — | DER (9) |
| V-04 | Límite de conexiones del plan | **100 conexiones** simultáneas, informado por el dueño. Se usa un pool de hasta 10 conexiones por proceso. | Dueño | Diseño (3, 11) |

## Decisiones cerradas

| ID | Tema | Decisión | Aplicado en |
|---|---|---|---|
| D-01 | Migraciones | Sin librería de migraciones en la v1. Runner propio con scripts numerados. | Diseño v0.2 |
| D-02 | Pruebas | `node:test` sin librería adicional. | Diseño v0.2 |
| D-03 | Montos | Hay centavos. Precisión exacta (`DECIMAL(12,2)`), nunca punto flotante. | Diseño v0.2, DER v0.9, requerimientos v0.23 |
| D-04 | Repositorio GitHub | Cuenta **arouiller**. El dueño tiene acceso. | Diseño v0.2 |
| D-05 | Plan de Hostinger | **Business**, con Node.js. | Diseño v0.2, arquitectura v0.12 |
| D-06 | Matriz de permisos por acción | Aprobada, con la fila 11 cambiada: el mesero puede aplicar descuentos. Ver tabla abajo. | DER v0.9, diseño v0.2 |
| A-18 | Ventana del tope de intentos | **Sí.** Conteo móvil de los últimos 60 minutos. El bloqueo se libera cuando los intentos de la última hora bajan de 10. | Diseño v0.2, DER v0.9 (R-24), arquitectura v0.12, requerimientos v0.23, casos de uso v0.11 |
| P-02 | Catálogo y quién lo gestiona | **Sí.** El gerente carga el menú y los precios desde la aplicación. | DER v0.9, requerimientos v0.23, casos de uso v0.11 |
| P-04 | Horario y pico | Cerrada: no es necesaria para la definición. Se mide en la prueba de concepto. | Requerimientos v0.23 |
| S-03 | Alcance de la cortesía | **Opción 3:** cortesía sobre un ítem o sobre la cuenta completa, con motivo obligatorio. | DER v0.9, diseño v0.2, requerimientos v0.23, casos de uso v0.11 |
| S-04 | Combos | **No hay combos.** Cada producto se vende por separado. | DER v0.9, arquitectura v0.12, requerimientos v0.23, casos de uso v0.11 |

### Matriz de permisos aprobada (D-06)

| # | Acción | Quién puede |
|---|---|---|
| 1 | Ver plano de mesas | Gerente, mesero |
| 2 | Abrir cuenta de mesa | Mesero, gerente |
| 3 | Abrir cuenta de barra | Mesero, gerente |
| 4 | Confirmar ronda de pedido | Mesero, gerente |
| 5 | Marcar ítem preparado | Barra (sus ítems), cocina (sus ítems), gerente |
| 6 | Marcar ítem entregado | Mesero, gerente |
| 7 | Anular ítem (con motivo) | Mesero, gerente |
| 8 | Mover cuenta a otra mesa libre | Mesero, gerente |
| 9 | Transferir cuenta a otro mesero | Mesero, gerente |
| 10 | Reabrir cuenta cerrada (con motivo) | Gerente |
| 11 | Aplicar descuento (con motivo) | Mesero, gerente |
| 12 | Aplicar cortesía (con motivo) | Mesero, gerente |
| 13 | Registrar cobro | Mesero, gerente |
| 14 | Anular pago (con motivo) | Mesero, gerente |
| 15 | Cambiar precio | Gerente |
| 16 | Abrir y cerrar turno general | Gerente |
| 17 | Abrir y cerrar turno de mozo | Mesero (propio), gerente |
| 18 | Registrar ingreso, retiro o gasto de caja | Mesero (propio), gerente |
| 19 | Ver reportes | Gerente |
| 20 | Ver bitácora | Gerente |
| 21 | Cargar menú, categorías y precios | Gerente |
| 22 | Dar de alta usuarios y asignar roles | Administrador |
| 23 | Cambiar rol activo | Cualquier usuario con más de un rol |

## Decisiones pendientes

Ninguna de negocio. Pendientes técnicos: V-02 (prueba real de conexión y host definitivo para el mismo sitio) y V-03 (compatibilidad de `mysql2`), ambos en la prueba de concepto.
