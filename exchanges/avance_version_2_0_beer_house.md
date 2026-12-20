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
| 1.6.0   | 2026-12-03 | Claude (desarrollador) | Etapa B terminada y publicada en testing, con la migración `0005` (DV-12). Ajustes del arquitecto: clave del cierre en la cuenta y contador de ingresos fallidos atómico. VP-02 y VP-05 (parte del servidor) medidos. Decisiones 36 a 43 (§6.2). Lo que sigue: mesas con nombre y valores en 0. |
| 1.7.0   | 2026-12-03 | Claude (desarrollador) | Mesas con nombre (P-25) terminadas y publicadas en testing, con la migración `0006`. Decisiones 44 a 49 (§7). |
| 1.8.0   | 2026-12-20 | Claude (desarrollador) | Valores en 0 terminados y publicados en testing, sin cambios en el servidor ni en la base. Decisiones 50 a 53 (§8). Lo que sigue: growlers y préstamo de envases (P-26). |
| 1.9.0   | 2026-12-20 | Claude (desarrollador) | Growlers (P-26): la base (migración `0007`) y el servidor, terminados y publicados en testing. Las pantallas esperan los prototipos del diseñador. Decisiones 54 a 62 (§9). |
| 1.10.0  | 2026-12-20 | Claude (desarrollador) | Growlers (P-26): pantallas terminadas según la [entrega de diseño](entrega_prototipos3_diseno_beer_house.md) (1.3.1), §8, y publicadas en testing. Tres datos nuevos en la API. Decisiones 63 a 67 (§9.4 y §9.5). |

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
| B. Resto | **Terminada**, publicada en testing para que la valide el dueño | Pasos 8 a 13, 15 y 19, y la prueba completa de los 20 pasos. |
| Mesas con nombre (P-25) | **Terminada**, publicada en testing | §7.3. |
| Valores en 0 (pedido del dueño) | **Terminada**, publicada en testing | §8.3. |
| Growlers y préstamo de envases (P-26) | **Terminado** y publicado en testing: base, servidor y pantallas. | §9.6 |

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

## 6. Etapa B: lo construido

### 6.1 Pruebas

- **Integración de las correcciones**, contra MariaDB:
  - anular un ítem pagado con devolución en efectivo (QA-36) y a cuenta, también una parte de un ítem con descuento (QA-37);
  - anular un pago, también dos personas a la vez (`PAGO_YA_ANULADO`), y el rechazo cuando un ítem se anuló después o tiene un descuento a cuenta (QA-38);
  - corregir el medio de un pago: medios iguales, medios que no suman, y otra persona que corrige con los medios viejos (`PAGO_CAMBIO`);
  - anular una cuenta (solo el gerente, y no con dinero cobrado sin devolver, RN-24);
  - reabrir: vuelven los pagos a cuenta y el crédito, se anula solo el cierre, se cierra de nuevo; si la mesa ya tiene otra cuenta, la reabierta queda sin mesa;
  - el reintento del cierre con la misma clave responde el cierre ya registrado (DV-12);
  - mover de mesa, con dos mozos que eligen la misma mesa a la vez (`MESA_OCUPADA`);
  - "Pidió la cuenta", que un pedido nuevo apaga;
  - el reporte de anulaciones y la lista de cuentas cerradas del panel;
  - dos ingresos fallidos a la vez cuentan dos (pedido del arquitecto).
- **Recorrido automático en tamaño de celular** con los pasos 8 a 13, 15 y 19. Con los de la etapa A, la prueba automática cubre los 20 pasos: 28 pruebas de punta a punta y 219 de integración y unitarias, todas pasan.

### 6.2 Decisiones técnicas

