# Juan Griego Beer House — Entrega del diseñador: prototipos 3, operatoria 2.0.0

## Control de versiones

| Versión | Fecha      | Autor                 | Cambio |
|---------|------------|-----------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (diseñador UX) | Prototipos de la operatoria 2.0.0 pedidos en el [aviso del analista](cambio_operatoria_2_0_beer_house.md) (1.1.0), §4. Respuesta a QA-39 de la [ronda 6](consultas_arquitectura_ronda6_beer_house.md). Pendiente de aprobación del dueño. |
| 1.0.1   | 2026-11-29 | Claude (diseñador UX) | El dueño aprueba los prototipos, incluidos los nombres, el orden de las franjas, el acceso "Usar el crédito", el cobro sin elección automática cuando el último pedido ya está pagado y los motivos para anular un pago (§4). |
| 1.1.0   | 2026-11-29 | Claude (diseñador UX) | Reporte de anulaciones, devoluciones y descuentos (RF-REP-05), pedido por el analista en sus [respuestas](respuestas_analista_prototipos3_beer_house.md), §5 (nueva §6). Consulta D-8. Pendiente de aprobación del dueño. |
| 1.1.1   | 2026-11-29 | Claude (diseñador UX) | El dueño aprueba el reporte y acepta la propuesta de D-8. |
| 1.2.0   | 2026-12-03 | Claude (diseñador UX) | Mesas con nombre y alias (P-25), pedidas en el [pedido de mesas con nombre](pedido_mesas_con_nombre_beer_house.md) (1.0.1), §4 (nueva §7). Pendiente de aprobación del dueño. |
| 1.2.1   | 2026-12-03 | Claude (diseñador UX) | El dueño aprueba las mesas con nombre y el alias (§7). |

---

**Para:** el desarrollador, el arquitecto (QA-39, §3) y el analista (§4). **Lo aprueba:** el dueño. **Estado:** aprobado por el dueño el 2026-11-29 (1.0.1); el reporte de §6 también (1.1.1), y las mesas con nombre de §7 el 2026-12-03 (1.2.1).

**Documentos revisados:** 01, 02, 03 y 04 en 2.1.0; el aviso de cambio de operatoria (1.1.0); las consultas (1.1.0) y las respuestas (1.0.0) de la ronda 6.

## 1. Qué se entrega

Las pantallas están en [ux/prototipos_3/](../ux/prototipos_3/index.html). Se abren con doble clic, sin servidor. **Mandan los documentos** donde no coincidan. Lo que no está en prototipos 3 sigue como en prototipos 2.

| Pedido del aviso (§4, diseñador) | Pantalla | Archivo |
|----------------------------------|----------|---------|
| 1. Confirmación del pedido | Confirmar pedido | `Pedido.html`; con `?bebidas=false`, solo comida |
| 2. Franja "Para preparar en barra" junto a "Para entregar" | Mesas y barra | `Mesas.html`; con `?franjas=solo barra` o `ninguna` |
| 3. Listado de mesas con saldo y crédito | Mesas y barra | `Mesas.html` |
| 4. Detalle de cuenta | Detalle de cuenta | `Cuenta.html` |
| 5. Pago por ítems | Hoja "Cobrar" del detalle | `Cuenta.html`, botón Cobrar, o `?accion=pagar-pedido` |
| 6. Cierre de cuenta | Hoja "Cerrar cuenta" del detalle | `Cuenta.html`, botón Cerrar cuenta |
| 7. Anulación de un ítem pagado | Hoja "Anular" del detalle | `Cuenta.html`, ⋯ de un ítem |
| 8. Anular un pago, y corregir su medio (CU-24) | Hojas del pago | `Cuenta.html`, ⋯ de un pago |
| 9. Pantallas que se quitan o cambian | Comandas de cocina; dividir; "cerrada" | `Comanda.html`; hoja Dividir de `Cuenta.html` |
| 10. Inicio del Mozo | Mesas y barra | `Mesas.html` |

