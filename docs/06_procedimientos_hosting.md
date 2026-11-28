# Juan Griego Beer House — Procedimientos en el hosting

## Control de versiones

| Versión | Fecha      | Autor                          | Cambio |
|---------|------------|--------------------------------|--------|
| 1.0.0   | 2026-11-27 | Claude (arquitecto de software) | Versión inicial. Procedimientos PRO-01 a PRO-12 para el dueño y el gerente, por QA-04 (sin acceso del responsable técnico al panel) y QA-02 (copia mensual). |
| 1.1.0   | 2026-11-27 | Claude (arquitecto de software) | Dos sitios separados, pruebas y producción, con dos bases diferentes (05 1.2.0). Cada procedimiento indica a qué sitio aplica. Variable `AMBIENTE` (DA-22). La puesta en marcha (PRO-11) ya no cambia de base. Aviso sobre los *pull requests* (DA-23). |
| 1.2.0   | 2026-11-28 | Claude (arquitecto de software) | QA-23: el primer gerente y los datos iniciales los crea el script de carga inicial (05 DA-18). PRO-10 pasa a ser el primer ingreso del gerente, sin variables en el panel, y PRO-11 se ajusta. El sitio de pruebas pasa a llamarse **testing** (QA-29): rama `testing`, `AMBIENTE=testing`, franja "TESTING". |
| 1.3.0   | 2026-11-28 | Claude (arquitecto de software) | QA-21 (opción c): producción sin despliegue automático (PRO-01, paso 7) y nuevo PRO-13, Publicar una versión en producción. QA-25: se elimina la restricción de horario, que pasa a ser una recomendación (§1.2, PRO-06, PRO-08, PRO-12). QA-22: diagnóstico aprobado (PRO-03). QA-31: la contraseña temporal del primer gerente la define el dueño, y la publicación y el primer ingreso son un solo paso (PRO-10, PRO-11). |
| 1.3.1   | 2026-11-28 | Claude (arquitecto de software) | QA-33: el plan B aceptado por el dueño queda escrito en PRO-01, paso 7, y en PRO-13. PRO-01: el técnico tiene que ser colaborador del repositorio y el esqueleto estar listo (respuesta del desarrollador a QA-20). |
| 1.3.2   | 2026-11-28 | Claude (arquitecto de software) | QA-34: el técnico usa la conexión a GitHub del equipo del dueño (no hace falta agregarlo como colaborador), y el dueño crea los sitios por su cuenta, con los datos que le deja el técnico por escrito (PRO-01, "Antes"). |

---

## 1. Para qué sirve este documento

El responsable técnico no tiene acceso al panel de Hostinger (QA-04). Este documento explica, paso a paso, las tareas que hace en el panel **el dueño** (o **el gerente**, en el caso de la copia mensual). Cada procedimiento dice:

- **a qué sitio** aplica;
- **cuándo** se hace;
- **qué hace falta** antes de empezar;
- **los pasos**;
- **qué devolverle al técnico** al terminar.

Los nombres de menús y botones son los de la documentación de Hostinger al 2026-11-27, que en algunos casos usa nombres distintos para el mismo lugar. Si en pantalla aparece otro nombre, conviene sacar una captura y consultarle al técnico antes de seguir. El técnico puede acompañar cada procedimiento por llamada o en persona, sin tocar el panel.

### 1.1 Los dos sitios

En el mismo plan de Hostinger hay **dos sitios separados**, cada uno con su propia base de datos:

| | Sitio de testing | Sitio de producción |
|-|------------------|---------------------|
| Para qué | Probar cada versión antes de que llegue al local | El que usa el local de verdad |
| Dirección | Un subdominio gratuito `….hostingersite.com` | El dominio temporal al comienzo, y el dominio propio cuando esté listo |
| Rama de GitHub | `testing` | `produccion` |
| Base de datos | Base de testing (datos inventados) | Base de producción (datos reales) |
| Variable `AMBIENTE` | `testing` | `produccion` |
| Cómo se reconoce | Muestra una franja "TESTING" en todas las pantallas | Sin franja |

**Nunca mezclar los datos de un sitio con los del otro.** Si por error se cargan en un sitio los datos de la base del otro, el sistema se detiene solo y no arranca (la marca `AMBIENTE` no coincide). Se corrige volviendo a cargar los datos correctos (PRO-03).

