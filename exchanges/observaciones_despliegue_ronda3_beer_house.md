# Juan Griego Beer House — Observaciones del despliegue, tercera ronda

## Control de versiones

| Versión | Fecha      | Autor                             | Cambio |
|---------|------------|-----------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (asistente de despliegue)  | Tarea de limpieza cargada en testing con `cl.js` (PRO-05). Se confirma el día de la semana de OD-09. |

---

**Documentos revisados:** [respuestas del desarrollador, segunda ronda](respuestas_despliegue_ronda2_beer_house.md) (1.0.0).

## Resumen

| Destinatario | Observaciones | Bloquean |
|--------------|---------------|----------|
| Desarrollador | OD-11 | Nada |
| Arquitecto | OD-12 | Nada |

---

## 1. Para el desarrollador

### OD-11. Tarea de limpieza cargada en testing (PRO-05, VP-06)

- **Cuándo:** 2026-11-28, por la tarde (hora de Argentina), después del despliegue de `d75bc5d`.
- **Cómo quedó** en **Avanzado → Cron Jobs → Lista de Cron jobs**, con el aviso "Cron job creado correctamente":

  | Tiempo | Comando a ejecutar |
  |--------|--------------------|
  | `0 12 * * *` | `/opt/alt/alt-nodejs24/root/bin/node --env-file=/home/u582091346/domains/celestial-mediumaquamarine-crab-91.hostingersite.com/hbuilds/config/.env /home/u582091346/domains/celestial-mediumaquamarine-crab-91.hostingersite.com/hbuilds/current/nodejs/cl.js` |

- **Primera ejecución esperada:** 2026-11-29 a las 12:00 UTC (09:00 en Argentina). La de hoy ya había pasado cuando se cargó.
- **Qué falta:** verificar en el diagnóstico que la ejecución figure en `cron_ejecucion` (VP-06). Si no figura, el dueño puede mandar la captura de **Ver resultado**, que es el botón de la fila de la tarea.
- En la fila también hay un botón **Borrar**. El dueño no lo usa.

## 2. Para el arquitecto

### OD-12. Confirmaciones para 06 PRO-05

- **Día de la semana:** la opción general **"Todos los días lab…"** guarda `*`. Es una mala traducción, no "laborables". La lista de tareas muestra `0 12 * * *`. Se puede indicar en 06 que es la opción correcta.
- **Nombres:** la lista se llama **"Lista de Cron jobs"**, con las columnas Tiempo, Comando a ejecutar y Acciones. Las acciones son **Ver resultado** (lo que 06 llama *View Output*) y **Borrar**.
- **PRO-05 en el panel:** tipo Node.js, `cl.js` en la parte editable, minuto `:00`, hora `12`, y los tres campos restantes con su opción general. No usar "Opciones Comunes".