| # | Decisión | Por qué | Afecta a |
|---|----------|---------|----------|
| 36 | **DV-12:** la clave del cierre se guarda en `cuenta.clave_cierre`, con índice único, y la reapertura la vacía. Es la migración nueva **`0005_clave_cierre`**; `0003` no se tocó. El pago de cierre ya no guarda clave. Un reintento con la misma clave responde el mismo resultado, marcado como repetido. | Pedido del arquitecto: con la clave en el pago, reabrir y volver a cerrar podía chocar con la clave anulada. | 05 §6.3 (arquitecto) |
| 37 | **Mesas con nombre** va a usar la migración **`0006`**, no la `0005` que dice la respuesta del arquitecto, porque la `0005` quedó para DV-12. | Las migraciones aplicadas no se renumeran. | 05 DA-29 (arquitecto) |
| 38 | MariaDB 11.8 trae `innodb_snapshot_isolation` activado: si una transacción lee algo sin bloquear antes de bloquear la cuenta, y otra la cambió en el medio, falla con "Record has changed since last read". Anular y corregir un pago buscan la cuenta del pago **antes** de abrir la transacción; adentro, lo primero es bloquear la jornada y la cuenta. | Lo encontró la prueba de dos anulaciones a la vez del mismo pago (daba un error 500). | 05 §7.2 (arquitecto) |
| 39 | El contador de ingresos fallidos sube en la base con una sola sentencia (`intentos_fallidos = intentos_fallidos + 1`). | Pedido del arquitecto. | 05 §8 |
| 40 | El panel de la jornada lista las **cuentas cerradas**. Tocando una se abre su detalle, y ahí el gerente la reabre. | 02 CU-17 no decía desde dónde se llega a una cuenta cerrada. | Para el diseñador |
| 41 | En la cuenta, **Dividir** está arriba, junto al título, y el menú ⋯ de la cuenta reúne Cambiar nombre, Mover de mesa, Dividir y Anular la cuenta (este último solo para el gerente). Cada pago a cuenta tiene su menú ⋯ con Corregir el medio y Anular el pago. | Como en prototipos 3. El menú de la cuenta va a cambiar con mesas con nombre (Poner alias, Asignar a una mesa). | Para el diseñador |
| 42 | El reporte suma un tipo, **Cuenta reabierta**, con su recuadro: se anuló el cierre de una cuenta, con lo que se había cobrado. En el reporte, los ítems anulados con su cuenta van en la fila de la cuenta y no uno por uno; las devoluciones de un ítem anulado van en la fila del ítem. El rol de quien anuló sale de la auditoría. | El dueño quiere controlar lo que se vuelve atrás, y la reapertura lo es. | RF-REP-05 (analista y diseñador) |
| 43 | DV-08 a DV-11 siguen sin respuesta del analista: quedan mis propuestas. DV-09 y DV-10 quedan reemplazadas por mesas con nombre (P-25). DV-11: el reporte muestra la jornada abierta y las cerradas, la última primero. | Lo pidió el arquitecto. | Analista |

### 6.3 Verificaciones de plataforma

| VP | Resultado (2026-12-03, testing) |
|----|--------------------------------|
| VP-02, arranque en frío | Con la app detenida por Hostinger (el diagnóstico mostraba el proceso con 4 s de vida), el primer pedido tardó **3,1 s**, y los siguientes 0,3 s. Cumple (menos de 5 s): **no hace falta el precalentamiento**. No se pudo saber cuánto tiempo inactiva tiene que estar para que la detengan: estuvo varias horas sin uso. |
| VP-05, carga (parte del servidor) | Con la etapa B publicada: 3 rondas de **60 pedidos simultáneos a `/carta`** más 6 a `/api/salud`, desde una sola red. **Ningún 503** ni otro error. Carta: mediana entre 0,7 y 1,6 s, la más lenta 1,8 s (criterio: menos de 3 s). Salud: la más lenta 1,7 s. El proceso quedó con **11 hilos** (límite del plan: 120) y 120 MB, con el `UV_THREADPOOL_SIZE` por defecto: no hace falta bajarlo. La carta de testing es chica. |
| VP-05, lo que falta | Las operaciones con sesión (6 dispositivos con la actualización cada 30 s) y la red limitada a 4G en el navegador. Hacen falta los celulares y los usuarios del dueño: se miden en su prueba de los 20 pasos. |

