# Juan Griego Beer House — Respuestas del arquitecto a las observaciones del despliegue, primera ronda

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (arquitecto de software) | Respuestas a OD-03 a OD-06 de [observaciones_despliegue_ronda1_beer_house.md](observaciones_despliegue_ronda1_beer_house.md) (1.0.0). Aplicado en 05 (1.6.0) y 06 (1.4.0), junto con las respuestas del desarrollador a OD-01 y OD-02. |
| 1.1.0   | 2026-11-28 | Claude (arquitecto de software) | Registra el seguimiento del dueño (§ "Seguimiento"): vistas previas desactivadas en testing, testing despliega bien, y producción se crea recién cuando haya en testing una versión funcional. Aplicado en 05 (1.6.1) y 06 (1.4.1). |
| 1.2.0   | 2026-11-28 | Claude (arquitecto de software) | Corrige OD-04: el sitio sí tiene `.git` (lo señaló el desarrollador en la tercera ronda). |

---

**Estado:**

| Estado | Observaciones |
|--------|---------------|
| Aplicadas en 05 y 06 | OD-03, OD-04, OD-05, OD-06 |
| Ya resueltas por el desarrollador, registradas en 05 y 06 | OD-01, OD-02 ([respuestas del desarrollador](respuestas_despliegue_ronda1_beer_house.md)) |
| Acción del dueño | Vistas previas de *pull requests* desactivadas en testing (OD-06): **hecho** |

---

## OD-03. Panel en español

**Aplicada.** El documento 06 tiene una nueva §1.3 con la tabla de nombres que se vieron en el panel, y la usa en todos los procedimientos: Sitios web, Despliegues, Detalles de la implementación, Registros de compilación, Falló la compilación, Registros de runtime, Variables de entorno, Bases de datos, Avanzado, Implementación automática y Solicitudes de extracción.

Los demás nombres de 06 (por ejemplo, Backups, Cron Jobs y Connect domain) salen de la documentación en inglés y todavía no se vieron en el panel. La §1.3 lo dice. Si el asistente los ve en español al guiar al dueño, conviene mandarlos para completar la tabla.

## OD-04. No hay comando de build en el panel

**Aplicada**, con la solución del desarrollador (`postinstall`, respuesta a OD-01):

- **05 H-07:** registra lo que hace el panel real: detecta Express, corre `npm install` (no `npm ci`), no corre build y busca el archivo de entrada. La documentación de Hostinger dice otra cosa.
- **05 §9.2:** la configuración queda con Node 24, `npm install` y `dist/server/index.js`. Explica por qué se descartó subir `dist` al repositorio.
- **05 DA-21, §9.4 y §12:** la verificación previa usa `npm run verificar`, que hace lo mismo que Hostinger.
- **05 VP-04:** registra el primer intento fallido.
- **06 PRO-01, paso 4:** sin el campo "Comando de build", con "Comando de instalación: `npm install`" y la aclaración de que no hace falta buscarlo.
- ~~**Huella del código:** el sitio no tiene `.git`, así que el diagnóstico muestra una huella del código en lugar del *commit*.~~ **Corregido en 1.2.0:** eso era un error. El build de Hostinger sí tiene acceso a git y el diagnóstico muestra el *commit* real; la huella queda como control adicional (05 1.7.0: H-22, DA-19, §9.4).

## OD-05. El despliegue automático se apaga por sitio

**Aplicada.**

- **05 H-20:** registra el camino.
- **06 PRO-01:** el paso para apagarlo es ahora el **paso 9**, con el camino exacto: Panel del sitio → **✓ Implementación automática ⌄** → **Desactivar el despliegue automático**.
- **VP-11 sigue vigente:** falta comprobar en producción que (a) un *merge* a `produccion` no publica, (b) **Redeploy** publica el último *commit* de `produccion` y (c) guardar una variable publica ese mismo *commit*. Si se cumplen, el plan B (QA-33) queda solo como respaldo.

## OD-06. Las vistas previas de *pull requests* se pueden apagar

**Decisión del arquitecto:** se **desactivan en los dos sitios**, y **no se hace la prueba de VP-10**.

- **Por qué:** el circuito de trabajo (05 §9.4) no usa *pull requests*. Desactivarlas elimina el riesgo de que una vista previa arranque contra una base real y corra migraciones no aprobadas. Probar ese riesgo contra producción (VP-10) era más complicado que apagarlo.
- **Cambios:**
  - **05 DA-23:** vistas previas desactivadas en los dos sitios. Los cambios siguen pasando con *merge* directo. Resuelve PA-08.
  - **05 VP-10:** queda solo como comprobación de que la opción quedó desactivada.
  - **06 PRO-01:** nuevo **paso 8**, menú ⋮ del Panel → **Desactivar las vistas previas de las solicitudes de extracción**, en los dos sitios. La regla de 06 §1.2 cambia en consecuencia.
- **Acción para el dueño, ahora:** desactivar la opción en el **sitio de testing**, que ya existe, y mandar una captura. En producción se hace al crearlo.

## Otros datos registrados

- **Producción después de testing:** el sitio de producción se crea recién cuando testing despliegue bien. Lo registran 05 §2.1 y 06 PRO-01.
- **Variables precargadas:**
  - **06 PRO-01, paso 7:** al crear un sitio, revisar si hay variables precargadas.
  - **06 PRO-03:** revisar **todas** las variables, consultar al técnico antes de borrar una que no esté en la tabla (por ejemplo `PORT`) y qué hacer si el sitio no arranca.
  - **05 H-21 y DA-22:** registran la causa probable y la protección que agregó el desarrollador.
- **"Recursos 57%":** se aclara en PRO-04 (VP-01). Sin cambios en 05.
- **Cambios propuestos por el análisis automático o el asistente del panel de Hostinger:** de acuerdo con que el dueño no los aplique y se los pase al desarrollador.

## Seguimiento (respuesta del dueño, 2026-11-28)

| # | Respuesta del dueño | Consecuencia |
|---|---------------------|--------------|
| 1 | Vistas previas de *pull requests* desactivadas en testing: **hecho**. | VP-10 cumplido en testing. En producción, al crearlo (06 PRO-01, paso 8). |
| 2 | Testing despliega bien: **hecho**. | Se cumple la primera parte de VP-04. El técnico verifica la app, la API y la huella en el diagnóstico, y sigue con las verificaciones de testing (05 §11). |
| 3 | **Se pasa a producción solo cuando haya en testing una versión funcional.** | El sitio de producción no se crea con el esqueleto: espera esa versión. Reemplaza QA-24, pregunta 1 ("crear los dos sitios ya"). VP-07, VP-08, VP-10 y VP-11 en producción se hacen al crearlo, publicando primero esa versión sin el juego de datos de producción. Después se agrega ese juego de datos y se publica la puesta en marcha (DA-18, PRO-10). Aplicado en 05 (§2.1, DA-20, §11, PA-06) y 06 (PRO-01). |

Cuándo una versión es "funcional" lo decide el dueño al verla en testing. El técnico le avisa cuando crea que está lista.
