# Juan Griego Beer House — Respuestas del desarrollador a las consultas de arquitectura

## Control de versiones

| Versión | Fecha      | Autor                     | Cambio |
|---------|------------|---------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador)    | Respuestas a QA-19 y QA-20 de la [primera ronda](consultas_arquitectura_ronda1_beer_house.md). Agrega observaciones técnicas para el arquitecto (O-1 a O-6) y lo que el desarrollador necesita del dueño para empezar. |

---

Responde a [consultas_arquitectura_ronda1_beer_house.md](consultas_arquitectura_ronda1_beer_house.md) (1.0.0), §4 "Para el desarrollador". Las rondas 2 a 4 no traen consultas nuevas para el desarrollador. Documentos revisados: 05 Arquitectura (1.4.0), 06 Procedimientos en el hosting (1.3.0) y las respuestas de las rondas 1 a 4.

**Estado:**

| Estado | Consultas |
|--------|-----------|
| Respondida | QA-19, QA-20 |
| Propuestas para el arquitecto | O-1 a O-6 (§3). Ninguna cambia una decisión de §4 de 05. O-4 y O-5 agregan algo y necesitan su visto bueno. |
| Pendiente del dueño | Lo que pide §4: acceso al repositorio, GitHub Actions, sesión del panel y fecha con las tablets. |

---

## 1. QA-19. Confirmación de las tecnologías elegidas

**Respuesta:** **se confirman todas las tecnologías elegidas, sin cambios.** No hay preferencia por Vue ni por otra opción equivalente. Las tecnologías son adecuadas para las restricciones del hosting (05 §2.2).

| Pieza | Confirmación | Precisión del desarrollador |
|-------|--------------|-----------------------------|
| Node.js 24 + TypeScript (DA-03, DA-04) | Sí | TypeScript en modo `strict`, módulos ES (`"type": "module"`), así `dist/server/index.js` es un archivo de entrada válido para Hostinger (H-07). |
| Express (DA-07) | Sí | **Express 5**, la versión estable actual. Captura sola los errores de las funciones `async`, así el *middleware* de errores (§7.5) no necesita envoltorios en cada ruta. |
| React + Vite + TanStack Query + React Router (DA-05) | Sí | React Router con `basename="/app"` (DA-17). `refetchInterval` de TanStack Query deja de consultar con la pestaña oculta y consulta al volver, que es lo que describe 05 §7.1. |
| MySQL + Kysely + `mysql2` (DA-06) | Sí | Ver O-2 (motor de la base) y O-3 (tipos numéricos y fechas). Las migraciones se registran en el código, no se leen de una carpeta en tiempo de ejecución, para que el build quede autocontenido. |
| Zod | Sí | Los esquemas van en `src/shared` y los usan el cliente y el servidor. |
| Sesiones propias en MySQL (DA-08) | Sí | Un *middleware* propio y chico, **sin `express-session`**. Lo que pide 05 (rol activo, no actualizar `ultimo_uso_en` con la actualización automática, cerrar la sesión anterior del mismo navegador) es más simple de escribir que de adaptar a esa biblioteca. |
| scrypt de `node:crypto` (DA-09) | Sí | Versión asíncrona, con sal por usuario y los parámetros guardados junto al hash. Así se pueden subir los parámetros más adelante sin invalidar las contraseñas existentes. |
| Vitest y Playwright (05 §12) | Sí | Playwright con el tamaño de pantalla de un celular. |
| `qrcode`, `helmet` | Sí | Las dos son JavaScript puro. |

Una aclaración sobre las restricciones del hosting: ninguna pieza necesita binarios nativos ni procesos permanentes. La única dependencia del build que puede chocar con Hostinger es la instalación de las herramientas de desarrollo (O-1).

## 2. QA-20. Quién hace la prueba técnica inicial y cuándo

**Respuesta:** **la hago yo**, el desarrollador. Se acepta la propuesta con un ajuste: el esqueleto se arma **antes** de que existan los sitios, y la lógica de dominio pura arranca **en paralelo** con las verificaciones. Esa lógica no depende de ninguna de ellas.

