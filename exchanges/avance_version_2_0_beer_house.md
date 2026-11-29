# Juan Griego Beer House — Avance de la versión 2.0.0

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (desarrollador) | Decisiones del dueño sobre la entrega: confirma el borrado de los datos de operación de testing y elige mostrar la 2.0.0 en dos etapas. Contenido de cada etapa. |
| 1.1.0   | 2026-11-29 | Claude (desarrollador) | Etapa A terminada y publicada en testing, con la migración `0003` aplicada. Decisiones técnicas 25 a 30 (§5). |
| 1.2.0   | 2026-11-29 | Claude (desarrollador) | Pedido del dueño: en la toma de pedido, el doble toque resta uno (decisión 31). |
| 1.3.0   | 2026-11-29 | Claude (desarrollador) | Pedido del dueño: una cerveza tirada nueva trae precargadas la Pinta y la 1/2 pinta (decisión 32). |
| 1.4.0   | 2026-11-29 | Claude (desarrollador) | Pedido del dueño: vaciar los datos de prueba desde Administración, solo fuera de producción (decisión 33). |
| 1.5.0   | 2026-11-29 | Claude (desarrollador) | Pedidos del dueño: código QR de la carta (decisión 34) y PIN numérico con bloqueo (decisión 35). Detalle para el analista y el arquitecto en [pedidos del dueño durante la 2.0.0](pedidos_dueno_2_0_desarrollador.md). |

---

Seguimiento del [pedido de la versión 2.0.0](pedido_version_2_0_beer_house.md) (1.0.0), según la [respuesta del desarrollador](respuesta_pedido_version_2_0_beer_house.md) (1.0.0).

## 1. Decisiones del dueño (2026-11-29)

| Tema | Decisión |
|------|----------|
| Borrado en testing | **Confirmado.** La migración `0003` borra las jornadas, cuentas, pedidos, pagos, descuentos, movimientos de caja y arqueos de testing, y la auditoría de esas entidades. Se conservan los usuarios, la carta, las mesas, los medios de pago y la configuración. |
| Entrega | **En dos etapas** (respuesta, §5). La migración corre con la etapa A. |

## 2. Estado

| Etapa | Estado | Qué se puede probar en testing |
|-------|--------|--------------------------------|
| A. Núcleo | **Terminada**, publicada en testing para que la valide el dueño | Pasos 1 a 7, 14, 16, 17, 18 y 20. |
| B. Resto | Pendiente | — |

## 3. Etapa A: núcleo (bloques 1 a 5)

Estimada para el miércoles 2026-12-02. Pasos de la prueba del dueño: **1 a 7, 14, 16, 17, 18 y 20**.

**Roles (paso 1)**
- Quien era Barman entra como Mozo. El rol Barman no aparece al ingresar, en el cambio de rol ni en Usuarios.
- Las sesiones abiertas con el rol Barman se cierran.
- El Mozo cambia la disponibilidad solo de los productos de barra, y el Cocinero, solo la de los de cocina.

**Pedido y bebidas (pasos 2, 3, 5)**
- Al confirmar un pedido, cada ítem dice adónde va: a la cocina, "La servís vos ahora" o "Para preparar en barra".
- Casilla "Ya entregado", marcada por defecto, solo si el pedido tiene bebidas. Con ella, las bebidas nacen Entregadas.
- Sin la casilla, las bebidas van a la franja **"Para preparar en barra"**, que ven todos los mozos. Cualquiera la marca "Entregada". Si otro ya la entregó, el segundo recibe el aviso "Martín ya la entregó…".
- Se quita la comanda de barra.

**Listado de mesas y barra**
- Una sola pantalla de inicio del Mozo, con las pestañas Mesas y Barra y una sola consulta automática cada 30 s.
- Cada cuenta muestra "Debe $ X" o "Pagó todo", lo consumido, el tiempo abierta y las marcas "A favor $ X", "N listos" y "Pidió la cuenta".
- Dos franjas arriba, plegables y con su contador: "Para preparar en barra" (ámbar) y "Para entregar" (verde agua, ítems listos de cuentas cerradas).

