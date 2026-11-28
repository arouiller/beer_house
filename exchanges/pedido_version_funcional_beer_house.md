# Juan Griego Beer House — Pedido: versión funcional en testing

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (arquitecto de software) | Borrador del pedido al desarrollador, con la propuesta de "lo básico". Pendiente de que el dueño lo ajuste y lo apruebe (§6). |
| 1.1.0   | 2026-11-28 | Claude (arquitecto de software) | Aplica las decisiones del dueño sobre §6, registradas en la [entrega del diseñador](entrega_prototipos2_diseno_beer_house.md) §6: entran la anulación de ítems, los movimientos de caja, los descuentos y el cambio de rol; las fotos quedan fuera. §5 pasa a citar los prototipos 2 aprobados. Agrega a §4 los pasos de prueba de lo nuevo y a §2.3 las notas para el desarrollador. |
| 1.2.0   | 2026-11-28 | Claude (arquitecto de software) | **Aprobado por el dueño.** Pasa a ser el pedido vigente para el desarrollador. |
| 1.2.1   | 2026-11-28 | Claude (arquitecto de software) | §2.3: los puntos D-3 a D-7 ya están respondidos por el analista y aplicados en 01, 02 y 04. Nota sobre P-17. Sin cambios de alcance. |

---

**Estado:** **aprobado por el dueño** el 2026-11-28. Es el pedido vigente para el desarrollador, que responde según §7.

**Para:** el desarrollador. **Lo aprueba:** el dueño. **Con copia al:** diseñador.

## 1. Qué se pide

El próximo paso del proyecto es tener en el **sitio de testing** una **versión funcional**: el sistema funcionando "con lo básico". Es la condición que puso el dueño para crear el sitio de producción ([05](../docs/05_arquitectura.md) §2.1, DA-20).

"Lo básico" es **el recorrido de una noche típica** de [03 §1](../docs/03_flujos_operativos.md), de punta a punta, con el mozo, el barman, el cocinero y el gerente trabajando a la vez desde sus dispositivos.

## 2. Qué incluye

### 2.1 Casos de uso

Las referencias son a [02 Casos de uso](../docs/02_casos_de_uso.md) y [01 Requerimientos](../docs/01_requerimientos.md). Cada caso de uso se hace completo, con sus flujos alternativos, salvo donde se indica otra cosa.

| # | Caso de uso | Requerimientos | Para qué hace falta en el recorrido |
|---|-------------|----------------|-------------------------------------|
| 1 | CU-01 Iniciar sesión y elegir rol, con el cambio obligatorio de la contraseña temporal | RF-ACC-01 a 03, 05, 08, 09 | Cada persona entra con su usuario y su rol |
| 2 | CU-02 Cambiar de rol activo, y cambiar la contraseña propia desde el menú del usuario | RF-ACC-04, 07 | El gerente abre la jornada y después atiende como mozo (S-01). Decisión del dueño, §6 E |
| 3 | CU-03 Gestionar usuarios: alta, roles, contraseña temporal, restablecerla, desactivar | RF-ACC-06, 07 | Crear al mozo, al barman y al cocinero |
| 4 | CU-04 Gestionar carta: categorías, productos, presentaciones, precios y volumen de cerveza tirada. **Sin fotos** | RF-CAR-01 a 05, 07 | Tener algo para pedir |
| 5 | CU-05 Cambiar disponibilidad de un producto o una presentación | RF-CAR-06 | "Se terminó un barril", paso D de 03 §1 |
| 6 | CU-06 Consultar la carta QR | RF-QR-01, 02, 04 | El cliente mira la carta, paso 1 de 03 §2 |
| 7 | CU-08 Abrir jornada | RF-CAJ-01, 02 | Sin jornada no se opera (RN-01) |
| 8 | CU-09 Abrir cuenta, de mesa y de barra, con nombre amistoso y cambio de nombre | RF-ATE-01, 02, RF-SAL-02, 03 | Atender mesas y barra |
| 9 | CU-10 Cargar pedido: borrador, confirmación, precio y volumen congelados | RF-ATE-03 a 06, RF-COM-01 | El centro del recorrido |
| 10 | CU-11 Preparar comanda, en barra y en cocina | RF-COM-02, 03, 07, 08 | Barra y cocina reciben y preparan |
| 11 | CU-12 Entregar ítems | RF-COM-04, 05 | El mozo ve qué está listo y lo entrega |
| 12 | CU-13 Anular ítem **Pendiente o En preparación**, por mozo, barman o gerente, con anulación parcial de la cantidad (1b). **Sin** la anulación de ítems Listos o Entregados, que solo hace el gerente | RF-ATE-07 (parte), RF-COM-07, RN-08 (parte) | Corregir un error de carga sin cobrar de más. Decisión del dueño, §6 A |
| 13 | CU-16 Cobrar cuenta, con uno o varios medios de pago, vuelto en efectivo y **descuentos de cortesía**: uno por ítem y uno sobre la cuenta, calculado después de los de ítem | RF-COB-01 a 06, 09 a 11, RN-16 | Cerrar cada cuenta. Descuentos: decisión del dueño, §6 C |
| 14 | CU-20 Registrar movimiento de caja: retiros y gastos, con anulación | RF-CAJ-07 | Sacar efectivo durante la noche. Decisión del dueño, §6 B |
| 15 | CU-18 Cerrar jornada con arqueo, que descuenta los movimientos de caja | RF-CAJ-03 a 06 | Fin de la noche |

