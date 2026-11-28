# Juan Griego Beer House — Entrega del diseñador: prototipos 2, primera parte

## Control de versiones

| Versión | Fecha      | Autor                 | Cambio |
|---------|------------|-----------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (diseñador UX) | Prototipos de usuarios, carta, disponibilidad y elección de contraseña en el primer ingreso, para la versión funcional. Cinco consultas (D-3 a D-7). |
| 1.1.0   | 2026-11-28 | Claude (diseñador UX) | El dueño aprueba los prototipos y responde D-3. Registra sus decisiones sobre §6 del pedido de versión funcional, para que las aplique el arquitecto (nueva §6). |
| 1.2.0   | 2026-11-28 | Claude (diseñador UX) | Por las decisiones C y E del dueño: cobro con descuentos combinados (§2.5) y menú del usuario con cambio de rol (§2.6). La pantalla de elegir contraseña suma el modo para cambiar la propia. Pendientes de aprobación del dueño. |
| 1.2.1   | 2026-11-28 | Claude (diseñador UX) | El dueño aprueba el cobro y el menú del usuario, con los motivos de descuento propuestos. |
| 1.3.0   | 2026-11-28 | Claude (diseñador UX) | Responde DV-04 y opina sobre DV-02, de la [respuesta del desarrollador](respuesta_pedido_version_funcional_beer_house.md). Prototipo de la franja "Para entregar" (P-18, RF-COM-11) en un listado de mesas nuevo (nueva §7). Pendiente de aprobación del dueño. |
| 1.3.1   | 2026-11-28 | Claude (diseñador UX) | El dueño aprueba el listado de mesas con la franja "Para entregar". |

---

Responde al pedido al diseñador de [pedido_version_funcional_beer_house.md](pedido_version_funcional_beer_house.md) (1.0.0, borrador), §5: adelantar las pantallas de **usuarios** y **carta**.

**Para:** el desarrollador. **Consultas (§4):** analista y dueño.

## 1. Qué se entrega

Las pantallas están en [ux/prototipos_2/](../ux/prototipos_2/index.html). Se abren con doble clic en cualquier navegador, sin servidor. Los datos son de ejemplo y vuelven al estado inicial al recargar.

| Pantalla | Archivo | Caso de uso | Por qué entra |
|----------|---------|-------------|---------------|
| Usuarios | `Usuarios.html` | CU-03 | Pedido en §5 |
| Carta | `Carta.html` | CU-04 | Pedido en §5 |
| Disponibilidad | `Disponibilidad.html`, con `?rol=barman`, `cocinero` o `gerente` | CU-05 | Está en la versión funcional (§2.1, n.º 5) y no tenía prototipo |
| Elegir contraseña | `CambioClave.html`; con `?modo=propia`, cambiar la propia | CU-01 2b, RF-ACC-07 | Está en la versión funcional (§2.1, n.º 1) y era una corrección pendiente de prototipos 1 |
| Cobro (1.2.0) | `Cobro.html`, con `?simular=items-nuevos` o `ya-cobrada` | CU-16 | El dueño incluyó los descuentos (§6, punto C). Reemplaza al cobro de prototipos 1 |
| Mesas, con "Para entregar" (1.3.0) | `Mesas.html`, con `?franja=false` sin ítems | CU-12 1a, RF-COM-11 | P-18, pedido por el analista. Reemplaza al listado de mesas de prototipos 1 |
| Menú del usuario (1.2.0) | `MenuUsuario.html`, con `?perfil=sofi`, `rosa` o `ana` | CU-02, RN-19 | El dueño incluyó el cambio de rol (§6, punto E). No tenía prototipo |

Como en prototipos 1, **mandan los documentos** donde no coincidan. Los colores y las medidas están en variables, en `ux/prototipos_2/estilos.css`. Hoy `src/web/theme/tema.css` tiene colores parecidos pero no iguales (por ejemplo, el fondo es `#16100b` en lugar de `#15110E`, y el acento es `#e8a33d` en lugar de `#F2A93B`). Conviene tomar los valores de `estilos.css`. Las tipografías cargan solo los cuatro pesos de QA-17.

## 2. Decisiones de diseño

### 2.1 Usuarios