### 1.2 Reglas generales

- Nunca pasarle al técnico contraseñas de la cuenta de Hostinger ni de la base de **producción**.
- **Las versiones nuevas llegan a producción solo cuando el dueño las publica** (PRO-13). Testing se actualiza solo.
- Se puede publicar y cambiar variables en cualquier horario. Pero publicar, guardar variables o reiniciar **reinicia el sitio** por unos momentos. En producción conviene hacerlo con el local cerrado o en un momento sin pedidos en curso.
- No abrir *pull requests* en el repositorio de GitHub hasta que el técnico lo habilite. Hostinger arma con ellos vistas previas automáticas, y todavía no se sabe a qué base se conectan (DA-23).
- No imprimir el QR del sitio de testing.
- Ante cualquier duda, detenerse y consultar.

Referencias técnicas: [05 Arquitectura](05_arquitectura.md), §9 y §10.

## 2. Resumen

| ID | Procedimiento | Sitio | Quién | Cuándo |
|----|---------------|-------|-------|--------|
| PRO-01 | Crear un sitio desde GitHub | Los dos (una vez cada uno) | Dueño | Al comenzar la prueba técnica |
| PRO-02 | Crear una base de datos | Los dos (una para cada uno) | Dueño | Al comenzar la prueba técnica |
| PRO-03 | Cargar o cambiar variables de entorno | El que indique el técnico | Dueño | Cuando lo pida el técnico |
| PRO-04 | Consultar los recursos del plan | — (es del plan) | Dueño | Una vez, en la prueba técnica |
| PRO-05 | Programar las tareas automáticas (cron) | Los dos | Dueño | Una vez, en la prueba técnica |
| PRO-06 | Conectar el dominio propio y activar el certificado SSL | Producción | Dueño | Cuando el dominio esté listo |
| PRO-07 | Copia mensual de la base de datos | Producción | **Gerente** | Una vez por mes |
| PRO-08 | Copia manual antes de publicar una versión con cambios en la base | Producción | Dueño | Cuando el técnico lo avise |
| PRO-09 | Revisar un despliegue fallido y los logs | El que indique el técnico | Dueño | Cuando el técnico lo pida |
| PRO-10 | Publicar la puesta en marcha y primer ingreso del gerente | Producción | Dueño y gerente | En la puesta en marcha |
| PRO-11 | Puesta en marcha | Producción | Dueño | Una vez |
| PRO-12 | Reiniciar un sitio | El que indique el técnico | Dueño | Solo si el técnico lo pide |
| PRO-13 | **Publicar una versión en producción** | Producción | Dueño | Cada vez que el técnico avise que hay una versión lista |

---

## 3. Procedimientos

### PRO-01. Crear un sitio desde GitHub

- **Sitio:** los dos. Se hace primero para testing y después para producción.
- **Cuándo:** una vez, al comenzar la prueba técnica.
- **Antes:**
  - El técnico confirma por escrito que el esqueleto está listo y que las ramas `testing` y `produccion` existen en el repositorio. El técnico trabaja con la conexión a GitHub ya configurada en el equipo del dueño (QA-34).
  - El técnico deja por escrito lo que piden PRO-03 y PRO-05: los dos valores de `DIAGNOSTICO_TOKEN` y la ruta y el horario de cada tarea cron.
  - PRO-01 a PRO-05 los hace el dueño por su cuenta (QA-34). Si algo no coincide con lo que describe este documento, sacar una captura y consultar al técnico.
  - Hace falta poder entrar a la cuenta de GitHub dueña del repositorio, o que esa persona esté presente. Un plan de Hostinger se conecta a una sola cuenta de GitHub, que usan los dos sitios.
