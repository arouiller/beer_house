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
| 1.4.0   | 2026-11-28 | Claude (arquitecto de software) | Aplica las observaciones del primer despliegue de testing (OD-01 a OD-06): nueva §1.3 con los nombres del panel en español, que se usan en todo el documento. PRO-01: sin comando de build, con comando de instalación `npm install`; producción se crea después de un despliegue exitoso en testing; revisión de variables precargadas (paso 7); desactivar las vistas previas de *pull requests* en los dos sitios (paso 8); camino exacto para apagar el despliegue automático de producción (paso 9). PRO-03: revisar todas las variables y qué hacer si el sitio no arranca. |
| 1.4.1   | 2026-11-28 | Claude (arquitecto de software) | PRO-01: testing ya está creado; producción se crea recién cuando haya en testing una versión funcional (decisión del dueño). |
| 1.5.0   | 2026-11-28 | Claude (arquitecto de software) | Aplica las rondas 2 y 3 del despliegue (OD-07, OD-09 a OD-12) y la revisión del desarrollador. PRO-05 reescrito: tipo Node.js, solo `cl.js` en la parte editable, horario `0 12 * * *`, "Todos los días lab…" es la opción correcta, no usar "Opciones Comunes", límite de 255 caracteres; testing hecho. PRO-04: caminos **Plan de hosting → Detalles del plan** y **Uso de recursos**; hecho en testing y se repite para vigilar los inodos. §1.3 suma Reiniciar, Guardar, Completado, Lista de Cron jobs, Ver resultado, Borrar y Plan de hosting. PRO-12: Reiniciar en el menú ⋮. PRO-13: estado Completado. |
| 1.6.0   | 2026-11-28 | Claude (arquitecto de software) | Nuevo PRO-14, Vaciar la base de testing para empezar de cero (DV-03, aceptada por el dueño). |
| 1.6.1   | 2026-11-29 | Claude (arquitecto de software) | §1.2: el local no opera con el sitio de testing, y la versión 2.0.0 borra al publicarse las jornadas, cuentas y pagos de testing (05 DA-25, decisión del dueño del 2026-11-29). La 2.0.0 no pide ningún procedimiento nuevo en el panel. |
| 1.7.0   | 2026-11-29 | Claude (arquitecto de software) | Ingreso con PIN (05 §8, decisiones del dueño del 2026-11-29). PRO-07: la copia mensual tiene todos los PIN, que se descifran en segundos, así que se guarda como una clave. PRO-10 y PRO-11: el PIN temporal del primer gerente ya no es una excepción (RN-20 sin efecto) y el nuevo es un PIN. PRO-14: para empezar de cero sin perder los usuarios, el gerente puede vaciar los datos de prueba desde la app (05 DA-26). |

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
- Las **vistas previas de *pull requests*** quedan **desactivadas** en los dos sitios (PRO-01, paso 8; 05 DA-23). No volver a activarlas.
- No imprimir el QR del sitio de testing.
- **No operar el local con el sitio de testing.** Es para probar: sus datos se pueden borrar, y al publicar la versión 2.0.0 se borran las jornadas, cuentas y pagos que tenga (05 DA-25). El local opera solo en producción.
- Ante cualquier duda, detenerse y consultar.

### 1.3 Nombres en el panel en español

El panel del dueño está **en español** (OD-03). Estos nombres ya se vieron en el panel, y este documento los usa:

| Documentación de Hostinger (inglés) | Panel en español |
|-------------------------------------|------------------|
| Websites | Sitios web |
| Deployments | Despliegues |
| Deployment details | Detalles de la implementación |
| Build logs | Registros de compilación |
| Build failed | Falló la compilación |
| Runtime Logs | Registros de runtime |
| Environment variables | Variables de entorno |
| Databases | Bases de datos |
| Advanced | Avanzado |
| Auto-deployment | Implementación automática |
| Open pull requests | Solicitudes de extracción |
| Redeploy | Redeploy (sin traducir) |
| Restart | **Reiniciar**, en el menú ⋮ del Panel del sitio |
| Save | Guardar |
| (despliegue exitoso) | Completado |
| Advanced → Cron Jobs | Avanzado → Cron Jobs (sin traducir) |
| List of Cron Jobs | Lista de Cron jobs |
| View Output | Ver resultado |
| (borrar una tarea) | Borrar |
| (límites del plan) | Plan de hosting → Detalles del plan, y Plan de hosting → Uso de recursos |

