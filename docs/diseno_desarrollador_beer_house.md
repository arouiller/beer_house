# Juan Griego (beer house): documento de diseño para el desarrollador

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.5 | 2026-11-27 | Arquitecto de sistemas | Referencias a las versiones vigentes y reglas R-01 a R-29 (Q-64). |
| v0.4 | 2026-11-27 | Arquitecto de sistemas | Respuestas del dueño aplicadas: sitio de prueba sin base propia (Q-34, Q-47), ramas `main` y `prueba` (Q-35), matriz D-06 con las once filas aprobadas (Q-09), referencias a `docs/`. |
| v0.3 | 2026-11-27 | Arquitecto de sistemas | Versión de MariaDB verificada con `SELECT VERSION();` (`11.8.9-MariaDB-log`, V-01). Referencias actualizadas: requerimientos v0.23, casos de uso v0.11, flujos del mesero v0.7, DER v0.10, arquitectura v0.13, decisiones v0.5. |
| v0.2 | 2026-11-27 | Arquitecto de sistemas | Decisiones del dueño aplicadas: D-01 a D-06, A-18, P-02, S-03 y S-04. Montos con centavos. Plan Business confirmado. Repositorio en la cuenta arouiller. Matriz de permisos aprobada. Se elimina el tipo combo. |
| v0.1 | 2026-11-27 | Arquitecto de sistemas | Primera versión, con verificación de Hostinger Business contra su documentación. |

**Estado:** listo para que el desarrollador empiece. Los puntos que sólo se resuelven en la prueba de concepto están marcados **[VERIFICAR]**.

**Documentos de referencia (fuente de verdad):**
- `docs/requerimientos_beer_house.md` (v0.25): qué debe hacer el sistema.
- `docs/casos_de_uso_beer_house.md` (v0.13): cómo se usa.
- `docs/flujos_operacion_mesero_beer_house.md` (v0.9): flujo del mesero.
- `docs/der_beer_house.md` (v0.13): modelo de datos y reglas R-01 a R-29.
- `docs/arquitectura_beer_house.md` (v0.16): decisiones (AD) y stack.
- `docs/decisiones_beer_house.md` (v0.8): respuestas del dueño.

Si dos documentos se contradicen, gana el de la lista de arriba hacia abajo: requerimientos, casos de uso, flujos, DER, arquitectura, decisiones y, por último, este documento. Se informa la contradicción antes de implementar.

---

## 1. Alcance del desarrollo

**Se construye:**
- Una aplicación web responsiva (mobile-first) para celulares y tablets Android, y un navegador de escritorio como respaldo.
- Una pantalla de cocina en tablet fija, con el rol `cocina`.
- Un backend con API JSON para todos los clientes.
- La base de datos MariaDB 11.8.9 y su DDL.
- Las pruebas automatizadas de las reglas de negocio y de los casos de uso.

**No se construye en la v1:** cobros con QR, POS o pasarelas; facturación; reservas; delivery; impresión; combos; app nativa; modo sin conexión; respaldo externo (diferido a una fase posterior, AD-18).

**Dependencias de terceros:** Hostinger Business (hosting, Node.js, base de datos), GitHub (repositorio y despliegue).

---

## 2. Plataforma: verificación contra la documentación de Hostinger

Verificado con la documentación pública de Hostinger. Lo que sólo se confirma en el panel o en la prueba de concepto queda como **[VERIFICAR]**.