## 7. Mesas con nombre (P-25)

Según el [pedido](pedido_mesas_con_nombre_beer_house.md) (1.0.1), la [respuesta del arquitecto](respuestas_arquitecto_mesas_con_nombre_beer_house.md) §1 y la [entrega de prototipos 3](entrega_prototipos3_diseno_beer_house.md) §7.

### 7.1 Pruebas

- **Migración `0006`:** pasa las cuentas de barra a mesas con nombre, recorta los nombres, llama "Cuenta N" a las que no tienen mesa ni nombre, quita `tipo` y `nombre_barra_abierto`, y deja el `CHECK` y el nombre único. Con dos cuentas abiertas con el mismo nombre no migra y dice cuál.
- **Integración:**
  - abrir una mesa con nombre;
  - nombre único sin distinguir mayúsculas, también contra los alias, con sugerencia;
  - cambiar el nombre (una mesa con nombre no se queda sin nombre);
  - poner y quitar el alias;
  - asignar a una mesa, con sus pagos y el nombre como alias, y moverla después con el alias;
  - al cerrar, la mesa queda libre y la cocina la sigue identificando por su nombre;
  - dos mozos asignan a la misma mesa a la vez (`MESA_OCUPADA`), y dos cuentas toman el mismo nombre a la vez (`NOMBRE_EN_USO`);
  - QA-40: la reapertura pide nombre, con "Mesa 7 (reabierta)" o "Pato (2)" como sugerencia.
- **Recorrido automático:** el paso 16 usa ahora una mesa con nombre, y otra prueba hace alias, mesa con nombre y asignación desde la pantalla. En total: 29 de punta a punta y 229 de integración y unitarias, todas pasan.

### 7.2 Decisiones técnicas

| # | Decisión | Por qué | Afecta a |
|---|----------|---------|----------|
| 44 | La migración es la **`0006_mesas_con_nombre`** (decisión 37), con los tres pasos de la respuesta del arquitecto. Se puede repetir si se corta. El `CHECK` se llama `cuenta_mesa_o_nombre`. | — | 05 §6.2 (arquitecto) |
| 45 | La API ya no recibe ni guarda el tipo. Lo **deriva**: `MESA` si la cuenta tiene mesa, `NOMBRE` si no. Para abrir: `POST /api/cuentas` con `{ tipo: 'NOMBRE', nombre }`. `PUT /api/cuentas/:id/nombre` cambia el nombre o el alias, y con `null` quita el alias. Asignar a una mesa usa la misma ruta que mover (`PUT /api/cuentas/:id/mesa`). En la auditoría queda `ASIGNAR_MESA` o `MOVER_CUENTA`, y `CAMBIO_NOMBRE_CUENTA` o `CAMBIO_ALIAS_MESA`. | Una sola regla: la mesa define el tipo. | 05 §6.3 |
| 46 | El permiso `ABRIR_CUENTA_BARRA` pasa a llamarse **`ABRIR_CUENTA_NOMBRE`** (Gerente y Mozo). Sirve también para poner o quitar el alias. | El analista no asignó un permiso aparte para el alias. | 01 §4.3 (analista) |
| 47 | `NOMBRE_REPETIDO` se reemplaza por **`NOMBRE_EN_USO`**, con una sugerencia: el primer "Nombre (2)", "Nombre (3)"… que esté libre. QA-40 suma **`NOMBRE_REQUERIDO`**, cuando la cuenta reabierta pierde la mesa y no tiene nombre, con la sugerencia "Mesa 7 (reabierta)". | Como pidió el arquitecto. | 02 CU-17 2a y 2b |
| 48 | El título de una cuenta es "Mesa 7", "Mesa 7 · Grupo de Ana" o el nombre, y se usa igual en la cuenta, las franjas, la comanda de cocina, el panel y el reporte. Una cuenta cerrada lo conserva en la cocina y en "Para entregar" (RN-26). | Como prototipos 3 §7. | Para el diseñador |
| 49 | En la cuenta, las acciones de mesa y nombre van **debajo del título**: "Poner alias" o "Cambiar alias" y "Mover de mesa" en una mesa numerada; "Asignar a una mesa" y "Cambiar nombre" en una mesa con nombre. El menú ⋯ queda con Dividir y Anular la cuenta. La hoja de elegir mesa marca la mesa elegida y confirma con "Asignar a la Mesa 5" o "Mover a la Mesa 5". Si otro mozo la ocupa mientras tanto, la hoja lo dice y queda abierta para elegir otra. | Prototipos 3 §7. | Para el diseñador |