Los demás nombres de este documento salen de la documentación en inglés y **todavía no se vieron en el panel**: en pantalla pueden aparecer traducidos. Si no se encuentra uno, sacar una captura y consultar al técnico.

Referencias técnicas: [05 Arquitectura](05_arquitectura.md), §9 y §10.

## 2. Resumen

| ID | Procedimiento | Sitio | Quién | Cuándo |
|----|---------------|-------|-------|--------|
| PRO-01 | Crear un sitio desde GitHub | Los dos (una vez cada uno) | Dueño | Testing: hecho. Producción: cuando haya en testing una versión funcional |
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
| PRO-14 | Vaciar la base de testing para empezar de cero | **Solo testing** | Dueño | Cuando quiera repetir la prueba desde cero |

---

## 3. Procedimientos

### PRO-01. Crear un sitio desde GitHub

- **Sitio:** los dos. Primero testing (ya creado). **Producción se crea recién cuando haya en testing una versión funcional** (decisión del dueño): el dueño tiene que ver el sistema funcionando en testing "con lo básico", que acuerdan el dueño y el desarrollador. El técnico avisa cuándo, y en ese momento se hacen también las verificaciones de producción (05 §11).
- **Cuándo:** una vez, al comenzar la prueba técnica.
- **Antes:**
  - El técnico confirma por escrito que el esqueleto está listo y que las ramas `testing` y `produccion` existen en el repositorio. El técnico trabaja con la conexión a GitHub ya configurada en el equipo del dueño (QA-34).
  - El técnico deja por escrito lo que piden PRO-03 y PRO-05: los dos valores de `DIAGNOSTICO_TOKEN` y la ruta y el horario de cada tarea cron.
  - PRO-01 a PRO-05 los hace el dueño por su cuenta (QA-34). Si algo no coincide con lo que describe este documento, sacar una captura y consultar al técnico.
  - Hace falta poder entrar a la cuenta de GitHub dueña del repositorio, o que esa persona esté presente. Un plan de Hostinger se conecta a una sola cuenta de GitHub, que usan los dos sitios.
- **Pasos:**
  1. En hPanel, entrar a **Sitios web** → **Add Website** y elegir **Node.js web app**. En otra parte de la documentación de Hostinger, el mismo camino figura como **Create site** → **Web App**.
  2. En **Import your Git repository**, tocar **Connect with GitHub** (la segunda vez dirá **Continue with GitHub**). La primera vez se abre una ventana de GitHub que pide instalar la aplicación de Hostinger: elegir que tenga acceso **solo** al repositorio del sistema.
  3. Elegir el repositorio y tocar **Deploy**. Si no aparece, usar **Refresh repositories**.
  4. Revisar la configuración que propone Hostinger y dejarla así:

     | Campo | Sitio de testing | Sitio de producción |
     |-------|------------------|---------------------|
     | Branch | `testing` | `produccion` |
     | Node.js | 24 | 24 |
     | Comando de instalación | `npm install` | `npm install` |
     | Archivo de entrada | `dist/server/index.js` | `dist/server/index.js` |

     **Revisar dos veces el campo Branch**: es lo que separa un sitio del otro. **No hay campo para el comando de build**, y no hace falta buscarlo: el sistema se compila solo durante `npm install` (05 §9.2, OD-01).
  5. Cuando pida un dominio, elegir **Continue with temporary domain** (dirección gratuita `….hostingersite.com`). Para producción se hace lo mismo: el dominio propio se conecta después (PRO-06).
  6. Tocar **Deploy**. El primer despliegue va a fallar o mostrar un error hasta que se carguen la base y las variables (PRO-02 y PRO-03). Es esperable.
  7. Ir a **Variables de entorno**. Si Hostinger **precargó variables** que nadie cargó (pasó en testing, OD-02), no dejarlas así: en PRO-03 se revisan **todas**, una por una.
  8. **En los dos sitios: desactivar las vistas previas de *pull requests*.** Menú ⋮ del Panel del sitio → **Desactivar las vistas previas de las solicitudes de extracción** (OD-06, 05 DA-23).
  9. **Solo en el sitio de producción: apagar el despliegue automático.** Panel del sitio → botón **✓ Implementación automática ⌄** → **Desactivar el despliegue automático** (OD-05). Si no aparece, **no desconectar el repositorio**: sacar capturas y avisar al técnico (05 VP-11). En ese caso rige el **plan B** que aceptó el dueño (QA-33): producción se publica sola cada vez que el técnico sube una versión a `produccion`, y el técnico solo la sube cuando el dueño le dice "publicá". En el sitio de testing, el despliegue automático queda encendido.
