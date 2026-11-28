# Juan Griego Beer House — Respuestas a las consultas de arquitectura, primera ronda

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-27 | Claude (analista funcional)  | Respuestas a QA-01 y QA-04 (del dueño) y a QA-09 y QA-12 (del analista). Aplica QA-09 y QA-12 en 01 (1.3.0), 02 (1.3.0) y 04 (1.2.0). QA-06 a QA-08, QA-10, QA-11 y QA-13 a QA-15 quedan pendientes del dueño. |
| 1.1.0   | 2026-11-27 | Claude (analista funcional)  | Respuestas del dueño a QA-02, QA-03 (en parte), QA-04 pregunta 2 y QA-05. Aplica QA-05 en 01 (1.4.0), 02 (1.4.0) y 03 (1.3.0); QA-02 en 01 (RNF-12); QA-03 en 01 (RNF-07) y 04 (1.2.1). |
| 1.2.0   | 2026-11-27 | Claude (analista funcional)  | El dueño acepta las propuestas de QA-06, QA-07, QA-08, QA-10, QA-11, QA-13, QA-14 y QA-15, completa QA-02 (copia mensual) y QA-03 (máximo de clientes, sin noches especiales) y amplía QA-05 al listado de cuentas de barra. Aplicado en 01 (1.5.0), 02 (1.5.0), 03 (1.4.0) y 04 (1.3.0). El bloque del analista queda completo. |
| 1.3.0   | 2026-11-28 | Claude (analista funcional)  | Deja constancia del cambio en QA-04, pregunta 2: el dueño confirma que habrá dos sitios, testing y producción (QA-29, ronda 2). |

---

Responde a [consultas_arquitectura_ronda1_beer_house.md](consultas_arquitectura_ronda1_beer_house.md) (1.0.0).

**Estado de cada consulta:**

| Estado | Consultas |
|--------|-----------|
| Respondida | QA-01 a QA-15 (QA-01: el dominio está en trámite) |
| Para otros destinatarios | QA-16 a QA-18 (diseñador), QA-19 y QA-20 (desarrollador) |

---

## 1. Respuestas del dueño

### QA-01. Nombre del dominio

- **Respuesta:** el dominio está **en trámite**. El dueño lo informará cuando esté listo.
- **Consecuencia:** PA-01 sigue abierto. Hasta entonces, el certificado HTTPS (VP-07), la dirección de la carta y el QR que se imprime no pueden configurarse en producción. El desarrollo puede avanzar con `<dominio>` como valor configurable.
- **Documentos actualizados:** ninguno. El documento 05 (PA-01) ya refleja que falta el dato.

### QA-04. Acceso a la cuenta de Hostinger y ambiente de pruebas

- **Respuesta a la pregunta 1:** **no se da acceso** al panel de Hostinger (hPanel) al responsable técnico. El dueño actúa como **intermediario**: hace él mismo las tareas en el panel, o las hace junto con el responsable técnico. Por ejemplo: crear la app Node.js y la base MySQL, conectar el repositorio, cargar las variables de entorno, programar las tareas cron, consultar límites y logs y descargar copias.
- **Respuesta a la pregunta 2:** **no hay ambiente de pruebas.** Solo existe el ambiente de producción.
  - **Cambio posterior (2026-11-28, confirmado por el dueño en QA-29):** la respuesta original queda **reemplazada**. Habrá **dos sitios, testing y producción**, con bases separadas. La arquitectura ya trabaja así (05 1.2.0, 06 1.1.0). Las consecuencias que se listan abajo para "sin ambiente de pruebas" quedan sin efecto.
- **Consecuencias para la arquitectura**, a evaluar por el arquitecto:
  - Todo paso que el documento 05 asigna al responsable técnico en hPanel (§9 despliegue, §10 operación, §11 prueba técnica VP-01 a VP-08) necesita **instrucciones paso a paso** que el dueño pueda seguir, y una forma de devolver los resultados (capturas, valores, logs).
  - Las secciones de despliegue y prueba técnica deben indicar quién ejecuta cada paso.
  - Los logs de ejecución solo se ven en hPanel (H-11). Para diagnosticar fallas, el responsable técnico dependerá de lo que le pase el dueño, o de la auditoría en base de datos.
  - Sin ambiente de pruebas, el ambiente recomendado en 05 §9 se descarta: las pruebas se hacen en las máquinas de desarrollo y los despliegues van directo a producción. Conviene que el arquitecto defina cómo se valida un despliegue antes de abrir una jornada (por ejemplo, desplegar fuera del horario operativo, de domingo a miércoles).
- **Documentos a actualizar:** 05 (§9, §10, §11), a cargo del arquitecto. El analista no modifica el documento 05.

### QA-02. Respaldo con 7 días de retención en lugar de 30

- **Respuesta:** **queda en 7 días**, la retención de las copias diarias del plan.
- **Copia mensual (completado en 1.2.0):** **se incluye.** Una vez por mes, el gerente descarga una copia de la base desde el panel del hosting y la guarda fuera del hosting.
- **Documentos actualizados:** 01 1.4.0 y 1.5.0 (RNF-12). Para el arquitecto: 05 §10.2, que debe incluir el procedimiento de descarga para el gerente.

### QA-03. Confirmar los volúmenes estimados

- **Respuesta:** **no más de 6 dispositivos en paralelo.**
- **Completado en 1.2.0:** **no hay noches especiales.** El máximo de clientes es la cantidad de mesas × 4 más los puestos de la barra: 12 × 4 + 5 = **unos 53 clientes simultáneos**. De ahí se deriva un máximo de unas 17 cuentas abiertas a la vez (12 de mesa + 5 de barra). La cantidad de cuentas por jornada sigue siendo una estimación (30 a 80).
- **Documentos actualizados:** 01 1.4.0 y 1.5.0 (RNF-07), 04 1.2.1 y 1.3.0 (§4). Para el arquitecto: 05 §6.5.