**Los números cierran entre pantallas.** La Mesa 4 tiene los mismos importes en el listado y en el detalle: consumido $ 36.300, pagado $ 13.400, crédito $ 3.000 y saldo $ 25.900. El detalle está programado con las fórmulas de 04 §3. Lo probé con un guion automático que recorre los ejemplos de los documentos y da los resultados esperados:
- pago de 1 de 3 empanadas con $ 1.000 de descuento: $ 1.466,67 (QA-37);
- anulación de una pinta pagada con devolución (QA-36);
- un pago bloqueado y su corrección de medio (QA-38);
- cierre con 10 % sobre la cuenta y devolución del crédito sin usar.

## 2. Decisiones de diseño

### 2.1 Mesas y barra (inicio del Mozo)

- **Mesas y cuentas de barra en el mismo listado**, con dos pestañas arriba: "Mesas" y "Barra · 3". El Mozo atiende las dos cosas, y las franjas son las mismas. Así no hay que elegir cuál es la pantalla de inicio.
- **Cada mesa ocupada** muestra lo que más se pregunta en el salón:
  - en grande, **"Debe $ 25.900"**, o **"Pagó todo"** en verde agua si el saldo es $ 0;
  - debajo, el consumido y el tiempo abierta;
  - las marcas "A favor $ 3.000" (crédito), "1 listo" y "Pidió la cuenta".
- **Cómo conviven las dos franjas** (pedido 2 del aviso):
  - **Orden:** primero "Para preparar en barra", porque espera a que alguien actúe; después "Para entregar".
  - **Colores distintos:** ámbar para barra y verde agua para entregar, el color de "listo" en todo el sistema.
  - **Cada una tiene su contador y se pliega.** Si están las dos, "Para entregar" arranca plegada, para que el listado no quede debajo del pliegue en el celular. Si hay una sola, arranca abierta.
  - **Barra:** "Mesa 4: 2 × Pinta IPA", con quién la cargó, hace cuánto y la observación, y el botón **"Entregada"**. Si otro mozo ya la entregó, el aviso lo dice: "Martín ya la entregó hace un momento. No hace falta prepararla." (CU-12 3b).
  - **Entregar:** igual que en prototipos 2, con "(cerrada)" en lugar de "cobrada".
- **Mesa libre:** lleva directo a cargar el pedido, como antes.

### 2.2 Confirmar pedido

- Antes de confirmar, el borrador muestra **a dónde va cada ítem**:
  - "Va a la cocina";
  - "La servís vos ahora";
  - "Va a 'Para preparar en barra'", si se desmarca "Ya entregado".
- **"Ya entregado"** es una casilla grande, marcada por defecto, y solo aparece si hay bebidas. Su texto cambia según esté marcada o no, para que se entienda qué pasa con las bebidas.
- **Después de confirmar:** un resumen ("3 bebidas: entregadas; 1 de comida: en la comanda de cocina") y la pregunta "¿El cliente paga ahora?", con dos botones:
  - **"Cobrar este pedido · $ 25.400"**, que abre el cobro con esos ítems ya elegidos;
  - "No, sigue abierta".
- Si se confirmó con "Ya entregado", un recordatorio dice "Serví las bebidas ahora".
- El paso de elegir productos no cambia: es el de prototipos 1.

### 2.3 Detalle de cuenta

- **Arriba, los cuatro importes de RF-ATE-06:** consumido, pagado y crédito (este último solo si hay), y el **saldo pendiente** en grande, en ámbar.
- **Ítems en dos grupos, "Sin pagar" y "Pagados".** El primero es el que se usa para cobrar. Cada ítem muestra:
  - su estado: Pendiente, En preparación, Listo para entregar, Entregado o "Para preparar en barra";
  - su descuento, con la marca "a cuenta" si se hizo después de pagarlo;
  - en los pagados, el número de pago.
