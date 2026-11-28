# Juan Griego Beer House — Consultas de arquitectura, quinta ronda

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (arquitecto de software) | Quinta ronda, a partir de las [respuestas del desarrollador](respuestas_arquitectura_ronda1_desarrollador_beer_house.md) (1.0.0) y de las respuestas de la ronda 4 (1.1.0). Reúne en una consulta los pedidos del desarrollador al dueño, para que no queden fuera del circuito de respuestas. |

---

**Documentos revisados:** 00 Índice (1.2.13), 01 Requerimientos (1.9.0), 02 Casos de uso (1.10.0), 03 Flujos operativos (1.6.0), 04 Modelo conceptual (1.4.4), 05 Arquitectura (1.5.0), 06 Procedimientos en el hosting (1.3.1), respuestas de la ronda 4 (1.1.0) y del desarrollador (1.0.0).

## Resumen

| Destinatario | Consultas | Bloquean |
|--------------|-----------|----------|
| Dueño | QA-34 | El inicio del trabajo del desarrollador (fase A) |

Con esta ronda no queda ninguna consulta de arquitectura pendiente de las rondas anteriores.

**Qué cambió en la arquitectura** (05, versión 1.5.0): el desarrollador confirmó todas las tecnologías y va a hacer la prueba técnica. Se incorporaron sus observaciones O-1 a O-5, todas técnicas y sin efecto para el dueño. Solo GitHub Actions (O-6) necesita la aprobación del dueño.

---

## 1. Para el dueño

### QA-34. Lo que necesita el desarrollador para empezar

- **Origen:** [respuestas del desarrollador](respuestas_arquitectura_ronda1_desarrollador_beer_house.md), §4; 05 DA-21, §12; 06 PRO-01.
- **Pedidos y preguntas:**

  | # | Pedido | Para qué | Bloquea |
  |---|--------|----------|---------|
  | 1 | ¿Se agrega al desarrollador como **colaborador con permiso de escritura** en el repositorio `arouiller/beer_house` de GitHub? | Subir el esqueleto y crear las ramas `testing` y `produccion`. El repositorio sigue siendo del dueño, y es la cuenta que se conecta a Hostinger. | Todo el trabajo del desarrollador |
  | 2 | ¿Se aprueba **GitHub Actions** en el repositorio? | Con cada versión que sube el técnico, GitHub compila el sistema y corre las pruebas automáticamente. Si algo falla, **avisa por correo**, que es un aviso que Hostinger no da. Según el desarrollador, entra en los minutos gratuitos de GitHub para repositorios privados. | Nada. Si no se aprueba, esa verificación se hace solo en la computadora del técnico. |
  | 3 | Una **sesión por llamada** para crear los dos sitios (06 PRO-01 a PRO-05), cuando el técnico avise que el esqueleto está listo. ¿Hay preferencia de día u horario? | Crear los sitios, sus bases, sus variables y las tareas automáticas. Si alcanza el tiempo, también las pruebas VP-10 y VP-11. | Las verificaciones con los sitios creados |
  | 4 | **Una fecha** para probar con las tablets de barra y cocina, durante unas 6 horas, con el local cerrado. | Verificar que las pantallas de comandas se actualizan solas y que no se apagan (VP-09). | Solo VP-09 |

- **Propuesta:** sí a los pedidos 1 y 2. Los pedidos 3 y 4 se coordinan por el canal habitual (QA-25).
- **Responde:** dueño. **Bloquea:** el pedido 1, el inicio del trabajo del desarrollador.
- **Documentos afectados:** 05 (DA-21, §12) según el pedido 2. Ninguno para los demás.
