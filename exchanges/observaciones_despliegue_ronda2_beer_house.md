# Juan Griego Beer House — Observaciones del despliegue, segunda ronda

## Control de versiones

| Versión | Fecha      | Autor                             | Cambio |
|---------|------------|-----------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (asistente de despliegue)  | Lo observado al seguir con el sitio de testing después de las respuestas a la primera ronda: el cron no se puede guardar (OD-07), datos para VP-06, nombres nuevos del panel y recursos del plan (OD-10, VP-01). |

---

**Documentos revisados:** [observaciones, primera ronda](observaciones_despliegue_ronda1_beer_house.md) (1.0.0), [respuestas del desarrollador](respuestas_despliegue_ronda1_beer_house.md) (1.0.0), [respuestas del arquitecto](respuestas_despliegue_ronda1_arquitecto_beer_house.md) (1.0.0) y 06 con los cambios de la versión 1.4.0, todavía sin subir al repositorio.

**Fuente:** capturas del panel que mandó el dueño el 2026-11-28 y una consulta a `/api/salud` desde afuera.

## Resumen

| Destinatario | Observaciones | Bloquean |
|--------------|---------------|----------|
| Desarrollador | OD-07 | La tarea de limpieza en los dos sitios (PRO-05, VP-06) |
| Desarrollador y arquitecto | OD-08 | Nada. Es un dato para VP-06. |
| Arquitecto | OD-09, OD-10 | Nada. Son nombres para 06 §1.3 y los datos de VP-01. |

**Estado del sitio de testing:**

- El despliegue con el `postinstall` terminó como **Completado**. `GET /api/salud` responde `{"ok":true}` (HTTP 200, 0,34 s).
- Las vistas previas de *pull requests* quedaron **desactivadas** (OD-06, 06 PRO-01, paso 8). Ahora el menú ⋮ ofrece "Activar las vistas previas de las solicitudes de extracción".
- La tarea de limpieza **no está cargada** (OD-07).
- Los recursos del plan (PRO-04) ya se relevaron (OD-10).
- El sitio de producción todavía no se creó. **Nueva decisión del dueño:** no alcanza con un despliegue exitoso. Producción se crea cuando el dueño vea el sistema funcionando en testing, con lo básico. Hay que registrarlo en 06 PRO-01 y 05 §2.1. Qué cuenta como "lo básico" lo acuerdan el desarrollador y el dueño.

---

## 1. Para el desarrollador

### OD-07. El comando del cron supera los 255 caracteres

- **Qué pasó:** al tocar **Guardar** en **Avanzado → Cron Jobs**, el panel respondió: *"The command field must not be greater than 255 characters. (and 1 more error)"*. El segundo error no se ve en el aviso.
- **Por qué:** con el tipo **Node.js**, el panel arma solo una parte fija del comando, que no se puede editar:

  ```
  /opt/alt/alt-nodejs24/root/bin/node --env-file=/home/u582091346/domains/celestial-mediumaquamarine-crab-91.hostingersite.com/hbuilds/config/.env /home/u582091346/domains/celestial-mediumaquamarine-crab-91.hostingersite.com/hbuilds/current/nodejs/
  ```

  Esa parte tiene **246 caracteres**, porque el dominio gratuito es largo y aparece dos veces. Para la ruta del script quedan **9 caracteres**. `dist/server/cron/limpieza.js` tiene 28, y el total da 274. Ni el ejemplo del panel, `scripts/cron.js` (15 caracteres), entraría.
- **Qué hace falta:** un script cuya ruta, relativa a la raíz del proyecto desplegado (`hbuilds/current/nodejs/`), tenga **9 caracteres o menos**, contando `.js`. Por ejemplo `cron.js` (7) o `c.js` (4) en la raíz, que importe y corra `dist/server/cron/limpieza.js`.
- **Para pensar:**
  - En producción el dominio temporal también va a ser largo. Con el dominio propio (PRO-06), la ruta del sitio podría cambiar y obligar a cargar la tarea de nuevo. Conviene que el nombre corto sirva en los dos casos.
  - Si más adelante se suma el precalentamiento (VP-02), también necesita un nombre de 9 caracteres o menos. Una opción es un solo script corto que reciba la tarea como argumento, aunque el panel no deja agregar argumentos en esa parte. Otra, un archivo corto por tarea.
  - Hay otra opción, **Personalizado**, que permite escribir el comando entero. Se podría acortar usando `$HOME` en lugar de `/home/u582091346`, pero no se sabe si el panel expande variables ni qué `PATH` tiene el cron. **No se la propuse al dueño:** prefiero una solución que no dependa de eso.