- **Devolver al técnico:** la dirección asignada a cada sitio (`https://….hostingersite.com`), una captura de la configuración del paso 4 de cada uno, la lista de variables precargadas si las hubo (paso 7) y capturas de los pasos 8 y 9.

### PRO-02. Crear una base de datos

- **Sitio:** los dos. Una base para cada sitio, nunca compartida.
- **Cuándo:** al comenzar la prueba técnica.
- **Pasos** (repetir para cada sitio):
  1. En hPanel, entrar a **Sitios web** → **Manage site** del sitio → **Bases de datos**.
  2. Crear una base nueva (según la pantalla, **MySQL Databases** → **Create database**, o **Add database** → **Create a new database** → **Continue**).
  3. Completar el nombre (`testing` para el sitio de testing, `juangriego` para el de producción), un usuario **distinto para cada base** y una contraseña segura **distinta para cada base**, y tocar **Create**. Hostinger agrega un prefijo al nombre y al usuario (por ejemplo, `u123456789_juangriego`).
  4. Anotar el **nombre completo de la base**, el **usuario completo** y la **contraseña** en un lugar seguro, indicando a qué sitio corresponde cada uno. Se usan en PRO-03.
- **Devolver al técnico:** la confirmación de que las dos bases están creadas. **No** pasarle los datos de la base de producción. Los de la base de testing se le pueden pasar si los pide para investigar un problema.

### PRO-03. Cargar o cambiar variables de entorno

- **Sitio:** el que indique el técnico. Al comenzar, los dos.
- **Cuándo:** después de PRO-02, y cada vez que el técnico pida agregar o cambiar una variable.
- **Importante:** guardar las variables **vuelve a desplegar ese sitio** (ver §1.2). En producción, además, publica la última versión de la rama `produccion`. Por eso el técnico solo deja una versión en esa rama cuando pide publicarla (PRO-13).
- **Pasos:**
  1. En hPanel, abrir el panel del sitio y entrar a **Variables de entorno**.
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
  3. Revisar **todas** las variables que haya, no solo las de la tabla. Si alguna tiene otro valor, corregirla. Si hay una que no está en la tabla (por ejemplo `PORT` o `DB_NAME_TEST`), consultarle al técnico antes de borrarla.
  4. Guardar.
- **Si después de guardar el sitio no arranca:** en **Registros de runtime** el sistema deja el nombre de la variable que tiene un valor que no corresponde al hosting (por ejemplo, `AMBIENTE=desarrollo` o una `PUBLIC_BASE_URL` sin `https://`). Corregirla y guardar de nuevo.
- **Devolver al técnico:** confirmación, sitio y hora en que se guardaron, para que verifique el despliegue.

### PRO-04. Consultar los recursos del plan

- **Sitio:** ninguno en particular. Los recursos son del plan, y los comparten los dos sitios y los demás sitios del dueño.
- **Cuándo:** una vez en la prueba técnica (VP-01: **hecho** el 2026-11-28, OD-10), y otra vez cuando el técnico lo pida para vigilar los inodos (05 §10.5).
- **Pasos:**
  1. En hPanel, entrar a **Plan de hosting** → **Detalles del plan** y sacar captura de la sección "Detalles del hosting".
  2. Entrar a **Plan de hosting** → **Uso de recursos** y sacar captura de todos los gráficos: RAM, CPU, procesos, *PHP workers*, disco, **inodos**, E/S e IOPS.
- **Faltan dos datos**, que no figuran en esas pantallas: cuántas tareas cron permite el plan y el tamaño máximo de una base de datos. Si aparecen en **Bases de datos** o en **Avanzado** → **Cron Jobs**, mandar la captura.
- **Devolver al técnico:** las capturas.

