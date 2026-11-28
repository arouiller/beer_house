# Juan Griego Beer House — Consultas de arquitectura, segunda ronda

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-27 | Claude (arquitecto de software) | Segunda ronda de consultas, a partir de [respuestas_arquitectura_ronda1_beer_house.md](respuestas_arquitectura_ronda1_beer_house.md) (1.2.0) y de la actualización del documento 05 (1.1.0) y del nuevo documento 06 (1.0.0). |
| 1.1.0   | 2026-11-27 | Claude (arquitecto de software) | El responsable del proyecto confirma dos sitios separados, con dos bases diferentes (pruebas y producción), en lugar de lo respondido en QA-04. Se ajustan QA-21, QA-23, QA-24 y QA-25 a 05 (1.2.0) y 06 (1.1.0). Se agrega QA-29 para el analista. Todavía no hay respuestas, así que se modifica esta ronda en lugar de abrir una nueva. |

---

**Documentos revisados:** 00 Índice (1.2.1), 01 Requerimientos (1.5.0), 02 Casos de uso (1.5.0), 03 Flujos operativos (1.4.0), 04 Modelo conceptual (1.3.0), 05 Arquitectura (1.2.0), 06 Procedimientos en el hosting (1.1.0) y las respuestas de la ronda 1 (1.2.0).

**Cómo leer este documento:**

- La numeración sigue la de la ronda 1: empieza en **QA-21**.
- Cada consulta indica quién responde, qué bloquea y qué documentos habría que actualizar según la respuesta.
- Cuando hay una **propuesta**, alcanza con responder "sí" o "no, en cambio…".

## Resumen

| Destinatario | Consultas | Bloquean |
|--------------|-----------|----------|
| Dueño | QA-21 a QA-25, QA-28 | QA-21, QA-24 y QA-25 bloquean la prueba técnica. QA-22 y QA-23, la puesta en marcha. |
| Analista funcional | QA-23 (redacción de RF-ACC-10), QA-26, QA-27, QA-28 (regla operativa en 03) y QA-29 | QA-26 bloquea la pantalla de configuración. |
| Pendientes de la ronda 1, sin respuesta | QA-16 a QA-18 (diseñador), QA-19 y QA-20 (desarrollador) | QA-19 bloquea el inicio del desarrollo. Siguen en [consultas_arquitectura_ronda1_beer_house.md](consultas_arquitectura_ronda1_beer_house.md). |

**Qué cambió en la arquitectura** (detalle en 05, versiones 1.1.0 y 1.2.0):

- Como el técnico no tiene acceso al panel, se escribió el documento [06 Procedimientos en el hosting](../docs/06_procedimientos_hosting.md), con las tareas paso a paso para el dueño y el gerente.
- **Dos sitios separados, con dos bases diferentes** (confirmado por el responsable del proyecto): uno de **pruebas**, en un subdominio gratuito de Hostinger, y uno de **producción**. Cada versión pasa primero por pruebas. Producción arranca con su base vacía y nunca recibe datos de prueba.
- Para que un error al cargar las credenciales no conecte un sitio a la base del otro, cada base queda marcada con su ambiente: si no coincide, el sitio no arranca.
- No se usan *pull requests* hasta verificar a qué base se conectan las vistas previas automáticas de Hostinger (VP-10).
- Se agregaron tres mecanismos que necesitan el visto bueno del dueño: el pase automático a producción (QA-21), una página de diagnóstico técnico (QA-22) y la carga del primer gerente por el propio dueño (QA-23).

---

## 1. Para el dueño

### QA-21. Cómo se autoriza el pase a producción

- **Origen:** QA-04 (no hay acceso al panel); 05 DA-14, §9.3, §9.4.
- **Problema:** una vez conectado el repositorio (PRO-01), Hostinger despliega solo cada vez que el técnico sube cambios a una rama, sin pasar por el panel: `pruebas` actualiza el sitio de pruebas y `produccion`, el de producción. El técnico puede publicar en producción sin intervención del dueño. Para el sitio de pruebas eso no es un problema. Hay que decidir si se acepta para producción o si el dueño quiere aprobar cada versión.
- **Opciones para producción:**
  - **(a) Automático:** el técnico pasa a producción una versión ya verificada en pruebas, dentro de la ventana de despliegue (QA-25), y avisa al dueño antes por mensaje. Si la versión cambia la base de datos, espera la copia manual del dueño (PRO-08).
  - **(b) El dueño la aprueba después de verla en pruebas:** el técnico avisa que la versión está en el sitio de pruebas. El dueño la revisa allí y responde "aprobada", y recién entonces el técnico la pasa a producción. No requiere que el dueño use GitHub ni el panel.
  - **(c) Manual en el panel:** se apaga el despliegue automático de producción y el dueño despliega cada versión desde el panel (botón **Redeploy**). Es lo más controlado, pero exige al dueño en cada versión, incluidas las correcciones urgentes.