| Tema | Hallazgo | Estado |
|---|---|---|
| Plan | **Business**, con Node.js (confirmado por el dueño, D-05). | Confirmado |
| Motor y versión de base de datos | Motor MariaDB. Versión verificada con `SELECT VERSION();`: `11.8.9-MariaDB-log`. | Confirmado (V-01) |
| Acceso a la base | Remote MySQL existe con puerto 3306. La aplicación debe conectarse sin exponer el puerto a internet. | **[VERIFICAR]** conexión interna desde la aplicación en Business (V-02). |
| Node.js | Versiones 18, 20, 22 y 24. Se usa **22**. | Confirmado |
| SSL | Certificado SSL gratuito incluido en los planes de hosting web. | Confirmado en documentación. **[VERIFICAR]** que quede activo en producción. |
| Respaldos | El plan Business tiene respaldos diarios de la plataforma. No controlamos su retención ni su restauración, así que no cumplen RNF-07. | Parcial. El respaldo externo sigue diferido (AD-18). |
| Límites de procesos | 120 s por request, un proceso Node.js por sitio, NPROC 120 compartido, sin WebSockets entrantes, sin workers. | Confirmado en soporte |

**Consecuencias para el diseño:**
- El polling es el mecanismo de actualización en pantalla (sección 6.4).
- La base no se expone a internet (sección 6.3).
- No se depende de los respaldos de la plataforma para cumplir RNF-07. El riesgo está documentado (AD-18).

---

## 3. Stack y librerías

| Componente | Decisión | Versión |
|---|---|---|
| Runtime | Node.js | 22 (aprobado) |
| Lenguaje | TypeScript | Fijada en el proyecto |
| Backend | Express | Fijada en el proyecto |
| Acceso a base | `mysql2` (pool de conexiones) | Fijada. Compatibilidad con MariaDB 11.8 en la prueba de concepto (V-03) |
| Hash de PIN | argon2 (argon2id). Alternativa aceptada: `bcryptjs` si argon2 no compila en Hostinger | Fijada |
| Interfaz | React con Vite, compilada como SPA estática y servida desde el mismo sitio | Fijada |
| Migraciones | **Sin librería.** Runner propio de scripts numerados (sección 9.2) | Aprobado (D-01) |
| Pruebas | **`node:test`** (incluido en Node.js 22), sin librería adicional. Pruebas de API con `fetch` | Aprobado (D-02) |

**Regla de dependencias:** sólo se instalan las librerías de la lista aprobada en la arquitectura (sección 9). Cualquier otra requiere aprobación previa. Las versiones se fijan con valor exacto en `package.json` y se commitea el lockfile.

---

## 4. Estructura del repositorio

```
/
├── server/                 Backend (Express + TypeScript)
│   ├── src/
│   │   ├── modules/        Un directorio por módulo de la arquitectura
│   │   │   ├── seguridad/
│   │   │   ├── caja/
│   │   │   ├── mesas/
│   │   │   ├── pedidos/
│   │   │   ├── menu/
│   │   │   ├── cobros/
│   │   │   ├── reportes/
│   │   │   ├── bitacora/
│   │   │   └── vistas/
│   │   ├── infra/          Conexión a base, transacciones, reloj, configuración
│   │   ├── http/           Rutas, middlewares de sesión y autorización, errores
│   │   └── main.ts
│   ├── db/
│   │   ├── migraciones/    001_inicial.sql y siguientes (sección 9.2)
│   │   └── runner.ts
│   └── test/
├── web/                    Interfaz (React + Vite)
│   ├── src/
│   └── public/
├── contrato/               OpenAPI de la API
└── docs/                   Copia de los documentos de referencia y de este documento
```

Cada módulo expone funciones de servicio. Las rutas HTTP llaman sólo a esas funciones. Ningún módulo lee tablas de otro módulo: llama a su servicio.

---

## 5. Convenciones transversales

### 5.1 Zona horaria y fechas

- La base guarda `DATETIME(0)` en UTC.
- La aplicación convierte a `America/Argentina/Buenos_Aires` para mostrar y para calcular el día operativo. No se usa la zona del servidor.
- Los vencimientos de sesión (1 hora) se calculan en UTC.

### 5.2 Dinero

