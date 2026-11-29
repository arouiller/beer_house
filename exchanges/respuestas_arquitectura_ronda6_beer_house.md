# Juan Griego Beer House — Respuestas a las consultas de arquitectura, ronda 6

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (analista funcional)  | Respuestas a QA-35 a QA-38, con decisiones del dueño en QA-36 a QA-38, y a DV-07, pendiente desde el avance de la etapa 4. Aplicado en 00 (1.2.28), 01 (2.1.0), 02 (2.1.0), 03 (2.1.0) y 04 (2.1.0). Actualiza el aviso de cambio de operatoria (1.1.0). |

---

Responde a [consultas_arquitectura_ronda6_beer_house.md](consultas_arquitectura_ronda6_beer_house.md) (1.0.0), §2, y a la consulta DV-07 de [avance_version_funcional_beer_house.md](avance_version_funcional_beer_house.md) (1.6.0), §7.3. QA-39 es para el diseñador.

**Para:** el arquitecto y el desarrollador.

**Estado:**

| Consulta | Estado | Lo que rige |
|----------|--------|-------------|
| QA-35 | Aplicada | Producción sin datos; testing descarta los datos de operación. |
| QA-36 | Respondida por el dueño | Se acepta la propuesta. |
| QA-37 | Respondida por el dueño | Opción A. Reemplaza la B, que regía mientras tanto. |
| QA-38 | Respondida por el dueño | Opción B. Agrega una operación a lo que regía mientras tanto (la A). |
| DV-07 | Respondida por el dueño | Opción A: se mantiene lo construido, con una condición más. |

---

## QA-35. Producción no tiene datos

- **Respuesta:** se aplica el pedido, a partir de la decisión del dueño que registraste en la §1.
- **Documentos actualizados:**
  - **01 §1:**
    - el local operó en vivo con el sitio de testing, hasta la etapa 4;
    - producción no tiene datos;
    - los datos de operación de testing se descartan, y se conservan los usuarios y la carta;
    - el negocio queda parado hasta la 2.0.0.
  - **04 §6:** pasa a llamarse "Paso de la versión 1.x a la 2.0.0 en el sitio de testing".
    - Quedan solo las filas de los roles: los usuarios Barman pasan a Mozo, el rol Barman queda desactivado y los registros que se conservan no se modifican.
    - Se quitan las filas de cuentas cobradas, pagos, descuentos e ítems de barra.
    - Se dice qué se descarta y qué se conserva.
  - **Aviso de cambio de operatoria (1.1.0), §4:** se corrige la referencia a la migración de producción.
- Lo que se conserva, además de usuarios y carta (mesas, sectores, medios de pago y configuración), sigue lo que dice DA-25: se borran solo los datos de operación.

## QA-36. Anular un ítem pagado que tiene un descuento a cuenta

- **Respuesta del dueño:** **acepta la propuesta.** Al anular un ítem pagado, se devuelve o se acredita lo que se pagó por él menos lo que ya se le acreditó por su descuento a cuenta.
- En el ejemplo, se devuelven o acreditan $ 4.000. Con los $ 1.000 de crédito que ya tenía, el cliente recupera exactamente sus $ 5.000.
- Rige igual para "Devolver en efectivo" y para "Dejar a cuenta".
- La fórmula anterior de 04 §3 era un error del analista.
- **Documentos actualizados:**
  - 01 RF-COB-13, con el ejemplo;
  - 02 CU-13 3a;
  - 04 §3: nueva fila "Importe a devolver o acreditar al anular un ítem pagado", y el crédito de la cuenta pasa a usarla.
- **Para el desarrollador:** se levanta el rechazo provisorio.

## QA-37. Separar un ítem que tiene descuento

- **Respuesta del dueño:** **opción A**, repartirlo en proporción a la cantidad.
  - Un porcentaje queda igual en las dos partes.
  - Un importe fijo se reparte por unidades. El centavo que sobra queda en la parte que sigue sin pagar o sin anular.
  - Rige para pagar, para anular y para un descuento a cuenta.
- **Documentos actualizados:**
  - 01 RF-COB-10 (con el ejemplo de las empanadas), RF-COB-01, RF-ATE-07 y RN-16;
  - 02 CU-13 1b y CU-16 3a;
  - 03 §5.1;
  - 04 ITEM y DESCUENTO.
- **Para el desarrollador:** reemplaza la opción B, que regía mientras tanto.

## QA-38. Cuándo se puede anular un pago

- **Respuesta del dueño:** **opción B.**
  - **No se anula un pago** si alguno de sus ítems se anuló después de pagarlo o tiene un descuento a cuenta. El sistema lo explica y ofrece corregir el medio.
  - Se agrega **"Corregir el medio de pago"**:
    - cambia los medios de un pago y sus importes, que deben seguir sumando el importe del pago;
    - no anula el pago ni toca sus ítems;
    - la hacen el Gerente o el Mozo, con la cuenta abierta, igual que anular un pago;
    - lleva motivo, queda auditada con los medios anteriores y los nuevos, y figura en el reporte de anulaciones.
- **Documentos actualizados:**
  - 01: RF-COB-12, nuevo RF-COB-16, RN-22, matriz de §4.3, RNF-10 y RF-REP-05;
  - 02: CU-23 2a y 2b, y nuevo **CU-24 Corregir el medio de pago**;
  - 03: §5.1 y §7;
  - 04: PAGO y PAGO_MEDIO. Cómo se guarda la corrección lo definís vos.
- **Agregado del analista, para que lo valides:** en CU-24 3b, el importe pagado con **crédito de la cuenta** no se corrige, porque no es un medio de caja. Solo se corrigen los demás medios. Si esto choca con el modelo, avisame.
- **Concurrencia:** corregir un pago que otro anuló o corrigió mientras tanto se rechaza (CU-24 5a). Es un caso nuevo para 05 §7.2.

## DV-07. Cuenta abierta sin nada para cobrar

- **Respuesta del dueño:** **opción A.** Se mantiene "Cerrar cuenta sin consumo" como lo construyó el desarrollador:
  - lo usan el Mozo o el Gerente;
  - la cuenta queda Anulada con el motivo "Cuenta sin consumo";
  - la mesa queda libre;
  - queda auditado.
- **Condición agregada por la 2.0.0:** la cuenta no puede tener ítems vigentes **ni dinero cobrado sin devolver**. Una cuenta con crédito se cierra normalmente, y el crédito se devuelve en efectivo.
- **Documentos actualizados:**
  - 01: RF-COB-07, matriz de §4.3 (nueva fila) y RF-REP-05, donde las cerradas sin consumo figuran como cuentas anuladas;
  - 02: CU-22 1a, que reemplaza "se anula con CU-17";
  - 03: §4 y §7;
  - 04: CUENTA.
- El desarrollador la dejó en el [avance](avance_version_funcional_beer_house.md). Respondo acá porque el arquitecto la retomó en la ronda 6, §4.2.