### PRO-05. Programar las tareas automáticas (cron)

- **Sitio:** los dos, con las tareas que indica la tabla. **Testing: hecho** el 2026-11-28 (OD-11). Producción: al crearlo.
- **Cuándo:** una vez por sitio.
- **Antes:** el técnico pasa por escrito el nombre del script de cada tarea y el horario.
- **Pasos:**
  1. En el panel del sitio, entrar a **Avanzado** → **Cron Jobs** (sin traducir). Se abre el formulario "Creá un nuevo Cron Job".
  2. Elegir el tipo **Node.js**, no "Personalizado". El panel muestra una parte fija del comando, que no se edita, y deja una parte editable al final.
  3. En la parte editable de **Comando a ejecutar**, escribir **solo el nombre del script**, sin carpetas:

     | Tarea | Sitio | Script | Minuto | Hora | Día, Mes, Día de la semana | Equivale en Argentina |
     |-------|-------|--------|--------|------|----------------------------|-----------------------|
     | Limpieza | Los dos | `cl.js` | `0` (`:00`) | `12` | La opción general de cada uno | Todos los días a las 09:00 |
     | Precalentamiento (solo si el técnico lo indica) | Producción | El que indique el técnico | El técnico lo pasa | El técnico lo pasa | El técnico lo pasa | Jueves a sábados, 19:00 |

     - **Los horarios de Hostinger son en hora UTC**, 3 horas más que la hora de Argentina. El técnico ya los pasa convertidos.
     - **No usar "Opciones Comunes"**: no tiene la opción de las 12:00.
     - En **Día de la semana**, la opción general se llama **"Todos los días lab…"**. Es una mala traducción: guarda "todos los días" (`*`), no solo los días laborables. Es la opción correcta.
  4. Tocar **Guardar**. Debe aparecer el aviso "Cron job creado correctamente".
  5. En **Lista de Cron jobs**, confirmar que la columna **Tiempo** dice `0 12 * * *` y que el comando termina en `/cl.js`.
- **Si al guardar aparece "The command field must not be greater than 255 characters":** el comando completo tiene un límite de 255 caracteres, y el panel incluye el dominio del sitio dos veces (05 H-25). No probar otros nombres ni el tipo "Personalizado": mandar la captura al técnico.
- **No borrar ni editar** una tarea guardada, salvo que el técnico lo pida (botón **Borrar** de la fila).
- **Devolver al técnico:** captura de la **Lista de Cron jobs** de cada sitio. Si el técnico lo pide, el resultado de una ejecución se ve con el botón **Ver resultado** de la fila: mandar esa captura.

### PRO-06. Conectar el dominio propio y activar el certificado SSL

- **Sitio:** **solo producción**. El sitio de testing sigue en su dirección gratuita.
- **Cuándo:** cuando el dominio esté listo (QA-01). Conviene hacerlo antes de la puesta en marcha.
- **Pasos:**
  1. En hPanel, en la lista **Sitios web**, abrir el menú ⋮ del **sitio de producción** → **Connect domain** (o, desde el panel del sitio, **Connect domain**).
  2. Seguir los pasos para conectar el dominio. Para el certificado, el dominio tiene que apuntar a Hostinger y el cambio tiene que haberse propagado, lo que puede tardar.
  3. Según Hostinger, el certificado se instala solo al conectar el dominio a la app. Para confirmarlo, entrar a **Security** → **SSL** del sitio: el estado debe ser **Active**. Si no lo es, tocar **Install SSL**. Activar **Force HTTPS**.
  4. Cambiar la variable `PUBLIC_BASE_URL` de producción a `https://<dominio>` (PRO-03), preferentemente con el local cerrado.
- **Devolver al técnico:** el nombre del dominio y una captura del estado del SSL.
- **Recién después de este procedimiento** el gerente puede descargar e imprimir el QR de la carta desde el sitio de producción: antes, el QR apunta a la dirección temporal.

### PRO-07. Copia mensual de la base de datos (gerente)

