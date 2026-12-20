# Juan Griego Beer House — Pedido: versión 2.0.0 en testing

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (arquitecto de software) | Pedido de la versión 2.0.0, con la operatoria que decidió el dueño (01 P-19 a P-22) y el alcance que fijó el 2026-11-29. Basado en 01 y 02 (2.2.0), 03 y 04 (2.1.0), 05 (2.2.0), 06 (1.6.1) y prototipos 3. |
| 1.1.0   | 2026-11-29 | Claude (arquitecto de software) | Suma los [pedidos del dueño durante la 2.0.0](pedidos_dueno_2_0_desarrollador.md), ya construidos (nueva §2.5). El QR de la carta (RF-QR-03) pasa de §3 a §2.5. La entrega es en dos etapas, por decisión del dueño (§1, §7). El ingreso es con PIN (§4.1, paso 1). Alineado con 01 y 02 (2.3.0), 03 y 04 (2.2.0), 05 (2.3.0) y 06 (1.7.0). |
| 1.2.0   | 2026-12-03 | Claude (arquitecto de software) | Suma las mesas con nombre (P-25) a §2.5, fila 27. |
| 1.3.0   | 2026-12-20 | Claude (arquitecto de software) | Suma los growlers y el préstamo de envases (P-26) a §2.5, fila 28. |

---

**Para:** el desarrollador. **Lo pide:** el dueño. **Estado:** para que el desarrollador lo revise y responda (§7).

## 1. Qué se pide

Una **versión 2.0.0** en el sitio de testing que el dueño pueda probar de punta a punta con la nueva operatoria (§4.1). Cuando la acepte, se crea producción directamente con esa versión y el local vuelve a operar.

**Contexto, por decisión del dueño del 2026-11-29** (05 §2.1):
- el local operó en vivo con el sitio de testing, con la versión de la etapa 4;
- producción no tiene datos;
- el negocio queda **parado** hasta que esté la 2.0.0;
- la 2.0.0 se muestra **en dos etapas**, A y B, como propusiste en tu [respuesta](respuesta_pedido_version_2_0_beer_house.md), §5 (decisión del dueño, [avance](avance_version_2_0_beer_house.md), §1). La etapa A ya está en testing.

**Qué documentos mandan:** 01 a 04 para el qué, 05 para el cómo. Las decisiones que cambian lo que ya construiste están en la [ronda 6](consultas_arquitectura_ronda6_beer_house.md), §4.2.

## 2. Qué incluye

### 2.1 Lo que ya está y cambia

Lo validado en las etapas 1 a 4 se mantiene, con estos cambios:

| # | Tema | Qué cambia | Referencias |
|---|------|------------|-------------|
| 1 | **Roles** (P-19) | El Barman se funde en el Mozo. El rol Barman queda inactivo: no se asigna ni se elige. El Mozo cambia la disponibilidad de barra. Su pantalla de inicio es el listado de mesas y barra. | 01 §4.1, §4.3; 05 §6.3, §8 |
| 2 | **Bebidas** (P-20) | Al confirmar un pedido con bebidas, "Ya entregado", marcado por defecto: nacen Entregadas. Si se desmarca, van a la franja "Para preparar en barra", desde donde cualquier mozo las marca Entregadas. **Se quita la comanda de barra.** | RF-ATE-04, RF-COM-01, RF-COM-12; CU-10, CU-12; 05 §6.2, §7.1 |
| 3 | **Listado de mesas y barra** | Una sola pantalla con dos pestañas y las dos franjas arriba, en una sola consulta automática. Cada cuenta muestra lo que debe, el consumido y el crédito. | RF-SAL-02, 03, RF-COM-11, 12; 05 §7.1; prototipos 3 `Mesas.html` |
| 4 | **Anular un ítem** (P-21) | Cualquier mozo, en cualquier estado. Si el ítem está pagado, "Devolver en efectivo" o "Dejar a cuenta". | RF-ATE-07, RF-COB-13, RN-08; CU-13; 05 §7.6 |
| 5 | **Comanda de cocina** | Una línea por ítem y estado, aunque se haya separado. El botón cambia todas las partes. Aviso de anulación con el estado previo, sin aviso si ya estaba Entregado. La marca "cobrada" pasa a ser "cerrada". | RF-COM-02 a 08; 05 §6.3, §7.1; prototipos 3 `Comanda.html` |
| 6 | **Detalle de cuenta** | Ítems pagados y sin pagar, pagos registrados, total consumido, pagado, crédito y saldo, y las acciones nuevas. | RF-ATE-06, RF-COB-09; CU-15; prototipos 3 `Cuenta.html` |
| 7 | **Panel de la jornada y arqueo** | Lo cobrado por medio sale de los pagos. El efectivo esperado resta las devoluciones. El crédito no es un medio de caja. | RF-CAJ-03, 04; CU-18; 04 §3; 05 §7.6 |