**Cocina (paso 6)**
- Una línea por ítem y estado: las partes de un ítem separado se juntan si están en el mismo estado, y el botón cambia todas las partes.
- El aviso de anulación dice el estado en que estaba el ítem, con "No la entregues" si estaba listo. Si estaba Entregado, no hay aviso.
- La marca "cerrada" reemplaza a "cobrada".

**Pagos a cuenta (pasos 4, 7)**
- "Cobrar este pedido · $ X" al confirmar, con los ítems del pedido ya elegidos.
- "Cobrar" desde la cuenta, con los ítems sin pagar en una hoja y los atajos "Último pedido", "Todo lo sin pagar" y "Ninguno".
- Pago de parte de la cantidad ("Paga [−] 1 [+] de 2"): el ítem se separa en una parte pagada y otra sin pagar, con el descuento repartido (QA-37).
- Varios medios, con vuelto en efectivo y el medio "Crédito de la cuenta" con "Usar $ X de crédito", que no se aplica solo.
- **Descuento por ítem** en cualquier momento: baja el saldo si el ítem está sin pagar, y queda **a cuenta** como crédito si ya estaba pagado.
- Si se corta la conexión al confirmar, el reintento no duplica el pago.

**Detalle de cuenta**
- Arriba: consumido, pagado, crédito y saldo pendiente.
- Los ítems en dos grupos, "Sin pagar" y "Pagados", con su estado, su descuento y el número de pago.
- Los pagos registrados, con hora, quién lo cobró, medios e ítems, y las devoluciones en rojo.
- Abajo, los botones "+ Pedido", "Cobrar" y "Cerrar cuenta".

**Anular un ítem sin pagar**
- Cualquier mozo lo anula, en cualquier estado (P-21), y puede anular parte de la cantidad.
- El ítem sale de la cocina, con aviso, o de la franja de barra.

**Cerrar la cuenta (pasos 14, 16, 17, 18)**
- Aviso de ítems sin entregar.
- Descuento sobre la cuenta, opcional, calculado sobre todo lo consumido.
- "A cobrar ahora" y, si corresponde, la franja roja "Devolver en efectivo $ X", que dice de dónde sale: crédito sin usar o descuento mayor que lo que faltaba.
- Cobro del saldo con uno o más medios. El botón dice lo que va a pasar.
- Pantalla final con el vuelto y lo que hay que devolver.
- Si dos personas cierran la misma cuenta a la vez, la segunda recibe un aviso con quién la cerró y cuándo.
- "Cerrar cuenta sin consumo" si no hay ítems vigentes ni dinero cobrado sin devolver.

**Caja (paso 20)**
- En el panel y en el arqueo, lo cobrado por medio sale de los pagos.
- El efectivo esperado es el inicial, más lo cobrado en efectivo, menos las devoluciones y los retiros.
- El crédito no aparece.

**Lo que todavía no está en la etapa A** (llega con la B):
- anular un ítem **pagado**;
- anular un pago o corregir su medio (si se registra mal un medio, no se puede arreglar hasta la B);
- anular o reabrir una cuenta;
- dividir el saldo, marcar "Pidió la cuenta" y mover una cuenta de mesa;
- el reporte de anulaciones.

## 4. Etapa B: resto y cierre (bloques 6 a 9)

Estimada para el viernes 2026-12-04. Pasos de la prueba del dueño: **8 a 13, 15 y 19**, y después **la prueba completa de los 20 pasos**.

**Anular un ítem pagado (paso 8)**
- Dos opciones, cada una con su explicación: "Devolver en efectivo", que sale de la caja en el momento aunque se haya pagado con otro medio, y "Dejar a cuenta", que queda como crédito.
- El importe es lo pagado menos el descuento a cuenta (QA-36).
- El botón resume lo que va a pasar: "Anular 1 unidad y devolver $ 5.200".

**Crédito (paso 9):** se usa en un pago junto con otro medio. Ya está desde la A; acá se prueba con el crédito que deja una anulación.

**Corregir el medio (paso 10)**
- Desde el menú ⋯ de un pago: los medios nuevos tienen que sumar el importe del pago.
- No deja guardar si los medios quedaron iguales.
- Lo pagado con crédito no se corrige.

**Anular un pago (paso 11)**
- Con motivo; sus ítems vuelven a quedar sin pagar.
- Si alguno de sus ítems se anuló después de pagarlo, o tiene un descuento a cuenta, no se puede anular: la hoja explica por qué y ofrece corregir el medio.