- **"Marcar entregado"** aparece a la vista en los ítems listos. Las demás acciones de un ítem están en su menú ⋯: descontar y anular.
- **Pagos registrados**, con hora, quién lo cobró, medios e ítems. Desde su menú ⋯ se anula el pago o se corrige el medio. Las devoluciones en efectivo se listan debajo, en rojo.
- **Anulados:** plegados al final ("Ver anulados (1)"), con el motivo.
- **Botones fijos abajo:** "+ Pedido", **"Cobrar"** y "Cerrar cuenta". Si la cuenta no tiene ítems vigentes ni dinero cobrado sin devolver, "Cerrar cuenta" pasa a ser **"Cerrar cuenta sin consumo"** (DV-07).
- **Arriba, "Dividir":** el saldo en partes iguales, con los centavos de QA-06. Ahí mismo se marca **"Pidió la cuenta"** (CU-15, paso 5).

### 2.4 Cobrar (pago por ítems)

- **Hoja que sube desde abajo** sobre el detalle, con los ítems sin pagar y una casilla en cada uno.
- **Viene elegido el último pedido** (RF-COB-01). Si el último pedido ya está pagado, no viene nada elegido. Hay atajos: "Último pedido", "Todo lo sin pagar" y "Ninguno".
- **Pago parcial:** en un ítem elegido de más de una unidad aparece "Paga [−] 2 [+] de 3". El importe se recalcula con el descuento repartido (QA-37).
- **Descuento por ítem** desde la misma hoja ("Aplicar descuento"), con los motivos aprobados.
- **Medios:** como en el cobro de prototipos 2, con vuelto, más el medio **"Crédito de la cuenta · $ 3.000"** cuando hay crédito.
  - El mozo decide si lo usa. Para que no se olvide, un aviso verde dice "Tiene $ 3.000 a favor" y ofrece **"Usar $ 3.000 de crédito"**, que lo carga junto con efectivo por el resto.
  - Si se intenta usar más crédito del que hay, no deja confirmar.
- **Al confirmar:** un aviso dice "Pago registrado: $ 9.000. La cuenta sigue abierta", y los ítems pasan a "Pagados".

### 2.5 Cerrar cuenta

- **Aviso de ítems sin entregar** (RN-09). Aparece solo acá, no al cobrar a cuenta.
- **Resumen:** consumido, pagado a cuenta, crédito a favor y sin pagar.
- **Descuento sobre la cuenta, opcional:** "Sin descuento", "%" o "$ importe", con motivo. La pantalla aclara que se calcula sobre todo lo consumido, pagado o no.
- **"A cobrar ahora"** en grande y, si corresponde, una franja roja **"Devolver en efectivo $ 3.000"** que dice de dónde sale: "crédito sin usar", "descuento mayor a lo que faltaba", o los dos.
- **Medios** solo si queda saldo, con el mismo acceso "Usar el crédito".
- **El botón dice lo que va a pasar:** "Cerrar cuenta y cobrar $ 14.090", o "Cerrar cuenta" si no queda saldo.
- **Pantalla final:** "Cuenta cerrada", con **"Devolvé en efectivo $ X"** y "Vuelto a entregar" en grande, y la nota de que los ítems sin entregar siguen en la cocina y aparecen en "Para entregar".

### 2.6 Anular un ítem

- **Motivos rápidos** de CU-13: Error de carga, Cambió de idea, Producto agotado, Mal tirada y Otro.
- **Cantidad a anular** con [−] [+], si el ítem tiene más de una unidad.
- **Qué le pasa a la cocina o a la barra:** "La cocina recibe un aviso: ya estaba listo", o "Sale de la franja 'Para preparar en barra'".
- **Si está pagado**, dos opciones grandes con su explicación:
  - "Devolver en efectivo. Sale de la caja ahora, aunque haya pagado con otro medio."
  - "Dejar a cuenta. Queda como crédito para lo próximo que pida. Lo que no use se le devuelve al cerrar."
  - El importe es el de QA-36. Si se descontó el descuento a cuenta, una línea lo explica.