### 2.2 Comportamientos transversales

Sin estos, el recorrido no funciona de verdad con varias personas a la vez. Están todos en [05](../docs/05_arquitectura.md).

| # | Comportamiento | Referencias |
|---|----------------|-------------|
| 16 | **Actualización automática** cada 30 segundos en comandas de barra y cocina y en los listados de mesas y de cuentas de barra, más el botón "Actualizar" | RF-COM-06, RF-COM-10, RNF-05, 05 §7.1 |
| 17 | **Datos desactualizados:** el servidor valida el estado vigente y rechaza explicando qué cambió (mesa ocupada, cobro doble, cuenta que cambió, ítem anulado) | RF-COM-09, RNF-08, FA-DESACT, 05 §7.2 |
| 18 | **Borrador en el dispositivo** y **confirmación idempotente** del pedido, con aviso claro si se pierde la conexión | RNF-02, CU-10 5b, 05 §7.3 |
| 19 | **Permisos por rol activo** validados en el servidor, con la matriz vigente (el Cocinero no cobra ni aplica descuentos) | RF-ACC-05, 01 §4.3, 05 §8 |
| 20 | **Auditoría** de las operaciones incluidas | RNF-10, 05 §6.4 |
| 21 | **Carga inicial de testing**, con roles, gerente de testing, medios de pago, sectores, 12 mesas y configuración | RF-ACC-10, 04 §5, 05 DA-18 |
| 22 | Uso cómodo en celular y en la tablet de comandas, con Wake Lock en comandas | RNF-03, RNF-14, 05 §7.1 |

### 2.3 Notas para el desarrollador