**Dividir y "Pidió la cuenta" (paso 12)**
- El saldo en partes iguales, con los centavos repartidos ($ 10.000 entre 3 = $ 3.333,34 + $ 3.333,33 + $ 3.333,33).
- Ahí mismo se marca "Pidió la cuenta", que se ve en el listado.

**Mover la cuenta (paso 13):** a una mesa libre, con sus pagos y su crédito. Las franjas y la cocina muestran la mesa nueva.

**Reabrir y anular una cuenta, solo el gerente (paso 15)**
- Reabrir anula solo lo del cierre: el cobro del saldo, el descuento sobre la cuenta y las devoluciones del cierre. Los pagos a cuenta y el crédito vuelven.
- Anular una cuenta no se permite si tiene dinero cobrado sin devolver.

**Reporte de anulaciones, devoluciones y descuentos (paso 19)**
- Recuadros que filtran por tipo, un listado en orden de hora con su efecto en la plata, filtro y tabla por usuario.
- Muestra también la jornada abierta.

**Cierre de la versión**
- Recorrido automático con los 20 pasos, con dos dispositivos.
- Pruebas de concurrencia de 05 §7.2.
- VP-02 y VP-05 medidos en testing.
- Aviso al dueño para la prueba completa.

## 5. Etapa A: lo construido

### 5.1 Pruebas

- **Unitarias de `src/shared/saldo.ts`** (DA-24), con los cuatro ejemplos del pedido (§2.4):
  - la Mesa 4 de prototipos 3;
  - CU-22 2b, cobrando y devolviendo;
  - QA-36;
  - QA-37.

  También controlan que ventas = medios de caja − devoluciones y que ninguna cuenta cerrada quede con crédito.
- **Migración `0003`**, con cinco casos:
  - en testing borra la operación y pasa los Barman a Mozo;
  - fuera de testing, con jornadas, no cambia nada y la app no arranca;
  - una base marcada con otro ambiente tampoco se toca;
  - se puede repetir si se corta a mitad de camino;
  - corre en una base vacía, como la de producción.
- **Integración de la operación y la caja**, con los casos de concurrencia de 05 §7.2 de esta etapa:
  - entrega doble desde la franja;
  - pago doble de un ítem;
  - pago con el importe cambiado;
  - cierre doble;
  - cierre con la cuenta cambiada;
  - reintento del pago con la misma clave.
- **Recorrido automático en tamaño de celular** con los pasos 1 a 7, 14, 16, 17, 18 y 20, con dos celulares y la tablet de cocina a la vez. Incluye la bebida que aparece sola en el otro celular en 30 segundos o menos.

### 5.2 Decisiones técnicas

Siguen la numeración del [avance de la versión funcional](avance_version_funcional_beer_house.md).

