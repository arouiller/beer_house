# Juan Griego Beer House — Consultas de arquitectura, ronda 6: operatoria 2.0.0

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (arquitecto de software) | Respuesta del arquitecto al [cambio de operatoria 2.0.0](cambio_operatoria_2_0_beer_house.md) (1.0.0). Registra las decisiones del dueño del 2026-11-29 sobre el sitio de testing y producción. Consultas QA-35 a QA-38 al analista y QA-39 al diseñador. Resumen para el desarrollador. Aplicado en 05 (2.0.0) y 06 (1.6.1). |
| 1.1.0   | 2026-11-29 | Claude (arquitecto de software) | Estado: QA-35 a QA-38 respondidas por el analista y el dueño ([respuestas](respuestas_arquitectura_ronda6_beer_house.md)) y aplicadas en 05 (2.1.0). Queda QA-39, del diseñador. Lo que regía "mientras tanto" en §2 se reemplaza por esas respuestas. |
| 1.2.0   | 2026-11-29 | Claude (arquitecto de software) | QA-39 respondida por el diseñador y aprobada por el dueño. Aplicada en 05 (2.2.0). La ronda queda cerrada. |

---

**Para:** el analista funcional (QA-35 a QA-38), el diseñador (QA-39) y el desarrollador (§4, informativo).

**Estado:**

| Consulta | Para | Estado |
|----------|------|--------|
| QA-35 | Analista | **Respondida** y aplicada en 01 y 04 (2.1.0). |
| QA-36 | Analista, con el dueño | **Respondida:** se acepta la propuesta. Aplicada en 05 2.1.0, §7.6. |
| QA-37 | Analista, con el dueño | **Respondida:** opción A. Aplicada en 05 2.1.0, §6.3. |
| QA-38 | Analista, con el dueño | **Respondida:** opción B, con "Corregir el medio de pago" (CU-24). Aplicada en 05 2.1.0, §6.3, §7.2 y §7.6. |
| QA-39 | Diseñador | **Respondida:** se acepta la propuesta, con detalles de pantalla ([entrega de prototipos 3](entrega_prototipos3_diseno_beer_house.md), §3, aprobada por el dueño). Aplicada en 05 2.2.0, §6.3 y §7.1. |

Ninguna frena el comienzo de la 2.0.0. Mientras no se respondan, el sistema rechaza los casos dudosos con un mensaje claro (05 §6.3 y §7.6).

## 1. Decisiones del dueño (2026-11-29)

Al revisar el aviso surgió que la rama `produccion` sigue en el esqueleto de la prueba técnica. Se lo pregunté al dueño:

| Tema | Decisión |
|------|----------|
| Dónde se usó el sistema | El local operó en vivo con el **sitio de testing**, con la versión de la etapa 4. **Producción no tiene datos**: todavía no tiene la versión funcional. |
| Datos de esa operación | **Se descartan.** Las jornadas, cuentas, pedidos, pagos y movimientos de caja de testing no se conservan. Los usuarios y la carta se mantienen. |
| Mientras se hace la 2.0.0 | **El negocio queda parado** hasta que se termine. Testing **mantiene la versión actual** hasta entonces. |

**Cómo lo aplica la arquitectura (05 2.0.0):**
- **DA-25:** la migración `0003` cambia el modelo sin convertir datos de operación.
  - En testing, borra los datos de operación y conserva lo demás.
  - En cualquier otro ambiente con jornadas, no hace nada y la app no arranca, para que nunca borre datos reales.
- **DA-20:** producción se crea recién con la 2.0.0, sobre una base vacía. Nunca tiene la 1.x.
- **§9.2:** testing queda en la versión actual (`75a7b39`) hasta que la 2.0.0 esté completa.
- **06 §1.2:** el local no opera con testing.

## 2. Consultas al analista

### QA-35. 04 §6 y 01 §1 parten de que producción tiene datos

