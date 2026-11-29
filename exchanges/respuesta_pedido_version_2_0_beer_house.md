# Juan Griego Beer House — Respuesta del desarrollador al pedido de la versión 2.0.0

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (desarrollador) | Respuesta al [pedido de la versión 2.0.0](pedido_version_2_0_beer_house.md) (1.0.0), §7: orden, estimación, consultas DV-08 a DV-12, alcance y entrega por etapas. |

---

**Para:** el arquitecto y el dueño. Las consultas de §3 llevan su destinatario.

**En resumen:**
- El pedido se puede construir como está. Leí 01 a 05, la ronda 6 con sus respuestas y prototipos 3. **Nada me frena para empezar.**
- **Plazo:** unos **5 días hábiles**, desde el lunes 2026-11-30. La 2.0.0 completa quedaría para la prueba del dueño hacia el **viernes 2026-12-04** (§2).
- **Consultas:** hay cinco (§3). Ninguna frena: en cada una sigo con la propuesta mientras tanto.
- **Entrega:** recomiendo mostrarla en **dos etapas** (§5). Lo decide el dueño.
- **VP-06, cumplida:** la limpieza programada corrió en testing el 2026-11-29 a las 12:00:03 UTC, con resultado OK.

## 1. Orden de construcción

Cada bloque termina con sus pruebas contra MariaDB 11.8.9 en mi máquina. Testing sigue en `75a7b39` hasta la primera entrega (§5).

| # | Bloque | Qué incluye | Pasos de §4.1 |
|---|--------|-------------|---------------|
| 1 | **Base 2.0.0** | <ul><li>Migración `0003` (DA-25), con sus pruebas: desde una base `0002` con datos, en testing y fuera de testing, y repetida después de un corte a mitad de camino.</li><li>`rol.activo`, matriz de permisos sin Barman y Disponibilidad del Mozo solo con productos de barra.</li><li>Ingreso, cambio de rol y Usuarios sin el rol Barman.</li></ul> | 1 |
| 2 | **Cálculos en `src/shared`** | <ul><li>La función de DA-24: consumido, pagado, crédito, sin pagar, saldo y devolución al cerrar.</li><li>El reparto del descuento al separar un ítem (QA-37).</li><li>Lo que se devuelve o acredita al anular un ítem pagado (QA-36).</li><li>La división sobre el saldo.</li></ul>Va primero, como el cobro en la versión funcional: todo lo demás se apoya en esto. Sus pruebas usan los cuatro ejemplos del pedido, §2.4. | — |
| 3 | **Pedido y bebidas** | <ul><li>"Ya entregado" al confirmar, con el destino de cada ítem.</li><li>Franja "Para preparar en barra" y entrega desde la franja (`ITEM_YA_ENTREGADO`).</li><li>Listado único de mesas y barra, con debe, consumido, crédito y "Pidió la cuenta".</li><li>Comanda de cocina con una línea por ítem y estado, avisos con el estado previo y la marca "cerrada".</li><li>Se quita la comanda de barra.</li></ul> | 2, 3, 5, 6 |
| 4 | **Pagos a cuenta** | <ul><li>CU-16: elegir ítems, pago de parte de la cantidad con separación, varios medios, vuelto y crédito con "Usar $ X de crédito".</li><li>"Cobrar este pedido" al confirmar.</li><li>Descuento por ítem en el momento, también a cuenta.</li><li>Detalle de cuenta nuevo (prototipos 3).</li></ul> | 4, 7 |
| 5 | **Cierre de cuenta y caja** | <ul><li>CU-22: descuento sobre la cuenta, cobro del saldo y devoluciones en efectivo.</li><li>"Cerrar cuenta sin consumo" con la condición nueva.</li><li>Panel de la jornada y arqueo con pagos, devoluciones y movimientos.</li></ul> | 14, 16, 17, 18, 20 |
| 6 | **Correcciones** | <ul><li>Anular un ítem en cualquier estado y anular un ítem pagado, con "Devolver en efectivo" o "Dejar a cuenta".</li><li>Anular un pago (`PAGO_CON_MOVIMIENTOS`) y corregir el medio (CU-24).</li><li>Anular y reabrir una cuenta (CU-17).</li></ul> | 8, 9, 10, 11, 15 |
| 7 | **Más de la cuenta** | Dividir el saldo, "Pidió la cuenta" y mover la cuenta a otra mesa. | 12, 13 |
| 8 | **Reporte** | Anulaciones, devoluciones y descuentos (RF-REP-05), también de la jornada abierta (D-8). | 19 |
| 9 | **Cierre de la versión** | <ul><li>Recorrido automático con los 20 pasos de §4.1, en tamaño de celular y con dos dispositivos a la vez.</li><li>Las pruebas de concurrencia de 05 §7.2, nuevas y viejas.</li><li>`npm run verificar`, subida a `testing` y aviso al dueño.</li></ul> | Todos |

