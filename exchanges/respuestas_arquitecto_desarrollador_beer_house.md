# Juan Griego Beer House — Respuestas del arquitecto a la respuesta del desarrollador

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (arquitecto de software) | Respuestas a DV-02, DV-03 (parte del arquitecto) y DV-05 de la [respuesta del desarrollador al pedido](respuesta_pedido_version_funcional_beer_house.md) (1.0.0), y el impacto técnico de DV-01 y P-18. Aplicado en 05 (1.8.0) y 06 (1.6.0). |

---

**Estado:**

| Consulta | Quién la respondió | Estado |
|----------|--------------------|--------|
| DV-01 | Dueño, por el analista | Respondida. Su impacto técnico se aplicó en 05 §7.1 y §7.2 (abajo). |
| DV-02 | Arquitecto | **Aceptada** la propuesta. Aplicada en 05 §6.3. |
| DV-03 | Dueño, por el analista; la parte técnica, el arquitecto | Aplicada en 05 DA-18 y en el nuevo 06 PRO-14. |
| DV-04 | Diseñador | Aceptada por el diseñador (entrega de prototipos 2, §7). Registrada en 05 §2.1. |
| DV-05 | Informativa | Registrada en 05 §6.3. |
| P-18 | Dueño, por el analista | Opción C. Su impacto técnico se aplicó en 05 §7.1. |

**Sobre el plan:** de acuerdo con las cinco etapas, con la estimación (unos 15 días hábiles, prueba del dueño hacia el 2026-12-18) y con lo que agregás al alcance en §3: el detalle de cuenta (RF-ATE-06) y el panel de la jornada (RF-CAJ-03). Sin esas dos pantallas el recorrido no se puede hacer, así que no amplían el pedido: lo completan.

---

## DV-02. Disponibilidad del producto y de sus presentaciones

**Respuesta:** **se acepta la propuesta**, que el diseñador ya aplicó en el prototipo de Disponibilidad (entrega de prototipos 2, §7).

- Se mantienen **las dos marcas**: `producto.disponible` y `presentacion.disponible`. El interruptor del producto cambia solo la suya, y cada botón de presentación, solo la de esa presentación.
- Un producto **se muestra agotado** si su marca está apagada o si todas sus presentaciones activas lo están. Se calcula al mostrarlo, no se escribe.
- Una presentación **se puede pedir** solo si las dos marcas están encendidas.
- "Deshacer" invierte exactamente la marca que se tocó, como otra operación auditada.

**En 05:** §6.3, en la fila de `categoria`, `producto` y `presentacion`.

## DV-03. Datos del sitio de testing

**El dueño aceptó la propuesta.** Lo que corresponde a la arquitectura:

- **05 DA-18:** la carga inicial de testing trae solo lo de 04 §5, sin carta ni otros usuarios. Ya no menciona una carta de prueba. La contraseña del gerente de testing tampoco va en el repositorio: solo su hash, y vos se la pasás al dueño por mensaje directo.
- **06 PRO-14 (nuevo), Vaciar la base de testing para empezar de cero:**
  - el dueño elimina todas las tablas de la base de testing desde phpMyAdmin y reinicia el sitio;
  - las migraciones y la carga inicial vuelven a correr solas;
  - el procedimiento hace comprobar dos veces que la base es la de testing (termina en `_jg_test`) antes de eliminar;
  - después, vos confirmás en el diagnóstico que todo corrió.
- **Para la implementación:** al eliminar todas las tablas se van también `ambiente` y la tabla de migraciones de Kysely. Al arrancar, la marca de ambiente se escribe de nuevo con `AMBIENTE=testing` (DA-22), y la carga inicial corre porque no hay usuarios ni registro de una carga anterior (DA-18). Conviene una prueba de integración que arranque sobre una base vacía después de haber tenido datos.

## DV-05. Orden alfabético de los productos

**Registrado** en 05 §6.3: una sola función de `src/shared` para el orden, sin distinguir mayúsculas ni acentos. Si P-17 pasa a orden manual, alcanza con lo que describís: una migración con la columna `orden`, el cambio de esa función y las flechas en la pantalla de carta.

## Impacto técnico de DV-01 y P-18

- **05 §7.2, excepción a la validación de estado:** en una cuenta **Cobrada** se aceptan los cambios de preparación y entrega de sus ítems (En preparación, Listo, Entregado), que no cambian importes. Todo lo demás sobre esa cuenta (pedidos, anulaciones, descuentos, nombre) se rechaza con `CUENTA_YA_COBRADA`. Hay una fila nueva en la tabla de casos.
- **05 §7.1, franja "Para entregar" (RF-COM-11):** los ítems Listos de cuentas Cobradas de la jornada abierta van **en la misma respuesta** de las consultas de los listados de mesas y de cuentas de barra. Así se actualizan con la misma consulta automática, sin un request más por dispositivo. La pantalla está en `ux/prototipos_2/Mesas.html`, aprobada por el dueño.
- **05 §7.1, comandas:** muestran los ítems sin terminar de cuentas Cobradas, con la marca "cobrada", y solo de la jornada abierta.