### 2.1 Orden de trabajo

**Fase A — Sin depender del panel** (unos 3 días hábiles desde que tenga acceso al repositorio, §4):

1. **Esqueleto de 05 §11**, con la estructura de §5.3:
   - Express 5 y Kysely, con una migración inicial (`ambiente`, `cron_ejecucion` y `error_servidor`);
   - la marca de ambiente (DA-22);
   - `/api/salud` y `/api/diagnostico` (DA-19);
   - una pantalla React en `/app`, con la franja "TESTING";
   - `/carta` en HTML con una foto de prueba;
   - el script de limpieza para el cron (§10.3).
2. Las ramas `testing` y `produccion`, que hoy no existen en el repositorio, y el `.npmrc` de O-1.
3. La verificación local de DA-21, en limpio y con `NODE_ENV=production` (O-1), y la integración continua de O-6, si el dueño la aprueba.
4. Los dos valores de `DIAGNOSTICO_TOKEN` y la lista de variables de cada sitio, listos para PRO-03.

**Fase B — Con los sitios creados** (PRO-01 a PRO-05, en una sola sesión con el dueño, por llamada):

| Cuándo | Verificaciones | Comentario |
|--------|----------------|------------|
| Misma sesión o el día siguiente | VP-04, VP-03 (versión), VP-08, VP-06, VP-07 (dominio temporal), VP-01 (captura de PRO-04) | Salen casi solas del diagnóstico. VP-08 necesita que el dueño cambie `AMBIENTE` a propósito y lo vuelva atrás. |
| En la misma sesión con el dueño, si le alcanza el tiempo; si no, en otra | VP-11 y VP-10 | Las dos necesitan capturas y que el dueño toque Redeploy. VP-10 abre el único *pull request* permitido, sin migraciones, mientras producción no tiene datos reales (DA-23). |
| Durante unos 5 días | VP-02 (arranque en frío) | Consultas desde afuera con intervalos de inactividad crecientes, para medir cuándo detiene Hostinger la app y cuánto tarda en arrancar. |
| Con el local cerrado | VP-05 (carga) | Desde mi máquina. Si Hostinger frena muchas conexiones desde una sola IP, el resultado puede salir peor que la realidad. En ese caso lo informo y lo repito desde dos redes. |
| En el local, con las tablets | VP-09 (6 horas simuladas) | Necesita una fecha con el dueño (§4). |

**Plazo estimado de la Fase B:** unas 2 semanas desde que estén los sitios. El límite lo ponen VP-02, que necesita días de mediciones, y la fecha de VP-09. La lógica de dominio (§2.2) avanza mientras tanto.

### 2.2 ¿Puede hacerse antes de empezar las funcionalidades?

**Sí, en todo lo que depende de la plataforma.** Hasta cerrar VP-03 no se escribe ninguna migración con las restricciones de §6.2, y hasta cerrar VP-02 y VP-05 no se toca nada que dependa de los tiempos del hosting.

**En paralelo**, empiezo `src/shared`, que no depende de ninguna verificación:

- importes en centavos y su formato (DA-11, RNF-13);
- descuentos combinados con redondeo y tope en la base (QA-07, QA-08, RN-16);
- división en partes iguales (QA-06);
- efectivo esperado y arqueo, sin lo anulado (RN-18);
- transiciones de estado de la cuenta, el ítem y la jornada;
- matriz de permisos (01 §4.3).

Todo con pruebas unitarias en forma de tabla, que incluyen los ejemplos de las respuestas del dueño (por ejemplo, $ 10.000 ÷ 3 y el 10 % después de la ronda invitada). Es la parte donde un error se nota en la caja, así que conviene que sea la primera y la más probada.

### 2.3 Dónde quedan los resultados