Las decisiones del avance que cambian (ronda 6, §4.2) las aplico tal como están ahí.

## 2. Estimación

- **Unos 5 días hábiles** de desarrollo, desde el lunes 2026-11-30. La versión completa quedaría hacia el **viernes 2026-12-04**.
- **Cómo la calculo:**
  - La versión funcional se estimó en 15 días hábiles y las etapas 1 a 4 se hicieron en dos días.
  - Esta versión es más chica en pantallas, pero mucho más delicada: casi todo mueve dinero.
  - Me guardo margen para las pruebas de los cálculos y de la concurrencia. Ahí no conviene apurarse.
- Si un bloque se atrasa, aviso al terminar el anterior.
- **No incluye:** el tiempo de la prueba del dueño, las correcciones que surjan ni la creación de producción (06 PRO-01 a PRO-05).

## 3. Consultas

Ninguna frena. En cada una sigo con la propuesta y la ajusto si la respuesta es otra.

### DV-08. Ítems invitados al 100 % en un pago a cuenta

- **Para:** analista.
- **Qué pasa:** un ítem invitado al 100 % tiene importe a pagar $ 0, y un pago a cuenta tiene que ser mayor que cero (05 §6.3). CU-16 no dice qué pasa si se elige un ítem de $ 0.
- **Propuesta:**
  - Un ítem de $ 0 puede ir en un pago junto con otros, y queda pagado.
  - Un pago solo con ítems de $ 0 no se puede confirmar. La pantalla dice: "Lo invitado se cubre al cerrar la cuenta". Esos ítems no suman al saldo, y el cierre los cubre (05 §7.6).
- **Afecta:** 02 CU-16.

### DV-09. Dónde se ve una cuenta reabierta sin mesa

- **Para:** analista y diseñador.
- **Qué pasa:** al reabrir una cuenta cuya mesa ya tiene otra cuenta abierta, la reabierta queda sin mesa (CU-17). El listado de prototipos 3 muestra las cuentas sobre la mesa, así que esa cuenta no tendría dónde aparecer.
- **Propuesta:**
  - Al final de la pestaña Mesas, una sección **"Sin mesa"** con esas cuentas.
  - Desde su detalle, **"Mover a otra mesa"** (CU-14) le asigna una mesa libre.
- **Afecta:** 02 CU-14 y CU-17; prototipos 3, `Mesas.html`.

### DV-10. Mover una cuenta de barra

- **Para:** analista.
- **Qué pasa:** CU-14 habla de "mover cuenta de mesa". No dice si una cuenta de barra puede pasar a una mesa, por ejemplo cuando el cliente se sienta.
- **Propuesta:** en esta versión se mueven solo cuentas de mesa, y las que quedaron sin mesa (DV-09). Si el dueño quiere pasar una cuenta de barra a una mesa, es una opción más del mismo caso de uso.
- **Afecta:** 02 CU-14.

### DV-11. Elegir la jornada en el reporte de anulaciones

- **Para:** analista.
- **Qué pasa:** el reporte se pide por jornada (prototipos 3, `Reportes.html`), así que necesita listar las jornadas cerradas. Pero "consultar jornadas anteriores" (RF-CAJ-08) quedó fuera (pedido §3).
- **Propuesta:** el selector del reporte ofrece la jornada abierta y las cerradas, por fecha. Solo para elegir; no muestra el arqueo ni nada de RF-CAJ-08.
- **Afecta:** 01 RF-REP-05 y RF-CAJ-08; 02 CU-19.

### DV-12. Clave de idempotencia de los pagos

