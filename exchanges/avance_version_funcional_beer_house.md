# Juan Griego Beer House — Avance de la versión funcional

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador) | Etapa 1, base y acceso, terminada y publicada en testing. Decisiones técnicas tomadas en la etapa y consulta DV-06. |
| 1.1.0   | 2026-11-28 | Claude (desarrollador) | El dueño validó la etapa 1 en testing. |
| 1.2.0   | 2026-11-28 | Claude (desarrollador) | Etapa 2, carta, terminada y publicada en testing (nueva §5), con las decisiones 6 a 10. |
| 1.3.0   | 2026-11-28 | Claude (desarrollador) | El dueño validó la etapa 2 en testing. Empieza la etapa 3. |
| 1.4.0   | 2026-11-28 | Claude (desarrollador) | Etapa 3, operación de la noche, terminada y publicada en testing (nueva §6), con las decisiones 11 a 17. |

---

Seguimiento del [pedido de versión funcional](pedido_version_funcional_beer_house.md) (1.2.1), según el plan de la [respuesta del desarrollador](respuesta_pedido_version_funcional_beer_house.md) (1.0.0), §1.

## 1. Estado

| Etapa | Estado | Qué se puede probar en testing |
|-------|--------|--------------------------------|
| 1. Base y acceso | **Validada por el dueño** en testing (2026-11-28, versión `7d5eabd`) | Pasos 1 y 11 de la prueba del dueño (pedido §4.1). |
| 2. Carta | **Validada por el dueño** en testing (2026-11-28, versión `c58f92a`) | Paso 2 y la parte de la carta QR del paso 9. |
| 3. Operación de la noche | **Terminada**, publicada en testing para que la valide el dueño | Pasos 3 a 8 y 10. |
| 4. Cobro y caja | Pendiente | — |
| 5. Cierre | Pendiente | — |

## 2. Etapa 1: qué incluye

- **Modelo completo** (migración `0002_modelo`, 05 §6), salvo las fotos, que están fuera del pedido:
  - restricciones de 05 §6.2 con columnas generadas `STORED`;
  - `CHECK` de configuración, precios, cantidades y estados.
- **Carga inicial** (05 DA-18):
  - testing: lo de 04 §5, sin carta ni otros usuarios (DV-03);
  - producción: sin juego de datos hasta la puesta en marcha.

  Se probó también el caso de 06 PRO-14: después de eliminar todas las tablas, migra y vuelve a cargar sola.
- **Acceso:**
  - CU-01, con el cambio obligatorio de la contraseña temporal;
  - CU-02, con el menú del usuario;
  - CU-03, con alta, edición, roles, restablecer, desactivar con cierre de la sesión, reactivar y la regla del último gerente;
  - cambiar la contraseña propia.
- **Sesiones** en MySQL (05 §8):
  - cierre por inactividad, que la consulta automática no renueva;
  - límite de intentos;
  - cierre de la sesión anterior del mismo navegador (RN-19).
- **Permisos por rol activo** en el servidor, con la matriz de 01 §4.3 en `src/shared/permisos.ts`.
- **Auditoría** de cada operación, en la misma transacción.
- **En `src/shared`:**
  - importes en centavos;
  - descuentos en cascada con redondeo y tope;
  - división en partes iguales;
  - orden de los productos (DV-05);
  - validaciones de usuarios.

  Pruebas con los ejemplos de los documentos: $ 13.500 de QA-07 y $ 28.800 del prototipo de cobro.
- **Pantallas:**
  - ingreso, elegir contraseña, elegir rol y sesión cerrada;
  - usuarios;
  - menú del usuario, con aviso de borrador sin confirmar al salir.

  Colores de `ux/prototipos_2/estilos.css` y tipografías servidas desde el propio dominio (QA-17). Las pantallas de inicio de cada rol muestran qué llega en la etapa 3.
- **Pruebas:**
  - 126 unitarias y de integración, contra MariaDB 11.8.9;
  - un recorrido de punta a punta con Playwright, en tamaño de celular (`npm run test:e2e`), que cubre los pasos 1 y 11 de la prueba del dueño.

## 3. Decisiones técnicas de la etapa (para el arquitecto)

| # | Decisión | Por qué | Afecta |
|---|----------|---------|--------|
| 1 | **Límite de intentos fallidos: 5 por usuario y 20 por IP**, en 15 minutos. 05 §8 dice "5 para un usuario o una IP". | Todos los dispositivos del local salen a internet con la misma IP. Con 5 por IP, unos pocos errores de tipeo de distintas personas bloquearían el ingreso de todo el personal durante 15 minutos. 20 por IP sigue frenando a quien pruebe contraseñas desde afuera. 05 §8 dice que los valores se pueden configurar. | 05 §8 |
| 2 | La tabla `rol` usa el **código como clave primaria** (`GERENTE`, `MOZO`, `BARMAN`, `COCINERO`), no un `id` numérico. | Es un catálogo fijo (04 ROL), y así `usuario_rol` y `sesion.rol_activo` guardan directamente el código que usa la matriz de permisos. | 05 §6.1, §6.3 |
| 3 | `item` lleva también `cuenta_id`, además de `pedido_id`. | Las pantallas de cuenta y de cobro suman los ítems de la cuenta sin pasar por los pedidos. | 05 §6.3 |
| 4 | Con MariaDB 11.8.9, **`mysql2` devuelve las columnas `JSON` ya leídas como objeto**. | La auditoría se lee como objeto. Ya está cubierto por las pruebas. | 05 §6.4 (informativo) |
| 5 | Las **sesiones cerradas hace más de 30 días** se borran en la limpieza diaria, junto con los intentos de ingreso. | 05 §10.3 dice "sesiones vencidas". El inicio y el cierre de cada sesión quedan en la auditoría, que no se borra. | 05 §10.3 |

