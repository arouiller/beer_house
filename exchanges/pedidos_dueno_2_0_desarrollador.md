# Juan Griego Beer House — Pedidos del dueño durante la 2.0.0

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (desarrollador) | Cinco pedidos del dueño hechos directamente al desarrollador durante la etapa A de la 2.0.0. Tres ya están en testing; dos están por construirse. |
| 1.1.0   | 2026-11-29 | Claude (desarrollador) | Los pedidos 4 (QR) y 5 (PIN) también están en testing (decisiones 34 y 35 del avance). |

---

**Para:** el analista y el arquitecto.

**Por qué este documento:** el dueño me pidió estos cambios directamente, mientras construía la 2.0.0. Algunos son de pantalla y otros cambian requerimientos o decisiones de arquitectura. Los dejo acá para que los incorporen a 01 a 06 donde corresponda. No toqué esos documentos.

**Resumen:**

| # | Pedido | Estado | Para quién | Toca |
|---|--------|--------|------------|------|
| 1 | Doble toque para restar en la toma de pedido | En testing | Analista, diseñador | 02 CU-10 |
| 2 | Pinta y 1/2 pinta precargadas en cada cerveza tirada nueva | En testing | Diseñador | Prototipos 2, Carta |
| 3 | Vaciar los datos de prueba desde Administración | En testing | Arquitecto | 05 DA-20, 06 PRO-14 |
| 4 | Generar el QR de la carta desde el sistema | En testing | Arquitecto, analista | Pedido 2.0.0 §2 y §3; 01 RF-QR-03 |
| 5 | PIN numérico de al menos 4 dígitos en lugar de la contraseña de 8 caracteres, con bloqueo | En testing | **Analista y arquitecto** | 01 RNF-09, RN-20, RF-ACC; 02 CU-01, CU-03; 05 §8 |

Los pedidos 1 a 3 están en el [avance de la 2.0.0](avance_version_2_0_beer_house.md), §5.2, como decisiones 31 a 33. Los pedidos 4 y 5 los construyo ahora, con las definiciones de abajo. Si algo no coincide con lo que ustedes definirían, avísenme y lo ajusto.

---

## 1. Doble toque para restar en la toma de pedido (en testing)

- **Pedido del dueño:** en la toma de pedido, un toque sobre un producto suma uno; un **doble toque** resta uno.
- **Cómo quedó:**
  - dos toques sobre el mismo botón en menos de 350 ms restan uno, sin bajar de cero;
  - el primer toque suma en el momento y, si llega el segundo, se deshace;
  - la pantalla lo explica: "Tocá para sumar uno · doble toque para restar uno";
  - en el borrador siguen los botones − y +.
- **Contra, que le expliqué al dueño:** dos toques rápidos para sumar dos ahora restan uno. Para sumar varios hay que tocar más despacio o usar el + del borrador.
- **Para el analista:** agregarlo a 02 CU-10, paso 3.
- **Para el diseñador:** el prototipo de toma de pedido no lo muestra.

## 2. Pinta y 1/2 pinta precargadas en cada cerveza tirada nueva (en testing)

- **Pedido del dueño:** al registrar una cerveza tirada, que traiga siempre dos presentaciones: Pinta y 1/2 pinta.
- **Decisión del dueño:** es una **precarga editable**, no una regla. Así se respeta RF-CAR-05, que deja cambiar medidas y volúmenes en cualquier momento.
- **Cómo quedó:**
  - Pinta, 473 ml, y 1/2 pinta, 237 ml. Son los volúmenes de la pinta estadounidense (473,176 ml y 236,588 ml), la medida que ya usaba el sistema, redondeados al mililitro.
  - El gerente carga los precios y puede cambiar o quitar cualquiera de las dos.
  - Los productos ya cargados no cambian.
- **Impacto:** no hay cambios en la base, en el servidor ni en los requerimientos.
- **Para el diseñador:** el prototipo de carta precarga una sola presentación.

## 3. Vaciar los datos de prueba desde Administración (en testing)

- **Pedido del dueño:** poder borrar todos los datos de productos, ventas y caja.
- **Decisiones del dueño:**
  - solo en testing;
  - se borran la carta y la operación;
  - lo hace el gerente desde la app, sin entrar al panel de Hostinger.
- **Cómo quedó:**
  - En Administración → Datos de prueba, el gerente escribe VACIAR para confirmar.
  - **Se borran:** categorías, productos y presentaciones; jornadas, cuentas, pedidos e ítems; pagos, descuentos y devoluciones; movimientos de caja y arqueos; y la auditoría de todo eso.
  - **Se conservan:** usuarios y contraseñas, mesas y sectores, medios de pago y configuración.
  - La operación queda auditada con lo que había antes de borrar.
- **Protección de producción:**
  - en producción la opción no aparece;
  - el servidor la rechaza aunque se pida a mano;
  - también la rechaza si la base tiene la marca de producción (DA-22).
- **Para el arquitecto:** es una forma de "empezar de cero" en testing que conserva los usuarios. La alternativa de 06 PRO-14 (vaciar toda la base) también borra los usuarios. Convendría nombrarla en 05, cerca de DA-20, y en 06, junto a PRO-14.

## 4. Generar el QR de la carta (en testing)

- **Pedido del dueño:** una función del gerente para generar el QR.
- **Choque con el alcance:** el pedido de la 2.0.0, §3, deja afuera "Descargar el QR" porque todavía no hay dominio propio. El dueño decidió sumarlo ahora.
  - **Para el arquitecto:** pasar RF-QR-03 de §3 a §2 del pedido de la 2.0.0.
