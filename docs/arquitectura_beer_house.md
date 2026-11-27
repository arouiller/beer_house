# Juan Griego (beer house): arquitectura del sistema

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.17 | 2026-11-27 | Arquitecto de sistemas | Tercera ronda (Q-74): textos de turno de caja, cuenta en deuda y referencia al DER v0.14. |
| v0.16 | 2026-11-27 | Arquitecto de sistemas | Renombre TURNO_MOZO a TURNO_CAJA (Q-67). DER v0.13 y decisiones v0.8. |
| v0.15 | 2026-11-27 | Arquitecto de sistemas | Tabla de estado de documentos y fuentes actualizadas (Q-64). |
| v0.14 | 2026-11-27 | Arquitecto de sistemas | Respuestas del dueño aplicadas: plan con una sola base de datos (Q-34), ramas `main` y `prueba` (Q-35), referencias a `docs/`. Entorno de prueba sin base propia pendiente (Q-47). |
| v0.13 | 2026-11-27 | Arquitecto de sistemas | Versión de MariaDB verificada con `SELECT VERSION();` (`11.8.9-MariaDB-log`, V-01). Referencias actualizadas a requerimientos v0.23, casos de uso v0.11, flujos v0.7, DER v0.10, decisiones v0.5 y diseño v0.3. Sección 13 de estado de documentos actualizada. |
| v0.12 | 2026-11-27 | Arquitecto de sistemas | Plan **Business** confirmado (D-05). Herramientas de migraciones y pruebas **sin librería** (D-01, D-02). Verificación de Hostinger contra su documentación: MariaDB, SSL, respaldos diarios de plataforma (no cumplen RNF-07), acceso remoto. Tope de intentos con ventana móvil de 60 minutos (A-18). Combos eliminados (S-04). Cortesía sobre ítem o cuenta (S-03). Menú cargado por el gerente (P-02). Matriz de permisos aprobada (D-06). |
| v0.11 | 2026-11-27 | Arquitecto de sistemas | Base de datos MariaDB 11.8.9 (reemplaza "MySQL 8"). Node.js 22 aprobado. |
| v0.10 | 2026-11-27 | Arquitecto de sistemas | Node.js en Hostinger Business: 18, 20, 22 y 24. Cambio de rol con cambio de permisos (A-5). Operación sin respaldo externo confirmada por escrito. |
| v0.9 | 2026-11-27 | Arquitecto de sistemas | Framework: opción A (Express y TypeScript, React y Vite). Hash de PIN con argon2 y alternativa `bcryptjs`. |
| v0.8 | 2026-11-27 | Arquitecto de sistemas | Tope de intentos por usuario aceptado. Sesión de cocina con vencimiento. Respaldo externo diferido. |
| v0.7 | 2026-11-27 | Arquitecto de sistemas | Hosting en Hostinger Business. Tiempo real por polling. El polling no renueva la sesión. |
| v0.6 | 2026-11-27 | Arquitecto de sistemas | Código construido por un agente. Sección de stack. |
| v0.5 | 2026-11-27 | Arquitecto de sistemas | Tope de intentos de PIN por dispositivo, no por IP (P-31). |
| v0.4 | 2026-11-27 | Arquitecto de sistemas | Tope de 10 intentos por hora por origen. Sesión de 1 hora de inactividad. |
| v0.3 | 2026-11-27 | Arquitecto de sistemas | Sin penalización por intentos fallidos. RPO de 24 horas. |
| v0.2 | 2026-11-27 | Arquitecto de sistemas | Web en fase 1, PIN de 4 dígitos, sesión única, opción A para cortes, respaldo de 6 meses, entrega a un tercero. |
| v0.1 | 2026-11-27 | Arquitecto de sistemas | Primera propuesta de arquitectura. |