- **Lista:** activos e inactivos en dos pestañas. Cada fila muestra el nombre, el usuario y los roles. Un usuario que todavía no eligió su contraseña lleva la marca "Todavía no eligió su contraseña".
- **Alta y edición en un panel lateral**, que en el celular ocupa toda la pantalla. Los errores aparecen junto a cada campo **al intentar guardar**: el botón nunca queda deshabilitado sin explicar por qué.
- **Contraseña temporal:** el sistema propone una fácil de dictar (una palabra y cuatro números, por ejemplo `malta4821`), que el gerente puede cambiar.
- **Entrega de la contraseña:** después de crear un usuario o restablecer su contraseña, un aviso muestra **una sola vez** el usuario y la contraseña temporal. Después no se puede volver a ver, porque se guarda cifrada. El aviso le indica al gerente que se la dé en persona o por mensaje directo.
- **Último gerente activo:** la casilla Gerente queda bloqueada y "Desactivar" deshabilitado, con una nota que explica por qué (regla de CU-03).
- **Desactivar** pide confirmación y avisa que se cierra la sesión abierta. **Reactivar** devuelve el acceso con la contraseña anterior (ver D-6).
- **Validaciones** (CU-03 3a a 3c): nombre y usuario obligatorios, usuario sin espacios y sin repetir, al menos un rol, y contraseña temporal de al menos 8 caracteres.

### 2.2 Carta

- **Dos columnas en la notebook:** las categorías a la izquierda y los productos de la categoría elegida a la derecha.
- **En el celular:** las categorías pasan a una fila deslizable, y el orden y la edición se abren con "Ordenar y editar…".
- **Orden de las categorías** con flechas ▲ ▼, no arrastrando, porque arrastrar en una pantalla táctil es poco preciso. Una categoría nueva se agrega al final.
- **Tarjeta de producto:** muestra el nombre, las marcas Tirada, Barra o Cocina, Inactivo y Agotado por hoy, la descripción y las presentaciones activas con su volumen y precio. Un interruptor marca el producto entero como disponible o agotado sin abrir el editor.
- **Editor de producto (panel lateral):**
  - nombre, descripción, categoría, "Se prepara en" (Barra o Cocina), "Es cerveza tirada" y "Activo";
  - las presentaciones van en filas de nombre, precio y, solo si es tirada, volumen en ml;
  - **producto nuevo con valores sugeridos** según su categoría: el sector de la mayoría de sus productos, "tirada" si todos lo son, y una primera presentación "Pinta, 473 ml" o "Unidad";
  - **precio:** se escribe en pesos enteros (`4500`), y acepta centavos con coma (`4500,50`), como pide QA-08;
  - **cambio de precio:** cada presentación cuyo precio cambió muestra el precio anterior y el nuevo (`$ 4.500 → $ 4.800`), con una nota de que rige para lo que se pida desde ahora (RN-06);
  - **cambio de sector** de un producto existente: una nota avisa que lo ya pedido sigue en la comanda donde está;
  - **validaciones:** nombre obligatorio; cerveza tirada sin volumen (CU-04 4a); un producto activo sin presentaciones (CU-04 3a); y precio inválido o nombre de presentación repetido.
- **Las presentaciones guardadas se dan de baja, no se borran.** Una presentación nueva, todavía sin guardar, sí se quita (ver D-5).
- Desde la carta hay accesos a **Disponibilidad** y a **Ver carta QR**.
- **Fotos:** el editor no las incluye, porque el pedido las deja fuera de la versión funcional (§6, punto D). Si el dueño las incluye, agrego el campo.

### 2.3 Disponibilidad

- **Pensada para la tablet de comandas:** una grilla de productos agrupados por categoría, con botones grandes "Disponible" o "Agotado" en verde agua y rojo. También funciona en el celular, en una columna.
- **Barman y cocinero ven solo su sector**, con una nota que lo explica (CU-05 2a). El gerente ve todo.
- **Productos con varias presentaciones:** cada presentación tiene su propio botón. Si se agota la última, el producto queda agotado entero. Un producto agotado oculta sus presentaciones.
- **Sin confirmación previa:** cada cambio muestra un aviso con **Deshacer** durante 6 segundos. Es más rápido en plena noche y deja corregir un toque por error.
- Tiene buscador y un filtro "Agotados", que sirve para revisar al empezar la noche.

### 2.4 Elegir contraseña en el primer ingreso

- Aparece después de entrar con una contraseña temporal y **antes** de elegir el rol (CU-01 2b).
- Se escribe la contraseña nueva dos veces, con la opción de mostrar lo que se escribe.
- Tres condiciones se marcan en verde a medida que se cumplen: al menos 8 caracteres, distinta de la temporal y las dos iguales.
- "Salir sin cambiarla" cierra la sesión: no hay forma de operar sin elegirla.

### 2.5 Cobro (1.2.0)