- **Pasos:**
  1. En hPanel, entrar a **Websites** → **Add Website** y elegir **Node.js web app**. En otra parte de la documentación de Hostinger, el mismo camino figura como **Create site** → **Web App**.
  2. En **Import your Git repository**, tocar **Connect with GitHub** (la segunda vez dirá **Continue with GitHub**). La primera vez se abre una ventana de GitHub que pide instalar la aplicación de Hostinger: elegir que tenga acceso **solo** al repositorio del sistema.
  3. Elegir el repositorio y tocar **Deploy**. Si no aparece, usar **Refresh repositories**.
  4. Revisar la configuración que propone Hostinger y dejarla así:

     | Campo | Sitio de testing | Sitio de producción |
     |-------|------------------|---------------------|
     | Branch | `testing` | `produccion` |
     | Node.js | 24 | 24 |
     | Gestor de paquetes | npm | npm |
     | Comando de build | `build` | `build` |
     | Archivo de entrada | `dist/server/index.js` | `dist/server/index.js` |

     **Revisar dos veces el campo Branch**: es lo que separa un sitio del otro.
  5. Cuando pida un dominio, elegir **Continue with temporary domain** (dirección gratuita `….hostingersite.com`). Para producción se hace lo mismo: el dominio propio se conecta después (PRO-06).
  6. Tocar **Deploy**. El primer despliegue va a fallar o mostrar un error hasta que se carguen la base y las variables (PRO-02 y PRO-03). Es esperable.
  7. **Solo en el sitio de producción: apagar el despliegue automático.** Hostinger dice que se puede apagar, pero su documentación no indica dónde. El panel del sitio muestra una marca **Auto-deployment** cuando está activo. Buscar la opción en el panel del sitio, cerca de esa marca o en **Deployments** → **Deployment settings**. Si aparece, apagarla. Si no aparece, **no desconectar el repositorio**: sacar capturas y avisar al técnico (05 VP-11). En ese caso rige el **plan B** que aceptó el dueño (QA-33): producción se publica sola cada vez que el técnico sube una versión a `produccion`, y el técnico solo la sube cuando el dueño le dice "publicá". En el sitio de testing, el despliegue automático queda encendido.
- **Devolver al técnico:** la dirección asignada a cada sitio (`https://….hostingersite.com`), una captura de la configuración del paso 4 de cada uno y una captura del paso 7 (dónde estaba la opción, o que no apareció).

### PRO-02. Crear una base de datos

- **Sitio:** los dos. Una base para cada sitio, nunca compartida.
- **Cuándo:** al comenzar la prueba técnica.
- **Pasos** (repetir para cada sitio):
  1. En hPanel, entrar a **Websites** → **Manage site** del sitio → **Databases**.
  2. Crear una base nueva (según la pantalla, **MySQL Databases** → **Create database**, o **Add database** → **Create a new database** → **Continue**).
  3. Completar el nombre (`testing` para el sitio de testing, `juangriego` para el de producción), un usuario **distinto para cada base** y una contraseña segura **distinta para cada base**, y tocar **Create**. Hostinger agrega un prefijo al nombre y al usuario (por ejemplo, `u123456789_juangriego`).
  4. Anotar el **nombre completo de la base**, el **usuario completo** y la **contraseña** en un lugar seguro, indicando a qué sitio corresponde cada uno. Se usan en PRO-03.
- **Devolver al técnico:** la confirmación de que las dos bases están creadas. **No** pasarle los datos de la base de producción. Los de la base de testing se le pueden pasar si los pide para investigar un problema.

### PRO-03. Cargar o cambiar variables de entorno

- **Sitio:** el que indique el técnico. Al comenzar, los dos.
- **Cuándo:** después de PRO-02, y cada vez que el técnico pida agregar o cambiar una variable.
- **Importante:** guardar las variables **vuelve a desplegar ese sitio** (ver §1.2). En producción, además, publica la última versión de la rama `produccion`. Por eso el técnico solo deja una versión en esa rama cuando pide publicarla (PRO-13).
- **Pasos:**
  1. En hPanel, abrir el panel del sitio y buscar la sección de **variables de entorno** (*environment variables*).
  2. Agregar las variables de a una, con el nombre exacto en mayúsculas:

     | Variable | Sitio de testing | Sitio de producción |
     |----------|------------------|---------------------|
     | `NODE_ENV` | `production` | `production` |
     | `AMBIENTE` | `testing` | `produccion` |
     | `DB_HOST` | `127.0.0.1` (no `localhost`) | `127.0.0.1` (no `localhost`) |
     | `DB_PORT` | `3306` | `3306` |
     | `DB_NAME` | Nombre completo de la base de **testing** | Nombre completo de la base de **producción** |
     | `DB_USER` | Usuario de la base de **testing** | Usuario de la base de **producción** |
     | `DB_PASSWORD` | Contraseña de la base de **testing** | Contraseña de la base de **producción** |
     | `PUBLIC_BASE_URL` | La dirección del sitio de testing | La dirección temporal y, desde PRO-06, `https://<dominio>` |
     | `DIAGNOSTICO_TOKEN` | El texto que pase el técnico para testing | **Otro** texto, que pase el técnico para producción (página de diagnóstico aprobada en QA-22). Para desactivarla, borrar la variable. |

     Que `NODE_ENV` valga `production` también en el sitio de testing es correcto: indica que el sistema corre en el hosting y no en la computadora del técnico.
  3. Guardar.