- **Sitio:** **solo producción**. La base de testing no hace falta copiarla.
- **Cuándo:** una vez por mes, por ejemplo el primer lunes de cada mes (RNF-12).
- **Pasos:**
  1. En hPanel, entrar a **Sitios web** → **Manage site** del **sitio de producción** y buscar **Backups** en el menú lateral.
  2. En **Restore and download**, elegir **Database backups**.
  3. Elegir la fecha más reciente y la base de producción (`…_juangriego`), y tocar **Download database**. Cuando esté lista, tocar **Download**. El archivo tiene extensión `.sql.gz`.
  4. Renombrar el archivo con la fecha (por ejemplo, `juangriego_2027-01-04.sql.gz`) y guardarlo **en dos lugares fuera del hosting**: la computadora del gerente y un *pendrive* o una nube personal.
  5. No borrar las copias de meses anteriores.
  6. **Guardar el archivo como si fuera una clave.** La copia tiene los PIN de todos los usuarios cifrados, y un PIN corto se descifra en segundos a partir del archivo (05 §8). No mandarlo por correo ni por chat, no dejarlo en una carpeta compartida y usar una nube personal con su propia clave.
- **Devolver al técnico:** nada. Si el paso 3 falla, avisar al técnico con una captura.

### PRO-08. Copia manual antes de publicar una versión con cambios en la base

- **Sitio:** **producción**.
- **Cuándo:** cuando el técnico avisa que la versión lista para publicar trae cambios en la base de datos. Se hace antes de PRO-13. La versión ya se probó en el sitio de testing.
- **Pasos:**
  1. En hPanel, entrar a **Sitios web** → **Manage site** del sitio de producción → **Backups**.
  2. En **Create Backup**, tocar **Select** y después **Continue**.
  3. Esperar a que termine: según Hostinger, puede tardar de unos minutos a unas horas. Solo se puede hacer una copia manual cada 24 horas.
- **Devolver al técnico:** la confirmación de que la copia terminó. Recién entonces se publica la versión (PRO-13).

### PRO-09. Revisar un despliegue fallido y los logs

- **Sitio:** el que indique el técnico.
- **Cuándo:** cuando el técnico lo pide, porque una versión no quedó activa o el sitio muestra errores.
- **Pasos:**
  1. En el panel del sitio, entrar a **Despliegues**. Sacar una captura del último despliegue. Si dice **Falló la compilación**, abrir sus **Detalles de la implementación** y mandar los **Registros de compilación**.
  2. Para los logs del sitio en funcionamiento, entrar a **Registros de runtime** en el menú lateral. Elegir el rango de tiempo que indique el técnico y tocar **Download logs**.
  3. Si el técnico lo pide, tocar **Redeploy** para reintentar el despliegue. En producción, Redeploy publica la última versión de la rama `produccion` (PRO-13).
- **Devolver al técnico:** las capturas y el archivo descargado (`…-runtime-logs.txt`), indicando de qué sitio son.

### PRO-10. Publicar la puesta en marcha y primer ingreso del gerente

- **Sitio:** **producción**. En testing, el gerente de testing lo crea y lo usa el técnico, sin intervención del dueño.
- **Qué hace el sistema solo:** el primer gerente, los roles, los medios de pago, los sectores, las 12 mesas y la configuración los crea un script de carga inicial que prepara el técnico (RF-ACC-10, 04 §5). Corre una sola vez, al arrancar producción con la base vacía. **No hay que cargar variables para esto.**
- **Antes:**
  - El dueño le pasó al técnico, por mensaje directo, el PIN temporal del primer gerente, que define él (QA-31). Es de al menos 4 números, como todos (RN-20 sin efecto).
  - El técnico avisa que la versión de la puesta en marcha está lista para publicar. Es la primera versión que incluye el primer gerente.
- **Pasos**, **todos seguidos, sin pausa entre ellos** (RN-20):
  1. Publicar la versión (PRO-13).
  2. Apenas termine, entrar al sitio de producción con el usuario del gerente y el PIN temporal.
  3. El sistema pide elegir un PIN nuevo, de **al menos 4 números** (RF-ACC-09, RNF-09). Desde ese momento, el técnico ya no lo conoce.
  4. Recién después, difundir la dirección o el QR.
- **Si el paso 2 no funciona** (por ejemplo, el sistema dice que el usuario no existe), no difundir nada y avisar al técnico.
- **Devolver al técnico:** la confirmación de que el ingreso y el cambio de PIN funcionaron. Borrar el mensaje con el PIN temporal.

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
- **Pasos:** en el Panel del sitio, abrir el menú ⋮ y tocar **Reiniciar**.
- **Devolver al técnico:** el sitio y la hora en que se reinició.