## 4. Consulta nueva

### DV-06. Ejemplo de la división en partes iguales

- **Para:** analista.
- **Dónde:** 01 RF-ATE-09, 02 CU-15 3a y 04 §3: "$ 10.000 entre 3 = $ 3.333,34 + $ 3.333,33 + $ 3.333,33. Si el total no tiene centavos, se reparte en pesos enteros con el mismo criterio" (QA-06).
- **Problema:** el ejemplo contradice la regla. $ 10.000 no tiene centavos, así que según la regla da **$ 3.334 + $ 3.333 + $ 3.333**. El reparto en centavos del ejemplo corresponde a un total con centavos, por ejemplo $ 10.000,01.
- **Propuesta:** mantener la regla, que es la que aprobó el dueño en QA-06, y corregir el ejemplo: "$ 10.000 entre 3 = $ 3.334 + $ 3.333 + $ 3.333; $ 100,01 entre 3 = $ 33,34 + $ 33,34 + $ 33,33".
- **Bloquea:** nada. La división está fuera de esta versión. El código ya sigue la regla y la prueba lo documenta.
- **Afecta:** 01 RF-ATE-09, 02 CU-15, 04 §3.

## 5. Etapa 2: carta

### 5.1 Qué incluye

- **CU-04, Gestionar carta** (prototipos 2, Carta):
  - categorías, con orden por flechas y activar o desactivar;
  - productos, con sector, cerveza tirada y activo;
  - presentaciones con precio y volumen. Las guardadas se dan de baja, no se borran (D-5), y se pueden reactivar.

  Validaciones de CU-04 3a y 4a en el servidor y en la pantalla (`src/shared/carta.ts`). Los cambios de precio quedan auditados con el valor anterior y el nuevo (4b), y rigen para lo que se pida desde ahí (RN-06). El producto nuevo trae valores sugeridos según su categoría.
- **CU-05, Cambiar disponibilidad** (prototipos 2, Disponibilidad):
  - las dos marcas de DV-02;
  - Barman y Cocinero ven y cambian solo su sector;
  - "Deshacer" como operación inversa, auditada;
  - el interruptor de la carta del gerente usa la misma operación.
- **CU-06, Carta QR**, generada en el servidor desde la base, sin JavaScript:
  - las reglas de QA-16 (05 §7.4);
  - el orden de DV-05;
  - texto escapado;
  - ETag que cambia con cada cambio de carta o de disponibilidad;
  - tipografías del propio dominio, con precarga de Inter 400 y Barlow Condensed 700.
- **Pruebas:**
  - 17 de integración de la carta;
  - el recorrido de punta a punta ahora cubre también el paso 2 (cargar una carta chica) y la parte de la carta QR del paso 9.

### 5.2 Decisiones técnicas

| # | Decisión | Por qué | Afecta |
|---|----------|---------|--------|
| 6 | La disponibilidad se cambia **mandando el valor** (disponible sí o no), no "invertir". Marcar el valor que ya tiene no hace nada ni se audita. | Dos toques a la vez desde dos dispositivos no se anulan entre sí, y "Deshacer" es mandar el valor anterior. | 05 §6.3 (implementación de "Deshacer") |
| 7 | El **precio de una presentación tiene que ser mayor que cero**. | Así lo valida el prototipo aprobado. Lo que se regala se resuelve con un descuento de cortesía al cobrar (RF-COB-10). | 01 RF-CAR-03 (aclaración, si el analista lo considera necesario) |
| 8 | El nombre de una **categoría no se puede repetir** sin distinguir mayúsculas, como valida el prototipo. Se controla en el servicio, no con un índice de la base. | Una categoría inactiva puede tener el mismo nombre que una nueva solo si se renombra antes; es un caso raro y el aviso lo explica. | Ninguno |
| 9 | El **ETag de la carta QR** combina `carta_version` y la huella del código. Las tipografías de la carta se sirven con nombre fijo en `/app/fuentes/`, con caché de 30 días, porque la carta es HTML del servidor y no pasa por Vite. | Si cambia el diseño de la carta, el ETag también cambia, aunque la carta sea la misma. | 05 §7.4 |
| 10 | En la carta QR, un producto con **una sola presentación** (que no es tirada) muestra el precio **en la línea del nombre**, no en una línea aparte. | En el celular ocupa menos y se lee igual. Es un ajuste de diseño menor sobre el prototipo de prototipos 1. | Para el diseñador |