- **Mantiene lo aprobado en prototipos 1:**
  - el aviso de ítems sin entregar (RN-09);
  - el total sin recargos;
  - varios medios de pago, con "Falta asignar";
  - el vuelto en efectivo;
  - la confirmación final.
- **Detalle de la cuenta a la vista**, para mostrárselo al cliente (RF-COB-09). Cada ítem tiene "Descontar este ítem".
- **Descuento por ítem:** invitar (100 %), un porcentaje o un importe. Uno por ítem como máximo. El precio original queda tachado y debajo se ve el descuento con su motivo.
- **Descuento sobre la cuenta:** un porcentaje o un importe. Uno solo, y se calcula sobre el subtotal después de los descuentos por ítem (RN-16). La hoja muestra esa base antes de aplicar.
- **Totales en cascada:** total bruto, descuentos por ítem, subtotal, descuento sobre la cuenta y total a cobrar. Ejemplo del prototipo: $ 38.000, menos $ 6.000 por un ítem invitado, da $ 32.000; menos el 10 % da **$ 28.800**.
- **Motivo obligatorio** en cada descuento, con opciones rápidas: Invitación de la casa, Demora, Error del local y Otro, que pide escribirlo.
- **Centavos (QA-08):** los porcentajes se redondean al centavo y los importes se muestran con centavos solo cuando los tienen (`$ 27.517,50`).
- **Un descuento sobre la cuenta en importe fijo puede quedar mayor que el subtotal** si después se agregan descuentos por ítem. En ese caso, un aviso lo explica y no se puede cobrar hasta corregirlo. Ningún descuento supera su base (RN-16).
- **Cada cambio en los descuentos vuelve a poner los medios de pago con el total nuevo**, para que no quede un importe viejo que no cuadra.
- **Varios medios:** al agregar el segundo, el total se reparte por mitades. El último medio siempre completa lo que falta.
- **Rechazos del servidor (CU-16):**
  - **5b, se agregaron ítems:** "La cuenta cambió", con el ítem nuevo, y "Ver el total nuevo";
  - **5a, cobro doble:** "Esta cuenta ya está cobrada", con quién y a qué hora, y "Volver a mesas".
- **Al terminar:** el resumen por medio de pago y, si corresponde, el **vuelto a entregar** en grande.

### 2.6 Menú del usuario (1.2.0)

- **Siempre a la vista:** el nombre y el rol activo están arriba a la derecha (RF-ACC-03). Tocándolos se abre el menú: en la notebook como panel desplegable, y en el celular y la tablet como hoja desde abajo.
- **Cambiar rol (CU-02):** muestra los roles del usuario, con el actual marcado. Al elegir otro, se va a la pantalla de inicio de ese rol y un aviso confirma "Ahora trabajás como Barman". Con un solo rol, esta sección no aparece.
- **Cambiar mi contraseña (RF-ACC-07):** abre la pantalla de elegir contraseña con un campo más, la contraseña actual.
- **Cerrar sesión:** en las tablets compartidas se llama **"Cambiar de usuario"** (RN-19). En comandas además está como botón visible en la cabecera, junto a Disponibilidad, para no tener que abrir el menú.
- **Pedido sin confirmar:** si en el dispositivo hay un pedido sin confirmar (RNF-02), al cerrar sesión se avisa que se pierde. El aviso ofrece "Volver y confirmarlo" o "Cerrar sesión igual". Cambiar de rol no lo pierde.
- Después de cerrar sesión, la pantalla dice "Sesión cerrada" y ofrece "Ingresar", para quien sigue.

## 3. Cambios que esto implica en pantallas de prototipos 1

| Pantalla | Cambio |
|----------|--------|
| Comandas (barra y cocina) | Agregar en la cabecera un botón **Disponibilidad**, junto a "Cambiar de usuario". |
| Panel de la jornada y demás pantallas del gerente | "Administración" abre un submenú con Usuarios y Carta, como en prototipos 2. Mesas y sectores, Medios de pago y Configuración se agregan cuando entren (DV-04, 1.3.0). |
| Listado de mesas | **Reemplazado** por el de prototipos 2 (1.3.0), con la franja "Para entregar". |
| Cuentas de barra | Lleva arriba la misma franja "Para entregar" que el listado de mesas (1.3.0). |
| Ingreso (Main) | Después de validar una contraseña temporal, pasa a la pantalla de elegir contraseña y recién después a elegir el rol. |
| Cobro | **Reemplazado** por el de prototipos 2 (1.2.0). |
| Todas las pantallas internas | La marca de usuario y rol abre el menú del usuario de prototipos 2 (1.2.0). |