### 7.3 Qué se puede probar en testing

- **Listado:** la pestaña "Con nombre · N" y el botón "+ Nueva mesa con nombre". Un nombre repetido, también contra un alias, no se acepta y se sugiere otro.
- **Alias:** en una mesa numerada, "Poner alias". El alias se ve debajo del número.
- **Asignar a una mesa:** desde una mesa con nombre. Pasa a "Mesa 5 · Gorra roja" y sale de "Con nombre".
- **Cierre:** al cerrar, la mesa queda libre y sin alias, y la pantalla final lo dice.
- **Reapertura:** el gerente reabre una cuenta cuya mesa ya tiene otra cuenta, y se le pide un nombre.

## 8. Valores en 0

Según el [pedido](pedido_cero_por_defecto_beer_house.md) (1.1.0). Cambian solo las pantallas: el servidor, la base, la API y 05 quedan como estaban.

### 8.1 Pruebas

- **Recorrido automático:** una prueba nueva, en tamaño de celular, recorre cada caso de §3 del pedido:
  - abrir la jornada con $ 0, con la reconfirmación;
  - un retiro de $ 0, que no se deja registrar;
  - un precio en 0, que no se guarda;
  - un descuento de importe en 0, que no se aplica;
  - el recibido en 0, que no da vuelto ni error y deja cerrar la cuenta;
  - el arqueo con el efectivo en 0, que pide reconfirmar con la diferencia; con lo contado cargado, ya no pregunta por los medios en 0 donde no se esperaba nada.
  En cada campo se toca y se escribe, y lo escrito reemplaza al 0.
- La prueba de la carta pasa a dejar el volumen de la tirada en 0, en lugar de vacío.
- En total: 34 de punta a punta y 229 de integración y unitarias, todas pasan.

### 8.2 Decisiones técnicas

| # | Decisión | Por qué | Afecta a |
|---|----------|---------|----------|
| 50 | La selección al tocar es **una sola regla para toda la app**, no campo por campo: vale para todo campo de importe o porcentaje, y para el volumen en ml. El PIN no entra. Mientras no se escribió nada, cada toque vuelve a seleccionar todo, también en el importe del movimiento, que se abre con el cursor puesto. | Así la cumple también cualquier campo de importe nuevo, como pide §3 del pedido. | — |
| 51 | Las dos reconfirmaciones son avisos de la propia pantalla. Al abrir la jornada, el botón pasa a "Sí, abrir sin efectivo", con "Volver". En el arqueo, el diálogo de cierre que ya existía suma la lista de medios en 0 con su diferencia, y el título y el botón cambian a "Quedó un medio en $ 0" y "Sí, cerrar igual". El servidor no recibe nada nuevo: no hacía falta, porque acepta los $ 0 como antes. | Como pide §4 del pedido. Mandar la confirmación en el request habría cambiado la API, y el pedido dice que no cambia. | Para el diseñador |
| 52 | Volumen de una tirada en 0: "La cerveza tirada necesita el volumen.". Un volumen con coma o con letras: "Volumen no válido: los ml van sin coma, por ejemplo 473.". En un producto que no es tirada, el volumen no se muestra y se guarda vacío, como antes. | §3 del pedido. | — |
| 53 | Un descuento de porcentaje sigue arrancando en 10 % y uno de importe arranca en 0. El importe de cada medio de pago sigue viniendo calculado, y uno que quedó en 0 se descarta al confirmar, como ya pasaba. | §3 del pedido: no aplica a los campos que ya traen un valor. | — |