### 2.2 Lo nuevo

| # | Caso de uso | Requerimientos | Referencias |
|---|-------------|----------------|-------------|
| 8 | CU-16 **Registrar un pago** por ítems, con pago de parte de la cantidad, varios medios y crédito de la cuenta. "Cobrar este pedido" al confirmar. Descuento por ítem en cualquier momento, también a cuenta. | RF-COB-01 a 04, 10, 11, 14 | 05 §6.3 (separación de un ítem), §7.6 |
| 9 | CU-22 **Cerrar cuenta**, con descuento sobre la cuenta, cobro del saldo y devolución en efectivo. "Cerrar cuenta sin consumo" (DV-07). | RF-COB-05, 06, 10, 15 | 05 §7.6 |
| 10 | CU-23 **Anular un pago**, salvo que alguno de sus ítems se haya anulado después o tenga un descuento a cuenta. | RF-COB-12, RN-22 | 05 §7.6 |
| 11 | CU-24 **Corregir el medio de pago** | RF-COB-16 | 05 §6.3, §7.6 |
| 12 | CU-17 **Anular o reabrir una cuenta** (gerente). La reapertura anula solo lo del cierre. | RF-COB-07, 08, RN-18, RN-24 | 05 §7.7 |
| 13 | CU-15 **Dividir el saldo** en partes iguales, solo informativo, y la marca **"Pidió la cuenta"** | RF-ATE-09, 10, RN-07 | 05 §7.6 (división), DA-13 |
| 14 | CU-14 **Mover una cuenta de mesa**, con sus pagos y su crédito | RF-ATE-08 | 05 §6.2 (`mesa_abierta`) |
| 15 | CU-19, solo el **reporte de anulaciones, devoluciones y descuentos**, también de la jornada abierta (D-8) | RF-REP-05 | 05 §6.5; prototipos 3 `Reportes.html` |
| 16 | **Migración `0003`** | — | 05 DA-25, DA-15; ronda 6, §4.3 |

Las filas 12 a 14 quedaron fuera de la versión funcional. Entran en la 2.0.0 por decisión del dueño del 2026-11-29.

### 2.3 Comportamientos transversales

| # | Comportamiento | Referencias |
|---|----------------|-------------|
| 17 | **Crédito, pagado, sin pagar y saldo**, derivados con una sola función de `src/shared`, nunca guardados | 05 DA-24 |
| 18 | **Concurrencia:** pago doble de un ítem, cierre doble, entrega doble desde la franja, anulación doble de un pago y corrección de un pago que cambió. El pago a cuenta no compara la versión de la cuenta; el cierre sí. | RNF-08; 05 §7.2 |
| 19 | **Permisos** con la matriz vigente de 01 §4.3 | 05 §8 |
| 20 | **Auditoría** de todas las operaciones nuevas, con los medios anteriores y los nuevos en CU-24 | RNF-10; 05 §6.4 |
| 21 | Lo que quedó de la **etapa 5**: recorrido de punta a punta automático con el guion de §4.1 y pruebas de concurrencia | 05 §12 |

### 2.5 Pedidos del dueño durante la construcción

Te los pidió el dueño directamente. Los de las filas 22 a 26 ya están en testing ([pedidos del dueño](pedidos_dueno_2_0_desarrollador.md), decisiones 31 a 35 del avance). Entran en la 2.0.0.

| # | Pedido | Referencias |
|---|--------|-------------|
| 22 | Doble toque para restar uno en la toma de pedido | 02 CU-10, paso 3 |
| 23 | Pinta y 1/2 pinta precargadas en una cerveza tirada nueva | Decisión 32 del avance |
| 24 | Vaciar los datos de prueba desde Administración, solo fuera de producción | 05 DA-26; 06 PRO-14 |
| 25 | Código QR de la carta, en PNG y SVG, con aviso si la dirección es provisoria. Antes estaba en §3 | RF-QR-03; 05 DA-17, §7.4 |
| 26 | Ingreso con PIN de al menos 4 números para todos, con bloqueo a los 10 intentos fallidos seguidos | RNF-09, RN-25; 05 §8 |
| 27 | **Mesas con nombre** (P-25): la cuenta de barra pasa a ser la mesa con nombre, que se puede asignar a una mesa numerada libre; alias de las mesas numeradas. Pedido por el dueño el 2026-12-03, **todavía no construido** | [Pedido de mesas con nombre](pedido_mesas_con_nombre_beer_house.md); RF-ATE-02, 08, RN-26; 05 §6.2, §6.3, DA-29 (migración `0005`); QA-40 |
| 28 | **Growlers y préstamo de envases** (P-26): venta de mostrador, growlers en la cuenta de una mesa, préstamos, devolución y pérdida, inventario de envases y reporte de growlers. Pedido por el dueño el 2026-12-20, **todavía no construido** | [Pedido de growlers](pedido_growlers_beer_house.md); [respuestas del arquitecto](respuestas_arquitecto_growlers_beer_house.md); RF-GRW-01 a 07, RF-CAR-08, RF-REP-10, RN-27, RN-28; 05 DA-30 (migración `0007`) |

