# Juan Griego (beer house): registro de decisiones

Registro de respuestas del dueño, decisiones y verificaciones de la plataforma. Cada decisión queda con fecha y con el documento que debe reflejarla. Las contraseñas nunca se registran aquí.

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.8 | 2026-11-27 | Arquitecto de sistemas | Renombre TURNO_MOZO a TURNO_CAJA aprobado (Q-67). Fila de decisión añadida. |
| v0.7 | 2026-11-27 | Arquitecto de sistemas | Corregido el rango de filas de D-06 (24 a 34) y el nombre de la fila 34, que pasa a "Pasar cuenta a deuda" (Q-66). |
| v0.6 | 2026-11-27 | Respuestas del dueño a las consultas Q-01 a Q-44 aplicadas: matriz D-06 (filas 5, 10, 22, 24 a 34), reapertura por mozo y gerente, cuenta en deuda (RF-37), turno de caja del gerente, cobros QR y transferencia por cuenta de mozo, redondeo, día operativo, administración de usuarios. Datos de conexión retirados del documento (Q-43). Plan sin segunda base de datos (Q-34). |
| v0.5 | 2026-11-27 | Datos de conexión entregados por separado (fuera del repositorio); sin entradas en Remote MySQL; límite de conexiones del plan **100**. Prueba de conexión pendiente con la aplicación. |
| v0.4 | 2026-11-27 | Verificación de versión: `SELECT VERSION();` devuelve `11.8.9-MariaDB-log` (V-01 verificado). |
| v0.3 | 2026-11-27 | Cerradas A-18, P-02 y S-03. |
| v0.2 | 2026-11-27 | D-06 cerrada: matriz de permisos aprobada, con descuentos para el mesero (fila 11). |
| v0.1 | 2026-11-27 | Primer registro. |

## Verificaciones de plataforma

| ID | Tema | Resultado | Fuente | Aplicar en |
|---|---|---|---|---|
| V-01 | Versión de MariaDB | **Verificada:** `11.8.9-MariaDB-log`. | `SELECT VERSION();` en el entorno del dueño | DER (1 y 9), arquitectura (8 y 9), diseño (2) |
| V-02 | Conexión de la aplicación a la base desde el mismo sitio | Datos de conexión entregados por separado (fuera del repositorio). Remote MySQL sin entradas. **Pendiente de prueba** con la aplicación. **Pendiente de confirmar** si el host de conexión desde el mismo sitio es el host remoto o `localhost`/socket. | Dueño | DER (9), diseño (6.3) |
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
| Q-01 | Reapertura de cuenta cerrada | Mozo y gerente. Corrige la fila 10 de esta matriz. | RF-18, CU-12, flujo 8 |
| Q-03 | Preparado de ítems de barra | El mozo también puede marcarlo. Corrige la fila 5. | Flujo 2 |
| Q-04 | Cuenta impaga | Cliente que se va sin pagar: la cuenta pasa a `deuda`, sale de la mesa y queda en la lista de deudas. No bloquea cierres de turno. Cobro posterior pendiente (Q-45). | RF-37, DER, CU-23, flujo 7 |
| Q-05 | Caja del gerente | El gerente abre un turno de caja propio. | RF-21, CU-21, DER TURNO_CAJA |
| Q-06 | Cierre de turno con cuentas abiertas | No cierra con cuentas abiertas (abierta, pidió cuenta, por cobrar). Las deudas no bloquean. | RF-23, CU-14, flujo 9 |
| Q-09 | Matriz D-06 | Se aprueban las once filas (24 a 34). Ajustes: pasar a deuda sólo gerente; reporte del propio turno para mesero y gerente. | D-06 |
| Q-14 | Avisos de ítems listos y anulaciones | Cambio visual con sonido opcional; la anulación queda hasta que la estación la confirme. | RF-08, flujo 4 |
| Q-16 | Neto menor a lo pagado | Se impide con error. | R-12, CU-07, CU-08 |
| Q-17 | Cortesía y rondas nuevas | La cortesía cubre el monto que había al aplicarla. | CU-08, DESCUENTO |
| Q-18 | Redondeo | Al centavo, mitad hacia arriba. Sin redondeo a múltiplos de 10. | RF-14, RF-16, diseño 5.2 |
| Q-21 | Reapertura en turnos cerrados | Sólo en turnos abiertos. | CU-12, DER R-29 |
| Q-23 | Movimientos de caja | Sólo en efectivo. | DER MOVIMIENTO_CAJA |
| Q-24 | Cobros QR y transferencia | Se registran en la cuenta del mozo responsable. | RF-18, DER, flujos 7 y 9 |
| Q-25 | Día operativo y precios | Día operativo = fecha de apertura del turno general. Un precio nuevo entra con el turno general siguiente. | DER, RF-14, R-09 |
| Q-26 | Reporte de saldos y deudas | Sí, para el gerente. | RF-37 |
| Q-27 | Administración de usuarios | El administrador cambia el PIN, quita roles y desactiva usuarios. No desactiva a quien tiene turno abierto. | RF-29, CU-17, fila 22 |
| Q-28 | PIN único | Se quita la regla R-20. | DER, CU-17 |
| Q-29 | Vencimiento de sesión | Aviso 5 minutos antes; tocar "seguir" renueva la sesión. | RF-35, CU-22 |
| Q-30 | Sesión de cocina | Puede vencer, con aviso visible. | RF-35, arquitectura 6 |
| Q-31 | Tirador | Cada tirador es un producto (S-05). | RF-12 |
| Q-34 | Segunda base de datos | El plan no permite una segunda base. Entorno de prueba pendiente (Q-47). | Fase 0, arquitectura 8, diseño 10.6 |
| Q-35 | Ramas | `main` para producción y `prueba` para el sitio de prueba. | Instrucciones 6, diseño 10.1, arquitectura 8 |
| Q-43 | Datos de conexión | Retirados de los documentos; se entregan por separado. | Decisiones, fase 0 |
| Q-67 | Nombre del turno de caja | La entidad se llama TURNO_CAJA para mesero y gerente. Se renombran la tabla, la columna `turno_caja_id` y las acciones de bitácora `apertura_turno_caja` y `cierre_turno_caja`. | DER, requerimientos, arquitectura, flujos |