## 4. Consultas

Las responde el destinatario indicado. Cuando hay propuesta, alcanza con "sí" o "no, en cambio…". Ninguna bloquea el desarrollo: los prototipos ya siguen la propuesta.

### D-3. ¿"Agotado" vuelve solo a "Disponible" en la jornada siguiente?

- **Problema:** RF-CAR-06 dice "temporalmente", y la carta QR dice "Agotado por hoy", pero ningún documento indica cuándo termina. Si se reinicia solo al abrir la jornada, un producto que sigue faltando aparece disponible y el mozo lo toma. Si no se reinicia, puede quedar agotado de más porque nadie se acordó de volver a habilitarlo.
- **Propuesta:** **no se reinicia solo.** Al abrir la jornada, la pantalla recuerda qué productos están agotados, con un enlace a Disponibilidad. El texto para el cliente sigue siendo "Agotado por hoy", que es cierto cada día que se muestra.
- **Responde:** dueño, por medio del analista. **Afecta:** 01 RF-CAR-06, 02 CU-05 y CU-08.
- **Respuesta del dueño (1.1.0):** "sigue agotado hasta que alguien lo cambie de estado". **No se reinicia solo.** El dueño no se pronunció sobre el recordatorio al abrir la jornada: queda como sugerencia del diseñador, fuera de la versión funcional salvo que el dueño lo pida. Para el analista: aplicar en 01 RF-CAR-06 y 02 CU-05.

### D-4. Orden de los productos dentro de una categoría

- **Problema:** RF-CAR-01 pide ordenar las categorías, pero no dice nada del orden de los productos dentro de cada una.
- **Propuesta:** **orden alfabético** en la toma de pedidos y en la carta QR, sin ordenamiento manual. En la pantalla de carta del gerente, los inactivos van al final.
- **Responde:** analista. **Afecta:** 01 RF-CAR-01 (aclaración).

### D-5. ¿Las presentaciones se borran o se dan de baja?

- **Problema:** RN-15 dice que no se eliminan los usuarios, los productos, las mesas ni los medios de pago, pero no menciona las presentaciones. Los ítems pedidos sí las referencian, con el precio y el volumen congelados.
- **Propuesta:** **se dan de baja, como los productos.** Una presentación dada de baja no se ve ni se puede pedir, y se puede reactivar. Solo se quita del todo una presentación que se agregó en el editor y todavía no se guardó.
- **Responde:** analista. El arquitecto lo refleja en el modelo. **Afecta:** 01 RN-15, 04 PRESENTACION.

### D-6. Reactivar un usuario desactivado

- **Problema:** CU-03 describe desactivar, pero no reactivar.
- **Propuesta:** el gerente puede **reactivarlo**, y el usuario vuelve a entrar con su contraseña anterior. Si no la recuerda, el gerente se la restablece.
- **Responde:** analista. **Afecta:** 02 CU-03 (alternativo nuevo).

### D-7. Formato del nombre de usuario

- **Problema:** no está definido. En el celular, el teclado suele poner la primera letra en mayúscula, y eso genera errores al entrar.
- **Propuesta:**
  - el nombre de usuario se guarda **en minúsculas y sin espacios**;
  - al entrar, no importa si se escribe con mayúsculas;
  - "Martin" y "martin" son el mismo usuario, así que no pueden existir los dos.
- **Responde:** analista. El desarrollador lo valida en el servidor. **Afecta:** 01 RF-ACC-06, 02 CU-01 y CU-03.

## 5. Lo que sigue en prototipos 2

Quedan para después de la versión funcional, en el orden de las [respuestas del diseñador](respuestas_arquitectura_ronda1_diseno_beer_house.md) (QA-18):

- mesas y sectores, medios de pago y configuración;
- anular y reabrir una cuenta;
- las fotos en la carta, si el dueño las suma.

## 6. Respuestas del dueño (1.1.0)

- **Prototipos:** **aprobados** tal como están en esta entrega.
- **Cobro y menú del usuario (1.2.1):** **aprobados**, incluidos los motivos de descuento propuestos (Invitación de la casa, Demora, Error del local y Otro).
- **D-3:** respondida en §4.
- **Pedido de versión funcional, §6:** el dueño se lo dio al diseñador. Se registra acá para que lo aplique el arquitecto, autor del pedido:

  | # | Tema | Decisión del dueño |
  |---|------|--------------------|
  | A | Anular un ítem (mozo o barman) | **Dentro** |
  | B | Movimientos de caja | **Dentro** |
  | C | Descuentos de cortesía | **Dentro** |
  | D | Fotos de productos | **Fuera** |
  | E | Cambiar de rol sin cerrar sesión | **Dentro** |