- `DECIMAL(12,2)` en la base, **con centavos** (D-03).
- En el código, los montos se manejan con aritmética decimal exacta: enteros en centavos o una librería de decimales. **No se usan `number` de punto flotante para sumar dinero.**
- Moneda fija `ARS` (RF-20).

### 5.3 Errores

Todas las respuestas de error tienen esta forma:

```json
{ "error": { "codigo": "CUENTA_NO_ABIERTA", "mensaje": "La cuenta ya está cerrada.", "detalle": {} } }
```

- `codigo`: identificador estable, en mayúsculas. La interfaz decide qué mostrar según este valor. No cambia entre versiones.
- `mensaje`: texto en español para el usuario final.
- Estados HTTP: 400 validación; 401 sin sesión o sesión vencida (`SESION_VENCIDA`, `SESION_INVALIDADA`); 403 sin permiso para el rol activo; 404 no existe; 409 conflicto de estado (por ejemplo `MESA_OCUPADA`); 429 tope de intentos alcanzado; 500 error interno.

### 5.4 Identificadores

- Las entidades usan `id` entero (DER, sección 1). En la API se exponen como número.
- La clave de idempotencia de una ronda la genera el cliente como UUID v4 (sección 7).

### 5.5 Auditoría

Toda acción sensible registra en `BITACORA` en la misma transacción que la modifica. La lista de acciones está en el DER, sección 3.1. Si la transacción falla, no queda ni el cambio ni el registro.

---

## 6. Seguridad, sesión y autorización

### 6.1 Inicio de sesión (CU-22, RF-32, RF-33, RF-36)

1. El cliente envía `nombre`, `pin` y su `dispositivo` (identificador generado y guardado en el navegador).
2. El servidor cuenta los `pin_fallido` de ese dispositivo en los **últimos 60 minutos** (A-18). Si son 10 o más, rechaza con 429 y registra `limite_intentos_pin` con `origen`.
3. Si el usuario existe, cuenta sus `pin_fallido` en los últimos 60 minutos. Si son 10 o más, rechaza igual y registra `limite_intentos_pin` con `usuario_id`.
4. Valida el PIN contra `pin_hash`. Si falla, registra `pin_fallido` con `origen` y `usuario_id` si corresponde. **No hay penalización adicional** (RF-32).
5. Si es correcto, en una transacción: cierra la sesión abierta del usuario con `motivo_cierre = nueva_sesion` (si es de otro dispositivo, registra `sesion_invalidada`), crea la nueva SESION con `ultima_interaccion_en = ahora` y registra `inicio_sesion`.
6. Devuelve la sesión con los roles asignados. El usuario elige el rol activo (RF-33).

**Ventana del tope (A-18, cerrado):** conteo móvil de 60 minutos. El bloqueo se libera cuando los intentos de los últimos 60 minutos bajan de 10.

### 6.2 Vencimiento y renovación de sesión (RF-35, R-25)

- Cada solicitud autenticada **que no es de polling** actualiza `ultima_interaccion_en`.
- Las consultas de polling **no** la actualizan. Una pantalla abierta sin uso se vence a la hora.
- Si `ultima_interaccion_en` tiene más de 1 hora, la solicitud responde 401 `SESION_VENCIDA` y la sesión se cierra con `motivo_cierre = vencimiento` en esa misma solicitud. No hay procesos en segundo plano.
- Si la sesión fue cerrada por `nueva_sesion`, la solicitud responde 401 `SESION_INVALIDADA`.

### 6.3 Acceso a la base y credenciales

- La aplicación se conecta con un usuario de base mínimo: `SELECT, INSERT, UPDATE, DELETE` sobre las tablas de negocio, y `INSERT, SELECT` sobre `BITACORA` (sin `UPDATE` ni `DELETE`, R-21). El usuario de migraciones es distinto y sólo lo usa el despliegue.
- Credenciales en variables de entorno del sitio de Hostinger. Nunca en el repositorio.
- El puerto 3306 no se abre a internet. **[VERIFICAR]** la conexión interna en Business.