- **Propuesta:** (b) para las versiones con funciones nuevas, y (a) para las correcciones urgentes.
- **Responde:** dueño. **Bloquea:** la prueba técnica.
- **Documentos afectados:** 05 (DA-14, §9.3, §9.4), 06 (PRO-01, PRO-08).

### QA-22. Página de diagnóstico técnico

- **Origen:** 05 DA-19.
- **Problema:** los logs y los avisos de despliegue fallido de Hostinger solo se ven en el panel (H-11, H-16). Sin acceso, el técnico depende de que el dueño le mande capturas cada vez que algo falla, incluso para confirmar que una versión quedó activa.
- **Propuesta:** una página técnica protegida por una clave que genera el técnico y el dueño carga en el panel (variable `DIAGNOSTICO_TOKEN`, PRO-03). La página **no muestra datos del negocio** (ni ventas, ni clientes, ni usuarios). Muestra solo:
  - la versión desplegada y la hora de arranque;
  - los cambios de base de datos aplicados;
  - la versión de MySQL y el estado de la conexión;
  - la última ejecución de cada tarea automática;
  - los últimos errores técnicos.

  El dueño puede desactivarla en cualquier momento, borrando la variable.
- **Pregunta:** ¿se aprueba?
- **Si no se aprueba:** cada verificación de despliegue (05 §9.4) requiere una captura del dueño (PRO-09).
- **Responde:** dueño. **Bloquea:** la puesta en marcha. Durante la prueba técnica se puede trabajar con capturas.
- **Documentos afectados:** 05 (DA-19, §8, §9.4, §10.1, §11), 06 (PRO-03).

### QA-23. Carga del primer gerente por el propio dueño

- **Origen:** QA-12 (el primer gerente lo crea el responsable técnico, a través del dueño); 01 RF-ACC-10; 05 DA-18.
- **Problema:** el técnico no tiene acceso al panel ni a una consola del servidor, así que no tiene dónde ejecutar un script de carga inicial.
- **Propuesta:** el dueño carga en el panel tres variables (nombre, usuario y contraseña temporal del primer gerente). Al arrancar, si la base no tiene ningún usuario, el sistema crea ese gerente. El dueño entra, cambia la contraseña y borra las variables (PRO-10). Así el técnico **nunca conoce** la contraseña del gerente. Si la base ya tiene usuarios, el sistema ignora las variables.
- **Sitio de pruebas:** también necesita un gerente para probar. Ahí la base tiene datos inventados, así que se propone que el técnico defina los datos del gerente de pruebas y que el dueño los cargue con el mismo mecanismo.
- **Preguntas para el dueño:** ¿se aprueba el mecanismo para producción? ¿Y que el técnico defina el gerente de pruebas?
- **Pregunta para el analista:** RF-ACC-10 dice "carga inicial a cargo del responsable técnico, con los datos que provee el dueño". Si se aprueba, ¿se ajusta la redacción a "carga inicial que prepara el responsable técnico y en la que el dueño ingresa los datos"?
- **Responde:** dueño y analista. **Bloquea:** la puesta en marcha.
- **Documentos afectados:** 01 (RF-ACC-10), 02 (CU-03, si menciona la carga inicial), 05 (DA-18), 06 (PRO-10).

### QA-24. Direcciones temporales y fecha del dominio propio

- **Origen:** QA-01 (dominio en trámite); 05 DA-17, DA-20; H-14.
- **Problema:** Hostinger permite publicar cada sitio en una **dirección temporal gratuita** (`….hostingersite.com`) y conectar el dominio propio más adelante. Así la prueba técnica no tiene que esperar el dominio:
  - el sitio de pruebas queda siempre en su dirección gratuita;
  - el de producción empieza en una dirección temporal y pasa al dominio propio cuando esté listo.

  Pero el QR de la carta apunta a la dirección vigente: si se imprime antes de tener el dominio propio, después hay que reimprimirlo.
- **Preguntas:**
  1. ¿Se aprueba crear los dos sitios ya, el de producción en una dirección temporal?
  2. ¿Hay una fecha estimada para el dominio propio?
- **Propuesta:** sí a la pregunta 1, sin imprimir el QR hasta conectar el dominio propio (PRO-06).
- **Responde:** dueño. **Bloquea:** la prueba técnica.
- **Documentos afectados:** 05 (DA-17, DA-20, §9.2, PA-01), 06 (PRO-01, PRO-06).

### QA-25. Ventana de despliegue y disponibilidad del dueño

- **Origen:** 05 §9.3; 06.
- **Problema:** desplegar o guardar variables reinicia el sitio (H-02, H-08), así que en producción solo puede hacerse fuera del horario operativo. Los dos sitios comparten los recursos del plan, así que tampoco se despliega en pruebas en ese horario. Además, varias tareas dependen del dueño:
  - una sesión inicial larga, para los dos sitios (PRO-01 a PRO-05);
  - la copia manual antes de cada versión que cambia la base (PRO-08), que según Hostinger puede tardar de minutos a horas;
  - capturas cuando falla un despliegue (PRO-09).
