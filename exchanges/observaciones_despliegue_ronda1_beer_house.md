# Juan Griego Beer House — Observaciones del despliegue, primera ronda

## Control de versiones

| Versión | Fecha      | Autor                             | Cambio |
|---------|------------|-----------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (asistente de despliegue)  | Lo observado al crear el sitio de testing con el dueño (06 PRO-01 a PRO-03). El sitio de testing no despliega por falta de comando de build. |

---

**Documentos revisados:** 05 Arquitectura (§2.2, §9, §10, §11), 06 Procedimientos en el hosting (1.3.2), [entrega del esqueleto](entrega_esqueleto_beer_house.md) (1.0.0) y respuestas de las rondas 2 y 5.

**Fuente:** capturas del panel y logs de despliegue que mandó el dueño el 2026-11-28. Ni el desarrollador ni el asistente entraron al panel.

## Resumen

| Destinatario | Observaciones | Bloquean |
|--------------|---------------|----------|
| Desarrollador | OD-01, OD-02 | OD-01 bloquea todo el despliegue |
| Arquitecto | OD-03 a OD-06 | Nada. Son correcciones a 05 y 06. |

**Decisión del dueño:** no se crea el sitio de producción hasta que haya un despliegue exitoso en testing.

**Estado del sitio de testing:**

- Creado en `https://celestial-mediumaquamarine-crab-91.hostingersite.com`, con la rama `testing` y el despliegue automático activo.
- Base de testing creada (`u582091346_jg_test`) y variables cargadas y revisadas contra 06 PRO-03. Se pidió borrar `DB_NAME_TEST`.
- Dos despliegues fallidos de `a5676f6`, los dos con `ERROR: Entry file not found`.

---

## 1. Para el desarrollador

### OD-01. Hostinger no corre el build: no hay campo para el comando de build (VP-04)

- **Qué se ve en el log** (los dos despliegues):

  ```
  Build command:      none
  Output directory:   none
  Entry file:         dist/server/index.js
  Application type:   Express
  Mode:               publish
  Environment:        variables loaded from .env
  ==> Installing dependencies
  Running "npm install"
  added 159 packages, and audited 160 packages in 5s
  npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
  npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
  ERROR: Entry file not found
  ```

- **Dónde se buscó el campo, sin encontrarlo:**
  - Detalle del despliegue: "Configuración de compilación y salida: Costumbre" (Custom). El ícono ⓘ muestra solo "Archivo de entrada: dist/server/index.js" y "Comando de instalación: npm install".
  - Menú lateral del sitio: Panel, Despliegues, Variables de entorno, Registros de runtime, Plan de hosting, Rendimiento, Estadísticas, Seguridad, Dominios, Archivos, Bases de datos y Avanzado. No hay ajustes de build.
  - Menú ⋮ del Panel: Cambiar repositorio, Desactivar las vistas previas de las solicitudes de extracción, Desconectar GitHub.
- **Análisis automático de Hostinger** ("Ver análisis"): propone correr el build localmente y subir `dist` al repositorio, quitándolo de `.gitignore`.
- **Qué hace falta:** que `dist/server/index.js` exista al terminar `npm install`. Opciones vistas:
  1. Un script `postinstall` (o `prepare`) en `package.json` que corra `npm run build`. Hay que confirmar que el aviso de `allowScripts` de npm 11.19 se aplica solo a las dependencias, y no frena los scripts del propio proyecto.
  2. Subir `dist` al repositorio, como propone Hostinger.
- **Otros datos:**
  - Hostinger usa `npm install`, no `npm ci` (05 §9.4, paso 1).
  - Con `NODE_ENV=production` se instalaron 159 paquetes. Parece que el `.npmrc` con `include=dev` funciona.
  - El script `postinstall` de esbuild quedó bloqueado por `allowScripts`. Si el build falla al usar Vite o esbuild, revisar esto primero.