- **Importes:** los prototipos calculan con decimales de punto flotante (por ejemplo, `Cobro.html` usa `Math.round(x * 100) / 100`). En el sistema, **todos los cálculos van en centavos enteros**, con las funciones de `src/shared` que usan el cliente y el servidor (05 DA-11, §7.6). Del prototipo se toma la pantalla, no el cálculo.
- **Disponibilidad con "Deshacer"** (entrega del diseñador §2.3): cada toque se guarda **en el momento** y queda auditado. "Deshacer" es otra operación, la inversa, también auditada. Así no hay cambios que esperan en el dispositivo y que otro usuario no ve.
- **Producto agotado por sus presentaciones:** que un producto se vea agotado cuando todas sus presentaciones lo están se **calcula al mostrarlo**. No se escribe en el producto. Así, al volver a habilitar una presentación, el producto vuelve solo.
- **Cerrar sesión con un pedido sin confirmar** (entrega del diseñador §2.6): si se elige "Cerrar sesión igual", el borrador de ese usuario **se borra del dispositivo**. En una tablet compartida no debe quedar para la persona siguiente (RN-19). Cambiar de rol no lo borra (05 §7.3).
- **Puntos D-3 a D-7 del diseñador, ya respondidos y aplicados** en 01 (1.11.0), 02 (1.11.0) y 04 (1.5.0), tal como los proponían los prototipos ([respuestas del analista](respuestas_analista_prototipos2_beer_house.md)):
  - lo no disponible sigue así hasta que alguien lo habilita (RF-CAR-06);
  - productos en orden alfabético dentro de cada categoría (RF-CAR-01). Es la alternativa inicial: el dueño la revisa después de la prueba (P-17), así que conviene que el orden no quede fijo en muchos lugares del código;
  - las presentaciones se desactivan, no se borran (RN-15);
  - el gerente puede reactivar usuarios (RF-ACC-06, CU-03 2c);
  - el nombre de usuario se guarda en minúsculas, sin espacios, y es único sin distinguir mayúsculas (RF-ACC-06, CU-01 1a, CU-03 3a y 3d);
  - la contraseña temporal se muestra una sola vez (CU-03 3e), y los motivos rápidos de descuento están en RF-COB-10.
- **Colores:** tomar los valores de `ux/prototipos_2/estilos.css`, no los que hoy tiene `src/web/theme/tema.css`, que son parecidos pero no iguales (por ejemplo, `#16100b` en lugar de `#15110E`).

## 3. Qué no incluye

Queda para después de la versión funcional. Nada de esto impide hacer el recorrido.

| Tema | Referencias |
|------|-------------|
| Reportes, y consultar jornadas anteriores | CU-19, RF-REP-01 a 06, RF-CAJ-08 |
| Dividir la cuenta | CU-15, RF-ATE-09 |
| Marcar "pidió la cuenta" | RF-ATE-10 |
| Anular ítems Listos o Entregados (gerente) | CU-13 1a, RN-08 |
| Mover una cuenta de mesa | CU-14, RF-ATE-08 |
| Anular o reabrir una cuenta (gerente) | CU-17, RF-COB-07, 08 |
| Gestionar mesas y sectores (la carga inicial ya trae las 12 mesas) | CU-07, RF-SAL-01, 04 |
| Pantalla de configuración (rigen los valores de la carga inicial) | CU-21, RF-ACC-11 |
| Medios de pago: activar y desactivar | RF-COB-02, segunda parte |
| Fotos de productos | RF-CAR-02 (foto), 05 DA-10. Decisión del dueño, §6 D |
| Descargar el QR (no se imprime hasta tener el dominio propio) | RF-QR-03 |
| Logo e identidad visual (todavía no están) | RF-QR-05, RNF-15 |
| Recordatorio de productos agotados al abrir la jornada | Sugerencia del diseñador (D-3), que el dueño no pidió |

## 4. Cómo se acepta

### 4.1 La prueba del dueño

La versión funcional se acepta cuando **el dueño hace en el sitio de testing este recorrido** y funciona sin intervención del técnico:

1. Con el usuario gerente de testing, crear un mozo, un barman y un cocinero (CU-03). Cada uno entra y elige su contraseña.
2. Cargar una carta chica: al menos una cerveza tirada con dos presentaciones, una bebida y dos comidas (CU-04).
3. Abrir la jornada con un efectivo inicial (CU-08).
4. Desde **un celular**, como mozo: abrir una mesa y cargar un pedido con cerveza y comida (CU-09, CU-10).
5. Desde **una tablet o un segundo dispositivo**, como barman: ver la comanda **sin tocar nada** en 30 segundos o menos y marcarla lista. Lo mismo como cocinero, con la comida (CU-11).
6. Como mozo: ver la mesa con ítems listos, sin tocar nada, y marcarlos entregados (CU-12).
7. Como mozo: cargar otro pedido y **anular un ítem** antes de que lo preparen. Comprobar que desaparece de la comanda con un aviso y que no suma al total (CU-13).
8. Como barman: abrir una cuenta de barra con un nombre amistoso, cargar una pinta y entregarla.
9. Marcar un producto como no disponible y comprobar que no se puede pedir y que la carta QR lo muestra "Agotado por hoy" (CU-05, CU-06).
10. Probar un conflicto: dos personas intentan abrir la misma mesa a la vez. La segunda recibe un aviso claro (FA-DESACT).
11. Con el gerente, **cambiar de rol** a mozo sin cerrar sesión, y volver (CU-02).
12. Como gerente: registrar un **retiro de efectivo** (CU-20).
13. Cobrar la mesa con un **descuento sobre un ítem** y otro **sobre la cuenta**, y con dos medios de pago. Comprobar que el descuento sobre la cuenta se calcula después del de ítem (CU-16, RN-16).
14. Cobrar la cuenta de barra en efectivo, con vuelto (CU-16).
15. Cerrar la jornada con arqueo. El efectivo esperado es el inicial, más lo cobrado en efectivo, menos el retiro (CU-18).

