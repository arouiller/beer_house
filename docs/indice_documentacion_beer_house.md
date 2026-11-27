# Juan Griego (beer house): índice de documentación

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.3 | 2026-11-27 | Arquitecto de sistemas | Versiones de precedencia actualizadas: requerimientos v0.24, casos de uso v0.12, flujos v0.8, DER v0.11, decisiones v0.6, arquitectura v0.14, diseño v0.4, fase 0 v0.3, instrucciones v0.2. Rutas `docs/` (Q-41). Pendientes actualizados (Q-32, Q-37, Q-40, Q-45 a Q-47). |
| v0.2 | 2026-11-27 | Arquitecto de sistemas | Versiones de precedencia actualizadas: flujos v0.7, DER v0.10, arquitectura v0.13, decisiones v0.5, diseño v0.3. Pendientes de documentación actualizados. |
| v0.1 | 2026-11-27 | Arquitecto de sistemas | Primer índice. Lista los documentos del proyecto con versión, propósito, audiencia y orden de precedencia. |

## 1. Orden de precedencia

Si dos documentos se contradicen, manda el de número más bajo. Se informa la contradicción antes de seguir.

| Nivel | Documento | Versión | Qué define |
|---|---|---|---|
| 1 | Requerimientos | v0.23 | Qué debe hacer el sistema (RF, RNF, supuestos, riesgos). |
| 2 | Casos de uso | v0.11 | Cómo se usa el sistema, con flujos y criterios. |
| 3 | Flujos de operación del mesero | v0.7 | Secuencia real de trabajo del mesero. |
| 4 | DER | v0.10 | Modelo de datos, reglas de integridad R-01 a R-27 y matriz de permisos por entidad. |
| 5 | Arquitectura | v0.13 | Decisiones (AD), stack, restricciones de plataforma y riesgos. |
| 6 | Decisiones | v0.5 | Respuestas del dueño, verificaciones de plataforma y matriz de permisos aprobada (D-06). |
| 7 | Diseño del desarrollador | v0.4 | Cómo se implementa: estructura, convenciones, sesión, transacciones, pantallas y despliegue. |

Documentos de apoyo, sin precedencia propia:

| Documento | Versión | Qué contiene |
|---|---|---|
| Instrucciones para el desarrollador | v0.2 | Orden de lectura, reglas de trabajo, fases y criterios de entrega. |
| Fase 0, prueba de plataforma | v0.3 | Especificación de la primera prueba en Hostinger. |
| Índice de documentación | v0.3 | Este documento. |

## 2. Qué leer según el rol

| Lector | Documentos |
|---|---|
| Desarrollador | Instrucciones, índice, requerimientos, casos de uso, flujos, DER, arquitectura, diseño, decisiones, fase 0. |
| Analista o dueño | Requerimientos, casos de uso, flujos, decisiones. |
| Tercero que opera el sistema | Arquitectura (sección 8 y 11), decisiones, instrucciones (sección 3 y 8). |

## 3. Pendientes de documentación

- Flujos del mesero (v0.7): pendiente la confirmación del dueño sobre quién marca como preparado los ítems de barra (decisión 13).
- Requerimientos (v0.23), sección 7: la nota sobre la versión de MariaDB dice que se verifica en el panel. Ya está verificada (`11.8.9-MariaDB-log`). Se actualiza en la próxima versión.
- Las referencias cruzadas de los documentos se actualizaron en esta versión (Q-42).
- Resultados de la fase 0: `fase0_resultados_beer_house.md`, cuando el desarrollador lo entregue.
- Lista de accesos y responsables de Hostinger y GitHub: entrega por separado, no incluida en este índice.