| # | Decisión | Por qué | Afecta |
|---|----------|---------|--------|
| 25 | El nombre de un ítem es "Presentación Producto" ("Pinta IPA", "Docena Empanadas") en la cuenta, el cobro, la comanda y las franjas. La presentación se muestra solo si el producto tiene más de una (decisión 11). | Es como lo nombran los prototipos 3. Antes la comanda decía "IPA · Pinta". | Para el diseñador |
| 26 | En la etapa A, un ítem **pagado** todavía no se anula: la cuenta lo explica con un candado. | La anulación con devolución o a cuenta es de la etapa B. | Temporal |
| 27 | Al anular un ítem sin pagar, su descuento (que no es a cuenta) se anula con él, con el motivo "Ítem anulado". Un descuento a cuenta queda vigente, porque ya está en el crédito (QA-36). | Un descuento vigente sobre un ítem anulado confundiría al reporte de descuentos. | 05 §7.6 |
| 28 | "Entregar todos" (varios ítems a la vez) saltea los que ya estaban entregados. El aviso `ITEM_YA_ENTREGADO`, con quién y a qué hora, sale cuando se entrega uno solo, como desde la franja. | Así un lote no falla entero por un ítem que otro ya entregó. | 05 §7.2 |
| 29 | Un pago a cuenta que elige solo ítems invitados al 100 % se rechaza (`PAGO_SIN_IMPORTE`). Junto con otros ítems, sí entran, con importe $ 0 (propuesta de DV-08). | La tabla `pago` exige más de $ 0 en un pago a cuenta. | DV-08 |
| 30 | La cabecera del gerente pasa a tener Jornada, **Mesas y barra**, **Cocina** y Administración. `/barra` y `/comandas/barra` llevan al listado. El Mozo llega a Disponibilidad (solo barra) desde su pantalla de inicio. | Ya no hay pantalla de barra aparte ni comanda de barra (P-20). | 03 (navegación) |
| 31 | **Pedido del dueño:** en la toma de pedido, un toque sobre un producto suma uno y un **doble toque** (dos toques en menos de 350 ms sobre el mismo botón) **resta uno**, sin bajar de cero. El primer toque suma en el momento; si llega el segundo, se deshace y se resta uno a lo que había antes. La pantalla lo dice ("Tocá para sumar uno · doble toque para restar uno"), y el botón desactiva el zoom por doble toque del navegador. En el borrador siguen los botones − y +. | Así el toque simple responde sin demora. Contra: dos toques rápidos para sumar dos ahora restan uno. Para sumar varios hay que tocar más despacio o usar el + del borrador. | Para el diseñador y el analista (CU-10 paso 3) |
| 32 | **Pedido del dueño:** al crear una **cerveza tirada**, el formulario de la carta trae precargadas dos presentaciones: **Pinta, 473 ml** y **1/2 pinta, 237 ml**. Son los volúmenes de la pinta estadounidense (473,176 ml y 236,588 ml), redondeados al mililitro porque el volumen se guarda en mililitros enteros. Los precios los carga el gerente, y puede cambiar o quitar cualquiera de las dos. Si se tilda "Es cerveza tirada" en un producto nuevo con las presentaciones sin tocar, se cambia la precarga; con algo escrito, no se pisa. Los productos ya cargados no cambian. | Es una precarga, no una regla (decisión del dueño): así se respeta RF-CAR-05, que deja cambiar las medidas en cualquier momento. No cambia la base ni el servidor. | Para el diseñador (prototipos 2, Carta) |
| 33 | **Pedido del dueño:** en Administración → **Datos de prueba**, el gerente vacía la carta y toda la operación del sitio, escribiendo VACIAR para confirmar. Se borran las categorías, los productos, las presentaciones, las jornadas, las cuentas, los pedidos, los pagos, los descuentos, las devoluciones, los movimientos de caja, los arqueos y su auditoría. Se conservan los usuarios, las mesas y sectores, los medios de pago y la configuración. Queda auditado. **No existe en producción:** la opción no aparece, y el servidor la rechaza aunque se la pida a mano, también si la base tiene la marca de producción. | Para empezar de cero una prueba en testing sin entrar al panel de Hostinger. Vaciar la base entera (06 PRO-14) también borraría los usuarios. | 05 DA-20 (producción nunca recibe datos de prueba); para el arquitecto |
| 34 | **Pedido del dueño:** Administración → **Código QR**. Muestra el QR de la carta y lo descarga en PNG (1024 px) y en SVG. La dirección sale de `PUBLIC_BASE_URL` + `/carta` y el gerente no la escribe (DA-17). Si la dirección es provisoria (dominio temporal de Hostinger, `localhost` o sin HTTPS), avisa que no se imprima para las mesas. Usa la biblioteca `qrcode` (05 §7.4). | RF-QR-03 estaba fuera del pedido de la 2.0.0 (§3). Lo sumó el dueño. | Pedido 2.0.0 §2 y §3 (arquitecto) |
| 35 | **Pedido del dueño:** el ingreso es con **PIN de solo números, de al menos 4**, para todos, también el gerente. Tiene **bloqueo** después de 10 intentos fallidos seguidos: el Mozo o el Cocinero queda bloqueado hasta que el gerente le restablece el PIN; quien tiene el rol Gerente espera 30 minutos (DV-13). El PIN temporal sugerido son 4 números que no sean obvios (ni 0000 ni 1234). Quien tiene una contraseña con letras, de antes, entra una vez con ella y elige su PIN. Usa la migración `0004`, que solo agrega columnas a `usuario`. | Cambia RNF-09 y RN-20. El dueño aceptó el riesgo después de que se lo expliqué. | 01, 02, 05 §8 (analista y arquitecto; consultas DV-13 y DV-14) |