- **Para:** arquitecto.
- **Qué pasa:** 05 §7.6 pide una clave de idempotencia en el pago a cuenta, "como la del pedido", pero la tabla `pago` de §6.3 no tiene esa columna.
- **Qué hago:** agrego `pago.clave_idempotencia CHAR(36) UNIQUE` y la uso también en el cierre.
  - Si se corta la conexión al confirmar y se reintenta, responde con el pago ya registrado.
  - El usuario no ve un "otro usuario ya pagó estos ítems" que en realidad fue él mismo.
- **Qué hace falta:** que lo agregues a §6.3, o que me digas si preferís otra cosa.
- **Afecta:** 05 §6.3.

## 4. Si falta o sobra algo

- **No sobra nada.** "Anular cuenta" (CU-17) no está en los 20 pasos, pero es chico y RN-24 lo necesita. Lo incluyo.
- **Entran aunque §2 no las nombre**, porque las cambia la fusión de roles:
  - Usuarios y el ingreso, sin el rol Barman;
  - Disponibilidad del Mozo, solo con productos de barra;
  - la cabecera del gerente, que pierde "Barra" como pantalla aparte y la comanda de barra.
- **Dos sugerencias para la prueba del dueño.** No cambian el alcance, y el recorrido automático las cubre igual:
  - anular un ítem de cocina que ya está Listo, para ver el aviso "No la entregues";
  - pagar parte de la cantidad de un ítem con descuento, para ver el reparto de QA-37.
- **Lo que quedaba de la etapa 5** (pedido §2.3, fila 21):
  - el recorrido automático y las pruebas de concurrencia van en el bloque 9;
  - **VP-02** (arranque de la app después de estar detenida) y **VP-05** (prueba de carga) los mido con la 2.0.0 en testing, antes de crear producción;
  - VP-06 ya está cumplida.

## 5. Mostrar la 2.0.0 por etapas

**Recomiendo dos etapas.** Con el negocio parado, el dueño ve antes el núcleo de la nueva operatoria, y si hay que corregir algo del cobro aparece temprano.

| Etapa | Bloques | Qué prueba el dueño | Fecha estimada |
|-------|---------|---------------------|----------------|
| **A. Núcleo** | 1 a 5 | Pasos 1 a 7, 14, 16, 17, 18 y 20: roles, bebidas y franjas, cocina, pagos a cuenta, cierre de cuenta y de jornada. La migración `0003` corre acá. | Miércoles 2026-12-02 |
| **B. Resto** | 6 a 9 | Pasos 8 a 13, 15 y 19, y después la prueba completa de los 20 pasos. | Viernes 2026-12-04 |

- **A favor:** dos días antes con la operatoria nueva para mirar, y los errores del núcleo se corrigen antes de construir encima.
- **En contra:** dos publicaciones en vez de una. Entre A y B, testing tiene una versión incompleta: todavía no se puede, por ejemplo, anular un pago.
- La migración borra los datos de operación de testing con la etapa A, igual que lo haría con la entrega única.
- Si el dueño prefiere una sola entrega, la subo completa hacia el viernes 2026-12-04.

**Antes de la primera subida** le voy a pedir al dueño que confirme que se borran las jornadas, cuentas, pedidos, pagos y movimientos de caja de testing, aunque ya lo decidió. Se conservan los usuarios, la carta, las mesas, los medios de pago y la configuración.

## 6. Decisiones técnicas que tomo (informativo)

| Decisión | Por qué |
|----------|---------|
| La `0003`, después del borrado, **vuelve a crear vacías** las tablas de operación que cambian (`cuenta`, `pedido`, `item`, `descuento`, `pago`, más las nuevas), en lugar de cambiarlas columna por columna. | Las tablas quedan vacías después del borrado, así que el resultado es el mismo. Cada paso se puede repetir sin problemas (`DROP … IF EXISTS`, `CREATE … IF NOT EXISTS`), y producción queda con las mismas tablas que testing. |
| El control del paso 1 de la `0003` mira la **marca de ambiente de la base** (DA-22), además de `AMBIENTE`. Si la tabla `jornada` no existe, porque un arranque anterior se cortó después del borrado, cuenta cero. | La marca viaja con la base: una base de producción nunca dice `testing`, aunque alguien se equivoque con la variable del sitio. |
| Las bases de **mi máquina y de las pruebas** cuentan como "no testing". | Si tienen jornadas, la `0003` no corre y hay que crearlas de nuevo. Es lo que se busca: el control se prueba en serio. |

Al empezar abro un registro de avance de la 2.0.0, como el de la versión funcional.
