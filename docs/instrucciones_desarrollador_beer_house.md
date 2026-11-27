# Juan Griego (beer house): instrucciones para el desarrollador

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.3 | 2026-11-27 | Arquitecto de sistemas | Reglas R-01 a R-29 (Q-64). |
| v0.2 | 2026-11-27 | Arquitecto de sistemas | Ramas `main` para producción y `prueba` para el sitio de prueba (Q-35). Rutas `docs/`. |
| v0.1 | 2026-11-27 | Arquitecto de sistemas | Primera versión. Orden de lectura, reglas de trabajo, fases y criterios de entrega. |

## 1. Qué es este proyecto

Un sistema web para operar un beer house en Cerrito, Entre Ríos: mesas, pedidos, comandas, cobros declarados, turnos de mozo, caja, menú y reportes básicos. Lo usan celulares y tablets Android desde el navegador, y una tablet fija en cocina. Se aloja en Hostinger Business con Node.js 22 y base MariaDB 11.8.9.

## 2. Qué leer, en este orden

1. `indice_documentacion_beer_house.md`: qué documento es cuál y cuál manda si hay contradicción.
2. `requerimientos_beer_house.md`: qué debe hacer el sistema (RF, RNF).
3. `casos_de_uso_beer_house.md`: cómo se usa, con flujos y criterios.
4. `flujos_operacion_mesero_beer_house.md`: flujo real del mesero.
5. `der_beer_house.md`: modelo de datos y reglas de integridad R-01 a R-29.
6. `arquitectura_beer_house.md`: decisiones (AD), stack, riesgos.
7. `diseno_desarrollador_beer_house.md`: lo que se implementa: estructura, convenciones, sesión, transacciones, pantallas, despliegue.
8. `decisiones_beer_house.md`: respuestas del dueño y matriz de permisos aprobada (D-06).
9. `fase0_prueba_plataforma_beer_house.md`: primera tarea a realizar.

## 3. Reglas de trabajo

- **No inventar reglas de negocio.** Si algo no está en los documentos, se pregunta al arquitecto. No se decide en el código.
- **Fuente de verdad:** si dos documentos se contradicen, manda el de mayor nivel del índice. Se informa la contradicción antes de seguir.
- **Permisos:** se implementan según la matriz de `decisiones_beer_house.md` (D-06), evaluada contra el rol activo de la sesión (R-07). Ocultar un botón no alcanza.
- **Dinero:** `DECIMAL(12,2)` con centavos. Nunca punto flotante. Todo cálculo de dinero, cuadre y saldo lo hace el servidor.
- **Bitácora:** cada acción sensible queda registrada en la misma transacción que la modifica (RNF-09, RF-30).
- **Sin procesos en segundo plano.** Hostinger Business no los ejecuta: vencimientos y topes se verifican en cada solicitud.
- **Polling, no WebSockets.** Las pantallas consultan al servidor a intervalos fijos (arquitectura, sección 6).
- **Dependencias:** sólo las de la lista aprobada (arquitectura, sección 9). Cualquier otra requiere aprobación antes de instalarse.
- **Secretos:** credenciales sólo en variables de entorno del sitio. Nunca en el repositorio, ni en mensajes, ni en informes.
- **Idioma:** interfaz y mensajes de usuario en español rioplatense. Nombres de código en inglés o español, pero consistentes con el DER.

## 4. Orden de trabajo (fases)

| Fase | Entregable | Dependencia |
|---|---|---|
| 0. Prueba de plataforma | Informe `fase0_resultados_beer_house.md` según `fase0_prueba_plataforma_beer_house.md` | Variables de entorno cargadas por el dueño |
| 1. Esquema | `001_inicial.sql` (DDL), con su prueba de restricciones | Resultado de la fase 0 |
| 2. Contrato de API | OpenAPI, incluido el endpoint de polling | DDL |
| 3. Núcleo | Seguridad y sesiones, autorización por acción, bitácora | Contrato |
| 4. Módulos de operación | Mesas, cuentas, pedidos, cobros, turnos | Núcleo |
| 5. Menú, reportes y administración | Menú y precios (gerente), reportes, usuarios | Módulos de operación |
| 6. Interfaz | Pantallas mobile-first (sección 8 del diseño) | Contrato y módulos |
| 7. Despliegue y pruebas finales | Procedimiento de despliegue, pruebas de aceptación | Todo lo anterior |

El arquitecto puede corregir el DDL o el contrato si la fase 0 o las pruebas lo requieren. Se avisa antes de cambiar un documento.

## 5. Pruebas

- Las reglas de integridad se prueban contra MariaDB real, no simulada.
- Cada fila de la matriz de permisos (D-06) tiene una prueba por rol.
- Cada caso de uso tiene pruebas de su flujo principal y de sus flujos alternativos.
- Herramienta: `node:test` (D-02), sin librerías adicionales.

## 6. Qué se entrega y cómo

- Repositorio en GitHub, cuenta **arouiller**. Trabajo en ramas y pedidos de cambio (pull requests) revisados. Ramas de despliegue: `main` para producción y `prueba` para el sitio de prueba (Q-35).
- Cada entrega trae: código, DDL, contrato, pruebas y una nota corta que diga qué se hizo, qué quedó pendiente y qué se decidió.
- Antes de cada entrega, las pruebas pasan en local y en el sitio de prueba de Hostinger.
- El despliegue a producción lo aprueba el dueño.

## 7. Qué consultar, y a quién

- Dudas de negocio: el dueño, a través del arquitecto. Se listan con su número (por ejemplo P-xx, A-xx) y su opción recomendada.
- Dudas técnicas de plataforma: se registran en `decisiones_beer_house.md` como verificación (V-xx).
- Cambios de alcance: no se hacen sin aprobación del dueño.

## 8. Lo que no se hace en la v1

Cobros con QR, POS o pasarelas; facturación; reservas; delivery; impresión; combos; app nativa; modo sin conexión; respaldo externo (diferido por decisión del dueño, AD-18). El sistema registra lo que el mozo declara, nunca procesa pagos.

## 9. Criterio de terminado

Una fase está terminada cuando:
- Sus entregables están en el repositorio.
- Sus pruebas pasan en el sitio de prueba de Hostinger.
- Las reglas del DER que le corresponden están probadas.
- El arquitecto revisó el informe y no quedan contradicciones con los documentos.
