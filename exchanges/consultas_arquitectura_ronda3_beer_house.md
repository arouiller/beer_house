# Juan Griego Beer House — Consultas de arquitectura, tercera ronda

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (arquitecto de software) | Tercera ronda de consultas, a partir de [respuestas_arquitectura_ronda2_beer_house.md](respuestas_arquitectura_ronda2_beer_house.md) (1.1.1) y de la actualización de 05 (1.3.0) y 06 (1.2.0). |

---

**Documentos revisados:** 00 Índice (1.2.6), 01 Requerimientos (1.7.1), 02 Casos de uso (1.7.0), 03 Flujos operativos (1.5.0), 04 Modelo conceptual (1.4.1), 05 Arquitectura (1.3.0), 06 Procedimientos en el hosting (1.2.0) y las respuestas de las rondas 1 (1.3.0) y 2 (1.1.1).

**Cómo leer este documento:**

- La numeración sigue la de la ronda 2: empieza en **QA-30**.
- Cada consulta indica quién responde, qué bloquea y qué documentos habría que actualizar según la respuesta.
- Cuando hay una **propuesta**, alcanza con responder "sí" o "no, en cambio…".

## Resumen

| Destinatario | Consultas | Bloquean |
|--------------|-----------|----------|
| Dueño | QA-31 | La carga inicial de producción |
| Analista funcional | QA-30 | Nada (mantenimiento) |
| **Pendientes de rondas anteriores, sin respuesta** | Dueño: QA-21, QA-22, QA-24 y QA-25 ([ronda 2](consultas_arquitectura_ronda2_beer_house.md)). Diseñador: QA-16 a QA-18. Desarrollador: QA-19 y QA-20 ([ronda 1](consultas_arquitectura_ronda1_beer_house.md)). | QA-21, QA-24 y QA-25 bloquean la prueba técnica. QA-19 bloquea el inicio del desarrollo. |

**Qué cambió en la arquitectura con la ronda 2** (detalle en 05, versión 1.3.0):

- **Datos iniciales (QA-23):** los crea un script de carga inicial que forma parte del sistema. Corre solo, **una sola vez**, al arrancar un sitio con la base vacía: no hace falta que nadie lo ejecute desde el panel. Tiene un juego de datos para producción (04 §5) y otro para testing. Se descartan las variables del panel para el primer gerente (05 DA-18, 06 PRO-10).
- **Configuración (QA-26):** la cambia el gerente. Cada dispositivo toma el intervalo nuevo en su siguiente actualización.
- **Nombre del sitio (QA-29):** el sitio de pruebas pasa a llamarse **testing** en 05 y 06, como lo llama el dueño.

---

## 1. Para el dueño

### QA-31. Datos del primer gerente y entrega de la contraseña temporal

- **Origen:** QA-23 (el script de carga inicial genera el primer gerente y el técnico conoce la contraseña temporal); 01 RF-ACC-10; 05 DA-18; 06 PRO-10.
- **Problema:** para preparar la carga inicial de producción, el técnico necesita el **nombre** y el **nombre de usuario** del primer gerente. Además hay que acordar cómo le entrega la contraseña temporal al gerente. Esa contraseña sirve hasta que el gerente la cambia en su primer ingreso, así que no debería viajar por un canal donde quede a la vista de otros (por ejemplo, un grupo de mensajería).
- **Cómo se protege la contraseña** (05 DA-18):
  - el técnico la genera al azar, con al menos 16 caracteres;
  - en el repositorio de código se guarda **solo una versión cifrada que no se puede revertir** (hash), nunca la contraseña;
  - el gerente la cambia en su primer ingreso (RF-ACC-09), y desde ese momento el técnico ya no la conoce.
- **Preguntas:**
  1. ¿Quién es el primer gerente (nombre) y con qué nombre de usuario va a entrar?
  2. ¿Por qué canal le entrega el técnico la contraseña temporal?
- **Propuesta para la pregunta 2:** un mensaje directo al gerente, que el gerente borra después de su primer ingreso. El primer ingreso se hace el mismo día de la entrega (06 PRO-10, paso 3).
- **Responde:** dueño. **Bloquea:** la carga inicial de producción. No bloquea la prueba técnica: testing usa un gerente que define el técnico.
- **Documentos afectados:** ninguno, si se aceptan las propuestas. El nombre y el usuario van solo en el script, no en la documentación.

---

## 2. Para el analista funcional

### QA-30. Filas desplazadas en 04 §4

- **Tipo:** mantenimiento. No cambia el significado.
- **Dónde:** 04 (1.4.1). La tabla de §4 Volúmenes estimados termina en "Cuentas abiertas a la vez". Las filas "Productos activos en la carta", "Banquetas en la barra" y "Conservación de datos" quedaron sueltas al final del documento, después del texto de §5 Datos iniciales, y fuera de cualquier tabla. Al agregar §5, quedó insertada en medio de la tabla de §4.
- **Propuesta:** devolver las tres filas a la tabla de §4, en una versión de parche de 04.
- **Responde:** analista. **Bloquea:** nada.
- **Documentos afectados:** 04.