- **Devolver al técnico:** confirmación, sitio y hora en que se guardaron, para que verifique el despliegue.

### PRO-04. Consultar los recursos del plan

- **Sitio:** ninguno en particular. Los recursos son del plan y los comparten los dos sitios.
- **Cuándo:** una vez, en la prueba técnica (VP-01).
- **Pasos:** en hPanel, abrir la sección de uso o recursos del plan de hosting y sacar capturas de los límites que figuren: memoria (RAM), CPU, procesos, *entry processes*, espacio en disco, tamaño máximo de base de datos, cantidad de sitios y de tareas cron.
- **Devolver al técnico:** las capturas.

### PRO-05. Programar las tareas automáticas (cron)

- **Sitio:** los dos, con las tareas que indica la tabla.
- **Cuándo:** una vez, en la prueba técnica.
- **Antes:** el técnico pasa por escrito la ruta de cada script y el horario.
- **Pasos:**
  1. En el panel del sitio, entrar a **Advanced** → **Cron Jobs**. El comando de Node.js aparece cargado.
  2. Para cada tarea, completar la ruta del script y el horario que pasó el técnico, y tocar **Save**. **Los horarios de Hostinger son en hora UTC**, 3 horas más que la hora de Argentina: el técnico ya los pasa convertidos.

     | Tarea | Sitio | Horario (UTC) | Equivale en Argentina |
     |-------|-------|---------------|-----------------------|
     | Limpieza | Los dos | Todos los días, 12:00 | 09:00 |
     | Precalentamiento (solo si el técnico lo indica) | Producción | Jueves, viernes y sábados, 22:00 | 19:00 |

- **Devolver al técnico:** captura de la lista de tareas de cada sitio. Si una tarea falla, su resultado se ve en **Cron Jobs** → **List of Cron Jobs** → **View Output**: mandar una captura.

### PRO-06. Conectar el dominio propio y activar el certificado SSL

- **Sitio:** **solo producción**. El sitio de testing sigue en su dirección gratuita.
- **Cuándo:** cuando el dominio esté listo (QA-01). Conviene hacerlo antes de la puesta en marcha.
- **Pasos:**
  1. En hPanel, en la lista **Websites**, abrir el menú ⋮ del **sitio de producción** → **Connect domain** (o, desde el panel del sitio, **Connect domain**).
  2. Seguir los pasos para conectar el dominio. Para el certificado, el dominio tiene que apuntar a Hostinger y el cambio tiene que haberse propagado, lo que puede tardar.
  3. Según Hostinger, el certificado se instala solo al conectar el dominio a la app. Para confirmarlo, entrar a **Security** → **SSL** del sitio: el estado debe ser **Active**. Si no lo es, tocar **Install SSL**. Activar **Force HTTPS**.
  4. Cambiar la variable `PUBLIC_BASE_URL` de producción a `https://<dominio>` (PRO-03), preferentemente con el local cerrado.
- **Devolver al técnico:** el nombre del dominio y una captura del estado del SSL.
- **Recién después de este procedimiento** el gerente puede descargar e imprimir el QR de la carta desde el sitio de producción: antes, el QR apunta a la dirección temporal.

### PRO-07. Copia mensual de la base de datos (gerente)

