# Juan Griego Beer House — Consultas de arquitectura, primera ronda

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-27 | Claude (arquitecto de software) | Primera ronda de consultas surgidas al elaborar el documento 05 Arquitectura (1.0.0). |

---

**Documentos revisados:** 00 Índice (1.1.0), 01 Requerimientos (1.2.1), 02 Casos de uso (1.2.1), 03 Flujos operativos (1.2.0), 04 Modelo conceptual (1.1.1), 05 Arquitectura (1.0.0) y los prototipos de `ux/prototipos_1`.

**Cómo leer este documento:**

- Las consultas usan el prefijo **`QA-nn`** (consulta de arquitectura), para no confundirlas con las `Q-nn` que ya citan los documentos 01 a 04.
- Están agrupadas por **destinatario**. Cada una indica quién responde, qué bloquea y qué documentos habría que actualizar según la respuesta.
- Cuando hay una **propuesta**, alcanza con responder "sí" o "no, en cambio…".
- Las que vienen de un punto abierto del documento 05 lo citan (`PA-nn`).

## Resumen

| Destinatario | Consultas | Bloquean |
|--------------|-----------|----------|
| Dueño | QA-01 a QA-05 | QA-01 y QA-04 bloquean la prueba técnica inicial (05 §11) |
| Analista funcional (con el dueño cuando es una regla de negocio) | QA-06 a QA-15 | QA-06 a QA-08 bloquean el cobro y la división. QA-10, QA-12 y QA-13 bloquean el acceso y la puesta en marcha. |
| Diseñador | QA-16 a QA-18 | QA-18 bloquea las pantallas de administración |
| Desarrollador | QA-19 y QA-20 | QA-19 bloquea el inicio del desarrollo |

---

## 1. Para el dueño

### QA-01. Nombre del dominio

- **Origen:** 05 PA-01.
- **Problema:** se sabe que el local tiene un dominio propio sin uso, pero no cuál es. Hace falta para configurar el certificado HTTPS, la dirección de la carta (`https://<dominio>/carta`) y el código QR que se imprime.
- **Pregunta:** ¿cuál es el dominio?
- **Responde:** dueño. **Bloquea:** VP-07 (certificado) y la generación del QR.
- **Documentos afectados:** 05 (§4 DA-17, §9).

### QA-02. Respaldo con 7 días de retención en lugar de 30

- **Origen:** 05 PA-02.
- **Problema:** RNF-12 pide 30 días de retención. Las copias diarias del plan Business se guardan 7 días, y se decidió no agregar una copia propia. Consecuencia: si un error (por ejemplo, un dato borrado o mal corregido) se descubre después de 7 días, no se puede recuperar desde una copia. RNF-17 (conservación indefinida) no cambia, porque los datos siguen en la base: la copia solo protege contra pérdidas o errores.
- **Pregunta:** ¿el dueño aprueba bajar RNF-12 a 7 días?
- **Propuesta:** sí, y además una vez por mes el gerente descarga desde hPanel una copia de la base y la guarda en su computadora. No tiene costo y cubre los errores que se descubren tarde.
- **Responde:** dueño. **Bloquea:** nada. Hay que aplicarlo antes de la puesta en marcha.
- **Documentos afectados:** 01 (RNF-12), 05 (§10.2).

### QA-03. Confirmar los volúmenes estimados

- **Origen:** 05 PA-05.
- **Problema:** 04 §4 deja "a confirmar con el dueño" los volúmenes (30 a 80 cuentas por jornada, 3 a 15 ítems por cuenta, 4 a 6 usuarios a la vez). La arquitectura usa los máximos.
- **Pregunta:** ¿son correctos? ¿Hay noches especiales (eventos, feriados) con mucha más gente?
- **Responde:** dueño. **Bloquea:** nada. El diseño tolera volúmenes 10 veces mayores.
- **Documentos afectados:** 04 (§4), 05 (§6.5).

### QA-04. Acceso a la cuenta de Hostinger y ambiente de pruebas