### 8.3 Qué se puede probar en testing

- **Abrir la jornada:** el efectivo inicial muestra 0. Con 0, pide reconfirmar.
- **Tocar un campo de importe:** se selecciona todo, y lo que escribís reemplaza al 0.
- **Retiro o gasto:** con $ 0 no deja registrar.
- **Carta:** una presentación nueva arranca con precio 0 y no se guarda así. En una tirada, el volumen en 0 tampoco.
- **Descuento:** uno de importe arranca en 0 y no se aplica así.
- **Cobro:** el recibido arranca en 0, sin vuelto ni error.
- **Arqueo:** cada medio arranca en 0. Si cerrás con el efectivo en 0 y se esperaba plata, te muestra la diferencia y te pide confirmar.

## 9. Growlers y préstamo de envases (P-26)

Según el [pedido](pedido_growlers_beer_house.md) (1.0.1), la [respuesta del arquitecto](respuestas_arquitecto_growlers_beer_house.md) §1 y §2, y 05 (2.6.0): DA-30, §6.2, §6.3, §7.2 y §7.6.

**Qué se construyó:** primero la base y el servidor (1.9.0). Después, las pantallas, según los prototipos del diseñador (1.10.0, §9.4).

### 9.1 Pruebas

- **Integración**, una prueba nueva con lo que pide 05 §12:
  - la marca de growler, solo en cerveza tirada;
  - la venta de mostrador de punta a punta en una transacción, con un ítem por tipo de envase y un préstamo por envase prestado;
  - un reintento con la misma clave, que no duplica la venta;
  - el panel: la venta suma a lo cobrado y se ve aparte, sin contar como cuenta cerrada;
  - lo que se rechaza: algo que no es growler, prestados sin nombre, más prestados que growlers, medios que no suman;
  - la reapertura, que pide nombre y deja una mesa con nombre de mostrador que acepta solo growlers;
  - growlers en la cuenta de una mesa, con la pregunta por el envase;
  - la anulación parcial de un growler prestado, que anula solo los préstamos de los envases que no se llevó;
  - devolución y pérdida a la vez del mismo envase (`PRESTAMO_CAMBIO` al segundo), devolver varios, deshacer y su auditoría, y devolver sin jornada abierta;
  - el inventario derivado, con altas, bajas, pérdidas, la baja que deja disponibles en negativo y la anulación de un movimiento;
  - la búsqueda sin mayúsculas ni acentos;
  - el reporte de growlers;
  - el `CHECK` nuevo de la cuenta y el del envase del ítem.
- En total: 34 de punta a punta y 246 de integración y unitarias, todas pasan.

### 9.2 Decisiones técnicas