- **Para:** analista.
- **Dónde:** 04 §6, "Paso de la versión 1.x a la 2.0.0 en producción"; 01 §1, "El sistema está en uso desde la versión funcional"; el aviso, §4, "Migración de producción".
- **Qué pasa:** producción no tiene datos (§1). No hay cuentas cobradas ni pagos que convertir.
- **Pedido:**
  - En 04 §6, conservar solo las filas de los roles: usuarios con Barman pasan a Mozo, el rol Barman queda desactivado y los registros anteriores no se modifican. Se aplican a los usuarios del sitio de testing.
  - Quitar las filas de cuentas cobradas, pagos, descuentos e ítems de barra, y aclarar que los datos de operación de testing se descartan por decisión del dueño.
  - En 01 §1, que el sistema se usó en vivo con el sitio de testing y que el negocio queda parado hasta la 2.0.0.
- **Afecta:** 04 §6, 01 §1. En 05 ya está aplicado (DA-25).

### QA-36. Anular un ítem pagado que tiene un descuento a cuenta

- **Para:** analista, con el dueño.
- **Dónde:** 04 §3, "Importe a pagar de un ítem" y "Crédito de la cuenta"; 01 RF-COB-10 a y RF-COB-13.
- **Problema:** con las fórmulas de 04 §3, el cliente recibe más de lo que pagó.
  - Una pinta de $ 5.000 se paga.
  - Después se le hace un descuento del 20 %. Como ya está pagada, el descuento es a cuenta: el crédito sube $ 1.000.
  - Después se anula la pinta con "Dejar a cuenta". Su importe a pagar es $ 5.000, porque el descuento a cuenta no se resta, así que el crédito sube $ 5.000.
  - El crédito queda en $ 6.000, pero el cliente pagó $ 5.000. Con "Devolver en efectivo" pasa lo mismo: $ 5.000 en efectivo más $ 1.000 de crédito.
- **Propuesta:** al anular un ítem pagado, se devuelve o se acredita **lo que se pagó por él menos su descuento a cuenta**. En el ejemplo, $ 4.000: con los $ 1.000 que ya tenía de crédito, el cliente recupera exactamente sus $ 5.000.
- **Mientras tanto:** anular un ítem pagado con descuento a cuenta se rechaza, y la pantalla lo explica.
- **Afecta:** 04 §3 (crédito), 01 RF-COB-13, 02 CU-13 3a.

### QA-37. Separar un ítem que tiene descuento

- **Para:** analista, con el dueño.
- **Dónde:** 01 RF-COB-01 (pagar parte de la cantidad), RF-ATE-07 (anular parte de la cantidad), RF-COB-10 a; 04 ITEM.
- **Problema:** hasta la 1.x, el descuento se fijaba con el cobro, así que un ítem nunca se separaba teniendo descuento. Desde la 2.0.0, el descuento por ítem se aplica en cualquier momento, y después se puede pagar o anular parte de la cantidad. No está dicho cómo se reparte el descuento entre las dos partes.
  - Ejemplo: "3 empanadas" por $ 3.000, con un descuento de $ 1.000 por demora. Se paga 1 empanada. ¿Cuánto descuento lleva la parte pagada y cuánto la que sigue sin pagar?
- **Alternativas:**
  - **A (recomendada). Repartirlo en proporción a la cantidad.** Un porcentaje queda igual en las dos partes. Un importe fijo se reparte según las unidades: en el ejemplo, $ 333,33 para la parte pagada y $ 666,67 para la otra. El centavo que sobra queda en la parte que sigue. Rige igual para pagar, para anular y para un descuento a cuenta.
  - **B. No permitir separar un ítem con descuento.** Hay que quitar el descuento (si el ítem está sin pagar), o pagar o anular el ítem entero. Es más simple, pero frena un caso común: "invitamos la demora, y el que se va paga lo suyo".
- **Mientras tanto:** rige B.
- **Afecta:** 01 RF-COB-01 y RF-COB-10; 02 CU-13 1b y CU-16 3a; 04 ITEM y DESCUENTO.

### QA-38. Cuándo se puede anular un pago

