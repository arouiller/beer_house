# Juan Griego Beer House — Entrega del diseñador: prototipos 4, reportes por día e historial

## Control de versiones

| Versión | Fecha      | Autor                 | Cambio |
|---------|------------|-----------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (diseñador UX) | Prototipos de RF-REP-07 a 09, pedidos en el [pedido de reportes por día e historial](pedido_reportes_por_dia_historial_beer_house.md) (1.0.0), §4, con las indicaciones de las [respuestas del arquitecto](respuestas_arquitecto_reportes_por_dia_beer_house.md) (1.0.0), §4. Pinta y 1/2 pinta precargadas en la carta de prototipos 2 ([pedidos del dueño](pedidos_dueno_2_0_desarrollador.md), pedido 2). Consultas D-9 y D-10. Pendiente de aprobación del dueño. |
| 1.0.1   | 2026-12-03 | Claude (diseñador UX) | Registra las [respuestas del analista](respuestas_analista_prototipos4_beer_house.md) a D-9 y D-10. El prototipo ya las seguía; se agrega el caso del 29 de febrero. Los prototipos siguen pendientes de aprobación del dueño. |
| 1.0.2   | 2026-12-03 | Claude (diseñador UX) | El dueño aprueba los prototipos 4 y la carta con Pinta y 1/2 pinta precargadas. |

---

**Para:** el desarrollador (segunda entrega) y el analista (§4). **Lo aprueba:** el dueño. **Estado:** aprobado por el dueño el 2026-12-03 (1.0.2).

**Documentos revisados:** 01 y 02 en 2.4.0, 03 y 04 en 2.3.0, el pedido (1.0.0) y las respuestas del arquitecto (1.0.0).

## 1. Qué se entrega

Las pantallas están en [ux/prototipos_4/](../ux/prototipos_4/index.html). Se abren con doble clic, sin servidor. **Mandan los documentos** donde no coincidan.

| Pantalla | Archivo | Requerimiento |
|----------|---------|---------------|
| Ventas por día | `VentasPorDia.html`; con `?rango=mes`, este mes | RF-REP-07, CU-19 2b |
| Detalle por día | `DetalleDia.html?dia=AAAA-MM-DD` | RF-REP-08 |
| Historial de rendimiento | `Historial.html`, con `?rango=`, `?agrupar=` y `?medida=` | RF-REP-09, CU-19 2a y 3a |

**Datos de ejemplo:** un año inventado de jornadas de jueves a sábado. "Hoy" es el domingo 29/11/2026. Incluyen tres casos para probar las reglas:
- **viernes 27/11**: dos jornadas, una caja cerrada por error y vuelta a abrir;
- **sábado 21/11**: una jornada abierta el domingo a las 00:20, que cuenta para el sábado (RN-03);
- **tres días sin abrir**.

**Los números cierran entre las tres pantallas.** El bruto sale de los productos, las ventas netas son bruto menos descuentos, y los medios de pago suman las ventas netas. Un guion automático lo comprueba, junto con estas reglas:
- el día de operación (RN-03);
- el ticket del período, que es ventas ÷ cuentas;
- "sin datos para comparar";
- el rango sin jornadas, que no muestra gráficos vacíos (CU-19 3a).

## 2. Decisiones de diseño

### 2.1 Ventas por día

- **Filtro de rango arriba:** últimos 7 días, últimos 30 días, este mes, mes anterior, este año, o fechas libres. Son los mismos atajos de RF-REP-09.
- **Recuadros con los totales del rango:** ventas netas, cuentas cerradas, ticket promedio y descuentos.
- **En la notebook, una tabla** con una fila por día, del más nuevo al más viejo:
  - el día y sus jornadas, con la hora de apertura y de cierre;
  - las ventas netas, las cuentas, el ticket y los descuentos;
  - una columna por medio de pago;
  - al pie, el total del rango.