| # | Decisión | Por qué | Afecta a |
|---|----------|---------|----------|
| 54 | **API nueva:**<ul><li>`POST /api/mostrador`: `{ clave, items: [{ presentacionId, cantidad, prestados }], cliente, medios }`. Responde el total, el vuelto, los envases prestados y el estado de los envases después de la venta.</li><li>`GET /api/prestamos`: sin `buscar`, los sin devolver, del más antiguo al más nuevo; con `?buscar=`, el historial de ese nombre, el último primero.</li><li>`POST /api/prestamos/devolucion` y `/perdida`, con `{ ids }` (y `observacion` en la pérdida), y `POST /api/prestamos/:id/deshacer`.</li><li>`GET /api/envases`, `POST /api/envases/movimientos` y `POST /api/envases/movimientos/:id/anular`.</li><li>`GET /api/reportes/growlers?desde=AAAA-MM-DD&hasta=AAAA-MM-DD`, solo para el gerente.</li></ul>En el pedido, cada línea suma `prestados` y el pedido, `cliente`. En la anulación de un ítem, `envasesNoLlevados`. Permisos nuevos, para el Gerente y el Mozo: `VENDER_MOSTRADOR`, `GESTIONAR_PRESTAMOS` y `GESTIONAR_ENVASES`. | 01 §4.3. | 05 §6.3, diseñador |
| 55 | La clave de la venta de mostrador va en `cuenta.clave_cierre`, como pidió el arquitecto, y **también en el pedido**. La reapertura vacía `clave_cierre`; el pedido la conserva, así que un reintento que llega después de reabrir tampoco duplica la venta. | DV-12. | — |
| 56 | **El envase se indica por línea:** cuántas unidades de ese growler van en envase prestado, y las demás son del cliente. Un pedido lleva **un solo nombre** para todos sus envases prestados. Si dos clientes se llevan envases, son dos pedidos o dos ventas. | RF-GRW-02 pregunta por unidad. El nombre es uno por venta en 02 CU-25. | Diseñador |
| 57 | Al anular un growler prestado sin decir cuántos envases no se llevó: **`ENVASE_PREGUNTA`**. Se anulan los préstamos más nuevos del ítem raíz, solo si siguen Prestados (05 §7.2). La respuesta dice cuántos se anularon. **Anular la cuenta entera no toca sus préstamos:** siguen Prestados, porque el envase pudo haberse ido igual. | RN-27 dice qué hacer con el ítem. Con la cuenta no dice nada. | Analista |
| 58 | Una baja que deja menos envases que los prestados responde **`ENVASES_NEGATIVO`** y se registra con `confirmaNegativo`, como un retiro que supera el efectivo (CU-20 2b). Las altas y bajas, las devoluciones y las pérdidas **no piden la jornada abierta**. | CU-27 2a. La devolución es "en cualquier jornada" (P-26). | — |
| 59 | **El título** de una venta de mostrador es "Venta de mostrador". Al reabrirla, la sugerencia de nombre es "Venta de mostrador (reabierta)". **En el panel de la jornada:** "Ventas de mostrador", con su cantidad y su importe, va aparte; las cuentas cerradas no las cuentan, y la lista de cerradas las incluye, marcadas, para que el gerente pueda reabrirlas. | RF-REP-01, RN-28. | Diseñador |
| 60 | **Reporte de growlers:** el rango es de fechas de jornada. El importe es precio × cantidad, sin descuentos. Los litros van en ml. Los perdidos se filtran por la fecha de la pérdida, no por la del préstamo. | 04 §3 no dice si el importe lleva descuentos. Una venta de mostrador no los tiene. | Analista |
| 61 | **Búsqueda por nombre:** sin mayúsculas ni acentos, y con un solo espacio entre palabras. La ñ cuenta como n, así que "Muñoz" se encuentra también escribiendo "munoz". Los signos `%` y `_` se buscan tal cual. | RF-GRW-07. | — |
| 62 | **Carta:** si al editar un producto no se manda la marca de growler, queda como estaba. Así la pantalla actual, que no la conoce, no la borra. Un producto que deja de ser tirada pierde sus growlers. | RF-CAR-08: solo en cerveza tirada. | — |

### 9.3 Qué se podía probar con la 1.9.0

Nada en pantalla: la operación seguía igual que antes. Reemplazado por §9.6.

### 9.4 Pantallas (1.10.0)

Según la [entrega de diseño](entrega_prototipos3_diseno_beer_house.md) (1.3.1), §8:

- **Venta de mostrador** (`/app/mostrador`): growlers con [−] [+], envases prestados por línea que arrancan en 0, un solo nombre, el stock de envases con el aviso ámbar si no alcanzan, el cobro con los mismos medios de la cuenta pero sin crédito, y la pantalla final con el vuelto. Usa la misma clave si se corta la conexión.
- **Growlers prestados** (`/app/prestamos`): pestañas "Prestados · N" y "Envases", estado de los envases arriba, tarjetas agrupadas por venta con los días (en ámbar desde los 31), hoja de devolución o pérdida con "¿Cuántos?", aviso con "Deshacer", búsqueda con historial y deshacer desde ahí, y altas y bajas con su lista y "Anular".
- **Reporte de growlers** (`/app/reportes/growlers`): pestaña nueva de Reportes, con la jornada, el mes en curso o el anterior.
- **Cambios:**
  - el listado de mesas suma "Venta de mostrador" y "Growlers prestados · N";
  - la carta suma la casilla "Growler" en las presentaciones de una tirada, la marca "growler" en la lista y la nota de decisión 62;
  - al confirmar un pedido con growlers aparece "Envases de los growlers";
  - en la cuenta, el ítem muestra "Envase prestado a …", y al anularlo se pregunta por el envase.