- **Problema:** para la prueba técnica inicial (05 §11) y el despliegue, el responsable técnico necesita entrar al panel de Hostinger (hPanel) para:
  - crear la app Node.js y la base MySQL;
  - conectar el repositorio de GitHub;
  - cargar las variables de entorno;
  - programar las tareas cron;
  - ver los límites reales del plan.

  Además, 05 §9 recomienda un ambiente de pruebas (una segunda app en un subdominio, con su propia base) dentro del mismo plan. Consume recursos del plan, aunque pocos.
- **Preguntas:**
  1. ¿Quién administra la cuenta de Hostinger? ¿Se le puede dar acceso al responsable técnico?
  2. ¿Se autoriza el ambiente de pruebas en el mismo plan?
- **Propuesta:** acceso para el responsable técnico, y ambiente de pruebas en `pruebas.<dominio>`.
- **Responde:** dueño. **Bloquea:** la prueba técnica inicial.
- **Documentos afectados:** 05 (§9, §11).

### QA-05. Datos técnicos para decidir P-15 (consulta periódica)

- **Origen:** 01 P-15 (sigue abierto), 05 §7.1.
- **Información:** la arquitectura deja la consulta periódica **preparada y apagada**. Activarla es cambiar un valor de configuración, sin tocar pantallas. Con 6 dispositivos consultando cada 30 segundos, la carga sobre el servidor es de unas 0,2 consultas por segundo, muy por debajo de los límites del plan. El costo es el consumo de datos móviles de los dispositivos, que es bajo.
- **Pregunta:** con esta información, ¿se activa desde el inicio para las pantallas de barra, cocina y mesas? ¿Con qué intervalo?
- **Propuesta:** activarla cada 30 segundos solo en las pantallas de comandas (barra y cocina) y en el listado de mesas.
- **Responde:** dueño. **Bloquea:** nada.
- **Documentos afectados:** 01 (P-15, §3.2, RF-COM-04, RF-COM-06, RNF-05), 02 (§1), 03 (§8), 05 (§7.1).

---

## 2. Para el analista funcional

### QA-06. Redondeo en la división en partes iguales

- **Origen:** 05 PA-04. **Dónde:** 02 CU-15, paso 3a: "con el redondeo indicado".
- **Problema:** ningún documento define ese redondeo. Ejemplo: $ 10.000 entre 3 personas.
- **Pregunta:** ¿cómo se reparte el resto?
- **Propuesta:** repartir en centavos y sumar los centavos que sobran a las primeras personas ($ 3.333,34 + $ 3.333,33 + $ 3.333,33), así la suma da siempre el total. Si los precios son en pesos enteros (QA-08), repartir en pesos con el mismo criterio.
- **Responde:** analista, con el dueño. **Bloquea:** CU-15.
- **Documentos afectados:** 01 (RF-ATE-09), 02 (CU-15).

### QA-07. Descuento sobre un ítem y sobre la cuenta en la misma cuenta

- **Dónde:** 01 RF-COB-10, RN-16; 04 §3.
- **Problema:** no se dice:
  - si una cuenta puede tener a la vez descuentos por ítem y un descuento sobre la cuenta;
  - si el porcentaje de cuenta se calcula sobre el total bruto o sobre el total después de los descuentos por ítem.

  Ejemplo: cuenta de $ 20.000 con una ronda de $ 5.000 invitada al 100 %, y además 10 % sobre la cuenta. Si el 10 % se calcula sobre el bruto, son $ 2.000; si se calcula después del descuento por ítem, son $ 1.500.
- **Preguntas:** ¿pueden convivir? ¿Sobre qué base se calcula el porcentaje de cuenta? ¿Puede haber más de un descuento de cuenta?
- **Propuesta:** pueden convivir. El porcentaje de cuenta se calcula sobre el total **después** de los descuentos por ítem. Hay como máximo un descuento de cuenta, y cualquier cantidad de descuentos por ítem (uno por ítem).
- **Responde:** analista, con el dueño. **Bloquea:** CU-16.
- **Documentos afectados:** 01 (RF-COB-10, RN-16), 02 (CU-16 2b), 04 (DESCUENTO, §3).