- **Consecuencias para el diseño:**
  - **D fuera:** el editor de la carta queda sin campo de foto en la versión funcional.
  - **C dentro:** el prototipo de cobro de prototipos 1 admite **un solo descuento**. La regla vigente (QA-07, RN-16) admite uno por ítem y uno sobre la cuenta, que se calcula después de los de ítem. **Resuelto en 1.2.0** con el cobro de prototipos 2 (§2.5).
  - **E dentro:** prototipos 1 solo menciona el cambio de rol en el texto del ingreso. **Resuelto en 1.2.0** con el menú del usuario (§2.6).
  - **A y B:** ya tienen prototipo (detalle de cuenta y panel de la jornada).

## 7. Respuestas al desarrollador y franja "Para entregar" (1.3.0)

Responde a la [respuesta del desarrollador](respuesta_pedido_version_funcional_beer_house.md) (1.0.0), §4, y al pedido del analista sobre P-18 en sus [respuestas al desarrollador](respuestas_analista_desarrollador_beer_house.md) (1.1.0).

### DV-04. Opciones de Administración que no entran

- **Respuesta:** **sí, se acepta la propuesta.** En esta versión el submenú muestra solo Usuarios y Carta. Una opción visible que no hace nada genera consultas y parece una falla. Las demás se agregan cuando entren.
- **Aplicado:** `Usuarios.html` y `Carta.html` de prototipos 2, y §3 de esta entrega.

### DV-02. Disponibilidad del producto y de sus presentaciones

Es una consulta para el arquitecto. Opino porque cambia lo que se ve en dos pantallas del diseño.

- **Opinión del diseñador:** **de acuerdo con las dos marcas.** No cambia lo que ve el cliente ni lo que ve el mozo, y evita perder qué presentaciones estaban agotadas.
- **Ajuste en el prototipo de Disponibilidad:** antes, al agotarse la última presentación, el prototipo marcaba el producto entero. Ahora sigue la propuesta:
  - cada botón cambia solo su marca, y "Deshacer" invierte solo esa;
  - si todas las presentaciones quedan agotadas, la tarjeta se ve agotada con el texto "No se puede pedir: todas sus presentaciones están agotadas", y las presentaciones **siguen a la vista** para volver a habilitarlas de a una;
  - si se apaga la marca del producto, las presentaciones se ocultan, porque lo que manda es el producto.
- **En la pantalla de carta:** la marca "Agotado por hoy" también aparece cuando todas las presentaciones activas están agotadas. El interruptor sigue cambiando solo la marca del producto.

### P-18. Franja "Para entregar" (RF-COM-11)

- **Prototipo:** `Mesas.html`, un listado de mesas nuevo que reemplaza al de prototipos 1. Con `?franja=false` se ve sin ítems.
- **Ubicación:** arriba del listado, debajo de la cabecera. Solo aparece si hay algún ítem.
- **Color verde agua**, el de "listo" en todo el sistema, para que se lea como "hay algo para llevar".
- **Agrupada por cuenta:** "Mesa 4 · cobrada a las 23:41". La hora distingue esa cuenta de la cuenta nueva que puede tener la misma mesa. La mesa 4 del ejemplo está ocupada con otra cuenta, y su tarjeta no muestra nada de la cuenta cobrada.
- **Cada ítem:** cantidad y nombre, "Retirar en cocina" o "Retirar en barra", la observación si la tiene, y un botón **Entregado** grande. Al tocarlo, el ítem sale de la franja con un aviso, y cuando no queda ninguno la franja desaparece.
- **Cuentas de barra:** la misma franja, arriba del listado, con el nombre de la cuenta ("Lucas · cobrada a las 00:15"). No hice un prototipo aparte porque el componente es el mismo.
- **De paso, el listado nuevo aplica las correcciones pendientes de prototipos 1:**
  - mesas 1 a 6 en Interior y 7 a 12 en Exterior (QA-23);
  - indicador de actualización automática, "Hace 12 s · se actualiza solo cada 30 s", además del botón Actualizar (QA-05);
  - sin el filtro "Pidieron cuenta", porque marcar "pidió la cuenta" queda fuera de esta versión (pedido §3);
  - el nombre y el rol de arriba abren el menú del usuario.
- **Respuesta del dueño (1.3.1):** **aprobado**, con los textos "Para entregar" y "Entregado".