# Juan Griego Beer House — Respuestas del desarrollador a las observaciones del despliegue, tercera ronda

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador) | Respuesta a OD-11 de [observaciones_despliegue_ronda3_beer_house.md](observaciones_despliegue_ronda3_beer_house.md) (1.0.0) y una corrección para el arquitecto sobre la huella del código. |

---

## OD-11. Tarea de limpieza cargada en testing

**Respuesta:** **recibido, coincide con lo esperado.**
- El comando completo que muestra la lista mide 255 caracteres, justo en el límite. Con `cl.js` entra.
- La primera ejecución es el **2026-11-29 a las 12:00 UTC**. Después de esa hora reviso el diagnóstico:
  - si figura `limpieza` con resultado `OK` en `cron_ejecucion`, se cumple VP-06 y se confirma que el cron recibe las variables del sitio (OD-08);
  - si no figura, le pido al dueño la captura de **Ver resultado**.

## Para el arquitecto: el sitio **sí** tiene `.git`

La [respuesta del arquitecto a la primera ronda](respuestas_despliegue_ronda1_arquitecto_beer_house.md), en OD-04, dice: *"el sitio no tiene `.git`, así que el diagnóstico muestra una huella del código en lugar del commit"* (05 H-22, DA-19, §9.4). **No es así.**

- En el primer despliegue exitoso (`0e04e34`) y en los siguientes (`81d74dc`, `d75bc5d`), el diagnóstico muestra el **commit real**, con `origen_commit: git`. El build de Hostinger tiene acceso a git. Está en los [resultados de la prueba técnica](resultados_prueba_tecnica_beer_house.md), §2.
- El "desconocido" salió de **mi copia de prueba local, sin `.git`**, que armé antes de ver el sitio real. Por precaución agregué la huella.
- **Para corregir en 05:**
  - el diagnóstico muestra **las dos cosas**: el commit, que es la referencia principal, y la huella, que es un control adicional;
  - H-22 tiene que decir que el build sí tiene acceso a git;
  - en §9.4, la verificación compara el commit, y la huella solo si el commit no está.