**Fuentes:** `docs/requerimientos_beer_house.md` (v0.25), `docs/casos_de_uso_beer_house.md` (v0.13), `docs/flujos_operacion_mesero_beer_house.md` (v0.9), `docs/der_beer_house.md` (v0.14), `docs/decisiones_beer_house.md` (v0.7), `docs/diseno_desarrollador_beer_house.md` (v0.5).

**Estado:** aprobada para construcción. Quedan sólo verificaciones de plataforma en la prueba de concepto.

---

## 1. Restricciones que determinan la arquitectura

| Restricción | Fuente | Consecuencia |
|---|---|---|
| Servidor en la nube, única fuente de verdad | Requerimientos, sección 6; P-26 | Toda operación pasa por el servidor. No hay base local en los clientes. |
| Depende de internet. Sin UPS ni generador | RNF-01, RNF-02, P-12 | Un corte de internet o de luz deja el sistema fuera de servicio. Aceptado (opción A, P-22). |
| Clientes: web responsiva en la v1, para celulares y tablets Android. App nativa sólo si el proyecto tiene éxito | RNF-04, P-10 | La API se diseña para que una app futura la reutilice. |
| Todas las funciones deben usarse desde un celular | RNF-11, P-29 | Diseño mobile-first. |
| Cocina: tablet o pantalla fija. Mozos: comandas de barra en su propio dispositivo | RF-07, P-11, P-20 | Dos destinos de comanda. |
| No hay impresoras | P-21 | No hay componente de impresión en la v1. |
| No hay integración con cobros ni facturación | S-07, S-12, RF-18 | Pagos declarativos. Sin datos de tarjetas ni integraciones externas. |
| Escala chica: 12 mesas, 3 personas de operación (2 mozos que también atienden la barra y 1 cocinero), más gerente y administrador | Requerimientos, secciones 3 y 4 | Un servicio y una base. |
| Carga real desconocida | P-04 | Se mide en la prueba de concepto, no se dimensiona antes. |
| Sin sistema previo, sin migración | Requerimientos, sección 7 | Mesas, menú, precios y usuarios se cargan desde cero. |
| Confirmar un pedido en menos de 2 segundos con red normal | RNF-05 | Presupuesto de latencia del flujo de pedido. |
| Disponibilidad jueves a sábado de 19:30 a 02:00 (referencia) | RNF-10 | Ventanas de mantenimiento fuera de esa franja. |
| Respaldo diario, retención de 6 meses, RPO de 24 horas | RNF-07 | **Diferido a una fase posterior** por decisión del dueño. No se cumple en esta fase (sección 8). |
| Entrega a un tercero con especificación completa | RNF-12 | Los documentos deben alcanzar para construir, operar y probar (sección 14). |
| PIN de 4 dígitos, sin penalización, tope de 10 intentos fallidos en los últimos 60 minutos por dispositivo y por usuario | RF-28, RF-32, P-32, A-18 | Conteo sobre la bitácora (R-24). |
| Sesión de 1 hora de inactividad, sesión única por usuario | RF-35, RF-36 | `ultima_interaccion_en` y sesión abierta única (R-23). La pantalla de cocina tiene el mismo vencimiento. |
| Cambio de rol con cambio de permisos | RF-31, A-5 | Autorización por acción según el rol activo (R-07). |
| Hostinger Business: un proceso Node.js por sitio, 120 s por request, sin WebSockets entrantes, sin workers, procesos compartidos, 5 sitios Node.js en el plan | Soporte de Hostinger | Sin tiempo real por conexión persistente. Sin tareas en segundo plano. Ver sección 6. |
| Hostinger Business ejecuta Node.js 18, 20, 22 y 24 | Soporte de Hostinger | Se usa Node.js 22 (aprobado). |
| Base de datos MariaDB 11.8.9, verificada con `SELECT VERSION();` | Dueño (D-05 y DER); verificación V-01 | Soporta `CHECK` y columnas generadas. No tiene JSON nativo ni índices parciales. |

## 2. Estilo arquitectónico

**Monolito modular.** Un solo backend desplegado como un servicio, con una base MariaDB 11.8.9. Los módulos se separan por dominio (sección 4).