### QA-08. Precios con centavos y redondeo de los descuentos porcentuales

- **Problema:**
  - No se dice si los precios de la carta se cargan con centavos o en pesos enteros.
  - Un descuento porcentual puede dar fracciones de centavo (por ejemplo, 15 % de $ 12.345).
- **Preguntas:** ¿los precios llevan centavos? ¿Cómo se redondea el importe de un descuento porcentual?
- **Propuesta:** el sistema acepta centavos, pero la pantalla de carga de precios sugiere pesos enteros. El descuento se redondea al centavo más cercano, sin superar nunca la base (RN-16).
- **Responde:** analista, con el dueño. **Bloquea:** CU-04 y CU-16.
- **Documentos afectados:** 01 (RF-CAR-03, RF-COB-10, RNF-13), 04 (§3).

### QA-09. Qué pasa con pagos y descuentos al reabrir una cuenta

- **Dónde:** 01 RF-COB-08; 02 CU-17 (reabrir): "deja sin efecto el cobro".
- **Problema:** no se dice qué pasa con los pagos y descuentos ya registrados. No se pueden borrar (auditoría, RN-15), pero tampoco pueden seguir sumando a la caja.
- **Pregunta:** ¿se confirma el comportamiento propuesto?
- **Propuesta:** al reabrir, los pagos y descuentos de ese cobro quedan **anulados** (con fecha, usuario y motivo) y dejan de sumar a la caja y a los reportes. Al volver a cobrar, se cargan de nuevo.
- **Responde:** analista. **Bloquea:** CU-17 (reabrir es deseable).
- **Documentos afectados:** 02 (CU-17), 04 (PAGO y DESCUENTO: agregar "anulado, fecha, usuario, motivo").

### QA-10. Cierre por inactividad en los dispositivos fijos de barra y cocina

- **Dónde:** 01 RF-ACC-08 (cierre por inactividad configurable, deseable); 01 S-04 (dispositivo fijo en barra y otro en cocina).
- **Problema:** la tablet de cocina puede pasar mucho tiempo sin que la toquen. Si la sesión se cierra por inactividad, el cocinero tiene que volver a iniciar sesión en medio del servicio. Además, no está definido el valor inicial.
- **Preguntas:** ¿cuál es el tiempo de inactividad inicial? ¿Rige igual para los dispositivos fijos?
- **Propuesta:** un único valor, inicialmente **6 horas** (alcanza para una jornada completa), que el gerente puede cambiar. Si la consulta periódica (QA-05) se activa, esa consulta no cuenta como actividad.
- **Responde:** analista, con el dueño. **Bloquea:** el módulo de acceso.
- **Documentos afectados:** 01 (RF-ACC-08), 05 (§6.3 `configuracion`, §8).

### QA-11. Quién usa la sesión en los dispositivos compartidos

- **Dónde:** 01 S-04, RF-ATE-05, RNF-10.
- **Problema:** toda operación se registra con el usuario y el rol activo. Si en la tablet de cocina o de barra queda abierta la sesión de una persona y otra la usa, la auditoría registra a quien no hizo la operación.
- **Pregunta:** en los dispositivos fijos, ¿cada persona inicia sesión con su usuario al tomar el puesto?
- **Propuesta:** sí. Cuando cambia la persona en el puesto, la anterior cierra sesión y la nueva inicia la suya. Se agrega como regla operativa en 03.
- **Responde:** analista, con el dueño. **Bloquea:** nada técnico, pero define la confiabilidad de la auditoría.
- **Documentos afectados:** 01 (S-04), 03 (§1 o §8).

### QA-12. Primer gerente y contraseñas temporales

- **Dónde:** 02 CU-03 (lo hace un gerente que ya existe); CU-03 2b ("contraseña temporal").
- **Problema:**
  - Ningún documento dice cómo se crea el **primer** gerente, cuando todavía no hay ningún usuario.
  - Tampoco dice si una contraseña temporal (inicial o restablecida) obliga a cambiarla en el primer ingreso.