- **Un día con más de una jornada** lleva la marca "2 jornadas". Una jornada que abrió después de medianoche dice "(abrió el domingo)".
- **En el celular, una tarjeta por día** con las ventas, las cuentas, el ticket, los descuentos y las jornadas. Los medios de cada día se ven en su detalle, y el total del rango los muestra todos.
- **Tocar un día abre su detalle** (CU-19 2b).

### 2.2 Detalle por día

- **Encabezado:** el día completo ("Viernes 27 de noviembre de 2026"), sus jornadas y botones al día anterior y al siguiente **con jornada**. También se puede elegir cualquier fecha.
- **Un día sin jornada** lo informa y deja ir al anterior o al siguiente.
- **Recuadros:** ventas netas, cuentas cerradas, descuentos y litros de cerveza tirada.
- **Tabla por categoría** con cantidad, importe bruto y litros (solo en la cerveza tirada), un subtotal por categoría y, al pie:
  - el total bruto del día;
  - menos los descuentos de cortesía;
  - las **ventas netas del día**, que coinciden con Ventas por día.
- **Dentro de cada categoría**, los productos van en orden alfabético (RF-CAR-01) y las presentaciones en el orden de la carta.
- **Los ítems invitados al 100 %** cuentan en la cantidad, y la pantalla lo aclara.
- **Además, el cobro por medio de pago del día.** No lo pide RF-REP-08, pero en el celular es el único lugar donde se ven los medios de un día.

### 2.3 Historial de rendimiento

- **Filtros en una sola fila arriba**, que valen para toda la pantalla: rango, "Agrupar por" (día, semana o mes) y medida (ventas, cuentas, ticket o litros).
- **Comparación con el período anterior:** cuatro recuadros, uno por medida, cada uno con:
  - el valor del período;
  - la diferencia en porcentaje, con flecha y signo: "▲ +3,7 %" en verde, "▼ −2,6 %" en rojo, "= igual" en gris;
  - el valor de antes.
  Encima, las fechas de los dos períodos. Si el anterior no tiene jornadas, cada recuadro dice **"sin datos para comparar"**. El recuadro de la medida elegida queda resaltado.
- **Evolución:** la medida elegida por día, semana o mes, en barras. Con más de 40 valores (por ejemplo, "este año" por día) pasa a ser una línea. En ese caso un texto sugiere agrupar por semana, porque los jueves venden menos que los sábados y la línea sube y baja cada semana.
- **Semana o mes cortado por el rango:** el tooltip y la tabla lo marcan como "incompleta" o "incompleto", para que una barra baja no se lea como una mala semana.
- **Promedio por día de la semana:** una barra por cada día que tuvo jornada en el rango (Jue, Vie, Sáb), con su valor, y la cantidad de días que promedia ("4 jueves, 4 viernes, 5 sábados").
- **Cada gráfico tiene su tabla**, plegada debajo: "Ver los valores en una tabla (13)" (RF-REP-09, 05 DA-28).

### 2.4 Reglas de los gráficos, para el desarrollador

Siguen 05 DA-28: SVG propio, sin biblioteca, con los colores del tema y sin animaciones ni zoom. El prototipo (`graficos.js`) es una referencia para los componentes React.

- **Color de la serie: `#D2881F`.** Es el ámbar de la marca un paso más oscuro. El `#F2A93B` es demasiado claro como color de dato sobre el fondo oscuro de los reportes. Lo validé con el script de la guía de visualización: luminosidad, croma y contraste de 6,3:1 sobre `#1A1511`. El `#F2A93B` queda para el estado resaltado de la marca.
- **Una sola serie por gráfico, sin leyenda.** El título dice qué se grafica. Nunca dos ejes.
- **Barras:** hasta 24 px de ancho, extremo redondeado de 4 px y base recta.
- **Línea:** 2 px, con un lavado del 10 % debajo y un punto de 8 px en el máximo y en el último valor.
- **Grilla:** líneas finas continuas (`#2C251F`), nunca punteadas. El eje usa cifras redondas ($ 500 k, $ 1,0 M).
- **Etiquetas directas solo en el valor máximo y en el último.** En el promedio por día de la semana, que tiene como mucho siete barras, van en todas. Las etiquetas del eje x se espacian para no superponerse en el celular.
- **Tooltip:**
  - en las barras, al pasar el mouse o al enfocar con el teclado;
  - en la línea, una guía vertical que salta al valor más cercano, y con las flechas del teclado se recorre.
  - Lo que muestra un tooltip también está en la tabla.