- **Para:** analista, con el dueño.
- **Dónde:** 01 RF-COB-12 y RN-22; 02 CU-23.
- **Problema:** anular un pago deja sus ítems sin pagar otra vez. Si después de ese pago pasó algo con sus ítems, la caja o el crédito quedan mal.
  - Un pago de $ 10.000 con QR cubrió 2 pintas.
  - Después se anuló 1 pinta con "Devolver en efectivo": salieron $ 5.000 de la caja.
  - Ahora se quiere anular el pago, porque en realidad fue en efectivo y no con QR. Si se anula, la pinta que sigue vuelve a deber $ 5.000. Los $ 5.000 devueltos por la anulada se entregaron por un pago que ya no existe.
  - Lo mismo pasa con un ítem del pago anulado "a cuenta" o con un descuento a cuenta: el crédito se armó con un dinero que el pago anulado ya no cubre.
- **Alternativas:**
  - **A (recomendada). No permitirlo en esos casos.** No se puede anular un pago si alguno de sus ítems se anuló después de pagarlo o tiene un descuento a cuenta. El sistema lo explica. En el resto de los casos, se anula como dice CU-23.
  - **B. Además de A, agregar "Corregir el medio de pago".** Cambia el medio de un pago sin anularlo y sin tocar sus ítems. Resuelve el caso más común de RF-COB-12 ("se registró QR y fue en efectivo") aunque los ítems hayan cambiado. Es una operación nueva, con motivo y auditada.
- **Mientras tanto:** rige A.
- **Afecta:** 01 RF-COB-12 y RN-22; 02 CU-23. Con B, también 01 §4.3 y un caso de uso nuevo.

## 3. Consulta al diseñador

### QA-39. Comanda de cocina con ítems separados y anulaciones en cualquier estado

- **Para:** diseñador.
- **Dónde:** pantalla de comanda de cocina (prototipos 2); 01 RF-COM-07; aviso del analista, §4, diseñador.
- **Qué cambia:**
  - Un ítem de cocina se puede **separar** mientras se prepara, si se paga una parte (05 §6.3). Por ejemplo, "2 hamburguesas" en preparación quedan como dos filas de 1, una pagada y otra no.
  - Cualquier mozo **anula en cualquier estado** (P-21), así que llegan avisos de anulación de ítems En preparación o Listos.
- **Propuesta:**
  - La comanda muestra como **una sola línea** las partes de un mismo ítem que estén en el mismo estado, con la cantidad sumada. Si las partes cambian de estado por separado, se muestran por separado.
  - El aviso de anulación es el mismo en cualquier estado, y dice en qué estado estaba ("anulado, ya estaba listo").
  - Si el ítem ya estaba Entregado, no hay aviso: no hay nada que frenar en la cocina.
- **Afecta:** el prototipo de comanda de cocina. En 05 queda como propuesta (§6.3, §7.1).

## 4. Para el desarrollador (informativo)

### 4.1 Qué cambia en 05 (2.0.0)

| Tema | Dónde | Resumen |
|------|-------|---------|
| Roles | §6.3, §8 | `rol.activo`. BARMAN queda con `activo = 0`: no se asigna ni se elige. |
| Bebidas | §6.2, §6.3, §7.1 | `pedido.ya_entregado`, `item.entregado_por`. Un ítem de barra va de PENDIENTE a ENTREGADO, con un `CHECK`. No hay comanda de barra. |
| Franjas y listados | §7.1 | "Para preparar en barra" y "Para entregar" viajan en la respuesta de los listados, con el saldo y el crédito de cada cuenta. Quedan tres pantallas con actualización automática. |
| Pagos | §6.2, §6.3, §7.6 | `pago` como acto (A_CUENTA / CIERRE), `pago_medio` (MEDIO / CREDITO), `pago_item` con `UNIQUE(item_vigente)`, `devolucion`, `descuento.a_cuenta`, `item.destino_anulacion`. |
| Crédito y saldo | DA-24 | Se derivan con una sola función de `src/shared`. No se guardan. |
| Cuenta | §6.3, §7.2, §7.7 | CERRADA en lugar de COBRADA, `cerrada_*`, `CUENTA_CERRADA`. La reapertura anula solo lo del cierre. |
| Concurrencia | §7.2 | Pago doble de un ítem (`PAGO_CAMBIO`), cierre doble (`CUENTA_CERRADA`), entrega doble desde la franja (`ITEM_YA_ENTREGADO`), anulación doble de un pago (`PAGO_YA_ANULADO`). El pago a cuenta no compara la versión de la cuenta; el cierre sí. |
| Migración | DA-25, DA-15 | `0003`, la única que no es compatible con la versión anterior. Ver §4.3. |
| Pruebas | §12 | Saldo y crédito, migración 0003 y los tres casos nuevos de concurrencia. |