- **Preguntas:** ¿se acepta la propuesta para el primer gerente? ¿La contraseña temporal obliga a cambiarla?
- **Propuesta:**
  - El responsable técnico crea el primer gerente con un script de carga inicial, con los datos que le pasa el dueño.
  - Toda contraseña temporal obliga a elegir una nueva en el primer ingreso.
- **Responde:** analista. **Bloquea:** la puesta en marcha.
- **Documentos afectados:** 01 (RF-ACC-06, RF-ACC-07), 02 (CU-01, CU-03), 05 (§8).

### QA-13. Requisitos mínimos de contraseña

- **Dónde:** 01 RF-ACC-01, RNF-09.
- **Problema:** no se define una longitud mínima ni otras reglas. El personal escribe la contraseña en el celular, de noche: reglas muy exigentes dificultan el uso (RNF-14), y reglas muy débiles hacen fácil adivinarla. La arquitectura ya limita los intentos fallidos (05 §8).
- **Pregunta:** ¿qué reglas se aplican?
- **Propuesta:** mínimo 8 caracteres, sin otras exigencias.
- **Responde:** analista, con el dueño. **Bloquea:** el módulo de acceso.
- **Documentos afectados:** 01 (RF-ACC-01 o RNF-09), 02 (CU-03).

### QA-14. Ventas por franja horaria: ¿hora de cobro u hora de pedido?

- **Dónde:** 01 RF-REP-04 (deseable).
- **Problema:** "ventas por franja horaria" puede referirse a cuándo se **cobró** (cuándo entra la plata) o a cuándo se **pidió** (cuándo hay más trabajo en barra y cocina). Dan resultados distintos.
- **Pregunta:** ¿cuál de las dos?
- **Propuesta:** las dos vistas, si no demoran la entrega: importes por hora de cobro y cantidad de ítems por hora de confirmación del pedido. Si hay que elegir una, la de hora de cobro, coherente con RN-03.
- **Responde:** analista, con el dueño. **Bloquea:** RF-REP-04.
- **Documentos afectados:** 01 (RF-REP-04), 02 (CU-19).

### QA-15. Qué más se audita y qué deseables entran en la primera versión

- **Dónde:** 01 RNF-10; prioridades "D" de 01 §5.
- **Problemas:**
  1. RNF-10 no incluye operaciones que también conviene registrar:
     - cambio de disponibilidad de un producto;
     - cambio de nombre de una cuenta de barra;
     - mover una cuenta de mesa;
     - cambios en mesas, sectores, carta (no solo precios) y medios de pago;
     - el descarte de avisos de anulación.

     El costo técnico de registrarlas es mínimo.
  2. Hay 10 requerimientos deseables: RF-ACC-08, RF-SAL-04, RF-ATE-08, RF-ATE-09 (b), RF-ATE-10, RF-COB-04, RF-COB-08, RF-REP-04 a 06. La arquitectura los cubre todos, pero el desarrollador necesita saber cuáles planificar para la primera entrega.
- **Preguntas:** ¿se amplía RNF-10 a todas las operaciones que modifican datos? ¿Qué deseables entran en la primera entrega?
- **Propuesta:** sí a auditar todas las operaciones que modifican datos. Para la primera entrega, todos los deseables salvo RF-REP-04 a 06, que pueden ir en una segunda entrega sin cambiar la base de datos.
- **Responde:** analista, con el dueño. **Bloquea:** la planificación del desarrollo.
- **Documentos afectados:** 01 (RNF-10, §5).

---

## 3. Para el diseñador

### QA-16. Productos no disponibles en la carta QR: marcarlos u ocultarlos

- **Dónde:** 02 CU-06, paso 3: "se muestran marcados como tales o se ocultan (a definir con el diseñador)"; prototipo `CartaQR.html`, que los muestra con la etiqueta "Agotada por hoy".
- **Pregunta:** ¿el prototipo refleja la decisión final, es decir, se **marcan** y no se ocultan?
- **Propuesta:** sí, marcarlos. Una vez confirmado, el analista actualiza CU-06.
- **Responde:** diseñador (y el analista actualiza 02). **Bloquea:** nada. Para la arquitectura es solo un cambio de plantilla.
- **Documentos afectados:** 02 (CU-06).