- **Sitio:** **solo producción**. La base de testing no hace falta copiarla.
- **Cuándo:** una vez por mes, por ejemplo el primer lunes de cada mes (RNF-12).
- **Pasos:**
  1. En hPanel, entrar a **Websites** → **Manage site** del **sitio de producción** y buscar **Backups** en el menú lateral.
  2. En **Restore and download**, elegir **Database backups**.
  3. Elegir la fecha más reciente y la base de producción (`…_juangriego`), y tocar **Download database**. Cuando esté lista, tocar **Download**. El archivo tiene extensión `.sql.gz`.
  4. Renombrar el archivo con la fecha (por ejemplo, `juangriego_2027-01-04.sql.gz`) y guardarlo **en dos lugares fuera del hosting**: la computadora del gerente y un *pendrive* o una nube personal.
  5. No borrar las copias de meses anteriores.
- **Devolver al técnico:** nada. Si el paso 3 falla, avisar al técnico con una captura.

### PRO-08. Copia manual antes de publicar una versión con cambios en la base

- **Sitio:** **producción**.
- **Cuándo:** cuando el técnico avisa que la versión lista para publicar trae cambios en la base de datos. Se hace antes de PRO-13. La versión ya se probó en el sitio de testing.
- **Pasos:**
  1. En hPanel, entrar a **Websites** → **Manage site** del sitio de producción → **Backups**.
  2. En **Create Backup**, tocar **Select** y después **Continue**.
  3. Esperar a que termine: según Hostinger, puede tardar de unos minutos a unas horas. Solo se puede hacer una copia manual cada 24 horas.
- **Devolver al técnico:** la confirmación de que la copia terminó. Recién entonces se publica la versión (PRO-13).

### PRO-09. Revisar un despliegue fallido y los logs

- **Sitio:** el que indique el técnico.
- **Cuándo:** cuando el técnico lo pide, porque una versión no quedó activa o el sitio muestra errores.
- **Pasos:**
  1. En el panel del sitio, entrar a **Deployments**. Sacar una captura del último despliegue. Si dice **Build failed**, abrirlo y sacar captura del detalle.
  2. Para los logs del sitio en funcionamiento, entrar a **Runtime Logs** en el menú lateral. Elegir el rango de tiempo que indique el técnico y tocar **Download logs**.
  3. Si el técnico lo pide, tocar **Redeploy** para reintentar el despliegue. En producción, Redeploy publica la última versión de la rama `produccion` (PRO-13).
- **Devolver al técnico:** las capturas y el archivo descargado (`…-runtime-logs.txt`), indicando de qué sitio son.

### PRO-10. Publicar la puesta en marcha y primer ingreso del gerente

- **Sitio:** **producción**. En testing, el gerente de testing lo crea y lo usa el técnico, sin intervención del dueño.
- **Qué hace el sistema solo:** el primer gerente, los roles, los medios de pago, los sectores, las 12 mesas y la configuración los crea un script de carga inicial que prepara el técnico (RF-ACC-10, 04 §5). Corre una sola vez, al arrancar producción con la base vacía. **No hay que cargar variables para esto.**
- **Antes:**
  - El dueño le pasó al técnico, por mensaje directo, la contraseña temporal del primer gerente, que define él (QA-31). Es corta, como excepción aceptada por el dueño (RN-20).
  - El técnico avisa que la versión de la puesta en marcha está lista para publicar. Es la primera versión que incluye el primer gerente.
- **Pasos**, **todos seguidos, sin pausa entre ellos** (RN-20):
  1. Publicar la versión (PRO-13).
  2. Apenas termine, entrar al sitio de producción con el usuario del gerente y la contraseña temporal.
  3. El sistema pide elegir una contraseña nueva, de **al menos 8 caracteres** (RF-ACC-09). Desde ese momento, el técnico ya no la conoce.
  4. Recién después, difundir la dirección o el QR.
- **Si el paso 2 no funciona** (por ejemplo, el sistema dice que el usuario no existe), no difundir nada y avisar al técnico.
- **Devolver al técnico:** la confirmación de que el ingreso y el cambio de contraseña funcionaron. Borrar el mensaje con la contraseña temporal.

### PRO-11. Puesta en marcha