Motivos:
- La escala es chica y el sistema lo construye un agente y luego lo opera un tercero: menos piezas, menos para operar, documentar y probar.
- Cobro, cierre de cuenta, liberación de mesa y bitácora deben ser **una sola transacción**. Con microservicios esa atomicidad se pierde sin ganancia real. InnoDB garantiza transacciones.
- Hostinger Business limita a un proceso por sitio. Un monolito es la única forma razonable de correr todo ahí.

## 3. Vista de componentes

```mermaid
flowchart LR
    subgraph Clientes
        M[Mesero<br/>celular o tablet Android]
        C[Cocina<br/>tablet fija]
        G[Gerente y administrador<br/>celular]
    end
    subgraph Hostinger Business
        W[Interfaz React<br/>SPA compilada con Vite<br/>HTTPS]
        API[API backend<br/>Express + TypeScript<br/>Node.js 22<br/>monolito modular]
        DB[(MariaDB 11.8.9<br/>mysql2)]
    end
    subgraph Respaldo externo
        BK[Volcado diario cifrado<br/>diferido a fase posterior]
    end
    M --> W
    C --> W
    G --> W
    W -- HTTPS / JSON --> API
    API --> DB
    DB -. volcado diario .-> BK
```

## 4. Módulos del backend

| Módulo | Responsabilidad | Entidades del DER | Requerimientos |
|---|---|---|---|
| Seguridad y sesiones | Inicio de sesión con nombre y PIN, topes de intentos, rol activo, cambio de rol, vencimiento, sesión única, altas y asignaciones de roles | USUARIO, ROL, USUARIO_ROL, SESION, BITACORA | RF-28 a RF-36 |
| Caja y turnos | Turno general, turno de caja con fondo inicial (mesero o gerente), movimientos de caja, cuadre | TURNO_GENERAL, TURNO_CAJA, MOVIMIENTO_CAJA, CUADRE_MEDIO | RF-21 a RF-23, RF-27 |
| Mesas y cuentas | Plano por zona, cuenta de mesa o de barra, mover a mesa libre, transferir entre meseros, reabrir | MESA, CUENTA, HISTORIAL_CUENTA | RF-01 a RF-04 |
| Pedidos y comandas | Rondas, ítems, estación, preparado y entregado, anulación con motivo | RONDA, ITEM_PEDIDO, ITEM_MODIFICADOR | RF-05 a RF-10 |
| Menú y precios | Categorías, productos, tamaños, precios con vigencia, modificadores, disponibilidad | CATEGORIA, PRODUCTO, PRODUCTO_TAMANO, PRECIO, MODIFICADOR | RF-11 a RF-14 |
| Cobros y descuentos | Descuentos y cortesías con motivo, pagos declarados, vuelto, saldo pendiente, anulación de pagos | DESCUENTO, PAGO_DECLARADO, SALDO_PENDIENTE | RF-15 a RF-20, RF-26 |
| Reportes | Consultas de sólo lectura | Consultas sobre varias entidades | RF-24 a RF-27 |
| Bitácora | Escritura desde todos los módulos. Lectura sólo para el gerente | BITACORA | RF-30 |
| Vistas en vivo | Endpoints de lectura de estado por estación, consultados por polling | Consultas sobre RONDA, ITEM_PEDIDO, CUENTA | RF-01, RF-07, RF-08 |

Reglas transversales:
- **Autorización en el servidor**, según el rol activo de la SESION (R-07). La matriz aprobada está en `docs/decisiones_beer_house.md` (D-06). Ocultar un botón en la interfaz no basta.
- **Reglas de integridad en la base** cuando es posible: índices `UNIQUE` sobre columnas generadas, `CHECK` y disparadores (DER, sección 5).
- **API versionada y con contrato explícito** (OpenAPI). Es el límite entre la web de la v1 y una app futura.
- **Ninguna tarea depende de procesos en segundo plano** (Hostinger Business). Los vencimientos se verifican en cada request (R-25).

