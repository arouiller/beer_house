# Juan Griego (beer house): respuestas a la segunda ronda de consultas

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.1 | 2026-11-27 | Arquitecto de sistemas (respuesta preparada) | Respuesta a las consultas Q-07 a Q-67 de `consultas_ronda2_beer_house.md`. Q-63 a Q-67 aplicadas a los documentos. Q-07 a Q-62 quedan como propuesta hasta la confirmación de quien responde. |

**Cómo leer este documento:**
- **Aplicada:** el cambio ya está en los documentos.
- **Propuesta, confirmar:** respuesta propuesta. Se aplicará cuando la confirme quien la responde.
- **Pendiente del dueño:** decisión de negocio que no tiene propuesta cerrada.

## Resumen

| Estado | Consultas |
|---|---|
| Aplicada | Q-63, Q-64, Q-65, Q-66, Q-67 (incluido el renombre a TURNO_CAJA, decidido por el dueño) |
| Propuesta, confirmar | Q-07, Q-08, Q-10, Q-20, Q-33, Q-36, Q-38, Q-39, Q-48 a Q-60, Q-62 |
| Ya aplicada en la primera ronda, confirmar | Q-11, Q-13, Q-19, Q-28 |
| Pendiente del dueño | Q-32, Q-37, Q-40, Q-45, Q-46, Q-47, Q-61 |

## 1. Abiertas de la primera ronda

| Consulta | Respuesta propuesta | Responde | Estado |
|---|---|---|---|
| Q-07 | Sí. Script de carga inicial con el primer administrador, el primer gerente y las mesas (cuando llegue Q-32). | Arquitecto | Propuesta, confirmar |
| Q-08 | Sí. Polling con respuesta completa en la v1, sin consulta incremental. Se quita el número de versión por recurso de arquitectura 6 y 14. | Arquitecto | Propuesta, confirmar |
| Q-10 | El desarrollador escribe el DDL (fase 1) y el contrato (fase 2). El arquitecto revisa. | Arquitecto | Propuesta, confirmar |
| Q-11 | Una ronda nueva devuelve la cuenta a `abierta`. | Arquitecto | Aplicada en la primera ronda, confirmar |
| Q-13 | Se anula el ítem completo; no hay anulación parcial. | Arquitecto | Aplicada en la primera ronda, confirmar |
| Q-19 | La división de cuenta es sólo ayuda de pantalla. | Arquitecto | Aplicada en la primera ronda, confirmar |
| Q-20 | Sin modificadores con precio en la v1. | Dueño | Propuesta, confirmar |
| Q-28 | El PIN deja de ser único (R-20 quitada). | Arquitecto | Aplicada en la primera ronda, confirmar |
| Q-32 | Lista real de mesas (número y zona). | Dueño | Pendiente del dueño |
| Q-33 | El host de conexión se define en la fase 0. | Arquitecto | Propuesta, confirmar |
| Q-36 | Monitoreo externo de disponibilidad. Resumen diario de `limite_intentos_pin` en la bitácora. | Arquitecto | Propuesta, confirmar |
| Q-37 | Fecha y medio de la confirmación escrita del riesgo sin respaldo. | Dueño | Pendiente del dueño |
| Q-38 | Español para el dominio; inglés sólo para términos técnicos. | Arquitecto | Propuesta, confirmar |
| Q-39 | Montos como enteros en centavos, sin librería de decimales. Se corrige diseño 5.2. | Arquitecto | Propuesta, confirmar |
| Q-40 | Validar la vista del mozo en barra con el prototipo. | Dueño | Pendiente del dueño |
| Q-45 | El gerente cobra y da de baja, con motivo y bitácora. | Dueño | Pendiente del dueño |
| Q-46 | Sí, cada usuario cambia su PIN con el PIN actual. | Dueño | Pendiente del dueño |
| Q-47 | Pruebas de datos en local; Hostinger sólo para la fase 0. | Dueño | Pendiente del dueño |

## 2. Prioridad alta (nuevas)