### QA-17. Tipografías alojadas en el propio dominio

- **Dónde:** prototipos (cargan Barlow Condensed e Inter desde Google Fonts); 05 §8 (política de seguridad de contenidos), RNF-06 (carta en menos de 3 s en 4G).
- **Problema:** cargar las tipografías desde Google agrega una conexión a un servidor externo en cada primer acceso (por ejemplo, el de la carta QR) y obliga a habilitarlo en la política de seguridad.
- **Preguntas:** ¿Barlow Condensed e Inter son las tipografías definitivas? ¿Hay inconveniente en servirlas desde el propio dominio, con solo los pesos que se usan?
- **Propuesta:** servirlas desde el propio dominio, con los pesos 400, 500, 600 y 700 de Inter y 600 y 700 de Barlow Condensed (los que usan los prototipos).
- **Responde:** diseñador. **Bloquea:** nada.
- **Documentos afectados:** 05 (§5.4, §8).

### QA-18. Pantallas que todavía no tienen prototipo

- **Dónde:** 03 §7; `ux/prototipos_1/index.html`.
- **Problema:** en `prototipos_1` no encontré:
  - **Administración** (CU-03, CU-04, CU-07, RF-COB-02, RF-QR-03): usuarios y roles, carta con categorías, productos, presentaciones, volumen y foto, mesas y sectores, medios de pago y descarga del QR;
  - **reabrir una cuenta cobrada** (CU-17);
  - **cambiar la contraseña propia** (RF-ACC-07) y el cambio obligatorio de contraseña temporal (si se aprueba QA-12).

  Para las fotos, la arquitectura las achica en el navegador antes de subirlas, hasta unos 1200 px y 300 KB (05 DA-10).
- **Preguntas:** ¿están previstas para una próxima ronda de prototipos? ¿El tamaño máximo de foto alcanza para el diseño de la carta QR?
- **Responde:** diseñador. **Bloquea:** el desarrollo de las pantallas de administración.
- **Documentos afectados:** prototipos; 05 (DA-10) si cambia el tamaño de foto.

---

## 4. Para el desarrollador

### QA-19. Confirmación de las tecnologías elegidas

- **Dónde:** 05 §4 (DA-03 a DA-09).
- **Contexto:** el equipo indicó Node.js y dejó a criterio del arquitecto el resto. Se eligieron:
  - Node.js 24 y TypeScript;
  - React + Vite + TanStack Query + React Router;
  - Express;
  - MySQL con Kysely;
  - sesiones en MySQL y contraseñas con scrypt.
- **Pregunta:** ¿el equipo tiene objeciones o experiencia que haga preferible otra opción equivalente (por ejemplo, Vue en lugar de React)? Las restricciones que no se pueden cambiar son las del hosting (05 §2.2): sin WebSockets ni procesos permanentes, MySQL y una sola app.
- **Responde:** desarrollador. **Bloquea:** el inicio del desarrollo.
- **Documentos afectados:** 05 (§4, §5.3).

### QA-20. Quién hace la prueba técnica inicial y cuándo

- **Dónde:** 05 §11 (VP-01 a VP-08).
- **Problema:** varias decisiones dependen de datos que Hostinger no publica: el arranque en frío, la versión de MySQL, los límites del plan Business y la carga simultánea. Si alguna verificación falla, cambia parte del diseño.
- **Preguntas:** ¿quién hace la prueba técnica y en qué plazo? ¿Puede hacerse antes de empezar las funcionalidades?
- **Propuesta:** la hace el desarrollador, apenas tenga acceso a hPanel (QA-04), antes de cualquier otra tarea. Los resultados se vuelcan en este directorio y, si corresponde, actualizan el documento 05.
- **Responde:** desarrollador. **Bloquea:** la confirmación de DA-01, DA-15 y §6.2 de 05.
- **Documentos afectados:** 05 (§11 y las decisiones que dependen de cada verificación).