Si un paso falla, el dueño lo anota y el desarrollador lo corrige antes de dar la versión por aceptada.

### 4.2 Lo que entrega el desarrollador

- La versión en la rama `testing`, verificada como dice [05 §9.4](../docs/05_arquitectura.md).
- **Pruebas automáticas** de las reglas incluidas (05 §12), con los ejemplos de las respuestas del dueño y del prototipo de cobro ($ 38.000 − $ 6.000 = $ 32.000; − 10 % = $ 28.800), y un recorrido de punta a punta automático con el mismo guion de §4.1.
- Un aviso al dueño, por el canal habitual, cuando la versión esté lista para su prueba.

### 4.3 Después de la aceptación

Con la versión aceptada, el dueño crea el sitio de producción (06 PRO-01 a PRO-05) y se hacen las verificaciones de producción (05 §11). Recién después se agrega el primer gerente real y se publica la puesta en marcha (06 PRO-10).

## 5. Pantallas y diseño

- **Prototipos 2, aprobados por el dueño** ([entrega del diseñador](entrega_prototipos2_diseno_beer_house.md)): usuarios, carta, disponibilidad, elegir contraseña (primer ingreso y cambiar la propia), cobro con descuentos combinados y menú del usuario con cambio de rol. **El cobro de prototipos 2 reemplaza al de prototipos 1.**
- **Prototipos 1**, para el resto de las pantallas de esta versión, con las correcciones de las [respuestas del diseñador](respuestas_arquitectura_ronda1_diseno_beer_house.md) §4 y de la entrega de prototipos 2 §3:
  - **Mesas:** 1 a 6 en Interior y 7 a 12 en Exterior.
  - **Comandas:** "Cambiar de usuario" y "Disponibilidad" visibles en la cabecera, e indicador de actualización automática.
  - **Ingreso:** después de una contraseña temporal, la pantalla de elegir contraseña, y recién después la elección de rol.
  - **Todas las pantallas internas:** la marca de usuario y rol abre el menú del usuario.
- **Mandan los documentos** sobre los prototipos, donde no coincidan.

## 6. Decisiones del dueño

Tomadas el 2026-11-28 y registradas en la [entrega del diseñador](entrega_prototipos2_diseno_beer_house.md), §6. Ya están aplicadas en §2 y §3.

| # | Tema | Decisión |
|---|------|----------|
| A | Anular un ítem pendiente o en preparación (mozo o barman) | **Dentro** (§2.1, n.º 12) |
| B | Movimientos de caja | **Dentro** (§2.1, n.º 14) |
| C | Descuentos de cortesía | **Dentro** (§2.1, n.º 13) |
| D | Fotos de productos | **Fuera** (§3) |
| E | Cambiar de rol sin cerrar sesión | **Dentro** (§2.1, n.º 2) |

## 7. Qué se pide como respuesta

Al desarrollador, en un documento de respuesta en esta misma carpeta:

1. El **orden** en que va a construir lo incluido, y qué partes puede mostrar en testing antes de completar todo.
2. Una **estimación** del plazo.
3. Las **dudas o huecos** que encuentre en los documentos 01 a 05 para lo incluido, como consultas al destinatario que corresponda.
4. Si algo de §2 le parece que no hace falta para el recorrido, o que falta algo, que lo diga.