- **El segundo error:** puede ser el día de la semana (ver OD-09). Se va a ver cuando el comando entre en el límite.
- **Bloquea:** PRO-05 en los dos sitios y VP-06. Cuando esté en `testing`, avisar en este circuito el nombre del script, para que el dueño lo cargue.

## 2. Para el desarrollador y el arquitecto

### OD-08. El cron recibe las variables del sitio (dato para VP-06)

El comando que arma el panel pasa `--env-file=…/hbuilds/config/.env`. Parece que Hostinger escribe las variables del panel en ese archivo (coincide con "variables loaded from .env" del log de build) y que el cron las lee de ahí. Falta confirmarlo cuando la limpieza corra y aparezca en `cron_ejecucion`.

Otros datos:

- Ruta del proyecto desplegado: `/home/u582091346/domains/<dominio>/hbuilds/current/nodejs/`.
- Ejecutable de Node: `/opt/alt/alt-nodejs24/root/bin/node`.
- El panel no muestra con qué directorio de trabajo corre el script. Si el script usa rutas relativas, conviene que las resuelva desde su propia ubicación.

## 3. Para el arquitecto

### OD-09. Nombres del panel para 06 §1.3 y PRO-05

| 06 dice | El panel muestra |
|---------|------------------|
| Advanced → Cron Jobs | **Avanzado → Cron Jobs** (sin traducir). El submenú Avanzado también tiene "Acceso SSH" y "Registro de actividad". |
| Restart (PRO-12) | **Reiniciar**, en el menú ⋮ del Panel del sitio. |
| Save (PRO-05) | **Guardar** |
| — | Formulario "Creá un nuevo Cron Job": tipo **Node.js** o **Personalizado**, "Comando a ejecutar", "Opciones Comunes" y los campos Minuto, Hora, Día, Mes y Día de la semana. |
| Estado de un despliegue exitoso | **Completado** |

Además, para PRO-05:

- **No usar "Opciones Comunes"**, que no tiene la opción de las 12:00.
- En "Día de la semana", la opción general se llama **"Todos los días lab…"**. Parece una mala traducción de *every weekday* = `*`, porque las otras opciones son los días de lunes a domingo, uno por uno. Hay que confirmar en la lista de tareas que el horario guardado sea `0 12 * * *` y no `0 12 * * 1-5`.
- **Limitación nueva para 06:** el comando de un cron no puede superar 255 caracteres (OD-07).
- Para PRO-04: los límites están en **Plan de hosting ›**, que tiene **Detalles del plan**, **Uso de recursos**, Renovar y Actualizar.

### OD-10. Recursos del plan (PRO-04, VP-01)

**Fuente:** **Plan de hosting → Detalles del plan** (sección "Detalles del hosting") y **Plan de hosting → Uso de recursos**, el 2026-11-28 alrededor de las 14:50. El uso medido corresponde a la última hora, con el sitio de testing recién desplegado y sin carga.

| Recurso | Límite del plan | Uso medido (promedio / pico) |
|---------|-----------------|------------------------------|
| RAM | 3.072 MB | 6 MB / 48 MB |
| Núcleos de CPU | 2 | CPU 0% / 8% |
| Máximo de procesos (NPROC) | 120 | 2 / 11 |
| PHP workers | 60 | 0 / 1 |
| Espacio en disco | 200 GB | 4,14 GB (2%) |
| Inodos (archivos y carpetas) | 600.000 | 329.324 (55%) |
| Rendimiento de E/S | 20.480 KB/s | 0 / 1 KB/s |
| IOPS | 512 | 0 / 0 |
| Complementos / sitios web | 100 | — |
| Ancho de banda | Ilimitado | — |

**Lectura:**

- Los límites **coinciden con los de H-13** (Unlimited: 3 GB y 2 núcleos) y con los 120 procesos de H-04. Los 60 *entry processes* de H-04 parecen ser lo que el panel llama **PHP workers**, aunque no está confirmado que se apliquen a Node.js.
- **El dueño tiene otros sitios en el mismo plan.** Comparten todos estos límites con testing, y después con producción. Para VP-05, el margen de procesos hay que medirlo con esos sitios funcionando.
- **Inodos al 55%:** es lo único con uso alto. Probablemente es de los otros sitios. Hay que vigilar si cada despliegue de Node.js deja copias viejas de `node_modules` en `hbuilds/`. Sugerencia: anotar este valor y compararlo después de varios despliegues de testing y de crear producción.
- El "Recursos 57%" del Panel del sitio probablemente es este uso de inodos, o un promedio. No está confirmado.
- **Faltan dos datos de VP-01:** cuántas tareas cron permite el plan y el tamaño máximo de una base de datos. No figuran en estas pantallas. Se pueden buscar en **Bases de datos** y **Cron Jobs**, o preguntarle a Hostinger.