En un documento nuevo, `exchanges/resultados_prueba_tecnica_beer_house.md`, con una fila por verificación: fecha, quién ejecutó, resultado, evidencia (medición o captura) y si se cumple el criterio de 05 §11. Si una verificación falla, la paso como consulta al arquitecto en una ronda nueva. No modifico el documento 05.

## 3. Observaciones técnicas para el arquitecto

Surgieron al revisar 05 desde la implementación. Ninguna cambia una decisión de §4.

### O-1. El build puede no instalar TypeScript ni Vite

- **Problema:** H-08 dice que las variables de entorno se inyectan en el build, y 05 §9.2 fija `NODE_ENV=production` en los dos sitios. Con esa variable, `npm ci` **omite las `devDependencies`**. Si Hostinger la aplica también en la instalación, TypeScript y Vite no se instalan y el build falla ("Build failed", visible solo en el panel, H-16).
- **Propuesta:** un archivo `.npmrc` en el repositorio con `include=dev`, para que siempre se instalen. La verificación local de DA-21 se corre con `NODE_ENV=production`, para reproducir el caso. Se confirma con el primer despliegue del esqueleto (VP-04).
- **Documentos afectados:** 05 (§9.2, nota en `NODE_ENV`; DA-21).

### O-2. El motor de la base puede ser MariaDB

- **Problema:** en el hosting compartido de Hostinger es habitual que el servidor "MySQL" sea en realidad **MariaDB**. No lo puedo afirmar para este plan: se ve en VP-03. El criterio de VP-03 dice "MySQL 8 o compatible", y las diferencias tocan justo §6.2:
  - columnas generadas con índice `UNIQUE`: MariaDB las admite, con diferencias de sintaxis y de soporte de índices sobre columnas virtuales;
  - `JSON`: en MariaDB es un alias de `LONGTEXT` con validación. Alcanza para la auditoría;
  - `CHECK`: MariaDB lo aplica desde la 10.2; MySQL, desde la 8.0.16.
- **Propuesta:**
  - Declarar todas las columnas generadas de §6.2 como **almacenadas** (`STORED`), que funcionan igual en los dos motores.
  - Criterio de aceptación de VP-03: **MySQL 8.0.16 o superior, o MariaDB 10.6 o superior**.
  - La base local y la de las pruebas automáticas usan **el mismo motor y la misma versión** que muestre el diagnóstico (05 §9.2 ya pide la misma versión; falta decir "el mismo motor").
- **Documentos afectados:** 05 (§6.2, §9.2, VP-03).

### O-3. Números grandes y fechas con `mysql2`

- **Problema:** por defecto, `mysql2` devuelve los `BIGINT` y los resultados de `SUM` (que MySQL entrega como `DECIMAL`) como **texto**, no como número. Un `"1500" + 200` en un total da `"1500200"`: es justo el tipo de error que se nota en la caja. Con las fechas pasa algo parecido: si no se fija la zona horaria de la conexión, `DATETIME` se interpreta en la hora del servidor, no en UTC (DA-12).
- **Propuesta:**
  - Configurar la conexión con `supportBigNumbers`, `decimalNumbers`, `timezone: 'Z'` y `time_zone = '+00:00'` en cada conexión del pool.
  - Una prueba de integración que verifica los tipos que vuelven de la base.
  - Los importes en centavos entran con holgura en un número de JavaScript, que es exacto hasta unos 90 billones de pesos.
- **Documentos afectados:** ninguno (es implementación). Lo dejo registrado porque afecta a DA-11 y DA-12.

### O-4. Pantalla encendida desde el propio sistema

- **Origen:** QA-28, 05 §7.1, VP-09.
- **Propuesta:**
  - Las pantallas de comandas piden al navegador que **no apague la pantalla** mientras están visibles, con la API Wake Lock: `navigator.wakeLock.request('screen')`. Funciona en Chrome para Android y en Safari para iOS 16.4 o superior, y solo con HTTPS.
  - **No reemplaza** la regla operativa de QA-28: si alguien bloquea la tablet a mano, o el sistema la apaga por batería, se apaga igual. Lo que hace es depender menos de la configuración de cada tablet.
  - Se verifica en VP-09.
