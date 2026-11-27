# Juan Griego (beer house): respuestas a la tercera ronda de consultas

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.1 | 2026-11-27 | Arquitecto de sistemas (respuesta preparada) | Respuesta a Q-68 a Q-74 de `consultas_ronda3_beer_house.md` (v0.1). Q-70 y Q-74 aplicadas a los documentos (DER v0.14, arquitectura v0.17, decisiones, índice). Q-68, Q-69, Q-71, Q-72 y Q-73 quedan como propuesta o pendiente del dueño. |

**Cómo leer este documento:**
- **Aplicada:** el cambio ya está en los documentos.
- **Propuesta, confirmar:** respuesta propuesta. Se aplica cuando la confirme quien corresponde.
- **Pendiente del dueño:** decisión de negocio sin propuesta cerrada.

## Resumen

| Consulta | Tema | Estado |
|---|---|---|
| Q-68 | Confirmación de las siete propuestas del arquitecto | Propuesta, confirmar |
| Q-69 | Confirmaciones del dueño (Q-11, Q-13, Q-19, Q-20, Q-28, Q-48 a Q-60, Q-62) | Pendiente del dueño |
| Q-70 | R-01 y R-02 frente al estado `deuda` | Aplicada |
| Q-71 | Motivo de cierre y código de error por desactivación de usuario | Propuesta, confirmar |
| Q-72 | Acción de bitácora `quita_rol` | Propuesta, confirmar |
| Q-73 | Diseño del desarrollador sin las dos rondas | Propuesta, confirmar (diseño v0.6) |
| Q-74 | Restos del renombre a TURNO_CAJA y textos viejos | Aplicada |

## 1. Confirmaciones pendientes

### Q-68. Propuestas que dependen sólo del arquitecto
- **Respuesta propuesta:** sí. Se dan por confirmadas Q-07 (script de carga inicial), Q-08 (polling con respuesta completa en la v1, sin consulta incremental), Q-10 (el desarrollador escribe el DDL y el contrato, y el arquitecto revisa), Q-33 (el host se define en la fase 0), Q-36 (monitoreo externo y resumen diario de `limite_intentos_pin`), Q-38 (español para el dominio) y Q-39 (montos en centavos, sin librería de decimales).
- **Aplicación:** en una sola versión por documento afectado (diseño v0.6, arquitectura, instrucciones). Se hace junto con Q-73.
- **Estado:** **Propuesta, confirmar.** Bloquea el inicio de la fase 1.

### Q-69. Confirmaciones del dueño
- **Respuesta:** no se puede responder desde el documento. Se espera la lista con "sí" o "no" para cada consulta. Primero Q-48, Q-50 y Q-52, que bloquean la fase 1.
- **Estado:** **Pendiente del dueño.**

## 2. Prioridad alta (nuevas)

### Q-70. R-01 y R-02 frente al estado deuda
- **Respuesta:** correcto. R-01 y R-02 se reescriben con los estados que ocupan mesa o nombre de barra: `abierta`, `pidio_cuenta` y `por_cobrar`. Una cuenta en `deuda` no ocupa mesa (R-28). La descripción de MESA se corrige en el mismo sentido.
- **Aplicación:** DER v0.14.
- **Estado:** **Aplicada.**

### Q-71. Cierre de sesión por desactivación de usuario
- **Respuesta propuesta:** sí. Un único motivo de cierre `administrador` para la desactivación y para la quita del rol activo (Q-58). Código de error 401 `SESION_CERRADA_ADMINISTRADOR`, para que el dispositivo avise. El DER y el diseño (5.3) lo registran cuando se aplique.
- **Estado:** **Propuesta, confirmar.** Bloquea la fase 1.

### Q-72. Acción de bitácora para quitar roles
- **Respuesta propuesta:** sí. Se agrega `quita_rol` a la lista de acciones de BITACORA, junto con `asignacion_rol`. El detalle guarda el rol afectado.
- **Estado:** **Propuesta, confirmar.** Bloquea la fase 1, porque la lista va en un `CHECK`.

### Q-73. El diseño del desarrollador no recoge las dos rondas
- **Respuesta propuesta:** sí. Diseño del desarrollador v0.6 con: paso a deuda y reapertura con verificación de turnos (sección 7); lista de deudas, reporte de saldos, turno de caja del gerente, aviso de vencimiento y la pantalla de administrador (sección 8.2); R-28, R-29 y CU-23 en las pruebas (sección 9.3); redondeo y aviso de 5 minutos (sección 11).
- **Estado:** **Propuesta, confirmar.** Bloquea la fase 1 (pruebas de reglas) y la fase 6 (pantallas).

## 3. Mantenimiento

### Q-74. Restos del renombre y textos viejos
- **Respuesta:** correcto. Se aplicó lo siguiente:
  - DER v0.14: descripción de TURNO_CAJA como turno de mesero o gerente; MOVIMIENTO_CAJA y R5 con "turno de caja"; R-05 con "turnos de caja".
  - Arquitectura v0.17: módulo de caja con "turno de caja"; sección 13 con la cuenta en deuda y R-28, R-29, y sin "dos puntos pendientes" en flujos.
  - Decisiones: D-06 fila 17 "Abrir y cerrar turno de caja"; Q-09 "pasar a deuda sólo gerente".
  - Índice: DER con reglas R-01 a R-29.
- **Pendiente en prosa:** "turno de mozo" se conserva cuando habla de la persona (por ejemplo, "cierre de turno de mozo" en el flujo 9 y en los casos de uso). Si el arquitecto prefiere cambiarlo en todo el texto, se hace en la versión siguiente de cada documento.
- **Estado:** **Aplicada.**

## 4. Próximos pasos

1. El arquitecto confirma Q-68, Q-71, Q-72 y Q-73, y se aplican en diseño v0.6, arquitectura y DER.
2. El dueño responde Q-69, empezando por Q-48, Q-50 y Q-52.
3. Se revisan las pendientes del dueño de rondas anteriores: Q-32, Q-37, Q-40, Q-45, Q-46, Q-47 y Q-61.