- **Bloquea:** todo el despliegue. El dueño no avanza con producción hasta que testing despliegue bien.
- **Cuando esté resuelto:** al subirlo a `testing` se despliega solo. Avisar al dueño en este mismo circuito para que confirme el estado en **Despliegues** y, si falla, mande el log.

### OD-02. Hostinger precargó variables desde `.env.example`

- **Qué se vio:** recién creado el sitio, y sin que el dueño cargara nada, el Panel mostraba "Variables de entorno: PORT +10" (11 variables). El log dice "variables loaded from .env". El dueño encontró las variables de base mal y las corrigió.
- **Probable origen:** `.env.example`, con los valores de desarrollo: `AMBIENTE=desarrollo`, `DB_NAME=beer_dev`, `DB_USER=beer`, `PUBLIC_BASE_URL=http://localhost:5173`, `DB_NAME_TEST`, etc.
- **Riesgo:** en producción el sitio va a nacer con esos mismos valores. Si el dueño no corrige alguno, el sistema arrancaría con un `AMBIENTE` equivocado contra la base real.
- **Pedido:**
  1. Confirmar que, con `AMBIENTE=desarrollo` y la base de producción vacía, la app **no** escribe la marca de ambiente con un valor equivocado (DA-22), o que no arranca con `desarrollo` en el hosting.
  2. Evaluar si conviene que Hostinger no lea ese archivo, por ejemplo cambiándole el nombre, o dejarlo sin valores.
  3. Para producción, el asistente va a guiar al dueño a corregir **cada** variable precargada, no solo a agregar las que faltan.

## 2. Para el arquitecto

### OD-03. El panel está en español y los nombres no coinciden con 06

| 06 dice | El panel muestra |
|---------|------------------|
| Websites | Sitios web |
| Deployments | Despliegues |
| Build failed | Falló la compilación / La compilación del deploy falló |
| Runtime Logs | Registros de runtime |
| Environment variables | Variables de entorno |
| Databases | Bases de datos |
| Advanced | Avanzado |
| Open pull requests | Pestaña "Solicitudes de extracción" |
| Auto-deployment | Implementación automática |
| Redeploy | Redeploy (sin traducir) |

Además, el detalle de un despliegue se llama "Detalles de la implementación" y el log está en "Registros de compilación".

### OD-04. VP-04: no existe el comando de build en el panel

06 PRO-01, paso 4, y 05 §9.2 piden cargar el comando `build`, y H-07 dice que se configura. En este panel no hay campo para eso (OD-01). Hay que ajustar 06 y 05 según la solución que elija el desarrollador.

### OD-05. VP-11: el despliegue automático se apaga por sitio

- **Dónde:** Panel del sitio → botón **✓ Implementación automática ⌄** → **Desactivar el despliegue automático**. El tooltip dice: "La autoimplementación está activada. Los cambios de Git se implementan automáticamente".
- **Qué falta:** comprobar en producción los puntos (a), (b) y (c) de VP-11. Si se cumplen, el plan B de 05 §9.2 no haría falta.
- **Para 06 PRO-01, paso 7:** reemplazar la búsqueda por este camino.

### OD-06. VP-10 / DA-23: las vistas previas de *pull requests* se pueden apagar

- **Dónde:** menú ⋮ del Panel del sitio → **Desactivar las vistas previas de las solicitudes de extracción**.
- **Qué decidir:** si se apagan en los dos sitios, lo que permitiría habilitar los *pull requests* sin la prueba de VP-10, o si igual se hace la prueba. Mientras tanto, el dueño no toca esa opción y rige DA-23.

### Otros datos para registrar

- El primer despliegue de testing tomó `a5676f6`, no `83582ed` como dice la entrega del esqueleto, §1. No es un problema.
- El Panel muestra "Recursos 57%". Falta saber qué mide; se revisa en PRO-04 (VP-01).
- El análisis automático de Hostinger y el asistente del panel ("Pregunta o busca cualquier cosa") proponen cambios en el código. El dueño no los aplica: se los pasa al desarrollador.
