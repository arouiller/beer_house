# Juan Griego Beer House — Respuesta del desarrollador al pedido de versión funcional

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador) | Respuesta a [pedido_version_funcional_beer_house.md](pedido_version_funcional_beer_house.md) (1.2.1), §7: orden de construcción, entregas parciales en testing, estimación y consultas DV-01 a DV-05. |

---

**Documentos revisados:** pedido (1.2.1), 01 (1.11.0), 02 (1.11.0), 03 (1.6.0), 04 (1.5.0), 05 (1.7.2), la [entrega de prototipos 2](entrega_prototipos2_diseno_beer_house.md) (1.2.1) y las [respuestas del analista](respuestas_analista_prototipos2_beer_house.md) (1.1.0).

**Resumen:**
- Acepto el alcance tal como está.
- Lo construyo en **cinco etapas**. Cada una se publica en testing y se puede mostrar sin esperar al resto.
- Estimación: **unos 15 días hábiles**.
- Hay cinco consultas. Ninguna frena el comienzo: las dos primeras hacen falta antes de la etapa 4.

## 1. Orden de construcción y qué se puede ver en testing

Cada etapa termina con `npm run verificar` y la publicación en `testing` (05 §9.4). Al terminar cada una aviso qué se puede probar. Los números de paso son los de la prueba del dueño (pedido §4.1).

| Etapa | Qué incluye | Qué se puede probar en testing | Días hábiles |
|-------|-------------|--------------------------------|:------------:|
| **1. Base y acceso** | <ul><li>Tablas y migraciones del modelo completo (05 §6.3).</li><li>Carga inicial de testing (n.º 21).</li><li>Sesiones en MySQL: cierre por inactividad, límite de intentos y cierre de la sesión anterior del mismo navegador (05 §8).</li><li>Permisos por rol activo (n.º 19) y auditoría (n.º 20).</li><li>Formato de errores y rechazos por datos desactualizados (n.º 17).</li><li>Infraestructura de la actualización automática (n.º 16).</li><li>Colores de `ux/prototipos_2/estilos.css` y tipografías servidas desde el propio dominio (QA-17).</li><li>CU-01, CU-02 y CU-03, con el menú del usuario.</li><li>En `src/shared`: importes, descuentos y permisos, con sus pruebas.</li></ul> | Pasos **1** y **11**: entrar con el gerente de testing, crear al mozo, al barman y al cocinero, que eligen su contraseña, y cambiar de rol. | 3 |
| **2. Carta** | <ul><li>CU-04, sin fotos.</li><li>CU-05, con "Deshacer" como operación inversa.</li><li>CU-06: la carta QR real, en lugar de la del esqueleto.</li></ul> | Paso **2**, y la mitad de carta QR del paso **9**. | 2,5 |
| **3. Operación de la noche** | <ul><li>CU-08 y el panel de la jornada, con el resumen de caja (RF-CAJ-03).</li><li>CU-09: listado de mesas, cuentas de barra y detalle de cuenta.</li><li>CU-10: toma de pedido, con borrador en el dispositivo y confirmación idempotente (n.º 18).</li><li>CU-11: comandas de barra y cocina, con Wake Lock (n.º 22).</li><li>CU-12 y CU-13, con anulación parcial.</li></ul> | Pasos **3 a 10**: el recorrido completo de pedidos, comandas y entregas, con dos dispositivos y el conflicto de la misma mesa. | 5 |
| **4. Cobro y caja** | <ul><li>CU-16, con descuentos combinados y varios medios de pago.</li><li>CU-20.</li><li>CU-18, con el arqueo.</li></ul> | Pasos **12 a 15**. Con esto está toda la prueba. | 3 |
| **5. Cierre** | <ul><li>Recorrido de punta a punta automático con el guion de §4.1 (Playwright, en tamaño de celular).</li><li>Pruebas de concurrencia.</li><li>Corrección de lo que aparezca al recorrer.</li><li>Aviso al dueño para su prueba.</li></ul> | La prueba completa del dueño. | 1,5 |

**Por qué este orden:**
- No se puede probar nada sin usuarios y permisos, y no hay pedidos sin carta.
- El cobro va al final porque depende de cuentas con ítems. Su cálculo, en cambio, se escribe y se prueba en la etapa 1, en `src/shared`. Así es lo primero que queda cubierto, con los ejemplos de los documentos:
  - $ 10.000 entre 3;
  - $ 20.000 con una ronda de $ 5.000 invitada y 10 %, que da $ 13.500;
  - $ 38.000 − $ 6.000 − 10 %, que da $ 28.800.

**Pruebas automáticas:** cada etapa suma sus pruebas, que se corren contra MariaDB 11.8.9, como en el hosting:
- unitarias de las reglas;
- de integración de cada servicio contra la base;
- de concurrencia: misma mesa, cobro doble, preparar un ítem anulado.

El recorrido de punta a punta de la etapa 5 sigue los 15 pasos de §4.1.

## 2. Estimación

**Unos 15 días hábiles** de desarrollo, contados desde el lunes 2026-11-30. La versión completa quedaría para la prueba del dueño hacia el **viernes 2026-12-18**.

- Es una estimación. Si una etapa se corre, aviso al terminar la anterior.
- No incluye el tiempo de la prueba del dueño ni las correcciones que surjan de ella.
- Las consultas DV-01 y DV-02 hacen falta antes de la etapa 4, hacia el 2026-12-11. Si no están respondidas, sigo con la propuesta y lo indico.