- **El botón resume lo que va a pasar:** "Anular 1 unidad y devolver $ 5.200".

### 2.7 Anular un pago y corregir el medio

- **El menú ⋯ de un pago** ofrece primero **"Corregir el medio de pago"**, que es el caso más común, y después "Anular el pago…".
- **Anular:** dice qué pasa ("Vuelven a quedar sin pagar: 2 × Pinta IPA"), pide motivo y recuerda: "¿Solo se equivocó el medio? Mejor corregí el medio de pago".
- **Pago que no se puede anular (QA-38):** la hoja explica por qué, nombrando el ítem ("1 × Pinta IPA se anuló después de pagarlo…"), y el botón pasa a ser **"Corregir el medio de pago"**.
- **Corregir:**
  - muestra el importe fijo del pago y los medios de antes;
  - el editor de medios exige sumar el importe;
  - **no deja guardar si los medios quedaron iguales a los registrados**.
  - Si parte se pagó con crédito, una nota dice que esa parte no se corrige (CU-24 3b), y el editor pide solo el resto.

### 2.8 Comandas de cocina (QA-39)

Ver la respuesta en §3. Además:
- la marca **"cerrada"** reemplaza a "cobrada";
- el aviso de anulación es una franja roja arriba, con el estado en que estaba el ítem en una etiqueta y el botón "Entendido";
- se mantienen "Disponibilidad" y "Cambiar de usuario" en la cabecera;
- ya no hay comanda de barra.

## 3. QA-39. Comanda de cocina con ítems separados y anulaciones

- **Respuesta:** **sí, se acepta la propuesta**, con estos detalles de pantalla:
  - **Una línea por ítem y estado.** Las partes de un mismo ítem en el mismo estado se ven como una sola línea, con la cantidad sumada: "3 × Empanada de carne". Si las partes están en estados distintos, se ven dos líneas, cada una con su botón: "1 × Hamburguesa Clásica · Listo" y "1 × Hamburguesa Clásica · En preparación". Cuando vuelven a coincidir, se juntan solas.
  - **El botón de una línea agrupada cambia todas sus partes juntas.** El cocinero no necesita saber que el ítem se separó por un pago.
  - **El aviso de anulación es el mismo en cualquier estado** y lleva el estado en una etiqueta: "Mesa 7: anulado 1 × Hamburguesa Doble cheddar · **ya estaba lista**". Si estaba lista, agrega "No la entregues".
  - **Si ya estaba Entregado, no hay aviso**, como propone el arquitecto.
  - **Una anulación parcial** avisa solo la cantidad anulada ("anulado 1 × …"), y la línea queda con la cantidad que sigue.
- **Prototipo:** `Comanda.html`. El pedido de Mesa 4 muestra las dos hamburguesas en estados distintos y las empanadas juntas. Si se marca Lista la segunda hamburguesa, las dos se juntan en una línea.

## 4. Para el analista

No hay consultas que frenen. Son tres notas, dos de ellas pedidos chicos:

- **Motivos para anular un pago y corregir el medio:** CU-23 y CU-24 dan un solo ejemplo. En el prototipo propuse "Se registró otro medio", "Error de carga" y "Otro", que pide escribirlo. **El dueño los aprobó (1.0.1).** Para el analista: pasarlos a CU-23 y CU-24, como se hizo con los motivos de descuento en RF-COB-10.
- **"Pidió la cuenta"** (RF-ATE-10): quedó en la hoja Dividir, como dice CU-15, paso 5. Si el dueño lo usa mucho, conviene un botón en la cabecera de la cuenta.
- **El rol Barman ya no existe.** En prototipos 2 hay dos ejemplos que lo nombran y quedan desactualizados con la 2.0.0, aunque el diseño no cambia:
  - el menú del usuario de Sofía, con Mozo y Barman;
  - Disponibilidad con `?rol=barman`, que pasa a ser la del Mozo, con los productos de barra.