### QA-05. Consulta periódica (P-15)

- **Respuesta:** **sí, se acepta la propuesta:** actualización automática cada **30 segundos**, solo en las pantallas de **comandas de barra y cocina** y en el **listado de mesas**.
- **Ampliación (1.2.0):** el dueño pide que el **listado de cuentas de barra** también se actualice solo, con el mismo intervalo.
- **Consecuencia:** P-15 queda resuelto. Se actualizan solas las comandas de barra y cocina y los listados de mesas y de cuentas de barra. El detalle de cuenta y las demás pantallas siguen con actualización manual.
- **Documentos actualizados:**
  - 01 1.4.0 y 1.5.0: §3.2, introducción de §5.6, RF-COM-04, nuevo RF-COM-10, RNF-05, P-15 resuelto.
  - 02 1.4.0 y 1.5.0: §1, CU-11 y CU-12.
  - 03 1.3.0 y 1.4.0: §2, §3, §7 y §8.
  - Para el arquitecto: 05 §7.1, para encender la consulta con un intervalo de 30 segundos en esas cuatro pantallas.

## 2. Respuestas del analista

### QA-09. Qué pasa con pagos y descuentos al reabrir una cuenta

- **Respuesta:** **se confirma la propuesta.** Al reabrir una cuenta cobrada (RF-COB-08, que con QA-15 pasa a la primera entrega):
  - los pagos y los descuentos de ese cobro quedan **anulados**, con fecha, hora, usuario y motivo (el motivo de la reapertura);
  - dejan de sumar a la caja, al arqueo y a los reportes;
  - no se borran (RN-15) y quedan en la auditoría;
  - al volver a cobrar, los pagos y los descuentos se cargan de nuevo.
- **Fundamento:** RN-15 (no se elimina, se desactiva o anula) y RNF-10 (auditoría de la reapertura).
- **Documentos actualizados:**
  - 01 1.3.0: RF-COB-08 y nueva RN-18.
  - 02 1.3.0: CU-17.
  - 04 1.2.0: PAGO y DESCUENTO con atributos de anulación; cálculos derivados.

### QA-12. Primer gerente y contraseñas temporales

- **Respuesta:** **se confirma la propuesta.**
  - El **primer gerente** lo crea el responsable técnico con un script de carga inicial, con los datos que le pasa el dueño. Ese script lo ejecuta el dueño o el responsable técnico a través del dueño, según QA-04.
  - Toda **contraseña temporal**, sea la inicial de un usuario nuevo o la restablecida por el gerente, obliga al usuario a elegir una nueva en su primer ingreso, antes de poder operar.
- **Documentos actualizados:**
  - 01 1.3.0: RF-ACC-06, RF-ACC-07, nuevos RF-ACC-09 y RF-ACC-10.
  - 02 1.3.0: CU-01 y CU-03.
  - 04 1.2.0: USUARIO con la marca "debe cambiar contraseña".

## 3. Reglas de negocio respondidas por el dueño (bloque del analista)

El dueño **aceptó las ocho propuestas del arquitecto sin cambios** (versión 1.2.0 de este documento).

| QA | Respuesta | Documentos actualizados |
|----|-----------|-------------------------|
| QA-06 | **Redondeo de la división:** se reparte en centavos y los centavos que sobran se suman, de a uno, a las primeras personas ($ 10.000 ÷ 3 = $ 3.333,34 + $ 3.333,33 + $ 3.333,33). Si el total no tiene centavos, se reparte en pesos con el mismo criterio. | 01 RF-ATE-09; 02 CU-15; 04 §3 |
| QA-07 | **Descuentos combinados:** pueden convivir los descuentos por ítem (uno por ítem) y un único descuento sobre la cuenta. El porcentaje sobre la cuenta se calcula **después** de los descuentos por ítem (en el ejemplo: $ 1.500, no $ 2.000). | 01 RF-COB-10, RN-16; 02 CU-16; 04 DESCUENTO, §3 |
| QA-08 | **Centavos:** los precios admiten centavos y la pantalla de carga sugiere pesos enteros. Los descuentos porcentuales se redondean al centavo más cercano, sin superar nunca su base. | 01 RF-CAR-03, RF-COB-10, RN-16, RNF-13; 04 §3 |
| QA-10 | **Inactividad:** un único valor de **6 horas**, igual para todos los dispositivos y modificable por el gerente. La actualización automática no cuenta como actividad. | 01 RF-ACC-08 (pasa a M). Para el arquitecto: 05 §6.3, §8 |
| QA-11 | **Dispositivos compartidos:** cada persona inicia sesión con su propio usuario al tomar el puesto, y la anterior cierra la suya. | 01 S-04, nueva RN-19; 02 CU-01; 03 §1 |
| QA-13 | **Contraseñas:** de al menos 8 caracteres, sin otras exigencias. | 01 RNF-09; 02 CU-01, CU-03 |
| QA-14 | **Franja horaria:** las dos vistas, con importes por hora de cobro y cantidad de ítems por hora de confirmación del pedido. | 01 RF-REP-04; 02 CU-19 |
| QA-15 | **Auditoría:** se registran todas las operaciones que modifican datos. **Primera entrega:** todos los requerimientos que eran deseables, salvo RF-REP-04 a RF-REP-06, que pasan a una segunda entrega (prioridad **E2**). | 01 RNF-10, §5 (prioridades); 02 CU-15, CU-17, CU-19; 03 §4 |