## 5. Flujos críticos de datos

**Confirmar una ronda de pedido**
1. El cliente envía la ronda con una clave de idempotencia UUID generada en el dispositivo.
2. El servidor valida: cuenta abierta, producto disponible, tamaño activo, sesión vigente y permiso del rol activo.
3. En una transacción: crea RONDA e ITEM_PEDIDO, copia el precio vigente como snapshot (R-08) y registra la acción.
4. Hace commit y responde. Dentro de los 120 segundos del plan y dentro de RNF-05.
5. Si la confirmación se pierde por red, el cliente reintenta con la misma clave y el servidor devuelve la ronda ya creada (`RONDA.clave_idempotencia` con `UNIQUE`).

**Iniciar sesión**
1. El cliente envía nombre, PIN y su identificador de dispositivo.
2. Se cuentan los `pin_fallido` del dispositivo y del usuario en los últimos 60 minutos. Si alguno llega a 10, se rechaza el intento y se registra `limite_intentos_pin` (R-24).
3. Se valida el PIN. Si falla, se registra `pin_fallido`. Sin penalización adicional.
4. Si es correcto, en la misma transacción se cierra la sesión anterior del usuario (`nueva_sesion`) y se crea la nueva (R-23).
5. Se elige el rol activo (RF-33) y se fija `ultima_interaccion_en`.

**Cambiar de rol**
1. El usuario elige otro de sus roles asignados (CU-18). No pide PIN.
2. Se actualiza `SESION.rol_activo_id` y se registra `cambio_rol`.
3. Desde ese momento, cada acción se autoriza con el permiso del rol nuevo (R-07).

**Cobrar**
- Se registra un PAGO_DECLARADO por medio. El servidor recalcula el saldo (R-12).
- Si el saldo llega a cero, en la misma transacción la cuenta pasa a `cerrada` (R-13). La mesa queda libre porque su estado se deriva de la cuenta (S-01).
- Si el cobro es parcial o el cliente se va, se registra SALDO_PENDIENTE y la cuenta queda `por_cobrar`.

**Aplicar cortesía**
- Sobre un ítem o sobre la cuenta completa, con motivo obligatorio (S-03, R-27). Se reporta por separado (RF-26).

**Cerrar turno de mozo**
- El servidor verifica que no haya cuentas abiertas del mozo (R-17) y calcula el CUADRE_MEDIO con la fórmula del DER. El cliente no calcula el esperado.

**Dos mozos eligen la misma mesa**
- El índice `UNIQUE` sobre `CUENTA.mesa_abierta` (R-01) hace que el segundo pedido falle. El cliente muestra el error y refresca el plano.

## 6. Actualizaciones en pantalla: polling

Hostinger Business no mantiene conexiones abiertas hacia el cliente, así que los clientes **consultan** al servidor a intervalos fijos.

- **Qué consultan:** cocina, sus ítems pendientes y rondas nuevas; mozo, plano de sus mesas, estado de sus cuentas y comandas de barra; gerente, plano general y cuentas abiertas.
- **Intervalo:** 3 segundos para cocina y mozo, 10 segundos para gerente. Se ajustan en la prueba de concepto. Se consulta sólo cuando la pantalla está visible.
- **Consulta incremental:** cada respuesta trae sólo lo cambiado desde la última consulta (un número de versión por recurso).
- **Latencia percibida:** un pedido nuevo aparece en cocina en hasta el intervalo de consulta. El pedido en sí se confirma al instante (sección 5).
- **Vencimiento:** el polling **no renueva** `ultima_interaccion_en` (R-25). La pantalla de cocina sin toques durante 1 hora se cierra por vencimiento.
- **Sin conexión:** el cliente muestra un aviso claro (RNF-01) y no permite confirmar nada. Lo confirmado está en el servidor.
- **Costo de la decisión:** cocina ve las rondas con demora de hasta el intervalo. Si el dueño necesita tiempo real, la alternativa es un VPS (AD-17).