- **Costo:** pocas líneas, sin dependencias.
- **Responde:** arquitecto.
- **Documentos afectados:** 05 (§7.1, VP-09).

### O-5. Hilos del proceso en el diagnóstico

- **Origen:** H-04 (120 procesos e hilos, compartidos por todo el plan).
- **Problema:** una app Node.js no es "un proceso, un hilo". Además del hilo principal usa hilos internos (por ejemplo, el *pool* de libuv, donde corre scrypt), y cada ejecución del cron es otro proceso. Con dos sitios, el consumo real se ve recién en VP-01 y VP-05.
- **Propuesta:** agregar a la página de diagnóstico la cantidad de hilos del proceso y su memoria. No es un dato del negocio, así que no cambia lo que aprobó el dueño en QA-22. Si en VP-05 el margen es chico, se reduce el *pool* de libuv con `UV_THREADPOOL_SIZE`.
- **Responde:** arquitecto.
- **Documentos afectados:** 05 (DA-19, VP-05).

### O-6. Integración continua en GitHub Actions

- **Origen:** DA-21 ("o en GitHub Actions, si el repositorio lo permite").
- **Propuesta:**
  - Con cada *push* a `testing` y a `produccion`, GitHub Actions corre `npm ci` y `npm run build` con `NODE_ENV=production` (O-1), y todas las pruebas contra una base del mismo motor y versión que el hosting (O-2).
  - Si falla, GitHub avisa por correo. Es el aviso que Hostinger no da (H-16).
  - No usa *pull requests*, así que no choca con DA-23.
- **Costo:** entra en los minutos gratuitos de GitHub para repositorios privados.
- **Responde:** dueño, porque el repositorio es suyo (§4).
- **Documentos afectados:** 05 (DA-21, §12, fila "Build").

## 4. Lo que necesito del dueño para empezar

| # | Pedido | Para qué | Bloquea |
|---|--------|----------|---------|
| 1 | **Acceso de escritura** al repositorio `arouiller/beer_house` en GitHub (agregarme como colaborador). | Subir el esqueleto y crear las ramas `testing` y `produccion`. El repositorio queda en la cuenta del dueño, que es la que se conecta a Hostinger (H-17). | La Fase A |
| 2 | ¿Se aprueba **GitHub Actions** en el repositorio (O-6)? | Verificar el build y las pruebas en cada *push*. | Nada: si no se aprueba, la verificación se hace solo en mi máquina. |
| 3 | **Una sesión por llamada** para PRO-01 a PRO-05, cuando avise que el esqueleto está listo. | Crear los dos sitios, sus bases, sus variables y el cron. Si alcanza el tiempo, también VP-10 y VP-11. | La Fase B |
| 4 | **Una fecha** para probar con las tablets de barra y cocina, durante unas 6 horas (VP-09). | Verificar la actualización automática y O-4 en los dispositivos reales. | Solo VP-09 |

## 5. Documentos a actualizar (arquitecto)

| Documento | Qué |
|-----------|-----|
| 05 §4 DA-05 | Quitar "Pendiente de confirmación del desarrollador". |
| 05 §4 DA-07 | Express 5. |
| 05 §13 | PA-09 resuelto (QA-19 y QA-20). |
| 05 §9.2, DA-21 | O-1 (`.npmrc`, verificación local con `NODE_ENV=production`). |
| 05 §6.2, §9.2, VP-03 | O-2 (columnas `STORED`, criterio de VP-03, mismo motor en desarrollo y pruebas). |
| 05 §7.1, VP-09 | O-4, si el arquitecto lo acepta. |
| 05 DA-19, VP-05 | O-5, si el arquitecto lo acepta. |
| 05 DA-21, §12 | O-6, si el dueño lo aprueba. |
| 06 PRO-01 | En "Antes de empezar": el técnico ya es colaborador del repositorio y las dos ramas existen. |