### 9.5 Decisiones técnicas de las pantallas

| # | Decisión | Por qué | Afecta a |
|---|----------|---------|----------|
| 63 | **Tres datos nuevos en la API**, que pedían los prototipos:<ul><li>`envasesPrestados` en el listado de mesas, para el botón "Growlers prestados · N";</li><li>`clienteEnvase` en cada ítem de la cuenta, para "Envase prestado a Ana Muñoz";</li><li>`prestadoEn` en los perdidos del reporte, para la columna "Prestado el".</li></ul>No cambian la base. | Entrega de diseño, §8.1, §8.4 y §8.5. | 05 §6.3 |
| 64 | **El préstamo agrupado por venta** se arma en la pantalla. Se juntan los envases de la misma cuenta, el mismo nombre, el mismo momento de préstamo y el mismo estado. La devolución de *k* de *n* manda los *k* primeros. La base sigue con un préstamo por envase. | Entrega de diseño, §8.6. RN-27. | — |
| 65 | **"Deshacer"** llama al deshacer de cada envase registrado. Si otro ya lo cambió, se ve el aviso del servidor. Si otro registró antes la devolución (CU-26 3a), la hoja muestra el mensaje del servidor, con quién y a qué hora, y el botón pasa a "Entendido". | CU-26 3a y 3b. | — |
| 66 | **Anular un movimiento de envases pide un motivo**, como pide el servidor. El prototipo no tenía esa hoja. | Auditoría (05 §6.3). | Diseñador |
| 67 | **El rango "Jornada" del reporte** es la última jornada, la abierta o la más reciente. "Mes en curso" va del 1 a hoy, y "mes anterior" abarca el mes entero. | Entrega de diseño, §8.5. | — |

Pruebas: la integración de growlers suma los tres datos nuevos. Hay un e2e nuevo (`v2d-growlers`) con la carta, el alta de envases, la venta de mostrador, la devolución con deshacer y la búsqueda, el pedido en una mesa con anulación, y el reporte. En total: 40 de punta a punta y 246 de integración y unitarias, todas pasan.

### 9.6 Qué se puede probar en testing

1. **Carta (gerente):** editá una cerveza tirada, agregale la presentación "Growler" de 2000 ml con su precio y marcá la casilla "Growler". En la lista aparece la marca "growler".
2. **Envases:** en Mesas, entrá a "Growlers prestados · 0", pestaña "Envases", y registrá un alta, por ejemplo de 10. Probá una baja más grande que lo disponible: te pide confirmar.
3. **Venta de mostrador:** en Mesas, "Venta de mostrador". Elegí dos growlers, prestá un envase y escribí un nombre. Fijate que avisa el stock. Poné un recibido mayor y cobrá: la pantalla final muestra el vuelto y "Envase prestado a …".
4. **Préstamos:** el botón de Mesas dice "Growlers prestados · 1". Registrá la devolución y probá "Deshacer". Buscá el nombre sin acentos, por ejemplo "juan perez", y mirá el historial.
5. **Growler en una mesa:** cargá un growler en un pedido. Al confirmar, pide el envase, y el nombre si hay prestados. En la cuenta el ítem dice "Envase prestado a …". Anulalo: pregunta si se llevó el envase.
6. **Reporte (gerente):** Reportes → Growlers. Probá la jornada y el mes.
7. **Dos celulares a la vez:** abrí el mismo préstamo en los dos. Registrá la devolución en uno y después en el otro: el segundo avisa quién la registró.