## 7. Seguridad y acceso

**Credencial**
- PIN numérico de 4 dígitos (RF-28). Sin contraseñas.
- Se guarda como hash: **argon2** (argon2id). Alternativa aceptada: **bcryptjs**, si argon2 no compila en el entorno de Hostinger (AD-20). La unicidad del PIN (R-20) se valida contra los hashes de usuarios activos.

**Identificador de dispositivo**
- Lo genera la aplicación la primera vez que se abre en un navegador y lo guarda en ese navegador. Es el origen de los intentos (RF-32). No se usa la IP.
- No identifica a una persona ni al hardware.

**Intentos fallidos (RF-32, P-32, A-18)**
- **No hay penalización para el usuario.** Puede reintentar sin esperas ni bloqueo de cuenta.
- **Tope por dispositivo:** 10 intentos fallidos en los últimos 60 minutos.
- **Tope por usuario:** 10 intentos fallidos en los últimos 60 minutos sobre un mismo usuario, sin importar el dispositivo.
- **Ventana móvil (A-18, cerrado):** el bloqueo se libera cuando los intentos de los últimos 60 minutos bajan de 10.
- Cada intento fallido y cada límite alcanzado quedan en la bitácora.
- **Límite conocido:** el identificador de dispositivo se puede borrar o cambiar, así que el tope por dispositivo frena el error casual. El tope por usuario limita el ataque dirigido contra una persona, pero un atacante que prueba nombres distintos sigue repartiendo intentos. Mitigación: monitoreo de `limite_intentos_pin`.
- **Riesgo para el personal:** quien olvide su PIN y lo pruebe varias veces queda bloqueado hasta que sus intentos salgan de la ventana. Se informa al personal antes de la operación.

**Sesión (RF-35, RF-36)**
- Vence 1 hora después de la última interacción. Las consultas de polling no cuentan como interacción.
- Una sola sesión activa por usuario. Iniciar en otro dispositivo invalida la anterior.
- Al vencer o invalidarse, el dispositivo avisa y pierde lo que no estaba confirmado. Lo confirmado no se pierde. El turno de mozo queda abierto (RF-34).

**Otros controles**
- **TLS obligatorio.** Hostinger declara SSL gratuito en sus planes de hosting web. **[VERIFICAR]** que esté activo en producción.
- **Bitácora de sólo inserción** (R-21): disparadores `BEFORE UPDATE` y `BEFORE DELETE` que impiden cambios, y cuenta de aplicación sin `UPDATE` ni `DELETE` sobre `BITACORA`.
- **Usuario de base mínimo** para la aplicación, distinto del usuario de migraciones.
- **Secretos** fuera del código. Hostinger Business no ofrece un gestor de secretos dedicado: se guardan como variables de entorno del sitio.
- **Datos personales mínimos:** nombre de usuario, hash de PIN e identificador de dispositivo de los intentos. No se guardan datos de medios de pago.
- **Cabeceras y CORS:** API e interfaz se sirven desde el mismo sitio. No se habilita CORS abierto.

## 8. Despliegue, respaldo y operación

**Hosting: Hostinger Business**, con Node.js (D-05).
- Un sitio Node.js desplegado desde GitHub, cuenta **arouiller** (D-04), con build automático en cada push a la rama elegida.
- Node.js 22 (aprobado).
- Límites confirmados en el soporte de Hostinger: 120 s por request, un proceso Node.js por sitio, procesos compartidos (NPROC 120), sin WebSockets entrantes, sin workers. La memoria no está publicada: **se mide en la prueba de concepto**.
- **Base de datos:** MariaDB 11.8.9, verificada con `SELECT VERSION();`: `11.8.9-MariaDB-log`. Hostinger declara MariaDB como motor de sus planes de hosting web. **[VERIFICAR]** el acceso desde la aplicación (conexión interna, sin exponer el puerto 3306).
- **Respaldos del plan:** Business tiene respaldos diarios de la plataforma. Son útiles como red de seguridad, pero no controlamos su retención ni su restauración, así que **no cumplen RNF-07**.