### PRO-13. Publicar una versión en producción

- **Sitio:** **producción**. Testing se actualiza solo y no necesita este procedimiento.
- **Cuándo:** cuando el técnico avisa que hay una versión lista. El técnico ya la probó en testing y la dejó en la rama `produccion`, pero **no se publica hasta que el dueño la publique** (QA-21). El dueño elige el momento (QA-25).
- **Antes:**
  - El técnico cuenta qué cambia y si trae cambios en la base de datos. Si trae, primero hacer la copia manual (PRO-08).
  - **Recordatorio:** publicar reinicia el sitio por unos momentos. Si el local está abierto, quien esté cargando un pedido o cobrando puede tener que repetirlo. Conviene publicar **con el local cerrado** o en un momento sin pedidos en curso. Es una recomendación: la decisión es del dueño.
- **Pasos:**
  1. En el panel del **sitio de producción**, tocar **Redeploy** (en el panel del sitio o en **Despliegues**). Publica la última versión de la rama `produccion`.
  2. Esperar a que termine. En **Despliegues**, el último despliegue debe figurar como **Completado**, no como **Falló la compilación**.
  3. Avisar al técnico.
- **Si dice Falló la compilación:** producción sigue funcionando con la versión anterior. Mandarle al técnico las capturas de PRO-09.
- **Devolver al técnico:** la hora de publicación. El técnico verifica la versión en producción y confirma.
- **Con el plan B** (si en PRO-01, paso 9, no se pudo apagar el despliegue automático): en lugar de los pasos 1 y 2, el dueño le dice al técnico "publicá". El técnico sube la versión a `produccion`, se publica sola, y el técnico avisa cuando terminó. El recordatorio del horario vale igual.

### PRO-14. Vaciar la base de testing para empezar de cero

- **Sitio:** **solo testing. Nunca en producción.**
- **Cuándo:** cuando el dueño quiera repetir la prueba de la versión funcional desde cero, o cuando lo pida el técnico (05 DA-18, DV-03).
- **Qué pasa después:** el sistema vuelve a crear las tablas y los datos iniciales de testing solo, al reiniciarse: roles, gerente de testing, medios de pago, sectores, 12 mesas y configuración, sin carta ni otros usuarios. Se pierde todo lo cargado en testing: usuarios, carta, jornadas y cuentas de prueba.
- **Antes:** avisar al técnico. Él confirma que no hay nada en testing que haga falta conservar.
- **Alternativa sin entrar al panel:** si alcanza con borrar la carta y la operación y conservar los usuarios, el gerente de testing lo hace desde la app: **Administración → Datos de prueba**, escribiendo VACIAR (05 DA-26). Esa opción no existe en producción.
- **Pasos:**
  1. En hPanel, entrar a **Sitios web** → **Manage site** del sitio de **testing** → **Bases de datos**.
  2. **Comprobar que la base es la de testing:** su nombre termina en `_jg_test` (`u582091346_jg_test`). Si dice otra cosa, **detenerse** y consultar al técnico.
  3. Tocar **phpMyAdmin** junto a esa base. Se abre en otra pestaña.
  4. En phpMyAdmin, **volver a comprobar** a la izquierda que la base elegida es la que termina en `_jg_test`, y abrirla.
  5. En la pestaña **Estructura**, marcar **todas las tablas** con la casilla de abajo de la lista ("Seleccionar todo" o "Marcar todos", según la versión).
  6. En la lista de acciones para los elementos marcados, elegir **Eliminar** y confirmar.
  7. Volver al panel del sitio de testing y **reiniciarlo** (PRO-12): menú ⋮ del Panel → **Reiniciar**.
- **Si algún nombre de phpMyAdmin no coincide:** puede estar en otro idioma o en otra versión. Sacar una captura y consultar al técnico antes de eliminar.
- **Devolver al técnico:** la hora del reinicio. El técnico confirma en la página de diagnóstico de testing que las migraciones y la carga inicial corrieron. El usuario y la contraseña del gerente de testing son los mismos de siempre (el técnico los pasó por mensaje directo).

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
