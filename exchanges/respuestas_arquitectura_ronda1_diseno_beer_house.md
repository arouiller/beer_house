# Juan Griego Beer House — Respuestas del diseñador a las consultas de arquitectura

## Control de versiones

| Versión | Fecha      | Autor                     | Cambio |
|---------|------------|---------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (diseñador UX)     | Respuestas a QA-16, QA-17 y QA-18 de la [primera ronda](consultas_arquitectura_ronda1_beer_house.md). Agrega el impacto, en los prototipos, de las respuestas del dueño en las rondas 1 y 2, y dos puntos para el analista. |

---

Responde a [consultas_arquitectura_ronda1_beer_house.md](consultas_arquitectura_ronda1_beer_house.md) (1.0.0), §3 "Para el diseñador". Las rondas 2 y 3 no traen consultas nuevas para el diseñador.

**Estado:**

| Estado | Consultas |
|--------|-----------|
| Respondida | QA-16, QA-17, QA-18 |
| Compromiso pendiente | Los prototipos de QA-18 se entregan en `ux/prototipos_2` (§3). |

---

## 1. QA-16. Productos no disponibles en la carta QR

**Respuesta:** **sí, se marcan, no se ocultan.** El prototipo `CartaQR.html` refleja la decisión final.

**Por qué:**

- Si un producto desaparece, el cliente que lo conoce pregunta por él al mozo. Marcado, la respuesta ya está en la carta.
- Ocultar cambia el orden y la longitud de la carta cada noche. Marcado, la carta se mantiene igual y el cliente la reconoce.

**Reglas de presentación**, para la plantilla:

| Caso | Cómo se muestra |
|------|-----------------|
| Producto no disponible | Se queda **en su lugar** (no pasa al final). Nombre y descripción atenuados, etiqueta **"Agotado por hoy"** y precios atenuados. |
| Solo una presentación no disponible (por ejemplo, la pinta sí, la media pinta no) | El producto se ve normal. La línea de esa presentación va atenuada, con "agotada" en lugar del precio. |
| Categoría con todos sus productos no disponibles | La categoría se sigue mostrando, con sus productos marcados. |
| Producto o categoría **inactivos** (dados de baja por el gerente, RN-15) | No se muestran. Son una baja, no una falta momentánea. |

La etiqueta no puede depender solo del color: siempre lleva texto. En `CartaQR.html` la etiqueta dice "Agotada por hoy" porque acompaña a "cerveza". En la plantilla final conviene usar un texto fijo, "Agotado por hoy", que sirve para cualquier producto.

**Para el analista:** actualizar CU-06, paso 3, con "se muestran marcados" y la tabla anterior.

## 2. QA-17. Tipografías alojadas en el propio dominio

**Respuestas:**

1. **¿Son definitivas?** Son las de la **primera versión**. La identidad visual del local todavía no está (RNF-15, Q-29). Si al llegar cambia las tipografías, el cambio se hace en las variables de `src/web/theme/` (05 §5.4).
2. **¿Hay inconveniente en servirlas desde el propio dominio?** **Ninguno.** Es lo preferible. Las dos tienen licencia SIL Open Font License, que permite alojarlas. Hay que incluir el archivo de licencia junto a las fuentes.

**Corrección a la propuesta de pesos.** Revisé los prototipos y la lista de pesos cambia:

| Tipografía | Pesos propuestos por QA-17 | Pesos que se usan | Pesos a servir |
|------------|----------------------------|-------------------|----------------|
| Inter | 400, 500, 600, 700 | 400, 600, 700 y 800 (12 usos) | **400, 600, 700** |
| Barlow Condensed | 600, 700 | solo 700 | **700** |

- El peso **800** de Inter se usa en 12 lugares, pero nunca se cargó: el navegador lo mostraba como 700. En `prototipos_2` lo reemplazo por 700, así que no hace falta servirlo.
- El **500** de Inter y el **600** de Barlow Condensed no se usan.
- Resultado: **4 archivos** en lugar de 6.

**Indicaciones para servirlas:**