**Entornos:** producción y prueba, cada uno como un sitio Node.js. El plan tiene una sola base de datos (Q-34), así que el entorno de prueba no tiene base propia; la forma de probarlo queda pendiente (Q-47). Cuentan dentro de los 5 sitios del plan.

**Respaldo externo: diferido a una fase posterior** (AD-18, decisión del dueño, confirmada por escrito).
- **Consecuencia:** RNF-07 (retención de 6 meses y RPO de 24 horas) no se cumple en esta fase. El dueño confirma que opera sin respaldo externo.
- **Cuando se retome:** volcado diario de la base con `mariadb-dump`, cifrado, enviado fuera de Hostinger desde un servicio externo (Business no ejecuta tareas en segundo plano). Retención de 6 meses. Prueba de restauración completa antes de cerrar la entrega.

**Monitoreo mínimo:** disponibilidad, errores, tiempos de respuesta frente a RNF-05, y conteo diario de `limite_intentos_pin`.

**Mantenimiento:** fuera de la franja operativa (RNF-10).

**Energía en el local:** el servidor no depende de la luz del local, pero los clientes sí. La tablet de cocina y el router dependen de la red eléctrica del local.

## 9. Stack tecnológico

| Tema | Decisión | Estado |
|---|---|---|
| Proveedor de hosting | Hostinger Business, con Node.js | **Confirmado** (D-05) |
| Base de datos | MariaDB 11.8.9 | **Verificada** con `SELECT VERSION();`: `11.8.9-MariaDB-log`. **[VERIFICAR]** acceso desde la aplicación en la prueba de concepto |
| Construcción del código | Un agente construye el código a partir de la documentación | **Confirmado** |
| Actualización en pantalla | Polling con intervalos fijos | **Confirmado** |
| Runtime | Node.js 22 | **Aprobado** |
| Lenguaje y framework del backend | TypeScript y Express | **Confirmados** (opción A) |
| Acceso a la base | `mysql2` | **Confirmado**. Compatibilidad con MariaDB 11.8 en la prueba de concepto (V-03) |
| Interfaz | React con Vite, SPA servida desde el mismo sitio | **Confirmado** (opción A) |
| Hash de PIN | argon2 (argon2id). Alternativa: `bcryptjs` | **Confirmado**. Compilación en la prueba de concepto |
| Migraciones | Runner propio sin librería | **Aprobado** (D-01) |
| Pruebas | `node:test` sin librería adicional | **Aprobado** (D-02) |
| Respaldo externo | Volcado diario cifrado, fuera de Hostinger | **Diferido** a una fase posterior (AD-18) |

**Lista aprobada de librerías:** Express, TypeScript, `mysql2`, React, Vite, y argon2 o `bcryptjs`. Cualquier otra librería requiere aprobación antes de instalarse.

**Regla para el agente:** las librerías se fijan con versión exacta en el manifiesto y se commitea el lockfile.

## 10. Decisiones de arquitectura

