# Juan Griego Beer House — Entrega del esqueleto para crear los sitios

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador) | Lo que el dueño necesita para hacer PRO-01 a PRO-05 ([06](../docs/06_procedimientos_hosting.md), PRO-01, "Antes"). |

---

Para el dueño. Con esto se pueden crear los dos sitios siguiendo el documento 06, de PRO-01 a PRO-05.

## 1. El esqueleto está listo

- El esqueleto de la prueba técnica (05 §11) está en GitHub, en el repositorio `arouiller/beer_house`.
- Las ramas **`testing`** y **`produccion`** ya existen y tienen la misma versión: `83582ed`.
- Lo probé en mi computadora igual que lo va a armar Hostinger, y funciona. Todavía no tiene funciones del local: es la base para hacer las verificaciones.

## 2. Datos para cada procedimiento

| Procedimiento | Dato | Valor |
|---------------|------|-------|
| PRO-01, paso 4 | Configuración de los dos sitios | La de la tabla de 06 PRO-01: rama `testing` o `produccion`, Node.js 24, npm, comando `build`, archivo de entrada `dist/server/index.js`. |
| PRO-03 | `DIAGNOSTICO_TOKEN` de testing y de producción | **Te los paso por mensaje directo, no van en este documento.** Son dos textos distintos: uno para cada sitio. |
| PRO-03 | `PUBLIC_BASE_URL` | La dirección que Hostinger le asigne a cada sitio en PRO-01, paso 5, con `https://` adelante y sin barra al final. Por ejemplo: `https://nombre-asignado.hostingersite.com`. |
| PRO-05 | Tarea de limpieza, en **los dos sitios** | Ruta del script: `dist/server/cron/limpieza.js`. Horario: todos los días a las **12:00 UTC** (09:00 en Argentina). En el formato de cron: `0 12 * * *`. |
| PRO-05 | Precalentamiento | **Todavía no se carga.** Depende de la verificación VP-02. |

## 3. Qué me tenés que devolver

1. **PRO-01:** la dirección de cada sitio, una captura de la configuración (paso 4) de cada uno y una captura del paso 7: dónde estaba la opción para apagar el despliegue automático de producción, o que no apareció.
2. **PRO-02:** la confirmación de que las dos bases están creadas. **No me pases los datos de la base de producción.**
3. **PRO-03:** sitio y hora en que guardaste las variables de cada uno.
4. **PRO-04:** las capturas de los recursos del plan.
5. **PRO-05:** una captura de la tarea cron guardada en cada sitio.

Con la dirección de cada sitio y los tokens, yo verifico desde afuera que todo haya arrancado bien. No hace falta que me mandes nada más, salvo que algo no coincida con lo que dice 06.

## 4. Lo que puede salir distinto

- **El primer despliegue va a fallar** hasta que estén la base y las variables (06 PRO-01, paso 6). Es esperable: después de PRO-03 el sitio se vuelve a desplegar solo.
- **La tarea cron puede fallar** si Hostinger no le pasa al cron las mismas variables de entorno que al sitio. Su documentación no lo aclara. Lo voy a ver en la página de diagnóstico (VP-06). Si pasa, te aviso y lo resolvemos.