- **Cómo lo construyo:** tal como lo definen 05 DA-17 y §7.4.
  - **Dirección:** sale de la dirección pública del sitio (`PUBLIC_BASE_URL`) más `/carta`. **El gerente no la escribe.** El dueño propuso que el gerente ingresara el dominio temporal; le expliqué que la app ya conoce su dirección y que, si se escribe a mano, puede tener un error o quedar desactualizada. Estuvo de acuerdo.
  - **Pantalla:** en Administración, "Código QR de la carta", solo para el gerente. Muestra el QR y la dirección a la que apunta.
  - **Descarga:** en PNG (para compartir o imprimir rápido) y en SVG (para la imprenta).
  - **Aviso de dirección provisoria:** si la dirección es temporal (`hostingersite.com`), la pantalla dice que no hay que imprimirlo para las mesas, porque cambia al conectar el dominio propio (PA-01, 06 PRO-06).
  - **Biblioteca:** `qrcode`, la que nombra 05 §7.4. La agrego a `THIRD_PARTY.md` con su licencia.
- **Para el analista:** RF-QR-03 no cambia. Solo cambia cuándo entra.

## 5. PIN numérico en lugar de la contraseña (en testing)

**Es el pedido que más afecta a los documentos y a la seguridad.**

- **Pedido del dueño:** en lugar de la contraseña de al menos 8 caracteres (RNF-09), un PIN de solo números, de al menos 4.
- **Riesgo, que le expliqué al dueño antes de que decidiera:**
  - La app está en internet. Un PIN de 4 números tiene 10.000 combinaciones.
  - Con el límite actual de intentos (5 fallidos por usuario cada 15 minutos, 05 §8), alguien que conozca el nombre de un usuario lo adivina probando sin parar en unos 10 días en promedio.
  - Los nombres de usuario son fáciles de suponer.
  - La cuenta del gerente ve la caja y administra los usuarios.
- **Decisiones del dueño (2026-11-29):**

  | Tema | Decisión |
  |------|----------|
  | A quiénes | **A todos, también al Gerente.** Le propuse que el gerente siguiera con contraseña larga y prefirió que todos usen PIN. |
  | Largo | **Al menos 4 números**, solo dígitos. Quien quiera puede usar más. |
  | Bloqueo | **Sí:** después de **10 intentos fallidos seguidos**, el usuario queda bloqueado hasta que el gerente le restablece el PIN desde Usuarios. Con el bloqueo, adivinar un PIN deja de ser posible en la práctica. |

- **Cómo lo construyo:**
  - **PIN propio:** se elige en el primer ingreso y al cambiarlo desde el menú. Solo dígitos, al menos 4.
  - **PIN temporal:** el que asigna o restablece el gerente también es numérico, de 4 dígitos al menos. El sistema sugiere uno al azar, como hoy sugiere una contraseña.
  - **Los que ya existen siguen sirviendo:** las contraseñas actuales siguen entrando, porque se guardan cifradas y no se cambian. El formato nuevo rige al elegir o cambiar la clave.
  - **Bloqueo:**
    - lleva la cuenta de intentos fallidos seguidos por usuario;
    - al décimo, el usuario queda bloqueado y la pantalla de ingreso lo dice sin revelar si la clave era la correcta;
    - el gerente lo desbloquea restableciendo el PIN, y queda auditado.
  - **Límite que ya existe:** sigue (5 por usuario y 20 por IP cada 15 minutos).
  - **Si se bloquea el único gerente:** no tendría quién lo desbloquee. Propongo dos defensas, que necesitan su definición (abajo): que el gerente no se bloquee, o que se desbloquee solo después de un tiempo largo.
- **Para el analista:** cambian
  - **RNF-09:** "al menos 8 caracteres" pasa a "PIN de al menos 4 dígitos", con el bloqueo;
  - **RN-20:** la excepción del primer gerente de producción deja de ser necesaria, porque su clave temporal puede ser un PIN como las demás;
  - **RF-ACC-06, 07 y 09:** contraseña pasa a PIN;
  - **02 CU-01 (2b) y CU-03 (3e):** el PIN y el bloqueo;
  - una **regla nueva** para el bloqueo y su desbloqueo.
- **Para el arquitecto:** cambian
  - **05 §8:** formato de la clave, bloqueo por intentos seguidos y la columna nueva en `usuario` para contarlos (migración `0004`, que solo agrega);
  - **DA-18:** la clave temporal del primer gerente de producción.

### Consultas del pedido 5

#### DV-13. Bloqueo del único gerente

- **Para:** analista y arquitecto, con el dueño.
- **Qué pasa:** si el único gerente activo llega a 10 intentos fallidos, queda bloqueado, y nadie más puede restablecerle el PIN. Hoy no hay forma de desbloquearlo sin el técnico, y el técnico no tiene acceso a la base de producción (06 PRO-02).
- **Alternativas:**
  - **A (la que construyo mientras tanto):** los usuarios con rol Gerente no se bloquean del todo: después de 10 fallidos quedan bloqueados 30 minutos, y después pueden volver a intentar.
  - **B:** el gerente se bloquea como todos, y el dueño tiene un procedimiento en el panel para desbloquearlo (por ejemplo, una consulta en phpMyAdmin que le pasaría el técnico).
- **Afecta:** 01 (regla nueva del bloqueo), 05 §8, 06.

#### DV-14. Largo del PIN del gerente

- **Para:** arquitecto, con el dueño.
- **Qué pasa:** el dueño decidió que el gerente también use PIN. El riesgo queda acotado por el bloqueo, pero un PIN de 4 dígitos sigue siendo la única barrera para la cuenta que ve la caja y administra usuarios.
- **Propuesta, para que la evalúen:** exigir al menos 6 dígitos a quien tenga el rol Gerente. No lo construyo así, porque el dueño decidió al menos 4 para todos.
- **Afecta:** 01 RNF-09, 05 §8.