| ID | Decisión | Estado | Alternativa descartada |
|---|---|---|---|
| AD-01 | Monolito modular con una base de datos | Confirmada (restricción de un proceso por sitio) | Microservicios |
| AD-02 | Servidor en la nube como única fuente de verdad | Confirmada | Servidor local en el negocio |
| AD-03 | Web responsiva en la v1; app nativa como evolución | Confirmada | App nativa desde la v1 |
| AD-04 | API versionada con contrato explícito | Confirmada | Lógica de negocio en el cliente |
| AD-05 | Base de datos MariaDB 11.8.9 | **Confirmada** por el dueño y verificada con `SELECT VERSION();` | MySQL 8; PostgreSQL |
| AD-06 | Actualización en pantalla por polling | **Confirmada** por el dueño | WebSocket o SSE (no soportados en Business) |
| AD-07 | Pagos declarativos | Confirmada (S-07) | Integración con QR o POS |
| AD-08 | Sin almacenamiento local operativo en los clientes | Confirmada | Modo sin conexión |
| AD-09 | Clave de idempotencia en cada ronda | Confirmada | Confiar en que la red no duplica |
| AD-10 | Estado de mesa derivado de la cuenta | Confirmada (DER, S-01) | Estado de mesa almacenado |
| AD-11 | Sin contingencia ante cortes en la v1 | Confirmada | Papel; modo offline |
| AD-12 | PIN numérico de 4 dígitos | Confirmada | Contraseña corta |
| AD-13 | Sin penalización. Tope de 10 intentos en 60 minutos, por dispositivo y por usuario, ventana móvil | **Confirmada** (P-32, A-18) | Tope por IP; penalización exponencial |
| AD-14 | Sesión de 1 hora, sesión única, invalidación al iniciar en otro dispositivo | Confirmada | Sesión de 8 horas |
| AD-15 | Respaldo diario, retención de 6 meses, RPO de 24 horas | Confirmada como requisito. **No se cumple en esta fase** (AD-18) | Respaldo más frecuente |
| AD-16 | Entrega con especificación completa, construcción por agente | Confirmada | Desarrollo interno sin documentación |
| AD-17 | Hosting en Hostinger Business | **Confirmada** por el dueño | VPS (alternativa si el polling o la memoria no alcanzan) |
| AD-18 | Respaldo externo diferido a una fase posterior | **Decidida** por el dueño y confirmada por escrito | Respaldo externo desde esta fase |
| AD-19 | Stack: Express + TypeScript y React + Vite | **Decidida** por el dueño (opción A) | Next.js; NestJS |
| AD-20 | Hash de PIN con argon2, alternativa `bcryptjs` | **Decidida** por el dueño | Sólo argon2 |
| AD-21 | El cambio de rol cambia los permisos | **Confirmada** por el dueño (A-5) | Permisos fijos por sesión |
| AD-22 | Node.js 22 como runtime | **Aprobada** por el dueño | Node.js 18, 20 o 24 |
| AD-23 | MariaDB 11.8.9 como motor | **Confirmada** por el dueño y verificada | — |
| AD-24 | Sin librería de migraciones; `node:test` para pruebas | **Aprobadas** por el dueño (D-01, D-02) | Librerías externas de migraciones y de pruebas |
| AD-25 | Cortesía sobre ítem o sobre cuenta, con motivo | **Decidida** por el dueño (S-03) | Sólo ítem; sólo cuenta |
| AD-26 | Sin combos | **Decidida** por el dueño (S-04) | Combos como producto compuesto |

## 11. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Corte de internet o de luz en el local | Alto: el local no opera | Aceptado (AD-11). Procedimiento operativo para el personal |
| Identificador de dispositivo reiniciable: un atacante cambia de navegador o de usuario | Medio-alto: fuerza bruta sobre PIN de 4 dígitos | Tope por usuario. Monitoreo de `limite_intentos_pin` |
| Bloqueo de un usuario legítimo por errores de PIN | Medio: el mesero espera hasta que salgan los intentos de la ventana | Informar al personal. Aceptado por el dueño |
| Memoria o procesos insuficientes en Business | Alto: el sitio se cae en horario pico | Medir en la prueba de concepto. Si no alcanza, VPS (AD-17) |
| Demora de polling en cocina | Medio | Intervalo de 3 segundos. Medir. Si no alcanza, VPS |
| argon2 no compila en Hostinger | Bajo | Usar `bcryptjs` (AD-20) |
| MariaDB 11.8.9 sin acceso desde la aplicación en Business | Alto | Verificar la conexión antes de construir (V-02, sección 8) |
| Compatibilidad de `mysql2` con MariaDB 11.8 | Medio | Prueba de concepto (V-03) |
| **Sin respaldo externo en esta fase: RNF-07 no se cumple** | Alto: pérdida de datos ante falla de Hostinger | Riesgo asumido y confirmado por escrito (AD-18). Retomar en la fase siguiente |
| Sin tareas en segundo plano: vencimientos dependen de cada request | Medio | Vencimiento en cada request (R-25) |
| Sesión vencida o invalidada en plena operación | Medio: se pierden borradores no confirmados | Aviso en el cliente. Confirmar cada acción de inmediato |
| Cambio de rol que eleva permisos sin control | Medio | Registro en bitácora (`cambio_rol`). Revisión del gerente |
| Entrega sin especificación suficiente | Alto | Sección 14 |
| Alcance creciente (QR, reservas, delivery, app propia) | Medio | Fuera de la v1. La app futura reutiliza la API |