- **Sitio:** **producción**.
- **Cuándo:** una vez, cuando terminen las pruebas y antes de la primera jornada real, con el local cerrado.
- **Antes:** el técnico confirma que la versión de la puesta en marcha está lista para publicar y que producción nunca recibió datos de prueba.
- **Pasos:**
  1. Si el dominio ya está conectado (PRO-06), confirmar que `PUBLIC_BASE_URL` de producción es `https://<dominio>`.
  2. Publicar y hacer el primer ingreso del gerente (PRO-10).
  3. El gerente revisa los datos iniciales (mesas 1 a 6 en Interior y 7 a 12 en Exterior, medios de pago, configuración) y carga desde el sistema la **carta** y los **demás usuarios**.
  4. El sitio de testing **se conserva**: sirve para probar las versiones siguientes.
- **Devolver al técnico:** confirmación de cada paso.

### PRO-12. Reiniciar un sitio

- **Sitio:** el que indique el técnico.
- **Cuándo:** solo si el técnico lo pide. En producción, preferentemente con el local cerrado, salvo una urgencia.
- **Pasos:** en el panel del sitio, tocar **Restart**.
- **Devolver al técnico:** el sitio y la hora en que se reinició.

### PRO-13. Publicar una versión en producción

- **Sitio:** **producción**. Testing se actualiza solo y no necesita este procedimiento.
- **Cuándo:** cuando el técnico avisa que hay una versión lista. El técnico ya la probó en testing y la dejó en la rama `produccion`, pero **no se publica hasta que el dueño la publique** (QA-21). El dueño elige el momento (QA-25).
- **Antes:**
  - El técnico cuenta qué cambia y si trae cambios en la base de datos. Si trae, primero hacer la copia manual (PRO-08).
  - **Recordatorio:** publicar reinicia el sitio por unos momentos. Si el local está abierto, quien esté cargando un pedido o cobrando puede tener que repetirlo. Conviene publicar **con el local cerrado** o en un momento sin pedidos en curso. Es una recomendación: la decisión es del dueño.
- **Pasos:**
  1. En el panel del **sitio de producción**, tocar **Redeploy** (en el panel del sitio o en **Deployments**). Publica la última versión de la rama `produccion`.
  2. Esperar a que termine. En **Deployments**, el último despliegue debe figurar como terminado y no como **Build failed**.
  3. Avisar al técnico.
- **Si dice Build failed:** producción sigue funcionando con la versión anterior. Mandarle al técnico las capturas de PRO-09.
- **Devolver al técnico:** la hora de publicación. El técnico verifica la versión en producción y confirma.
- **Con el plan B** (si en PRO-01, paso 7, no se pudo apagar el despliegue automático): en lugar de los pasos 1 y 2, el dueño le dice al técnico "publicá". El técnico sube la versión a `produccion`, se publica sola, y el técnico avisa cuando terminó. El recordatorio del horario vale igual.

## 4. Fuentes

Documentación de Hostinger consultada el 2026-11-27:

- [Crear una app Node.js](https://docs.hostinger.com/node.js/creating-an-app.md) y [desplegar Node.js](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)
- [Despliegues desde Git](https://docs.hostinger.com/node.js/git-deployments.md) y [Deployments](https://docs.hostinger.com/node.js/deployments.md)
- [Vistas previas de *pull requests*](https://www.hostinger.com/support/how-to-use-pull-request-previews-for-node-js-websites-in-hostinger/)
- [Variables de entorno](https://docs.hostinger.com/node.js/environment-variables.md)
- [Bases de datos](https://docs.hostinger.com/websites/databases.md) y [MySQL con Node.js](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/)
- [Cron para Node.js](https://www.hostinger.com/support/how-to-run-cron-jobs-for-node-js-websites-at-hostinger/) y [salida de un cron](https://www.hostinger.com/support/5647075-how-to-check-the-output-of-a-cron-job-at-hostinger/)
- [Conectar un dominio a Node.js](https://www.hostinger.com/support/how-to-connect-a-custom-domain-to-a-node-js-application/) y [SSL](https://docs.hostinger.com/websites/ssl.md)
- [Descargar copias](https://www.hostinger.com/support/5981435-how-to-download-backups-at-hostinger) y [crear copias](https://www.hostinger.com/support/?p=1321)
- [Runtime logs](https://docs.hostinger.com/node.js/runtime-logs.md)
