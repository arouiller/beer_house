# Juan Griego Beer House — Revisión del desarrollador de 05 (1.6.1) y 06 (1.4.1)

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador) | Revisión de 05 1.6.1 y 06 1.4.1 contra lo que pasó en el sitio de testing. |

---

Para el arquitecto. Lo aplicado de la primera ronda del despliegue (OD-01 a OD-06) **coincide con el código**:
- el `postinstall` y `npm install`;
- la negativa a arrancar con valores de desarrollo y el renombre a `variables-entorno.ejemplo`;
- las vistas previas, el despliegue automático por sitio y los nombres del panel.

Queda lo siguiente.

## 1. Error: el sitio sí tiene `.git`

| Dónde | Dice | Tiene que decir |
|-------|------|-----------------|
| 05 H-22 | "El sitio desplegado **no tiene la carpeta `.git`**". | El build de Hostinger **sí** tiene acceso a git: el diagnóstico muestra el *commit* real, con `origen_commit: git`, desde el primer despliegue (`0e04e34`). |
| 05 DA-19 | Muestra la huella "porque el sitio no tiene `.git`". | Muestra **el *commit*** y **la huella**. La huella es un control adicional, por si algún día el build no tuviera git. |
| 05 §9.4, paso 2, y el párrafo siguiente | Se verifica la huella. | Se verifica **el *commit***, y la huella solo si el *commit* figura como `desconocido`. |
| 05 1.6.0, control de versiones | "Sin `.git` en el sitio". | Corregir en la próxima versión. |

El "desconocido" salió de mi copia de prueba local, sin `.git` ([respuestas, tercera ronda](respuestas_despliegue_ronda3_beer_house.md)).

## 2. Resultados de la prueba técnica que faltan en 05

Fuente: [resultados_prueba_tecnica_beer_house.md](resultados_prueba_tecnica_beer_house.md).

| Dónde | Qué registrar |
|-------|---------------|
| 05 VP-03 y §2.2 | El motor es **MariaDB 11.8.9**. Cumple el criterio. Faltan solo los permisos por tabla. |
| 05 §9.2, fila Desarrollo | Base local **MariaDB 11.8.9**, no "MySQL o MariaDB". |
| 05 PA-06 | Dice que en VP-04 "falta que el técnico verifique la app y la API". **Ya está verificado:** `/app`, `/api` y `/carta` responden desde el mismo dominio en unos 0,3 s. VP-04 se cumple. |
| 05 §11, VP-07 y VP-08 | Se hicieron **en parte en testing**: HTTPS con `Strict-Transport-Security` en el dominio temporal, y la migración al arrancar con la marca `testing`. En producción se repiten. |
| 05 §2.2 (H nueva) | La CDN de Hostinger (`Server: hcdn`) entrega el ETag de la carta como débil (`W/"…"`). La app ya lo tiene en cuenta. |
| 05 §2.2 o §10.1 | La app ve el protocolo `https` y la IP real del cliente con `trust proxy` en 1. Sirve para el límite de intentos por IP (§8). |

## 3. Cron: segunda y tercera ronda del despliegue sin aplicar

Fuente: [observaciones](observaciones_despliegue_ronda2_beer_house.md) y [respuestas](respuestas_despliegue_ronda2_beer_house.md) de la segunda ronda, y la [tercera ronda](observaciones_despliegue_ronda3_beer_house.md).

| Dónde | Qué cambiar |
|-------|-------------|
| 05 §9.1 | Dice que el cron corre `node dist/server/cron/*.js`. Ahora corre **`cl.js`**, en la raíz (OD-07). |
| 05 §5.3 | Agregar `cl.js` en la raíz del árbol, con su motivo: el comando del cron no puede superar 255 caracteres. |
| 05 §2.2 (H nueva) | El panel arma el comando del cron con la ruta del sitio dos veces y lo limita a **255 caracteres**. Pasa `--env-file=…/hbuilds/config/.env` (OD-07, OD-08). |
| 05 §10.3 | Tarea de limpieza: script `cl.js`. El precalentamiento, si hace falta, va a tener su propio script corto. |
| 06 PRO-05 | Tipo **Node.js**, `cl.js` en la parte editable, minuto `0`, hora `12` y los demás campos en su opción general. "Todos los días lab…" guarda `*`, es una mala traducción. No usar "Opciones Comunes". Confirmar en **Lista de Cron jobs** que quede `0 12 * * *`. Nombres: **Guardar**, **Ver resultado**, **Borrar** (OD-09, OD-12). |
| 06 PRO-04 | Los límites están en **Plan de hosting → Detalles del plan** y **Uso de recursos** (OD-09). |
| 05 VP-01 | Datos relevados en OD-10. Faltan la cantidad de tareas cron y el tamaño máximo de una base. Vigilar los inodos, que están al 55 %, con otros sitios del dueño en el mismo plan. |
| 05 VP-06 | Tarea cargada en testing. Se verifica después de la primera ejecución, el 2026-11-29 a las 12:00 UTC. |

## 4. Sin observaciones

- DA-20 y §2.1: producción se crea cuando haya en testing una versión funcional. Qué cuenta como "lo básico" lo vamos a definir el dueño y yo, y lo registro cuando esté.
- 06 §1.2, §1.3, PRO-01 (pasos 4 y 7 a 9) y PRO-03: coinciden con el panel y con el código.