### 6.4 Polling

Ver arquitectura, sección 6, y el contrato OpenAPI.
- Cada recurso consultado tiene un número de versión. La respuesta trae sólo los cambios desde `desde_version`.
- Intervalos: 3 s para cocina y mozo; 10 s para gerente. Se consulta sólo con la pantalla visible. Se ajustan en la prueba de concepto.
- La consulta de polling no escribe nada. Si la sesión venció, responde 401 y la interfaz vuelve al inicio de sesión.

### 6.5 Autorización por acción

- Cada endpoint declara el permiso que requiere (por ejemplo `cobro.registrar`).
- El servidor toma el **rol activo de la sesión** (`SESION.rol_activo_id`) y comprueba que tenga el permiso. Ocultar botones en la interfaz no reemplaza esta comprobación.
- La matriz aprobada por acción está en `docs/decisiones_beer_house.md` (D-06). El desarrollador la implementa tal cual. Notar en particular que **el mesero puede aplicar descuentos y cortesías**, y que el gerente carga el menú.
- Cambio de rol (CU-18): no pide PIN. Actualiza `rol_activo_id` y registra `cambio_rol` con el rol anterior y el nuevo en `detalle`. Desde ese momento los permisos son los del rol nuevo (R-07, A-5).

---

## 7. Transacciones y concurrencia

| Operación | Límite de la transacción | Qué se bloquea o se valida |
|---|---|---|
| Abrir cuenta de mesa | Crear CUENTA y registrar bitácora | `UNIQUE` sobre `mesa_abierta` (R-01). Si falla, 409 `MESA_OCUPADA` |
| Confirmar ronda | Crear RONDA, ITEM_PEDIDO y snapshot de precio | Clave de idempotencia `UNIQUE`. Si ya existe, devolver la ronda existente con 200 |
| Anular ítem | Cambiar estado, registrar motivo y bitácora | La cuenta no debe estar cerrada (R-14) |
| Registrar cobro | Insertar PAGO_DECLARADO y, si el saldo llega a cero, cerrar la cuenta | Saldo recalculado dentro de la transacción (R-12, R-13). `SELECT ... FOR UPDATE` sobre la cuenta |
| Aplicar descuento o cortesía | Insertar DESCUENTO y registrar bitácora | Recalcular total dentro de la transacción. Con cortesía sobre la cuenta, el neto queda en cero (R-27) |
| Cerrar turno de mozo | Verificar cuentas abiertas, calcular cuadre y cerrar | Sin cuentas abiertas del mozo (R-17). `FOR UPDATE` sobre el turno |
| Abrir turno general | Crear TURNO_GENERAL | `UNIQUE` sobre `abierto_unico` (R-05) |
| Iniciar sesión | Cerrar la sesión anterior y crear la nueva | Atómico (R-23) |

**Regla general:** toda escritura va en una transacción. Si hay validación de saldo o de estado, se toma `SELECT ... FOR UPDATE` sobre la entidad raíz. **[VERIFICAR]** en la prueba de concepto con concurrencia real (dos mozos sobre la misma mesa).

---

## 8. Interfaz

### 8.1 Principios

- **Mobile-first.** Todas las funciones deben poder usarse desde un celular (RNF-11). Se valida con prototipo antes de construir todo (arquitectura, paso 5).
- Botones grandes. Un solo flujo principal por pantalla.
- Confirmación explícita en acciones irreversibles: anular, cobrar, cerrar turno, cerrar cuenta, aplicar cortesía.
- Mensajes de error en español, con la acción que el usuario puede hacer a continuación.

### 8.2 Pantallas principales