### 5.3 Corregido en el camino

- En el celular, la carta del gerente con varias categorías quedaba **más ancha que la pantalla** y se corría hacia un costado. La causa era el CSS de la app, no el prototipo. Una prueba automática controla ahora que la página no se desborde.

## 6. Etapa 3: operación de la noche

### 6.1 Qué incluye

- **CU-08, Abrir jornada**, con el efectivo inicial, y el **panel de la jornada** (RF-CAJ-03, prototipos 2, Jornada):
  - efectivo esperado en caja;
  - lo cobrado por medio de pago y la cantidad de cuentas cobradas (en cero hasta la etapa 4);
  - las cuentas abiertas, con acceso a cada una.

  Sin jornada abierta, Mesas y Barra lo dicen y no dejan operar (RN-01).
- **CU-09, Abrir cuenta**:
  - **mesa:** desde el listado por sector, con el filtro "Con listos";
  - **barra:** con nombre amistoso único entre las abiertas, con sugerencias "Banqueta n", y "Cambiar nombre".

  Si otro dispositivo ya abrió la mesa, el aviso ofrece "Ver la cuenta".
- **Detalle de cuenta** (RF-ATE-06), con:
  - rondas, estado de cada ítem y "Entregar todos";
  - "Anular…" con motivo y cantidad parcial;
  - el total.
- **CU-10, Tomar pedido** (prototipos 2, TomaPedido):
  - categorías y presentaciones; lo que no se puede pedir aparece deshabilitado;
  - el borrador queda en el dispositivo por usuario y cuenta, con observación por línea;
  - **confirmación idempotente**: la clave del pedido se guarda con el borrador. Si se corta la respuesta, "Reintentar" no duplica nada y avisa si el pedido ya había llegado;
  - si algo se agotó mientras tanto, lo quita del borrador y pide confirmar de nuevo.
- **CU-11, Comandas** de barra y de cocina:
  - se actualizan solas cada 30 s y mantienen la pantalla encendida (Wake Lock);
  - las comandas que llegan se resaltan 2 minutos;
  - la antigüedad se ve en minutos, en rojo desde los 10;
  - tocar un ítem lo avanza;
  - "Todo en preparación" y "Todo listo";
  - sección de listos, con "Volver a preparación";
  - avisos de anulación con "Descartar";
  - marca de cuenta cobrada (DV-01).
- **CU-12, Entregar**, desde la cuenta y desde la franja **"Para entregar"** (RF-COM-11, P-18), arriba de Mesas y de Barra.
- **CU-13, Anular ítem** Pendiente o En preparación, también una parte de la cantidad.
- **Aviso sin conexión** permanente (RNF-02) y aviso de "la pantalla estaba desactualizada" ante cada 409 (FA-DESACT), con la pantalla ya actualizada.
- **Pruebas:**
  - 21 de integración de la operación;
  - el recorrido de punta a punta suma los pasos 3 a 8 y 10, con un corte de conexión simulado al confirmar.

### 6.2 Decisiones técnicas

| # | Decisión | Por qué | Afecta |
|---|----------|---------|--------|
| 11 | El nombre del ítem lleva la presentación **solo si el producto tiene más de una** ("Docena Empanadas", pero "Gaseosa"). Se decide al pedir y queda guardado con el ítem. | Comandas y cuentas más cortas, sin "Gaseosa Unidad". | Para el diseñador |
| 12 | `cuenta.version` sube solo con lo que **cambia el total**: pedidos y anulaciones. Los cambios de estado de preparación y las entregas no la tocan. | Que barra o cocina avancen un ítem no tiene que invalidar un cobro que se está por confirmar. | 05 §6 (control de concurrencia) |
| 13 | Marcar entregado un ítem que **todavía no está Listo** lo puede hacer el gerente o el sector que lo prepara ("Servido: marcar entregado"). El mozo solo entrega lo que está Listo. | Cubre lo que el barman sirve en el momento sin pasar por la comanda, sin que el mozo saltee la preparación. | 01 RF-COM (aclaración) |
| 14 | En esta versión, anular un ítem **Listo o Entregado** se rechaza para todos, también para el gerente (`ANULAR_ITEM_PREPARADO` queda para una versión posterior). La pantalla lo explica con un candado. | Está fuera del alcance del pedido (§2.3). | Pedido §2.3 |
| 15 | La pantalla de inicio del **Barman** es la de sus comandas, con acceso a las cuentas de barra; la del **Cocinero**, las de cocina. | Es lo que más miran durante la noche (CU-01 paso 4). | 03 (navegación) |
| 16 | La confirmación de un pedido repetido responde 200 con `repetido: true` (el primero, 201). | La pantalla puede avisar "ya había llegado antes del corte" en vez de mostrarlo como nuevo. | 05 §7 (API) |
| 17 | Una anulación parcial divide el ítem: queda una fila con lo que sigue y otra anulada con la cantidad anulada. | El historial y el aviso a barra o cocina muestran exactamente qué se anuló. | 05 §6 |