| Consulta | Respuesta propuesta | Responde | Bloquea | Estado |
|---|---|---|---|---|
| Q-48 | Sí: el esperado de cada medio se calcula con los pagos del turno de caja (`PAGO_DECLARADO.turno_caja_id`), sin importar el responsable actual de la cuenta. Se reemplaza "cuenta del mozo responsable" por "cuenta de cobro del mozo que registra el pago". | Dueño (sentido), arquitecto (fórmula) | Fase 1 | Propuesta, confirmar |
| Q-49 | El gerente usa la cuenta de cobro que usa en la práctica; su cuadre se calcula igual que el de un mozo. | Dueño | Fase 4 | Propuesta, confirmar |
| Q-50 | Regla propuesta: el precio vigente es el de mayor `vigente_desde` menor o igual a la fecha operativa en la que se pide. Un precio cargado durante un turno abierto no puede tener `vigente_desde` menor o igual a la fecha de ese turno. Sin turno abierto, el menú muestra el precio del próximo turno. | Arquitecto, con confirmación del dueño | Fase 1 | Propuesta, confirmar |
| Q-51 | Sí: el mozo puede pasar una cuenta a deuda con motivo obligatorio y bitácora. El gerente la revisa en RF-38. | Dueño | Fases 3 y 4 | Propuesta, confirmar |
| Q-52 | Desde cualquier estado distinto de `cerrada`. El motivo queda en bitácora y en HISTORIAL_CUENTA con tipo `paso_a_deuda`. Se registra un SALDO_PENDIENTE con el monto adeudado. | Dueño (1), arquitecto (2 y 3) | Fase 1 | Propuesta, confirmar |
| Q-53 | Sí a las dos preguntas: el gerente puede cerrar el turno de un mozo que se fue sin cerrarlo, y registrar movimientos de caja en ese turno, con motivo y bitácora. | Dueño | Fase 3 | Propuesta, confirmar |
| Q-54 | Opcional, desde el rol gerente. Sin turno de caja abierto, el gerente no cobra ni recibe cuentas. | Dueño | Fase 4 | Propuesta, confirmar |

## 3. Prioridad media (nuevas)

| Consulta | Respuesta propuesta | Responde | Bloquea | Estado |
|---|---|---|---|---|
| Q-55 | Basta con que estén abiertos el turno general y el turno de caja de quien reabre. Quien reabre pasa a ser responsable (HISTORIAL_CUENTA). El pago nuevo va a su turno. Se escribe en CU-12 y en el DER. | Dueño | Fase 4 | Propuesta, confirmar |
| Q-56 | Sí se puede anular un pago de un turno cerrado. El cuadre cerrado no se recalcula; la anulación queda en bitácora y en el reporte del turno general como ajuste. | Dueño | Fase 4 | Propuesta, confirmar |
| Q-57 | Los ítems cuentan como venta del día en que se pidieron. El cobro posterior de una deuda aparece como cobro de deuda, separado, en el día del cobro. | Dueño | Fase 5 | Propuesta, confirmar |
| Q-58 | Quitar un rol al usuario con sesión abierta cierra la sesión con el motivo nuevo `cambio_permisos`. Se puede desactivar a un usuario con cuentas en deuda, pero no al único gerente activo. | Dueño | Fase 3 | Propuesta, confirmar |
| Q-59 | Mostrar la lista de usuarios sólo en dispositivos donde ya inició sesión alguien del personal. En un dispositivo nuevo, escribir el nombre. | Dueño | Fase 3 | Propuesta, confirmar |
| Q-60 | Cada usuario activa el sonido en su dispositivo; se guarda en el navegador. | Dueño | Fase 6 | Propuesta, confirmar |
| Q-61 | Confirmar en el panel de Hostinger cuántas bases permite el plan contratado, antes de aceptar el riesgo de Q-47. | Dueño | Q-47 y fase 0 | Pendiente del dueño |
| Q-62 | Sí, sólo para la fase 0 y antes de cargar datos reales, con prefijo `f0_` en las tablas de prueba que se borran al terminar. | Dueño | Fase 0 | Propuesta, confirmar |

## 4. Mantenimiento de la documentación

| Consulta | Resultado | Estado |
|---|---|---|
| Q-63 | Índice actualizado con las versiones vigentes. | Aplicada |
| Q-64 | Referencias cruzadas actualizadas en casos de uso, flujos, arquitectura (sección 13), diseño, instrucciones y DER. Reglas R-01 a R-29. | Aplicada |
| Q-65 | Matriz por entidad del DER (sección 7) alineada con D-06. | Aplicada |
| Q-66 | D-06 corregida a filas 24 a 34; la fila 34 pasa a "Pasar cuenta a deuda". RF-30 completado con `cuenta_a_deuda`, `cambio_pin` y `desactivacion_usuario`. | Aplicada |
| Q-67 | RF-22 aclara que los movimientos de caja son sólo en efectivo; gerente con turno de caja en la sección 4; cuenta en deuda en el modelo conceptual; nota de versión corregida. TURNO_MOZO renombrada a TURNO_CAJA (DER v0.13, decisiones v0.8, arquitectura v0.16). | Aplicada |

## 5. Próximos pasos

1. El dueño responde Q-32, Q-37, Q-40, Q-45, Q-46, Q-47 y Q-61, y las decisiones de Q-48 a Q-60 que las necesitan.
2. El arquitecto confirma las propuestas marcadas "Propuesta, confirmar".
3. Con las confirmaciones, se aplican a los documentos las propuestas confirmadas, y se actualiza esta tabla.