| Pantalla | Usuario | Contenido | Actualización |
|---|---|---|---|
| Inicio de sesión | Todos | Nombre (selección) y PIN de 4 dígitos | Ninguna |
| Elegir rol | Usuarios con más de un rol | Lista de roles asignados | Ninguna |
| Plano de mesas | Mesero, gerente | Mesas por zona con estado derivado | Polling 3 s (mesero) y 10 s (gerente) |
| Cuenta de mesa | Mesero | Ítems, rondas, descuentos, cobro | Polling 3 s para el estado de ítems |
| Cuentas de barra | Mesero | Cuentas de barra abiertas | Polling 3 s |
| Comandas de barra | Mesero, barra | Ítems de barra pendientes | Polling 3 s |
| Pantalla de cocina | Cocina | Ítems de cocina pendientes y preparados | Polling 3 s |
| Turno de mozo | Mesero | Fondo, movimientos, cierre y cuadre | Sin polling |
| Turno general | Gerente | Apertura, cierre, resumen | Sin polling |
| Menú y precios | Gerente | Categorías, productos, tamaños, precios | Sin polling |
| Usuarios y roles | Administrador | Altas y asignación de roles | Sin polling |
| Reportes | Gerente | Ventas, productos, anulaciones, descuentos y cortesías, cierres | Sin polling |
| Bitácora | Gerente | Consulta filtrada | Sin polling |

---

## 9. Migraciones y pruebas

### 9.1 Migraciones

Sin librería en la v1 (D-01). El esquema inicial se aplica con `001_inicial.sql`. La fase siguiente cambia el esquema, por eso el despliegue aplica scripts numerados y registra cuáles ya se aplicaron.

### 9.2 Runner de migraciones

- Archivos `server/db/migraciones/NNN_descripcion.sql`, aplicados en orden.
- Tabla `schema_migraciones (version, nombre, aplicado_en, checksum)`.
- Cada migración corre en una transacción cuando el motor lo permite. Las que no lo permiten (DDL implícito en MariaDB) se marcan con un comentario y se revisan a mano.
- Si el checksum de una migración ya aplicada cambió, el runner se detiene.
- El runner corre sólo en el despliegue, con el usuario de migraciones.

### 9.3 Pruebas

Con `node:test` (D-02). Pruebas de API con `fetch` contra el servidor levantado. Las reglas de base se prueban contra MariaDB real, no simulada, porque `UNIQUE`, `CHECK` y disparadores sólo se verifican en el motor.

Niveles:
1. **Reglas de base de datos:** R-01, R-02, R-03, R-04, R-05, R-21, R-23, R-26, R-27. Intentar violar cada restricción y verificar el rechazo.
2. **Reglas de servicio:** R-07, R-08, R-11, R-12, R-13, R-14, R-17, R-24, R-25.
3. **Casos de uso de extremo a extremo:** CU-01, CU-02, CU-04, CU-07, CU-08, CU-11, CU-14, CU-18, CU-22, con sus criterios de aceptación.
4. **Permisos:** una prueba por cada fila de la matriz de D-06 con cada rol.
5. **Concurrencia:** dos solicitudes de abrir la misma mesa; dos confirmaciones de la misma ronda con la misma clave.
6. **Prueba de concepto en Hostinger:** carga del flujo de pedidos, latencia, memoria, compilación de argon2, compatibilidad de `mysql2` con MariaDB 11.8.9.

---

## 10. Despliegue

1. El repositorio está en GitHub, en la cuenta **arouiller** (D-04). Hostinger Business despliega con build automático: producción desde `main` y el sitio de prueba desde `prueba` (Q-35).
2. El build instala dependencias, compila TypeScript y compila la interfaz con Vite.
3. La interfaz compilada se sirve desde el mismo sitio. **[VERIFICAR]** cómo combinar la API Express y los archivos estáticos en un solo proceso Node.js con la forma de despliegue de Hostinger.
4. Antes de iniciar el servidor se ejecuta el runner de migraciones con el usuario de migraciones.
5. Variables de entorno del sitio: cadena de conexión, usuario de aplicación, secreto de sesión, entorno. Sin valores en el repositorio.
6. Dos sitios Node.js: **producción** y **prueba**. El plan tiene una sola base de datos (Q-34), así que el sitio de prueba no tiene base propia; la forma de probarlo queda pendiente (Q-47). Cuentan dentro de los 5 sitios del plan Business.
7. Acceso al repositorio: el dueño es titular y tiene acceso (D-04).

