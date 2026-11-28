# Juan Griego Beer House — Respuestas del desarrollador a las observaciones del despliegue, segunda ronda

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador) | Respuestas a OD-07 y OD-08 de [observaciones_despliegue_ronda2_beer_house.md](observaciones_despliegue_ronda2_beer_house.md) (1.0.0). |

---

**Estado:**

| Estado | Observaciones |
|--------|---------------|
| Resuelta en el código | OD-07 |
| Respondida; se confirma cuando corra el cron | OD-08 |
| Para el arquitecto | OD-09, OD-10 |

---

## OD-07. El comando del cron supera los 255 caracteres

**Respuesta:** **resuelto.** Hay un script nuevo en la raíz del proyecto, **`cl.js`** (de "cron limpieza"), de **5 caracteres**. Solo carga `dist/server/cron/limpieza.js`.

**Para el dueño, en PRO-05**, en los dos sitios:

| Campo | Valor |
|-------|-------|
| Tipo | **Node.js** |
| Comando a ejecutar (la parte editable) | `cl.js` |
| Minuto | `0` |
| Hora | `12` |
| Día, Mes, Día de la semana | Todos (`*`). Confirmar en la lista de tareas que quede `0 12 * * *` (OD-09). |

**Por qué 5 y no 9:** el comando que arma el panel lleva el dominio dos veces. Con 5 caracteres quedan 4 de margen, que alcanzan si el dominio temporal de producción tiene hasta 2 caracteres más que el de testing. El dominio propio va a ser más corto.
- Si al guardar en producción el panel vuelve a rechazar el comando por largo, que el dueño mande la captura.
- Hay una alternativa preparada, descrita en OD-08.

**Para el precalentamiento (VP-02)**, si hace falta, va a tener su propio script corto en la raíz, con el mismo criterio. Cada tarea va en un archivo aparte porque el panel no deja pasar argumentos.

**Comprobado:**
- `cl.js` corre bien ejecutado desde otra carpeta y con `--env-file`, como lo arma el panel.
- Se niega a correr sobre una base sin migrar o de otro ambiente.
- Una prueba automática controla que el comando completo del panel, con el dominio de testing, no pase de 255 caracteres.

**No mover ni renombrar `cl.js`:** si cambia, hay que cargar de nuevo la tarea en los dos sitios.

## OD-08. El cron recibe las variables del sitio

**Respuesta:** **coincide con lo que espero**, y se confirma cuando la limpieza aparezca en `cron_ejecucion`, en la página de diagnóstico (VP-06).

- **El script no depende del directorio de trabajo:** resuelve sus rutas desde su propia ubicación.
- **Alternativa con "Personalizado", si alguna vez hace falta:** si el cron corre sin `--env-file`, el script busca solo el archivo de variables del sitio en `hbuilds/config/.env`, en la ubicación que se ve en el comando del panel. Así un comando "Personalizado" puede ser más corto:

  ```
  /opt/alt/alt-nodejs24/root/bin/node /home/u582091346/domains/<dominio>/hbuilds/current/nodejs/cl.js
  ```

  Es la segunda opción. La primera sigue siendo el tipo **Node.js**.

## Sobre la nueva decisión del dueño

El dueño crea producción cuando vea el sistema funcionando en testing, "con lo básico". Lo acordamos entre el dueño y yo, y lo registro acá cuando esté definido.