## 5. Lo que queda igual

Usuarios, carta, disponibilidad (salvo el nombre del rol), carta QR, elegir contraseña, menú del usuario, panel de la jornada, arqueo y reportes siguen como en prototipos 1 y 2. El reporte de anulaciones, devoluciones y descuentos (RF-REP-05) se rehízo en prototipos 3 (§6, 1.1.0). Las otras pestañas de reportes siguen como en `prototipos_1/Reportes.html`, donde "cuentas cobradas" pasa a ser "cuentas cerradas".

## 6. Reporte de anulaciones, devoluciones y descuentos (1.1.0)

- **Prototipo:** `ux/prototipos_3/Reportes.html`. Reemplaza la pestaña "Anulaciones y descuentos" de prototipos 1, que solo tenía ítems anulados y descuentos.
- **Qué incluye**, según 01 RF-REP-05: ítems anulados, cuentas anuladas (incluidas las cerradas sin consumo), pagos anulados, correcciones de medio, devoluciones en efectivo, créditos generados y descuentos de cortesía, con hora, cuenta, detalle, motivo, usuario con su rol e importe.
- **Resumen arriba, en recuadros que filtran:** ítems anulados, devuelto en efectivo (en rojo: salió de la caja), crédito generado (en verde agua: quedó a favor del cliente), descuentos, pagos anulados, correcciones de medio y cuentas anuladas. Al tocar uno, la tabla muestra solo ese tipo.
- **Un solo listado, en orden de hora**, con una etiqueta de color por tipo y una columna **"Efecto"** que dice qué pasó con la plata:
  - "Devuelto en efectivo";
  - "Quedó a cuenta";
  - "Sus ítems volvieron a sin pagar";
  - "Cambia el medio en caja";
  - "Sin pagar: no hubo dinero".
  Así no hace falta una columna para devoluciones y otra para créditos.
- **Cómo se ven los dos casos que piden columna aparte:**
  - **Las devoluciones** salen de dos lugares. La de una anulación va en la fila del ítem anulado, con el efecto "Devuelto en efectivo". La del cierre (crédito sin usar o descuento mayor a lo que faltaba) va en una fila propia, "Devolución al cerrar". El recuadro "Devuelto en efectivo" suma las dos.
  - **Una corrección de medio** muestra el antes y el después ("Pago 1: QR $ 10.400 → Efectivo $ 10.400").
- **En cada ítem anulado, el estado en que estaba** ("ya estaba entregado · pagado"), en ámbar si ya estaba listo o entregado. Es lo que el dueño quiere controlar: algo que se sirvió y se anuló (RN-08).
- **Filtro por usuario**, y abajo una tabla **"Por usuario"** con:
  - ítems anulados;
  - ítems ya entregados al anular;
  - devuelto en efectivo;
  - descuentos;
  - pagos anulados o corregidos.
- Se elige la jornada. El rango de jornadas de CU-19 se resuelve con el mismo selector de las otras pestañas.

### D-8. ¿El reporte de anulaciones muestra la jornada abierta?

- **Para:** analista, con el dueño.
- **Problema:** CU-19 dice "solo cuentas cerradas", una regla pensada para las ventas. Para este reporte no está dicho. Si solo muestra cuentas cerradas, el gerente no ve durante la noche una anulación o una devolución de una cuenta que sigue abierta, y el control llega tarde.
- **Propuesta:** el reporte de anulaciones muestra **todo lo registrado en la jornada elegida, también la abierta y las cuentas que siguen abiertas**, porque son operaciones ya hechas y auditadas. Las ventas, los más vendidos y los litros siguen con "solo cuentas cerradas".
- **Mientras tanto:** el prototipo sigue la propuesta: el selector ofrece "Jueves 26/11 · abierta".
- **Afecta:** 01 RF-REP-05 y 02 CU-19 (regla).
- **Respuesta del dueño (1.1.1):** **acepta la propuesta.** Este reporte muestra todo lo registrado en la jornada elegida, también si está abierta y aunque las cuentas sigan abiertas. Los demás reportes siguen con "solo cuentas cerradas". **Para el analista:** aplicarlo en 01 RF-REP-05 y 02 CU-19.