---

## 11. Configuración de valores

| Parámetro | Valor | Fuente |
|---|---|---|
| Longitud del PIN | 4 dígitos numéricos | RF-28 |
| Tope de intentos fallidos | 10 en los últimos 60 minutos, por dispositivo y por usuario | RF-32, P-32, A-18 |
| Vencimiento de sesión | 1 hora desde la última interacción | RF-35 |
| Sesiones abiertas por usuario | 1 | RF-36 |
| Intervalo de polling, cocina y mozo | 3 s (a ajustar en la prueba de concepto) | Arquitectura, sección 6 |
| Intervalo de polling, gerente | 10 s (a ajustar en la prueba de concepto) | Arquitectura, sección 6 |
| Tiempo máximo de confirmación de pedido | 2 s con red normal | RNF-05 |
| Zona horaria operativa | America/Argentina/Buenos_Aires | RF-20 |
| Moneda | ARS, con centavos | RF-20, D-03 |
| Mesas | 12, en dos zonas | RF-01, P-01 |

---

## 12. Lo que el desarrollador debe saber antes de empezar

- **No inventar reglas de negocio.** Si una regla no está en los documentos de referencia, se consulta al arquitecto. No se decide en el código.
- **Las reglas de integridad van en la base siempre que se pueda** (DER, sección 5). El código las complementa, no las reemplaza.
- **Toda acción de la bitácora se registra en la misma transacción** que el cambio.
- **Ningún cálculo de dinero, cuadre ni saldo en la interfaz.** Lo calcula el servidor.
- **El polling no escribe** y no mantiene vivas las sesiones.
- **No hay procesos en segundo plano.** Todo vencimiento se verifica en la solicitud.
- **No hay combos.** Cada producto se vende por separado.

---

## 13. Estado de las preguntas

| ID | Tema | Estado |
|---|---|---|
| D-01 | Migraciones | Cerrado: sin librería, runner propio |
| D-02 | Pruebas | Cerrado: `node:test` |
| D-03 | Montos | Cerrado: con centavos |
| D-04 | Repositorio | Cerrado: arouiller |
| D-05 | Plan | Cerrado: Business |
| D-06 | Matriz de permisos | Cerrado: aprobada, con mesero con descuentos |
| A-18 | Ventana del tope | Cerrado: 60 minutos, móvil |
| P-02 | Catálogo | Cerrado: lo carga el gerente |
| S-03 | Cortesía | Cerrado: opción 3 (ítem o cuenta, con motivo) |
| S-04 | Combos | Cerrado: no hay combos |
| P-04 | Horario y pico | Cerrado: se mide en la prueba de concepto |
| V-01 | Versión de MariaDB | Verificada: `11.8.9-MariaDB-log` |
| V-02 | Conexión desde el mismo sitio | Pendiente de la prueba de concepto |
| V-03 | Compatibilidad de `mysql2` con MariaDB 11.8 | Pendiente de la prueba de concepto |

---

## 14. Próximos pasos

1. Verificar en el panel de Hostinger: SSL activo y conexión interna a la base (sección 2).
2. Prueba de concepto (arquitectura, paso 3): sitio Node.js de prueba, base MariaDB, `mysql2`, argon2, polling y carga del flujo de pedidos. Ver `fase0_prueba_plataforma_beer_house.md`.
3. Generar `001_inicial.sql` a partir del DER v0.13.
4. Escribir el contrato OpenAPI con los endpoints de la sección 8 y el de polling.
5. Armar los criterios de aceptación por caso de uso (entregable 5 de la arquitectura).