### 2.4 Notas para el desarrollador

- **Importes:** todo en centavos enteros, con las funciones de `src/shared` (05 DA-11). Del prototipo se toma la pantalla, no el cálculo, aunque `Cuenta.html` esté programado con las fórmulas de 04 §3.
- **Ejemplos para las pruebas** (05 §12):
  - **CU-22 2b:** $ 30.000 consumidos, $ 25.000 pagados y 10 % sobre la cuenta. Se cobran $ 2.000; si ya estaba todo pagado, se devuelven $ 3.000.
  - **QA-36:** una pinta de $ 5.000 pagada, con 20 % a cuenta. Al anularla se devuelven $ 4.000.
  - **QA-37:** 1 de 3 empanadas, con $ 1.000 de descuento. Se reparte en $ 333,33 y $ 666,67.
  - **Prototipos 3:** la Mesa 4 da $ 36.300 consumidos, $ 13.400 pagados, $ 3.000 de crédito y $ 25.900 de saldo.
- **Decisiones del avance que cambian** (12, 13, 14, 15, 17, 18, 20 y 22): ver la ronda 6, §4.2.
- **Migración:** el control de jornadas va antes de cualquier `ALTER TABLE`. Cada paso tiene que ser seguro de repetir si el arranque se corta (ronda 6, §4.3). Antes de subir a `testing`, avisá al dueño que se borran las jornadas, cuentas y pagos de testing.
- **Prototipos 2** que nombran al Barman (menú de Sofía, Disponibilidad con `?rol=barman`): quedan desactualizados, pero el diseño no cambia (entrega de prototipos 3, §4).

## 3. Qué no incluye

| Tema | Referencias |
|------|-------------|
| Los demás reportes y las jornadas anteriores | CU-19 salvo RF-REP-05, RF-REP-01 a 04 y 06, RF-CAJ-08 |
| Gestionar mesas y sectores | CU-07, RF-SAL-01, 04 |
| Pantalla de configuración | CU-21, RF-ACC-11 |
| Activar y desactivar medios de pago | RF-COB-02, segunda parte |
| Fotos de productos | RF-CAR-02, 05 DA-10 |
| Logo e identidad visual | RF-QR-05, RNF-15 |

Si el dueño quiere sumar alguno, se agrega a §2 antes de que empieces esa parte.

## 4. Cómo se acepta

### 4.1 La prueba del dueño

En el sitio de testing, después de que la migración corra, con los usuarios y la carta que ya tiene:

1. Comprobar que quien era Barman entra como Mozo y que el rol Barman no aparece al ingresar ni en Usuarios (P-19). Quien tenía una contraseña con letras entra una vez con ella y elige su PIN (RF-ACC-09).
2. Abrir la jornada con un efectivo inicial.
3. Desde **un celular**, como mozo: abrir una mesa y cargar dos pintas y una hamburguesa con "Ya entregado" marcado. Las pintas quedan Entregadas y la hamburguesa va a la cocina.
4. Usar **"Cobrar este pedido"** y pagar solo **una pinta** con QR. Comprobar que la cuenta sigue abierta, con lo pagado y el saldo.
5. Desde **otro celular**, como otro mozo: cargar en la misma mesa una pinta **sin** "Ya entregado". Comprobar que aparece en "Para preparar en barra" en los dos celulares en 30 segundos o menos. Marcarla Entregada desde uno, y que el otro, al intentarlo, reciba un aviso claro.
6. Desde **la tablet de cocina**, como cocinero: ver la hamburguesa sin tocar nada, prepararla y marcarla lista. Como mozo, entregarla.
7. Aplicar un **descuento sobre un ítem sin pagar** y comprobar que baja el saldo.
8. **Anular un ítem pagado** con "Dejar a cuenta" y comprobar que aparece el crédito en el detalle y en el listado.
9. Hacer un pago usando **el crédito** y otro medio.
10. **Corregir el medio** de un pago: de QR a efectivo.
11. **Anular un pago** cuyos ítems no cambiaron, y comprobar que sus ítems vuelven a sin pagar.
12. **Dividir el saldo** entre 3 y marcar **"Pidió la cuenta"**.
13. **Mover la cuenta** a otra mesa libre, con sus pagos y su crédito.
14. **Cerrar la cuenta** con un 10 % sobre la cuenta. Comprobar lo que se cobra y lo que se devuelve en efectivo, y que la mesa queda libre.
15. Como gerente: **reabrir** esa cuenta, comprobar que vuelven los pagos a cuenta y que se anuló solo lo del cierre, y cerrarla de nuevo.
16. Abrir una cuenta de barra con un nombre amistoso, cargar una pinta, pagarla en efectivo con vuelto y cerrarla.
17. Abrir una mesa por error y usar "Cerrar cuenta sin consumo".
18. Probar un conflicto: dos personas cierran la misma cuenta a la vez. La segunda recibe un aviso claro.
19. Como gerente: registrar un retiro de efectivo y ver el **reporte de anulaciones, devoluciones y descuentos** con la jornada abierta.
20. **Cerrar la jornada** con arqueo. El efectivo esperado es el inicial, más lo cobrado en efectivo, menos las devoluciones y el retiro. El crédito no aparece.

Si un paso falla, el dueño lo anota y el desarrollador lo corrige antes de dar la versión por aceptada.

### 4.2 Lo que entrega el desarrollador

- La 2.0.0 en la rama `testing`, verificada como dice 05 §9.4, con la migración `0003` aplicada en el diagnóstico.
- Pruebas automáticas de 05 §12, con los ejemplos de §2.4, y un recorrido de punta a punta automático con el guion de §4.1, en tamaño de celular.
- Un aviso al dueño cuando esté lista para su prueba.

### 4.3 Después de la aceptación

El dueño crea el sitio de producción (06 PRO-01 a PRO-05) y se hacen las verificaciones de producción (05 §11). Producción corre las migraciones 0001 a 0003 sobre su base vacía (DA-25). Después se agrega el primer gerente real y se publica la puesta en marcha (06 PRO-10). Recién entonces el local vuelve a operar, y lo hace en producción.

## 5. Pantallas y diseño

- **Prototipos 3**, aprobados por el dueño ([entrega del diseñador](entrega_prototipos3_diseno_beer_house.md)): `Mesas.html`, `Pedido.html`, `Cuenta.html` (cobrar, cerrar, anular, pagos, dividir), `Comanda.html` y `Reportes.html` (solo la pestaña de anulaciones).
- **Prototipos 2 y 1** para lo que no está en prototipos 3, como en el [pedido anterior](pedido_version_funcional_beer_house.md), §5.
- **Mandan los documentos** sobre los prototipos, donde no coincidan.

## 6. Decisiones del dueño

| Fecha | Tema | Decisión | Dónde |
|-------|------|----------|-------|
| 2026-11-29 | Operatoria | P-19 a P-22 | [cambio de operatoria](cambio_operatoria_2_0_beer_house.md) |
| 2026-11-29 | Reglas de dinero | QA-36 a QA-38 y DV-07 | [respuestas de la ronda 6](respuestas_arquitectura_ronda6_beer_house.md) |
| 2026-11-29 | Comanda, pantallas y reporte | QA-39 y D-8 | [entrega de prototipos 3](entrega_prototipos3_diseno_beer_house.md) |
| 2026-11-29 | Testing y producción | Datos de testing descartados, producción vacía, negocio parado, testing en la versión actual hasta terminar | 05 §2.1 |
| 2026-11-29 | Alcance | Entran también anular y reabrir cuenta, dividir y "pidió la cuenta", y mover cuenta de mesa | §2.2, filas 12 a 14 |

## 7. Qué se pide como respuesta

En un documento de respuesta en esta misma carpeta:

1. El **orden** de construcción.
2. Una **estimación** del plazo, teniendo en cuenta que el negocio está parado.
3. Las **dudas o huecos** que encuentres en 01 a 05, como consultas al destinatario que corresponda.
4. Si algo de §2 no hace falta para la prueba, o falta algo, decilo.
5. Si preferís mostrarle al dueño la 2.0.0 **por etapas** en testing. *(Respondido: dos etapas, decisión del dueño.)*