### Matriz de permisos aprobada (D-06)

| # | Acción | Quién puede |
|---|---|---|
| 1 | Ver plano de mesas | Gerente, mesero |
| 2 | Abrir cuenta de mesa | Mesero, gerente |
| 3 | Abrir cuenta de barra | Mesero, gerente |
| 4 | Confirmar ronda de pedido | Mesero, gerente |
| 5 | Marcar ítem preparado | Mesero (ítems de barra), barra (sus ítems), cocina (sus ítems), gerente |
| 6 | Marcar ítem entregado | Mesero, gerente |
| 7 | Anular ítem (con motivo) | Mesero, gerente |
| 8 | Mover cuenta a otra mesa libre | Mesero, gerente |
| 9 | Transferir cuenta a otro mesero | Mesero, gerente |
| 10 | Reabrir cuenta cerrada (con motivo) | Mesero, gerente |
| 11 | Aplicar descuento (con motivo) | Mesero, gerente |
| 12 | Aplicar cortesía (con motivo) | Mesero, gerente |
| 13 | Registrar cobro | Mesero, gerente |
| 14 | Anular pago (con motivo) | Mesero, gerente |
| 15 | Cambiar precio | Gerente |
| 16 | Abrir y cerrar turno general | Gerente |
| 17 | Abrir y cerrar turno de caja | Mesero (propio), gerente |
| 18 | Registrar ingreso, retiro o gasto de caja | Mesero (propio), gerente |
| 19 | Ver reportes | Gerente |
| 20 | Ver bitácora | Gerente |
| 21 | Cargar menú, categorías y precios | Gerente |
| 22 | Dar de alta usuarios, asignar y quitar roles, cambiar PIN y desactivar usuarios | Administrador |
| 23 | Cambiar rol activo | Cualquier usuario con más de un rol |
| 24 | Marcar cerveza fuera de servicio y reactivarla (CU-13) | Mesero, gerente |
| 25 | Marcar producto agotado hoy (RF-13) | Mesero, gerente |
| 26 | Marcar cuenta como "pidió cuenta" (CU-10) | Mesero, gerente |
| 27 | Registrar saldo pendiente (CU-11) | Mesero, gerente |
| 28 | Dividir cuenta (CU-11, ayuda de pantalla) | Mesero, gerente |
| 29 | Consultar cuentas de barra | Barra, mesero, gerente |
| 30 | Ver pantalla de cocina (RF-07) | Cocina, gerente |
| 31 | Ver cuenta y su resumen (RF-15, RF-19) | Mesero, gerente |
| 32 | Ver reporte de cierre del propio turno (RF-27) | Mesero (propio), gerente |
| 33 | Gestionar mesas (alta, zona, activa) | Gerente |
| 34 | Pasar cuenta a deuda (Q-04, RF-37) | Gerente |

## Decisiones pendientes

Pendientes del dueño (ver `exchanges/respuestas_consultas_beer_house.md`): Q-32 (lista de mesas), Q-37 (fecha y medio de la confirmación escrita del riesgo sin respaldo), Q-45 (cobro o baja de deudas), Q-46 (cambio de PIN por el propio usuario), Q-47 (entorno de prueba sin segunda base). Pendiente de prototipo: Q-40. Pendientes técnicos: V-02 y V-03, en la prueba de concepto.