## 3. Lo que falta o sobra en §2

- **Falta nombrar el detalle de la cuenta.** El pedido deja fuera CU-15, porque dividir no entra (§3), pero CU-15 también incluye **consultar la cuenta** (RF-ATE-06), que hace falta para todo el recorrido. Lo incluyo: el detalle de cuenta entra y la división no.
- **Falta nombrar el panel de la jornada** con el resumen de caja (RF-CAJ-03). Lo incluyo dentro de CU-08 y CU-18, porque es la pantalla de inicio del gerente.
- **No sobra nada.** Wake Lock, el cambio de rol y la auditoría son poco trabajo una vez que está la base.

## 4. Consultas

### DV-01. Ítems sin entregar en una cuenta ya cobrada

- **Para:** analista, con el dueño.
- **Dónde:**
  - RN-09: cobrar con ítems sin entregar pide confirmación, y esos ítems "se consideran consumidos";
  - RF-COB-05 y RN-10: una cuenta Cobrada "deja de admitir cambios".
- **Problema:** si el mozo cobra una mesa con una hamburguesa todavía en cocina, la regla actual impide que el cocinero la marque Lista y que el mozo la marque Entregada. Esa hamburguesa queda en la comanda para siempre.
- **Propuesta:**
  - En una cuenta Cobrada **se siguen permitiendo los cambios de preparación y entrega** de sus ítems: En preparación, Listo y Entregado. No cambian ningún importe.
  - Siguen bloqueados los cambios que alteran la cuenta: pedidos nuevos, anulaciones, descuentos y nombre.
  - La comanda muestra esos ítems con la marca "cobrada".
  - Al **cerrar la jornada**, las comandas muestran solo la jornada abierta, así que los que hayan quedado sin entregar dejan de verse.
- **Afecta:** 01 RN-10 y RF-COB-05; 02 CU-11, CU-12 y CU-16 2a.

### DV-02. Disponibilidad del producto y de sus presentaciones

- **Para:** arquitecto.
- **Dónde:**
  - 04 tiene `disponible` en PRODUCTO y en PRESENTACION;
  - 05 §6.3 dice que el producto agotado "porque todas sus presentaciones lo están se calcula al mostrarlo";
  - el prototipo de Carta tiene un interruptor del producto entero, y el de Disponibilidad tiene un botón por presentación.
- **Problema:** no está dicho qué guarda el interruptor del producto entero. Si marca todas sus presentaciones como agotadas, al volver a habilitarlo no se sabe cuáles estaban agotadas antes por separado.
- **Propuesta:** se mantienen **las dos marcas**.
  - El interruptor del producto cambia solo `producto.disponible`. Los botones de presentación cambian solo la suya.
  - Un producto se muestra agotado si su marca está apagada **o** si todas sus presentaciones activas están agotadas. Eso se calcula al mostrarlo, como dice §6.3.
  - Una presentación se puede pedir solo si las dos marcas están encendidas.
  - "Deshacer" invierte exactamente la marca que se tocó.
- **Afecta:** 05 §6.3, para aclararlo.

### DV-03. Datos del sitio de testing para la prueba del dueño

- **Para:** arquitecto, con el dueño.
- **Problema:**
  - 05 DA-18 permite cargar en testing datos inventados, "por ejemplo, una carta de prueba", pero el paso 2 de la prueba pide que el gerente cargue la carta.
  - Además, si la prueba hay que repetirla desde cero, el técnico no puede vaciar la base de testing sin el panel.
- **Propuesta:**
  - La carga inicial de testing trae solo lo de 04 §5: roles, el gerente de testing, medios de pago, sectores, 12 mesas y configuración. **Sin carta ni otros usuarios**, así el dueño hace la prueba como la haría en producción.
  - Los datos del gerente de testing se los paso al dueño por mensaje directo, no por el repositorio.
  - Si hace falta empezar de cero, el dueño vacía la base de testing desde el panel y la carga inicial corre de nuevo sola. Necesitaría un procedimiento nuevo en 06.
- **Afecta:** 05 DA-18; 06, con un procedimiento nuevo si se acepta.

### DV-04. Opciones de Administración que no entran en esta versión

- **Para:** diseñador.
- **Dónde:** entrega de prototipos 2, §3: "Administración" abre Usuarios, Carta, Mesas y sectores, Medios de pago y Configuración.
- **Problema:** Mesas y sectores, Medios de pago y Configuración quedan fuera (pedido §3).
- **Propuesta:** **no mostrarlas** en esta versión, en lugar de mostrarlas deshabilitadas. Se agregan cuando entren.
- **Afecta:** nada en los documentos.

### DV-05. Orden alfabético de los productos (P-17)

- **Para:** arquitecto, solo para que lo sepa.
- **Cómo lo hago:** el orden de los productos sale de **una sola función** en `src/shared`, que usan la toma de pedidos, la carta QR y la pantalla de carta del gerente. El orden alfabético no distingue mayúsculas ni acentos.
- **Si P-17 pasa a orden manual:** se agrega la columna `orden` en una migración, se cambia esa función y se agregan las flechas en la pantalla de carta.

## 5. Mientras tanto

- **VP-06:** reviso el diagnóstico de testing después de la primera ejecución del cron, el 2026-11-29 a las 12:00 UTC, y registro el resultado.
- **VP-02 y VP-05:** las mido durante la etapa 3. La carga de VP-05 tiene más sentido con pantallas reales que hagan consultas.