- **Preguntas:**
  1. ¿Se aprueba la ventana de **domingo 12:00 a miércoles 23:59**, hora de Argentina, para pasar versiones a producción? ¿Y que en pruebas se pueda desplegar en cualquier momento salvo de jueves a sábado de 19:00 a 02:30?
  2. ¿En qué días y horarios puede el dueño hacer las tareas del panel? ¿Por qué medio prefiere recibir los pedidos y devolver los resultados (mensajería, correo)?
- **Propuesta:** la ventana indicada. Los pedidos y los resultados se mandan por un único canal de mensajería, con capturas.
- **Responde:** dueño. **Bloquea:** la prueba técnica.
- **Documentos afectados:** 05 (§9.3), 06 (§1, PRO-08).

### QA-28. Pantalla siempre encendida en las tablets fijas

- **Origen:** RF-COM-10, RNF-05; 05 §7.1, VP-09.
- **Problema:** cuando la pantalla de una tablet se apaga o se bloquea, el navegador deja de consultar al servidor. Al volver a encenderla, la pantalla se actualiza de inmediato, pero mientras está apagada los pedidos nuevos no se ven. Para que barra y cocina vean un pedido nuevo en 30 segundos o menos, la tablet tiene que tener la pantalla encendida durante el servicio.
- **Pregunta:** ¿se pueden configurar las tablets de barra y cocina para que no apaguen la pantalla durante el servicio (por ejemplo, enchufadas y con el apagado automático desactivado)?
- **Propuesta:** sí. Se agrega como regla operativa en 03 y se verifica en la prueba técnica, con las tablets del local (VP-09).
- **Responde:** dueño; el analista agrega la regla en 03. **Bloquea:** nada, pero sin esto RNF-05 no se cumple en las tablets.
- **Documentos afectados:** 03 (§1 u §8), 05 (§7.1, VP-09).

---

## 2. Para el analista funcional

### QA-26. Quién cambia el intervalo de actualización automática y qué valores admite

- **Dónde:** 01 RF-COM-10: "el intervalo es configurable y la función puede apagarse sin modificar las pantallas"; RF-ACC-08 dice que la inactividad la cambia el gerente, pero RF-COM-10 no dice quién cambia el intervalo.
- **Problema:** hace falta saber si el intervalo se cambia desde el sistema (y quién lo hace) o solo con intervención técnica, y qué valores se aceptan. Un intervalo muy corto aumenta la carga y el consumo de datos móviles. Uno muy largo deja de cumplir RNF-05.
- **Pregunta:** ¿quién lo cambia y entre qué valores?
- **Propuesta:** lo cambia el **gerente**, en la misma pantalla de configuración que el tiempo de inactividad. Valores admitidos: apagado, o entre 15 y 120 segundos. Si se elige más de 30 segundos, la pantalla avisa que ya no se cumple RNF-05. Queda auditado (RNF-10).
- **Responde:** analista, con el dueño. **Bloquea:** la pantalla de configuración.
- **Documentos afectados:** 01 (RF-COM-10, matriz §4.3 si se agrega la operación), 02 (CU de administración), 05 (§6.3 `configuracion`).

### QA-27. Correcciones menores en 01

- **Tipo:** mantenimiento. No cambia el significado.
- **Dónde y qué:**
  1. 01 §9.1, fila P-15: dice "comandas de barra y cocina y en el listado de mesas", sin el listado de cuentas de barra, que se agregó en 1.5.0 (RF-COM-10).
  2. 01 §5.6: RF-COM-10 aparece antes que RF-COM-09 en la tabla.
- **Propuesta:** corregir las dos cosas en una versión de parche de 01.
- **Responde:** analista. **Bloquea:** nada.
- **Documentos afectados:** 01.

### QA-29. Registrar el cambio en la respuesta a QA-04

- **Tipo:** mantenimiento del registro de respuestas.
- **Dónde:** [respuestas_arquitectura_ronda1_beer_house.md](respuestas_arquitectura_ronda1_beer_house.md), QA-04, pregunta 2: "no hay ambiente de pruebas".
- **Problema:** el responsable del proyecto confirmó después que **puede haber dos sitios separados, con dos bases diferentes**, y la arquitectura ya se ajustó (05 1.2.0, 06 1.1.0). El registro de respuestas sigue diciendo lo contrario.
- **Pregunta:** ¿se agrega al registro de respuestas una nota que deje constancia del cambio? Conviene que el dueño la confirme, ya que la respuesta original era suya.
- **Propuesta:** sí, en una versión nueva del registro, con la fecha y quién lo confirmó.
- **Responde:** analista, con confirmación del dueño. **Bloquea:** nada. La arquitectura ya trabaja con dos sitios.
- **Documentos afectados:** `respuestas_arquitectura_ronda1_beer_house.md`.