## 12. Preguntas abiertas

Ninguna que bloquee la construcción.

Verificaciones de plataforma, en la prueba de concepto o en el panel: acceso interno a la base, SSL activo en producción, compilación de argon2, compatibilidad de `mysql2` con MariaDB 11.8, memoria y procesos del plan.

## 13. Estado de los documentos

| Documento | Versión | Qué refleja |
|---|---|---|
| Requerimientos | v0.25 | Tope móvil de 60 minutos por dispositivo y usuario (A-18). Cortesía (S-03). Sin combos (S-04). Gerente carga el menú (P-02). Respaldo diferido. |
| Casos de uso | v0.13 | CU-08 con cortesía. CU-16 con carga inicial del gerente. CU-22 con tope móvil de 60 minutos. |
| Flujos del mesero | v0.9 | Descuento y cortesía en el flujo 5. Cuenta en deuda en los flujos 1, 7 y 9. Referencias actualizadas. |
| DER | v0.14 | MariaDB 11.8.9 verificada. Sin combos. Cortesía sobre ítem o cuenta. Matriz de permisos aprobada. Tope móvil de 60 minutos. Turno de caja (Q-05, Q-67). Cuenta en deuda (R-28, R-29). |
| Decisiones | v0.8 | Respuestas del dueño, D-01 a D-06, A-18, P-02, S-03, S-04, verificación V-01. |
| Diseño del desarrollador | v0.5 | Plataforma verificada, stack aprobado, versión de MariaDB verificada. |
| Arquitectura | v0.17 | Esta versión. |

## 14. Entregables para el agente y el tercero

El agente que construye el código depende de estos entregables. Si falta alguno, no empieza a construir:

1. Requerimientos, casos de uso, flujos, DER y decisiones en sus versiones finales.
2. Diseño del desarrollador (v0.4 o posterior).
3. Contrato de la API en OpenAPI, incluido el endpoint de consulta incremental del polling.
4. Script `001_inicial.sql` de MariaDB 11.8, con columnas generadas, `UNIQUE`, `CHECK`, `JSON_VALID` y disparadores de bitácora.
5. Criterios de aceptación por caso de uso, para pruebas.
6. Procedimiento de despliegue desde GitHub en Hostinger Business, con variables de entorno y gestión de secretos, sin valores reales.
7. Lista de accesos y responsables de la cuenta de Hostinger y de la cuenta de GitHub, entregada por separado.
8. Procedimiento de respaldo externo y de restauración. Pendiente para la fase siguiente (AD-18).

## 15. Próximos pasos

1. Verificar en el panel de Hostinger Business: SSL activo y conexión interna a la base (la versión de MariaDB ya está verificada).
2. Prueba de concepto en Hostinger Business: memoria, procesos, latencia de confirmación, demora del polling, compilación de argon2, compatibilidad de `mysql2` con MariaDB. Si no cumple, pasar a VPS (AD-17) o usar `bcryptjs`.
3. Validar RNF-11 con un prototipo de las pantallas de mesas, pedido y cierre de turno en celular.
4. Generar `001_inicial.sql` a partir del DER v0.14 e incorporarlo a los entregables.