## 7. Mesas con nombre y alias (1.2.0)

Responde al [pedido de mesas con nombre](pedido_mesas_con_nombre_beer_house.md) (1.0.1), §4, con lo que definieron el arquitecto (05 2.5.1) y el analista (01 2.6.0, 02 2.6.0, 03 2.4.1). "Cuenta de barra" pasa a llamarse **mesa con nombre** en los prototipos.

- **Listado (`Mesas.html`):**
  - La segunda pestaña pasa a ser **"Con nombre · 3"**: clientes de la barra y grupos que todavía no tienen mesa. Termina con el botón **"+ Nueva mesa con nombre"**, que abre una hoja con el nombre.
  - **Nombre único (RN-26):** si el nombre ya lo usa otra cuenta abierta, como nombre o como alias, sin distinguir mayúsculas, la hoja lo dice y sugiere otro. Una mesa con nombre recién abierta muestra "Sin consumo".
  - **Una mesa numerada con alias** lo muestra debajo del número, en una línea que se corta con "…" si no entra. En el ejemplo: "7 · Grupo de Ana" y "9 · Cumple Sofi".
  - **Las franjas** identifican la cuenta por número y alias ("Mesa 9 · Cumple Sofi") o por su nombre ("Gorra roja").
- **Detalle de cuenta (`Cuenta.html`):**
  - **El encabezado** muestra "Mesa 4" o "Mesa 4 · alias" en una mesa numerada, y el nombre en una mesa con nombre, con la aclaración "Mesa con nombre, sin mesa asignada".
  - **Debajo, las acciones según el tipo:**
    - mesa numerada: **"Poner alias"** (o "Cambiar alias") y **"Mover de mesa"**;
    - mesa con nombre: **"Asignar a una mesa"** y **"Cambiar nombre"**.
  - **Alias:** una hoja con el campo, la validación de RN-26 y "Quitar el alias" si ya tiene uno. Avisa que la mesa se sigue identificando por su número y que el alias desaparece al cerrar la cuenta.
  - **Asignar a una mesa y mover de mesa** usan la misma hoja: las 12 mesas por sector, con las ocupadas y la actual deshabilitadas.
    - Al asignar, una nota dice que después no vuelve a ser mesa con nombre (RF-ATE-08). El botón dice lo que va a pasar: "Asignar a la Mesa 3".
    - Si otro mozo ocupa la mesa mientras se elige, la hoja lo dice y pide otra (RNF-08). El prototipo lo simula con la Mesa 1.
    - Después de asignar, la cuenta es "Mesa 3 · Gorra roja", y las acciones pasan a ser las de una mesa numerada.
  - **Al cerrar,** la pantalla final dice que la mesa quedó libre y sin alias, o que la mesa con nombre ya no aparece en el listado (RN-26).
  - Con `?mesa=nombre` se ve como mesa con nombre. Los importes son los mismos de la Mesa 4.
- **Comanda de cocina (`Comanda.html`):** el pedido de la Mesa 9 se ve como "Mesa 9 · Cumple Sofi" (RF-ATE-11).
- **Lo que no prototipé:** la hoja de reapertura de QA-40, que pide un nombre con una sugerencia ("Mesa 4 (reabierta)", "Grupo de Ana (2)"). Puede usar la misma hoja de "Cambiar nombre", con el campo ya completo con la sugerencia.