- **Los textos nunca van en el color de la serie:** usan los colores de texto del tema.
- **Recuadros:** los importes de diez millones o más se abrevian ("$ 162,2 M"), con el valor completo al pasar el mouse y en las tablas.

## 3. Otros pedidos del dueño que me nombran

| Pedido | Qué hice |
|--------|----------|
| 2. Pinta y 1/2 pinta precargadas | **Actualizado** en `prototipos_2/Carta.html`: un producto nuevo de cerveza tirada trae "Pinta, 473 ml" y "1/2 pinta, 237 ml", editables. También pasa si se marca "Es cerveza tirada" en un producto nuevo que no se tocó. |
| 1. Doble toque para restar | No cambié el prototipo de la toma de pedido de prototipos 1. Lo que se ve es la leyenda "Tocá para sumar uno · doble toque para restar uno", que ya está construida y en 02 CU-10. |
| 5. PIN en lugar de contraseña | Los prototipos de Usuarios y Elegir contraseña de prototipos 2 siguen diciendo "contraseña" y "8 caracteres". Mandan los documentos (01 RNF-09, RN-25). Si el dueño quiere que los prototipos reflejen el PIN y el bloqueo, los actualizo. |

## 4. Consultas para el analista

Ninguna frena: el prototipo sigue la propuesta.

### D-9. Período anterior de los atajos de mes y de año

- **Dónde:** 01 RF-REP-09 (d) y 04 §3, "Diferencia con el período anterior": "el período anterior del mismo largo", con el ejemplo "este mes contra el anterior".
- **Problema:** "Este mes" al 29/11 son 29 días. Los 29 días inmediatamente anteriores van del 3/10 al 31/10, que no es "el mes anterior". Con "Este año" pasa lo mismo.
- **Propuesta:**
  - "Este mes" se compara con el mismo tramo del mes anterior: del 1/11 al 29/11 contra del 1/10 al 29/10;
  - "Mes anterior", con el mes completo anterior;
  - "Este año", con el mismo tramo del año anterior;
  - "Últimos 7 días", "Últimos 30 días" y las fechas libres, con el período inmediatamente anterior del mismo largo.
  La pantalla siempre dice las fechas de los dos períodos.
- **Afecta:** 04 §3 y 01 RF-REP-09 (aclaración).
- **Respuesta (1.0.1):** el dueño acepta la propuesta. El analista agregó dos casos:
  - si el mes anterior es más corto, el tramo termina en su último día;
  - al 29/2, el año anterior va hasta el 28/2.
  El prototipo ya cortaba el mes anterior en su último día. El caso del 29 de febrero quedó agregado en `datos.js`.

### D-10. Ticket promedio en el promedio por día de la semana

- **Dónde:** 04 §3, "Promedio por día de la semana": "Σ medida de los días … ÷ cantidad de esos días".
- **Problema:** para el ticket, esa fórmula promedia los tickets de cada día, que es justo lo que 04 §3 descarta para el ticket de un período ("no es el promedio de los tickets de cada jornada").
- **Propuesta:** para el ticket, el promedio de un día de la semana es **ventas ÷ cuentas de esos días**. Para las otras tres medidas, la fórmula de 04 §3 no cambia.
- **Afecta:** 04 §3.
- **Respuesta (1.0.1):** aplicada por el analista en 04 §3 y 01 RF-REP-09 (d), porque sigue la regla del ticket que ya existía. El prototipo ya la seguía.