### 4.2 Decisiones del [avance](avance_version_funcional_beer_house.md) que cambian

| # | Decisión | Qué pasa en la 2.0.0 |
|---|----------|----------------------|
| 12 | `cuenta.version` sube solo con pedidos y anulaciones | Sube también con descuentos, pagos y anulaciones de pagos: todo lo que cambia el saldo. Las preparaciones y entregas siguen sin tocarla. |
| 13 | Entregar sin estar Listo: el gerente o el sector | Para las bebidas ya no aplica: cualquier mozo las entrega desde la franja. Para la cocina sigue igual. |
| 14 | No se anula un ítem Listo o Entregado | Se anula en cualquier estado (P-21). |
| 15 | Pantalla de inicio del Barman | No hay Barman. La del Mozo es el listado de mesas. |
| 17 | La anulación parcial separa el ítem | Se mantiene y se extiende al pago parcial (05 §6.3). Con descuento, ver QA-37. |
| 18 | Los descuentos se confirman con el cobro | El descuento por ítem se registra en el momento. El de la cuenta, con el cierre. |
| 20 | Una cuenta toda invitada se cobra sin pagos | Si tiene ítems sin pagar, el cierre inserta un pago CIERRE de $ 0 que los cubre, sin medios. |
| 22 | Efectivo en el primer medio en efectivo | Se mantiene, y las devoluciones restan de ese medio. |

DV-07, "Cerrar cuenta sin consumo": el dueño la mantiene como la construiste, para el Mozo o el Gerente, y suma una condición. La cuenta no puede tener ítems vigentes ni dinero cobrado sin devolver ([respuestas de la ronda 6](respuestas_arquitectura_ronda6_beer_house.md); 05 §7.6).

### 4.3 Migración y publicación

- **Testing mantiene la versión actual** (`75a7b39`) hasta que la 2.0.0 esté completa (decisión del dueño). La 2.0.0 se construye y se prueba en tu máquina, contra MariaDB 11.8.9.
- Al subir la 2.0.0 a `testing`, la `0003` (DA-25):
  1. **antes de cambiar nada**, cuenta las jornadas. Si hay alguna y `AMBIENTE` no es `testing`, no hace nada y la app no arranca, con el motivo en el log;
  2. en testing, borra `arqueo_detalle`, `movimiento_caja`, `pago`, `descuento`, `item`, `pedido`, `cuenta` y `jornada`, y la auditoría de esas entidades;
  3. cambia las tablas (05 §6.3);
  4. pasa los usuarios Barman a Mozo, desactiva el rol Barman y cierra las sesiones abiertas con rol activo BARMAN.
- MariaDB confirma cada `ALTER TABLE` por separado. Por eso el control del paso 1 va antes de cualquier cambio, y conviene que cada paso sea seguro de repetir si el arranque se corta a mitad de camino.
- **Producción** se crea después de que el dueño valide la 2.0.0 en testing. Corre las migraciones 0001 a 0003 sobre su base vacía, y después la carga inicial.
- No se vuelve a la 1.x: si la 2.0.0 falla en testing, se corrige hacia adelante (05 §9.4, paso 6).
- Antes de subir la 2.0.0, avisá al dueño que se borran las jornadas, cuentas y pagos de testing, aunque ya lo decidió.