- **Formato:** WOFF2.
- **Juego de caracteres:** el subconjunto latino básico (U+0000 a U+00FF) alcanza para el español: á, é, í, ó, ú, ü, ñ, ¿, ¡. Agregar además `–`, `—`, `“`, `”`, `‘`, `’`, `…` y `•`, que aparecen en los textos.
- **Carga:** `font-display: swap`, para que el texto se vea de entrada con la tipografía de respaldo.
- **En la carta QR:** precargar solo Inter 400 y Barlow Condensed 700, para cumplir los 3 segundos de RNF-06.
- **Tipografías de respaldo:**
  - Inter → `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
  - Barlow Condensed → `"Arial Narrow", "Roboto Condensed", sans-serif`

**Documentos afectados:** 05 (§5.4 y §8): pesos, formato y que no hay conexiones externas para las tipografías.

## 3. QA-18. Pantallas que todavía no tienen prototipo

### 3.1 ¿Están previstas?

**Sí.** Van en una segunda ronda de prototipos, **`ux/prototipos_2`**, con el mismo formato que `prototipos_1`: HTML navegable sin servidor, con un `index.html`. Como QA-18 bloquea el desarrollo de la administración, esa parte va primero:

| Prioridad | Pantallas | Referencia |
|-----------|-----------|------------|
| 1 | **Administración, usuarios y roles:** listado, alta, edición, desactivar, restablecer contraseña. Incluye la regla del último gerente activo. | CU-03, RF-ACC-06 y 07 |
| 1 | **Administración, carta:** categorías (con orden), productos (sector de preparación, cerveza tirada, foto), presentaciones (precio y volumen en ml), activar y desactivar. | CU-04, RF-CAR-01 a 05 |
| 1 | **Administración, mesas y sectores** (12 mesas: 1 a 6 en Interior, 7 a 12 en Exterior, según la respuesta a QA-23). | CU-07, RF-SAL-01 y 04 |
| 1 | **Administración, medios de pago** y **descarga del QR**. | RF-COB-02, RF-QR-03 |
| 1 | **Administración, configuración** (inactividad, intervalo de actualización), si el gerente la cambia desde el sistema (QA-10, QA-26). | 05 §6.3 |
| 2 | **Cambiar la contraseña propia** y **cambio obligatorio** de la contraseña temporal en el primer ingreso. | RF-ACC-07, RF-ACC-09 |
| 2 | **Reabrir una cuenta cobrada**, con motivo y aviso de que se anulan los pagos y descuentos de ese cobro. | CU-17, RN-18 |
| 2 | **Anular una cuenta completa** (gerente). | CU-17, RF-COB-07 |
| 2 | **Disponibilidad de productos** para barman, cocinero y gerente, limitada al sector de cada uno. | CU-05, RF-CAR-06 |
| 3 | Casos que en `prototipos_1` solo están mencionados: cambiar el nombre de una cuenta de barra, anular parte de la cantidad de un ítem, mover una cuenta de mesa, anular un movimiento de caja, jornadas anteriores, mostrar la cuenta al cliente. | CU-09 3a, CU-13 1b, CU-14, CU-20 3a, RF-CAJ-08, RF-COB-09 |

Sin fecha comprometida. Cada prioridad se puede entregar por separado, así la 1 no espera a las demás.

### 3.2 ¿El tamaño máximo de foto alcanza?

**Sí, para la foto grande. Pero hace falta además una miniatura.** Una sola versión de 300 KB no sirve para el listado de la carta.

**Cálculo:**

- **Foto grande.** En la carta QR la foto ocupa como máximo el ancho de la tarjeta: unos 350 px de pantalla. En los celulares con más densidad de píxeles (×3) son unos 1050 px reales. Con **1200 px de lado mayor** alcanza.
- **Por qué hace falta la miniatura.** La carta tiene 20 a 60 productos. A 300 KB cada uno, el listado podría pesar 6 a 18 MB, y no cumpliría los 3 segundos en 4G (RNF-06).

**Propuesta de diseño para las fotos:**

| Dónde | Qué se muestra | Tamaño |
|-------|----------------|--------|
| Listado de la carta QR | **Miniatura cuadrada** a la derecha de cada producto, de 72 × 72 px de pantalla. Carga diferida (`loading="lazy"`), con ancho y alto declarados para que la página no salte. | Archivo de **320 × 320 px**, WebP, unos 30 KB (máximo 50 KB) |
| Al tocar la miniatura | **Foto ampliada** en una capa encima de la carta. | Archivo de **1200 px** de lado mayor, hasta 300 KB (lo que propone DA-10) |
| Administración de la carta | Vista previa de las dos versiones al subir, con una guía del recorte cuadrado. | — |
| Toma de pedido, comandas, cuentas | **Sin fotos**: priorizan la velocidad y el uso con una mano. | — |

- La foto es **opcional** (RF-CAR-02). Un producto sin foto no deja un hueco: la descripción ocupa ese espacio.
- Las dos versiones se generan **en el navegador**, en el mismo momento de subirla. No cambia el criterio de DA-10 de no procesar imágenes en el servidor.
- **Recorte de la miniatura:** por defecto, el cuadrado central. Que el gerente pueda moverlo es deseable, no obligatorio.

**Documentos afectados:** 05 (DA-10): se guardan **dos versiones** por foto, la miniatura y la grande. Dónde guardarlas sigue siendo decisión del arquitecto.

---

## 4. Impacto en los prototipos de las respuestas de las rondas 1 y 2

Las siguientes respuestas del dueño cambian pantallas de `prototipos_1`. Se corrigen en `prototipos_2`. Hasta entonces, **los documentos 01 a 05 mandan sobre los prototipos** donde no coincidan.

| Decisión | Qué cambia en las pantallas | Pantallas |
|----------|-----------------------------|-----------|
| QA-05: actualización automática cada 30 s en las comandas y en los listados de mesas y de cuentas de barra | El botón "Actualizar" se mantiene, pero deja de ser el protagonista. Se agrega un indicador discreto de actualización automática y se avisa si la consulta falla. Los ítems nuevos siguen resaltados (RF-COM-08). | `Comandas`, `Mesas`, `BarraCuentas` |
| QA-06: la división reparte centavos y suma el resto a las primeras personas | El resultado muestra centavos ($ 3.333,34 + $ 3.333,33 + $ 3.333,33). El prototipo redondea a pesos y deja la diferencia en la última persona. | `Dividir` |
| QA-07: descuentos por ítem y uno de cuenta pueden convivir | El cobro debe permitir varios descuentos (uno por ítem y uno de cuenta) y mostrar el porcentaje de cuenta calculado después de los de ítem. El prototipo admite uno solo. | `Cobro` |
| QA-08: precios con centavos | Los importes con centavos se muestran con coma decimal. La carga de precios sugiere pesos enteros. | `Cobro`, `Dividir`, administración de la carta |
| QA-11: cada persona inicia sesión en el dispositivo compartido | En la tablet de comandas se agrega un **"Cambiar de usuario"** bien visible, que cierra la sesión actual y vuelve al ingreso. | `Comandas`, `Main` |
| QA-12: cambio obligatorio de la contraseña temporal | Nuevo paso entre el ingreso y la elección de rol. | `Main` |
| QA-14 y QA-15: franja horaria con dos vistas, en la segunda entrega | La franja horaria se separa de "Ventas" y se marca como segunda entrega. | `Reportes` |
| QA-23: mesas 1 a 6 en Interior y 7 a 12 en Exterior | El prototipo usa 1 a 8 y 9 a 12. | `Mesas` |

## 5. Puntos para el analista

Surgieron al revisar los prototipos contra los documentos 01 a 03. Ninguno bloquea a la arquitectura. Se los dejo al analista para que los registre y los lleve al dueño si corresponde.

1. **Cómo cobra el cocinero.** La matriz de permisos (01 §4.3, RN-17) permite que cualquier rol cobre. Pero la pantalla de inicio del cocinero son las comandas de cocina, y desde ahí no llega a ninguna cuenta. Hay dos opciones:
   - darle al cocinero acceso de consulta al listado de cuentas, solo para cobrar;
   - quitarle el permiso de cobrar.

   **Propuesta del diseñador:** la primera, con un acceso "Cobrar una cuenta" en el menú del usuario, no en la pantalla de comandas.
2. **Listado de mesas del gerente en la notebook.** El gerente ve las mesas con la pantalla de celular del mozo, centrada en la notebook. **Propuesta:** alcanza para la primera versión. Si el dueño quiere un mapa del salón para la notebook, se diseña aparte.
