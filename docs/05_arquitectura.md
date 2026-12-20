# Juan Griego Beer House — Documento de arquitectura

## Control de versiones

| Versión | Fecha      | Autor                          | Cambio |
|---------|------------|--------------------------------|--------|
| 1.0.0   | 2026-11-27 | Claude (arquitecto de software) | Versión inicial, elaborada a partir de los documentos 01 (1.2.1), 02 (1.2.1), 03 (1.2.0) y 04 (1.1.1), los prototipos de `ux/prototipos_1` y la documentación pública de Hostinger consultada el 2026-11-27. |
| 1.1.0   | 2026-11-27 | Claude (arquitecto de software) | Aplica las respuestas de la ronda 1 de consultas de arquitectura (QA-01 a QA-15) y alinea el documento con 01 (1.5.0), 02 (1.5.0), 03 (1.4.0) y 04 (1.3.0). Sin acceso del responsable técnico al panel ni ambiente de pruebas (QA-04): se reescriben §9 a §11, se agregan DA-18 a DA-21 y los procedimientos del documento 06. Actualización automática cada 30 s en cuatro pantallas (QA-05, DA-02, §7.1). Reglas de descuentos, redondeo y reapertura (QA-06 a QA-09, §6.2, §7.6, §7.7). Sesión de 6 horas, contraseña temporal y de al menos 8 caracteres (QA-10, QA-12, QA-13, §8). Respaldo de 7 días con copia mensual (QA-02, §10.2). Volúmenes confirmados (QA-03, §6.5). Resuelve PA-02 a PA-05. Agrega PA-07 y las restricciones H-14 a H-17. |
| 1.2.0   | 2026-11-27 | Claude (arquitecto de software) | El responsable del proyecto confirma **dos sitios separados, con dos bases de datos diferentes**: pruebas y producción. Se revisa lo derivado de QA-04 (sin ambiente de pruebas): DA-14, DA-20 y DA-21, §9 y §11. Se agregan DA-22 (marca de ambiente en la base), DA-23 (sin pull requests hasta VP-10), las restricciones H-18 y H-19 y VP-10. La puesta en marcha ya no cambia de base. |
| 1.3.0   | 2026-11-28 | Claude (arquitecto de software) | Aplica las respuestas de la ronda 2 (QA-23, QA-26, QA-28 y QA-29) y alinea con 01 (1.7.1), 02 (1.7.0), 03 (1.5.0) y 04 (1.4.1). DA-18: los datos iniciales los genera un script de carga inicial que corre una sola vez al arrancar, con un juego de datos por ambiente, y la contraseña temporal se guarda solo como hash (se descartan las variables del panel). `configuracion` como fila única con rango validado (RF-ACC-11, CU-21). La actualización automática toma el intervalo vigente en cada respuesta. El sitio de pruebas pasa a llamarse **testing**, como lo llama el dueño (rama `testing`, `AMBIENTE=testing`). |
| 1.4.0   | 2026-11-28 | Claude (arquitecto de software) | Aplica las respuestas del dueño a QA-21, QA-22, QA-24, QA-25 y QA-31 y del diseñador a QA-16 a QA-18, y alinea con 01 (1.8.1), 02 (1.8.0) y 04 (1.4.3). Producción sin despliegue automático: publica el dueño con Redeploy (DA-14, §9). Se elimina la ventana de despliegue. Diagnóstico aprobado (DA-19). Contraseña corta del primer gerente como excepción, cuyo juego de datos entra al repositorio recién en la puesta en marcha (DA-18, RN-20). QR con la dirección vigente (DA-17). Fotos en dos versiones (DA-10, §6.3, §7.4). Reglas de disponibilidad en la carta QR (§7.4). Tipografías en el propio dominio (§5.4, §8). Agrega H-20 y VP-11. Resuelve PA-07 y agrega PA-09. |
| 1.5.0   | 2026-11-28 | Claude (arquitecto de software) | Aplica las respuestas del desarrollador (QA-19, QA-20) y sus observaciones: `.npmrc` con `include=dev` y verificación con `NODE_ENV=production` (O-1); MySQL o MariaDB, columnas generadas `STORED` y nuevo criterio de VP-03 (O-2); tipos y zona horaria de `mysql2` (O-3); Wake Lock en comandas (O-4); hilos y memoria en el diagnóstico (O-5). GitHub Actions (O-6) queda sujeto al dueño (QA-34). Express 5 (DA-07). Registra QA-33 (plan B aceptado) y D-1 (el Cocinero no cobra). Resuelve PA-09. Alinea con 01 (1.9.0), 02 (1.10.0), 03 (1.6.0) y 04 (1.4.4). |
| 1.5.1   | 2026-11-28 | Claude (arquitecto de software) | Registra QA-34 en §2.1: el técnico usa la conexión a GitHub del equipo del dueño, y el dueño crea los sitios por su cuenta. GitHub Actions queda a confirmar. |
| 1.5.2   | 2026-11-28 | Claude (arquitecto de software) | QA-34, pedido 2: el dueño decide **no activar GitHub Actions** por ahora. La verificación previa al *push* queda solo en la máquina del técnico (DA-21, §9.4, §12). |
| 1.6.0   | 2026-11-28 | Claude (arquitecto de software) | Aplica las observaciones del primer despliegue de testing (OD-01 a OD-06) y las respuestas del desarrollador. El panel no tiene comando de build y corre `npm install`: el build va en el `postinstall` (H-07, §9.2, DA-21, §12, VP-04). Precarga de variables desde archivos `.env*` y negativa a arrancar con valores de desarrollo (H-21, DA-22). Sin `.git` en el sitio: el diagnóstico muestra la huella del código (H-22, DA-19, §9.4). Despliegue automático y vistas previas se apagan por sitio desde el panel (H-19, H-20). Vistas previas desactivadas en los dos sitios, sin prueba de VP-10 (DA-23, resuelve PA-08). Producción se crea después de un despliegue exitoso en testing. Panel en español (06). |
| 1.6.1   | 2026-11-28 | Claude (arquitecto de software) | El dueño confirma que testing despliega bien y que desactivó sus vistas previas de *pull requests*, y decide crear producción recién cuando haya en testing una versión funcional. Se ajustan §2.1, DA-20, §11 (VP-04, VP-10, VP-11) y PA-06. |
| 1.7.0   | 2026-11-28 | Claude (arquitecto de software) | Aplica la revisión del desarrollador de 1.6.1. **Corrige un error de 1.6.0:** el build de Hostinger sí tiene acceso a git y el diagnóstico muestra el *commit* real; la huella queda como control adicional (H-22, DA-19, §9.4). Registra los resultados de la prueba técnica: MariaDB 11.8.9 (H-23, §9.2), VP-03 y VP-04 cumplidos, VP-07 y VP-08 en parte en testing, nueva §11.1 con el estado. Aplica las rondas 2 y 3 del despliegue: CDN con ETag débil e IP real (H-24, §7.4, §8); comando del cron con límite de 255 caracteres y `cl.js` en la raíz (H-25, H-10, §5.3, §9.1, §10.3, VP-06); límites reales del plan y otros sitios del dueño (H-13, VP-01, nueva §10.5). |
| 1.7.1   | 2026-11-28 | Claude (arquitecto de software) | Por la entrega de prototipos 2 del diseñador: borrador del pedido al cerrar sesión (§7.3) y disponibilidad calculada, con "Deshacer" como operación inversa; productos y presentaciones solo se dan de baja (§6.3). |
| 1.7.2   | 2026-11-28 | Claude (arquitecto de software) | §6.3: RN-15 ya incluye las presentaciones (respuesta del analista a D-5). |
| 1.8.0   | 2026-11-28 | Claude (arquitecto de software) | Aplica la [respuesta del desarrollador al pedido](../exchanges/respuesta_pedido_version_funcional_beer_house.md) y las decisiones del dueño: dos marcas de disponibilidad (DV-02, §6.3); orden de productos en una sola función (DV-05); excepción de RN-10 para preparar y entregar ítems de cuentas cobradas (DV-01, §7.2); franja "Para entregar" en los listados (P-18, §7.1); carga inicial de testing sin carta y vaciado de la base de testing (DV-03, DA-18, 06 PRO-14). Registra DV-04 en §2.1. |
| 2.0.0   | 2026-11-29 | Claude (arquitecto de software) | Aplica el [cambio de operatoria 2.0.0](../exchanges/cambio_operatoria_2_0_beer_house.md) (01 a 04 2.0.0, P-19 a P-22) y las decisiones del dueño del 2026-11-29 sobre el uso en vivo del sitio de testing (§2.1). Rol Barman desactivado y sin tablet de barra (§2.1, §5.1, §6.3). Sin comanda de barra: actualización automática en tres pantallas, con las franjas "Para preparar en barra" y "Para entregar" y el saldo y el crédito en los listados (DA-02, §7.1). Modelo físico de los pagos por ítem: `pago` como acto, `pago_medio`, `pago_item`, `devolucion`, descuento a cuenta, cuenta Cerrada (§6.2, §6.3). Crédito de la cuenta derivado, no guardado (DA-24). Migración 0003, con los datos de testing descartados y producción creada vacía con la 2.0.0 (DA-25, DA-15, DA-20, §9.2). Concurrencia de pagos, cierres y entregas desde la franja (§7.2). Pagos, cierre, anulación de pagos y de ítems pagados, y reapertura (§7.6, §7.7). Pruebas (§12). Consultas QA-35 a QA-39 (§13). |
| 2.1.0   | 2026-11-29 | Claude (arquitecto de software) | Aplica las [respuestas del analista a la ronda 6](../exchanges/respuestas_arquitectura_ronda6_beer_house.md) y las decisiones del dueño, con 01 a 04 en 2.1.0. QA-36: al anular un ítem pagado se devuelve o acredita lo pagado menos su descuento a cuenta (§7.6). QA-37: la separación de un ítem reparte su descuento (§6.3), en lugar de rechazarse. QA-38: no se anula un pago con ítems anulados o con descuento a cuenta, y nueva corrección del medio de pago (CU-24), con `pago_medio` anulable (§6.2, §6.3, §7.2, §7.6). DV-07: "Cerrar cuenta sin consumo" exige que no haya dinero cobrado sin devolver (§7.6). Queda abierta QA-39 (PA-10). |
| 2.2.0   | 2026-11-29 | Claude (arquitecto de software) | Aplica la [entrega de prototipos 3](../exchanges/entrega_prototipos3_diseno_beer_house.md) (QA-39, aprobada por el dueño). La propuesta de la comanda de cocina pasa a decisión: una línea por ítem y estado, con `item_raiz_id`, y el botón cambia todas las partes (§6.3). Avisos de anulación con el estado previo (`estado_al_anular`), sin aviso si ya estaba entregado y, en una anulación parcial, solo la cantidad anulada (§7.1). Mesas y barra en una sola pantalla con dos pestañas y una sola consulta automática (DA-02, §3, §7.1). El reporte de anulaciones incluye la jornada abierta (D-8, §6.5). Resuelve PA-10. |
| 2.3.0   | 2026-11-29 | Claude (arquitecto de software) | Aplica los [pedidos del dueño durante la 2.0.0](../exchanges/pedidos_dueno_2_0_desarrollador.md) y las decisiones del dueño del 2026-11-29: ingreso con **PIN** de al menos 4 números para todos, con bloqueo (RNF-09, RN-25, DV-13 A); el dueño mantiene 4 números también para el gerente (DV-14), acepta PIN obvios y no agrega una clave secreta para los hashes, y asume esos riesgos (§2.1, §8). RN-20 sin efecto (DA-18, §8). Vaciar los datos de prueba desde la app, solo fuera de producción (nueva DA-26). Clave de idempotencia del pago a cuenta y del cierre (DV-12, §6.3). La 2.0.0 se entrega en dos etapas y la A ya está en testing (§2.1, §9.2). |
| 2.4.0   | 2026-11-29 | Claude (arquitecto de software) | Responde al [pedido de reportes por día e historial](../exchanges/pedido_reportes_por_dia_historial_beer_house.md) (P-24, segunda entrega). Se confirma que la segunda entrega **no cambia la base** (QA-15): el día de operación se calcula desde `jornada.abierta_en` (nueva DA-27). Gráficos con SVG propio, sin biblioteca, cargados solo en Reportes (nueva DA-28). Volumen del historial (§6.5) y nueva VP-12. VP-06 cumple en testing (§11.1). |
| 2.5.0   | 2026-12-03 | Claude (arquitecto de software) | Aplica el [pedido de mesas con nombre](../exchanges/pedido_mesas_con_nombre_beer_house.md) (P-25), con 01 y 02 en 2.5.0 y 03 y 04 en 2.4.0. La cuenta de barra pasa a ser la **mesa con nombre**: `cuenta` sin `tipo`, con nombre o alias único entre las cuentas abiertas, y asignación de una sola vía a una mesa numerada (§6.2, §6.3, §7.1, §7.2). Nueva DA-29: hasta la puesta en marcha, una migración puede cambiar o quitar columnas; la `0005` lo hace. Consulta QA-40 (§13). |
| 2.5.1   | 2026-12-03 | Claude (arquitecto de software) | Aplica las [respuestas del analista](../exchanges/respuestas_analista_mesas_con_nombre_beer_house.md): QA-40, aceptada por el dueño, pasa a decisión (§6.3, reapertura) y resuelve PA-11; el alias es RF-ATE-11 (§7.2). Alineado con 01 y 02 (2.6.1), 03 (2.4.1) y 04 (2.5.0). |
| 2.6.0   | 2026-12-20 | Claude (arquitecto de software) | Aplica el [pedido de growlers](../exchanges/pedido_growlers_beer_house.md) (P-26), con 01 y 02 en 2.7.0, 03 en 2.5.0 y 04 en 2.6.0: la venta de mostrador es una cuenta `de_mostrador` que nace cerrada en una sola transacción; nuevas tablas `prestamo_envase` y `movimiento_envases`; `presentacion.es_growler` e `item.envase`; inventario derivado (nueva DA-30, §6.2, §6.3, §7.2, §7.6). Registra lo construido por el desarrollador: mesas con nombre en la migración `0006` (la `0005` es la clave del cierre); `innodb_snapshot_isolation` de MariaDB 11.8 en §7.2; VP-02 cumple y no hace falta el precalentamiento (§10.3, §11.1); VP-05 cumple en la parte del servidor. |

---

## 1. Propósito y alcance

Este documento define **cómo** se construye el sistema descrito en los documentos 01 a 04: estilo de arquitectura, tecnologías, despliegue en Hostinger, modelo físico de datos, API, manejo de concurrencia, seguridad y operación.

Lectores: el **desarrollador**, que lo implementa, y el **analista funcional** o el dueño, que deben aprobar las decisiones que afectan requerimientos (§13). Las tareas que el dueño hace en el panel de Hostinger están en el documento [06 Procedimientos en el hosting](06_procedimientos_hosting.md), escrito para él.

Convención de identificadores propia de este documento, además de las del [índice](00_indice.md):

| Prefijo | Significado |
|---------|-------------|
| `DA-nn` | Decisión de arquitectura |
| `VP-nn` | Verificación de plataforma a hacer en la prueba técnica inicial (§11) |
| `PA-nn` | Punto abierto de arquitectura |
| `H-nn` | Restricción verificada de la plataforma (§2.2) |
| `PRO-nn` | Procedimiento en el panel del hosting (documento 06) |

## 2. Fuentes y datos de entrada

### 2.1 Datos aportados por el responsable del proyecto y el dueño

| Tema | Dato | Fuente |
|------|------|--------|
| Plan de hosting | Hostinger **Business Web Hosting** (compartido). | Responsable del proyecto |
| Lenguaje del servidor | **Node.js** (preferencia del equipo). | Responsable del proyecto |
| Framework de interfaz y lenguaje | Sin preferencia: los elige el arquitecto (DA-04, DA-05). | Responsable del proyecto |
| Dominio | El local tendrá un dominio propio, que **está en trámite**. El sistema ocupará el dominio principal. | QA-01 |
| Acceso al panel de Hostinger | El responsable técnico **no** tiene acceso al panel (hPanel). El **dueño hace de intermediario**: ejecuta él mismo las tareas, o las hace junto con el responsable técnico. | QA-04 |
| Ambientes | **Dos sitios separados, con dos bases de datos diferentes**: uno de **testing** y uno de **producción**, en el mismo plan. Reemplaza la respuesta original de QA-04, que decía que solo había producción. | Responsable del proyecto (2026-11-27), confirmado por el dueño en QA-29 |
| Datos iniciales | Los genera un **script de carga inicial** sobre una base vacía: primer gerente (con contraseña temporal que el técnico conoce, aceptado por el dueño), roles, medios de pago, sectores, 12 mesas (1 a 6 en Interior, 7 a 12 en Exterior) y configuración. La carta y los demás usuarios los carga el gerente. En testing, los mismos tipos de datos con valores del técnico, más datos inventados (04 §5, RF-ACC-10). | QA-23 |
| Configuración | La cambia el gerente (RF-ACC-11, CU-21). Intervalo de actualización: apagado, o de 15 a 120 s, con aviso por encima de 30 (RF-COM-10). | QA-26 |
| Tablets fijas | Enchufadas y con la pantalla siempre encendida durante el servicio (S-04). Desde la 2.0.0 hay **una sola, en la cocina**: la de barra deja de usarse, porque no hay comanda de barra (P-20). | QA-28, P-20 (dueño) |
| Publicación en producción | **Manual**: el dueño publica cada versión con **Redeploy**, incluidas las correcciones urgentes. Testing despliega solo. | QA-21 (opción c) |
| Página de diagnóstico | **Aprobada**, como se propuso (DA-19). | QA-22 |
| Sitios y dominio | Los dos sitios se crean ya, con producción en una dirección temporal. **No hay fecha** para el dominio propio. El QR lo genera el sistema con la dirección vigente. | QA-24 |
| Horarios y canal | Se puede publicar **en cualquier horario**; el dueño decide cuándo. Está disponible para las tareas del panel en cualquier momento. El canal con el técnico es el habitual, sin uno fijo. | QA-25 |
| Primer gerente | Alejandro, usuario `arouiller`. PIN temporal **definido por el dueño**. Desde la 2.0.0 cumple el mismo mínimo que todos, y ya no es una excepción (RN-20 sin efecto). Debe cambiarlo apenas se publica producción. | QA-31 (opción c), P-23 |
| Carta QR | Los productos no disponibles se **marcan**, en su lugar, con la etiqueta "Agotado por hoy". Los inactivos no se muestran. | QA-16 (diseñador) |
| Tipografías y fotos | Tipografías servidas desde el propio dominio: Inter 400, 600 y 700 y Barlow Condensed 700, en WOFF2. Fotos en dos versiones: miniatura y grande. | QA-17 y QA-18 (diseñador) |
| Plan B de publicación | Si no se puede apagar el despliegue automático solo en producción, el técnico sube a `produccion` únicamente cuando el dueño dice "publicá". | QA-33 |
| Permiso de cobrar | El **Cocinero ya no cobra** ni aplica descuentos (01 §4.3, RN-17). No cambia el diseño: la matriz de `src/shared/permisos.ts` se copia de la de 01 (§8). | D-1 (dueño) |
| Tecnologías y prueba técnica | El desarrollador **confirma las tecnologías de §4 sin cambios** y hace él la prueba técnica. Sus observaciones O-1 a O-5 se incorporan. O-6 (GitHub Actions) no se activa por ahora (QA-34). | QA-19 y QA-20 (desarrollador) |
| Repositorio y sitios | El técnico usa la conexión a GitHub ya configurada en el equipo del dueño. Los *commits* quedan a nombre de esa cuenta, y el técnico indica en el mensaje quién hizo el cambio. El dueño crea los sitios por su cuenta (PRO-01 a PRO-05). **GitHub Actions no se activa** por ahora, por decisión del dueño. | QA-34 |
| Orden de creación de los sitios | El sitio de producción se crea **recién cuando haya en testing una versión funcional**: no alcanza con el esqueleto. El dueño tiene que ver el sistema funcionando en testing "con lo básico", y qué cuenta como lo básico lo acuerdan el dueño y el desarrollador, que lo registra. Testing ya despliega bien y tiene desactivadas las vistas previas de *pull requests*. | Dueño (2026-11-28), después de las [observaciones del despliegue](../exchanges/observaciones_despliegue_ronda1_beer_house.md). Reemplaza lo respondido en QA-24, pregunta 1 (crear los dos sitios ya) |
| Idioma del panel | El panel de Hostinger del dueño está **en español**: los nombres de menús y botones no son los de la documentación en inglés (06 §1.3). | OD-03 |
| Ítems de cuentas cerradas | Siguen su preparación y entrega con la marca "cerrada" (antes "cobrada"); los ítems Listos se entregan desde la franja "Para entregar" de los listados (RN-10, RF-COM-11). | DV-01 y P-18 (dueño), P-22 |
| Operatoria 2.0.0 | Mozo y Barman se funden en el rol Mozo (P-19). Las bebidas nacen Entregadas con "Ya entregado", o van a la franja "Para preparar en barra", y no hay comanda de barra (P-20). Cualquier mozo anula cualquier ítem (P-21). Pagos a cuenta por ítem, crédito de la cuenta, devoluciones en efectivo y cierre manual (P-22). | Dueño, por el analista ([cambio de operatoria](../exchanges/cambio_operatoria_2_0_beer_house.md)) |
| Uso en vivo del sitio de testing | El local **operó en vivo con el sitio de testing** (versión de la etapa 4), no con producción, que todavía no tiene la versión funcional. **Producción no tiene datos.** Los datos de operación de testing (jornadas, cuentas, pedidos, pagos, movimientos de caja) **se descartan** al pasar a la 2.0.0; los usuarios y la carta se conservan. El negocio **queda parado hasta que se termine la 2.0.0**, y testing **mantiene la versión actual** hasta entonces (DA-25, §9.2). | Dueño (2026-11-29) |
| Datos de testing | La carga inicial de testing trae solo lo de 04 §5, sin carta ni otros usuarios. Para empezar de cero, el dueño vacía la base de testing. | DV-03 (dueño) |
| Administración en la versión funcional | El submenú muestra solo Usuarios y Carta: lo que no entra no se muestra. | DV-04 (diseñador) |
| Entrega de la 2.0.0 | **En dos etapas.** La etapa A ya está en testing, con la migración `0003` aplicada y los datos de operación de testing borrados, como estaba decidido. Reemplaza lo de "testing mantiene la versión actual hasta terminar". | Dueño (2026-11-29), en el [avance de la 2.0.0](../exchanges/avance_version_2_0_beer_house.md) |
| Ingreso con PIN | **PIN de solo números, de al menos 4, para todos**, también el Gerente. Bloqueo después de 10 intentos fallidos seguidos: el Mozo o el Cocinero, hasta que el gerente le restablece el PIN; quien tiene el rol Gerente, 30 minutos (RN-25, DV-13 A). Reemplaza a la contraseña de al menos 8 caracteres (RNF-09). El dueño **mantiene 4 números para el gerente** (DV-14), **acepta cualquier PIN**, incluidos 0000 o 1234, y **no agrega una clave secreta** para los hashes. Lo decidió después de que se le explicaran los riesgos (§8). | Dueño (2026-11-29), [pedidos del dueño durante la 2.0.0](../exchanges/pedidos_dueno_2_0_desarrollador.md) y [respuestas del arquitecto](../exchanges/respuestas_arquitecto_2_0_desarrollador_beer_house.md) |
| Mesas con nombre (P-25) | La cuenta de barra pasa a ser la **mesa con nombre**, para la barra y para cualquier grupo sin mesa. Se puede asignar a una mesa numerada libre y su nombre queda como **alias**. Los mozos ponen, cambian o quitan el alias de una mesa numerada. El nombre o alias desaparece de la operación al cerrar la cuenta, pero queda en los datos. Entra en la 2.0.0. | Dueño, por el analista ([pedido de mesas con nombre](../exchanges/pedido_mesas_con_nombre_beer_house.md)) |
| Growlers y préstamo de envases (P-26) | Venta de growlers de 2 litros en el **mostrador**, pagada en el momento, o en la cuenta de una mesa. El local **presta** envases gratis, sin depósito ni plazo, y registra quién los tiene y desde cuándo. Inventario de envases con altas y bajas. Entra en la 2.0.0. | Dueño, por el analista ([pedido de growlers](../exchanges/pedido_growlers_beer_house.md)) |
| Otros pedidos del dueño durante la 2.0.0 | Doble toque para restar en la toma de pedido. Pinta y 1/2 pinta precargadas en una cerveza tirada nueva. Vaciar los datos de prueba desde la app, solo fuera de producción (DA-26). Generar y descargar el QR de la carta (RF-QR-03), que entra en la 2.0.0. | Dueño, [pedidos del dueño durante la 2.0.0](../exchanges/pedidos_dueno_2_0_desarrollador.md) |
| Respaldo | Copias diarias del plan (7 días) y **una copia mensual que descarga el gerente** (RNF-12). | QA-02 |
| Actualización automática | Cada **30 s** en la comanda de cocina y en el listado de mesas (RF-COM-10). Hasta la 1.x incluía también la comanda de barra. | QA-05, P-20 |
| Volúmenes | Hasta 6 dispositivos internos en paralelo, unos 53 clientes y unas 17 cuentas abiertas a la vez, sin noches especiales (04 §4). | QA-03 |
| Documentación de arquitectura anterior | Se descarta. Este documento no la toma como antecedente. | Responsable del proyecto |

### 2.2 Restricciones verificadas de la plataforma

Datos tomados de la documentación pública de Hostinger el 2026-11-27. Donde la documentación no dice algo, se indica y se agrega una verificación (§11).

| # | Restricción | Fuente | Impacto en el diseño |
|---|-------------|--------|----------------------|
| H-01 | Node.js está disponible en los planes Business/Unlimited y Cloud. Versiones 18, 20, 22 y 24. | [Node.js overview](https://docs.hostinger.com/node.js/overview), [deploy](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) | DA-03 |
| H-02 | **No** se aceptan WebSockets entrantes. **No** hay procesos permanentes en segundo plano (workers, colas, timers): se detienen al desplegar o reiniciar. No se pueden abrir puertos propios ni usar Docker o Redis. | [Límites Node.js](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/) | No hay tiempo real (DA-02). Sesiones y bloqueos se guardan en MySQL. |
| H-03 | Cada request se corta a los **120 segundos**. | Límites Node.js | Ninguna operación puede ser larga (los reportes se calculan con consultas indexadas). |
| H-04 | Hay un límite de **120 procesos e hilos (NPROC)** y **60 *entry processes***, compartidos por todos los sitios del plan. Al superarlo, la app puede responder 503. | Límites Node.js | Una sola app, sin hilos extra, con un pool de conexiones chico (VP-05). |
| H-05 | Si la app no recibe tráfico durante un tiempo, Hostinger la **detiene**. El request siguiente la vuelve a arrancar. La documentación no dice cuánto tiempo de inactividad ni cuánto tarda el arranque. | Node.js overview | Durante el servicio, la actualización automática mantiene la app activa. Puede afectar el primer request de la noche y el primer acceso a la carta (VP-02). |
| H-06 | La base de datos disponible es **MySQL**. La app se conecta a `127.0.0.1:3306`; usar `localhost` falla desde Node 17 en adelante. No se informa la versión. En el plan resultó ser MariaDB 11.8.9 (H-23). | [MySQL con Node.js](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/) | DA-06, VP-03 |
| H-07 | Despliegue desde GitHub (con la aplicación de GitHub de Hostinger) y despliegue automático al hacer *push* a la rama conectada. La documentación dice que se configuran el comando de build, el archivo de entrada y el gestor de paquetes. **En el panel real no hay campo para el comando de build** (OD-01, OD-04): Hostinger detecta la app como Express, corre **`npm install`** (no `npm ci`), no corre ningún build (`Build command: none`) y después busca el archivo de entrada. El install tiene 15 minutos; un despliegue trabado falla a los 30 minutos. No hay vuelta atrás a un *commit* anterior. | [Deployments](https://docs.hostinger.com/node.js/deployments.md), [Git deployments](https://docs.hostinger.com/node.js/git-deployments.md), [Build settings](https://docs.hostinger.com/node.js/build-settings.md); log del primer despliegue de testing ([observaciones del despliegue](../exchanges/observaciones_despliegue_ronda1_beer_house.md)) | DA-14, §9.2: el build corre en el `postinstall` |
| H-08 | Las variables de entorno se guardan cifradas, se inyectan en el build y en la ejecución, y guardarlas provoca un nuevo despliegue. Nombres: mayúsculas, números y guion bajo. | [Environment variables](https://docs.hostinger.com/node.js/environment-variables.md) | Secretos (§8). |
| H-09 | Los archivos en `hbuilds/` y `public_html` se **sobrescriben en cada despliegue**. La documentación no indica ningún directorio para archivos persistentes subidos en ejecución. | [File structure](https://docs.hostinger.com/node.js/file-structure.md) | Las fotos de productos se guardan en la base de datos (DA-10). |
| H-10 | Hay tareas cron para scripts Node.js, que se configuran en hPanel. El horario está en **UTC** y cada ejecución dura como máximo 30 minutos. La cantidad de tareas permitidas no está documentada para Business: Single tiene dos y "Premium y superiores", ilimitadas. En el panel, el comando tiene un límite de 255 caracteres (H-25). | [Cron para Node.js](https://www.hostinger.com/support/how-to-run-cron-jobs-for-node-js-websites-at-hostinger/), [Cantidad de cron](https://www.hostinger.com/support/1583765-how-many-cron-jobs-can-you-set-up-in-hostinger/) | §10.3, VP-01 |
| H-11 | Los logs de ejecución se ven **solo en hPanel**. Se guardan los del último despliegue, hasta 5.000 líneas. Hay que escribir en la consola: escribir a un archivo no queda capturado. | [Runtime logs](https://docs.hostinger.com/node.js/runtime-logs.md) | Sin acceso al panel, el técnico diagnostica con la auditoría y la página de diagnóstico (DA-19). |
| H-12 | Business incluye copias **diarias**, que se guardan **7 días**, y **semanales**, que se guardan 6 semanas, de archivos y bases MySQL. Una base se descarga desde hPanel como `.sql.gz`. Se puede crear una copia manual como máximo una vez cada 24 horas, y puede tardar de minutos a horas. | [Daily backups](https://support.hostinger.com/en/articles/1665153-do-you-provide-daily-backups), [Descargar copias](https://www.hostinger.com/support/5981435-how-to-download-backups-at-hostinger), [Crear copias](https://www.hostinger.com/support/?p=1321) | §10.2, PRO-07, PRO-08 |
| H-13 | La página de límites de Hostinger ya no muestra una columna "Business". **Límites reales del plan**, relevados en el panel (**Plan de hosting → Detalles del plan** y **Uso de recursos**, OD-10): 3.072 MB de RAM, 2 núcleos, 120 procesos (NPROC), 60 *PHP workers* (probablemente los *entry processes* de H-04; no está confirmado que rijan para Node.js), 200 GB de disco, **600.000 inodos (55 % usados)**, E/S de 20.480 KB/s, 512 IOPS y hasta 100 sitios. El dueño tiene **otros sitios en el mismo plan**, que comparten todos estos límites. No figuran la cantidad de tareas cron ni el tamaño máximo de una base. | [Parámetros de planes](https://www.hostinger.com/support/6976044-parameters-and-limits-of-hosting-plans-in-hostinger/); [observaciones del despliegue, ronda 2](../exchanges/observaciones_despliegue_ronda2_beer_house.md) | VP-01. El volumen estimado está muy por debajo (§6.5). Vigilar los inodos (§10.5) |
| H-14 | Una app puede publicarse primero en un **dominio temporal gratuito** (`*.hostingersite.com`) y conectarse después, en cualquier momento, a un dominio propio. | [Subdominios](https://docs.hostinger.com/domains/subdomains.md), [Conectar dominio a Node.js](https://www.hostinger.com/support/how-to-connect-a-custom-domain-to-a-node-js-application/) | La prueba técnica no espera el dominio (DA-20). |
| H-15 | Los planes web incluyen **SSL sin costo**, que se instala desde hPanel y se renueva solo mientras el dominio apunte a Hostinger. Para un dominio propio conectado a una app Node.js, la documentación dice que el certificado se instala automáticamente. | [SSL](https://docs.hostinger.com/websites/ssl.md) | RNF-09, PRO-06 |
| H-16 | Un build fallido se informa **solo en hPanel** (estado "Build failed"). No se documenta aviso por correo ni en GitHub. | Git deployments, deploy | El técnico verifica cada despliegue desde afuera (DA-21). |
| H-17 | La conexión con GitHub se hace instalando la aplicación de GitHub de Hostinger y eligiendo a qué repositorios accede. La rama se elige en la configuración del despliegue. Un plan se conecta a **una sola cuenta de GitHub**, que usan todas sus apps Node.js. | [Creating an app](https://docs.hostinger.com/node.js/creating-an-app.md), [deploy](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) | PRO-01 |
| H-18 | Para probar antes de pasar a producción, Hostinger recomienda *"deploy a preview branch as a separate Node.js app on a free subdomain"*. Cada app se despliega desde su propia rama. Un subdominio es un sitio aparte. La documentación no dice explícitamente que cada app tenga sus propias variables de entorno, aunque el panel las configura por app. | [Git deployments](https://docs.hostinger.com/node.js/git-deployments.md) | DA-14, DA-22, VP-01 |
| H-19 | Hostinger crea **automáticamente** una vista previa por cada *pull request* de GitHub, en un dominio temporal, y la borra al cerrarlo o fusionarlo. La documentación no dice qué variables de entorno usa. **En el panel, se desactivan por sitio:** menú ⋮ del Panel del sitio → **Desactivar las vistas previas de las solicitudes de extracción** (OD-06). | [Pull request previews](https://www.hostinger.com/support/how-to-use-pull-request-previews-for-node-js-websites-in-hostinger/); [observaciones del despliegue](../exchanges/observaciones_despliegue_ronda1_beer_house.md) | DA-23 |
| H-20 | **Redeploy** *"pulls the latest code from the connected branch"*: publica el **último *commit*** de la rama conectada, y no permite elegir otro. Guardar variables también vuelve a desplegar; que en ese caso publique ese mismo último *commit* es una deducción, no está escrito. **El despliegue automático se apaga por sitio:** Panel del sitio → botón **Implementación automática** → **Desactivar el despliegue automático** (OD-05). Falta comprobar en producción lo que pide VP-11. | [Deployments](https://docs.hostinger.com/node.js/deployments.md), [Git deployments](https://docs.hostinger.com/node.js/git-deployments.md); [observaciones del despliegue](../exchanges/observaciones_despliegue_ronda1_beer_house.md) | DA-14, §9.2, VP-11 |
| H-21 | Al crear un sitio, Hostinger **precargó variables de entorno** con los valores de desarrollo de un archivo del repositorio que empezaba con `.env` (`.env.example`). El log dice *"variables loaded from .env"*. Probable origen, según el desarrollador, que renombró el archivo; se confirma al crear producción (OD-02). | [observaciones del despliegue](../exchanges/observaciones_despliegue_ronda1_beer_house.md) | DA-22, PRO-03 |
| H-22 | El build de Hostinger **tiene acceso a git**: la página de diagnóstico muestra el *commit* real, con `origen_commit: git`, desde el primer despliegue exitoso (`0e04e34`). *(La versión 1.6.0 de este documento decía lo contrario, a partir de una copia local de prueba sin `.git`.)* | [resultados de la prueba técnica](../exchanges/resultados_prueba_tecnica_beer_house.md), §2; [respuestas del desarrollador, ronda 3](../exchanges/respuestas_despliegue_ronda3_beer_house.md) | DA-19, §9.4: se verifica el *commit*; la huella es un control adicional |
| H-23 | El motor de la base del plan es **MariaDB 11.8.9** (`11.8.9-MariaDB-log`), con la sesión en `+00:00`. Cumple el criterio de VP-03. | [resultados de la prueba técnica](../exchanges/resultados_prueba_tecnica_beer_house.md) | DA-06, §6.2, §9.2 |
| H-24 | Delante del sitio hay una **CDN de Hostinger** (`Server: hcdn`), que entrega los `ETag` como débiles (`W/"…"`) y agrega su propio `Content-Security-Policy: upgrade-insecure-requests`. Detrás de ella, con `trust proxy` en 1, la app ve el protocolo `https` y la **IP real** del cliente. | [resultados de la prueba técnica](../exchanges/resultados_prueba_tecnica_beer_house.md), §2 | §7.4 (ETag), §8 (intentos por IP) |
| H-25 | El panel arma el comando de una tarea cron de tipo **Node.js** con una parte fija que no se edita: el ejecutable de Node, `--env-file=<ruta del sitio>/hbuilds/config/.env` y `<ruta del sitio>/hbuilds/current/nodejs/`. La ruta del sitio incluye el dominio y **aparece dos veces**. El comando completo no puede superar **255 caracteres**: con el dominio temporal de testing, quedan 9 para el nombre del script. El cron recibe las variables del sitio por ese `--env-file` (se confirma en VP-06). | [observaciones del despliegue, ronda 2](../exchanges/observaciones_despliegue_ronda2_beer_house.md) (OD-07, OD-08) y [ronda 3](../exchanges/observaciones_despliegue_ronda3_beer_house.md) (OD-11) | §5.3 y §10.3: `cl.js` en la raíz |

## 3. Drivers de arquitectura

Los requerimientos y restricciones que más condicionan el diseño:

| Driver | Origen | Respuesta |
|--------|--------|-----------|
| Hosting compartido sin tiempo real | RNF-01, P-14, H-02 | Actualización automática cada 30 s en dos consultas (la comanda de cocina y el listado de mesas y barra) y manual en el resto, con el servidor como única fuente de verdad (§7.1). |
| Consistencia con pantallas desactualizadas | RNF-08, RF-COM-09, FA-DESACT | Transacciones con bloqueo de filas, versión por cuenta y restricciones únicas en la base (§7.2). |
| Sin conexión no se opera, pero no se pierde lo cargado | RNF-02, RNF-05, CU-10 5b | El borrador del pedido queda en el dispositivo y la confirmación es idempotente (§7.3). |
| Celular, de noche, con 4G | RNF-03, RNF-05, RNF-06, RNF-14 | Aplicación liviana de una sola página, carta QR en HTML generado en el servidor, respuestas chicas. |
| Permisos por rol activo | RF-ACC-05, 01 §4.3 | La matriz de permisos se valida en el servidor en cada operación (§8). |
| Auditoría de toda modificación y conservación indefinida | RNF-10, RNF-17 | Tabla de auditoría de solo escritura, en la misma transacción que la operación (§6.4). |
| El técnico no entra al panel | QA-04, H-11, H-16 | Las tareas del panel están escritas paso a paso para el dueño (documento 06). El técnico verifica desde afuera con la página de diagnóstico. Toda versión pasa primero por el sitio de testing, y a producción la publica el dueño (DA-14, DA-19 a DA-21). |
| Equipo chico, entrega rápida | 01 §1 ("lo antes posible") | Monolito modular en un solo repositorio, con un solo lenguaje en servidor y cliente. |

## 4. Decisiones de arquitectura

| ID | Decisión | Justificación | Alternativas descartadas |
|----|----------|---------------|--------------------------|
| DA-01 | **Monolito modular**: una sola aplicación Node.js sirve la API, la aplicación interna y la carta QR. | H-04: el límite de procesos es compartido. Una sola app es un solo despliegue, un solo proceso y una sola conexión a la base. El volumen (§6.5) no justifica separar servicios. | Separar la API del front (dos apps): más procesos y CORS, sin ninguna ventaja aquí. |
| DA-02 | **Sin tiempo real. Actualización automática cada 30 s** (consulta periódica) en la comanda de cocina y en el listado de mesas y barra (RF-COM-10), una sola pantalla con dos pestañas que trae también las dos franjas (§7.1). En esas y en las demás pantallas, el cliente también pide los datos al abrirlas, al tocar "Actualizar" y después de cada operación propia. | P-14 y H-02 (no hay WebSockets entrantes). Server-Sent Events no figura en la documentación y estaría cortado por el límite de 120 s (H-03). La consulta periódica es un request común, dentro de los límites del plan (§7.1). | WebSockets, SSE, *long polling*. |
| DA-03 | **Node.js 24.x**. | Lo soporta Hostinger (H-01). Es la LTS con más tiempo de soporte por delante. Node 22, la versión por defecto de Hostinger, termina su soporte en abril de 2027, pocos meses después de la puesta en marcha. | Node 22 (soporte más corto). |
| DA-04 | **TypeScript** en servidor y cliente, con un módulo `shared` de tipos, validaciones y cálculos comunes. | Hay muchas reglas sobre importes y estados (RN-06, RN-14, RN-16). Los tipos compartidos evitan que el cliente y el servidor interpreten distinto un mismo dato. Los cálculos de descuentos y de división (04 §3) se escriben una sola vez y los usan los dos. | JavaScript sin tipos. |
| DA-05 | Cliente: **React + Vite + TanStack Query + React Router**. | TanStack Query resuelve la actualización a pedido (recargar consultas, invalidarlas después de cada operación) y trae la consulta periódica (`refetchInterval`), que RF-COM-10 pide configurable. React es el framework con el ecosistema más grande. Confirmado por el desarrollador (QA-19). React Router con `basename="/app"`. | Vue (técnicamente equivalente, con un ecosistema menor). Páginas generadas en el servidor (complicaría conservar el borrador al actualizar, RNF-05). |
| DA-06 | **MySQL** (motor InnoDB), o **MariaDB** si es el motor que hay detrás del "MySQL" del plan (VP-03, O-2 del desarrollador), con **Kysely** como constructor de consultas tipado y driver `mysql2`. | H-06: Hostinger solo ofrece MySQL. Kysely es JavaScript puro, sin binarios nativos (importa en un build sobre hosting compartido), y soporta transacciones y `SELECT … FOR UPDATE`, que necesita §7.2. Incluye migraciones, que se registran en el código para que el build quede autocontenido. La conexión fija los tipos y la zona horaria (`supportBigNumbers`, `decimalNumbers`, `timezone: 'Z'` y `time_zone = '+00:00'`), para que los `BIGINT` y las sumas vuelvan como números y las fechas en UTC (O-3 del desarrollador). Una prueba de integración verifica los tipos que devuelve la base. Confirmado por el desarrollador (QA-19). | Un ORM con motor nativo: riesgo de compatibilidad en el build y más consumo de memoria. |
| DA-07 | Servidor HTTP: **Express 5**. | Hostinger lo menciona entre los frameworks soportados (H-01). Es simple y muy conocido. La versión 5 captura sola los errores de las funciones `async`, así el *middleware* de errores (§7.5) no necesita envoltorios en cada ruta. Confirmado por el desarrollador (QA-19). | Fastify, NestJS: no aportan nada a este tamaño de sistema. |
| DA-08 | **Sesiones propias en MySQL**, con *cookie* `HttpOnly`, `Secure` y `SameSite=Lax`. | H-02: no hay Redis ni memoria compartida que sobreviva a un reinicio. La sesión guarda el **rol activo** (S-01, RF-ACC-04), tal como la entidad SESION de 04. | JWT: no permite cerrar al instante la sesión de un usuario desactivado (CU-03 2a). `express-session`: adaptarla a estas reglas es más trabajo que un *middleware* propio (QA-19). |
| DA-09 | Contraseñas con **scrypt** de `node:crypto`, en su versión asíncrona, con sal por usuario y los parámetros guardados junto al hash (así se pueden subir más adelante sin invalidar las contraseñas existentes). | RNF-09. Viene con Node, sin dependencias nativas que compilar. | argon2 y bcrypt: necesitan binarios nativos. |
| DA-10 | Las **fotos de productos se guardan en MySQL**, en **dos versiones** generadas en el navegador al subirlas (QA-18): una **miniatura** cuadrada de 320 × 320 px, de unos 30 KB y como máximo 50 KB, para el listado de la carta, y una **foto grande** de hasta 1200 px de lado mayor y 300 KB, que se abre al tocar la miniatura. Formato WebP. Si el navegador no genera WebP (el servidor verifica el tipo que recibe), se usa JPEG. La foto es opcional. | H-09: no hay un directorio persistente documentado. Son pocas fotos (20 a 60 productos). Generar las versiones en el navegador evita bibliotecas nativas de imágenes en el servidor. La miniatura hace falta porque con 60 fotos grandes el listado no cargaría en 3 s en 4G (RNF-06). | Disco del hosting (podría perderse al desplegar). Almacenamiento externo (costo y otra cuenta). Una sola versión por foto (demasiado pesada para el listado). |
| DA-11 | Los **importes se manejan como enteros en centavos** (`BIGINT`) en la base, la API y la lógica. El formato `1.234,50` se aplica solo al mostrarlos (RNF-13). Los precios admiten centavos (RF-CAR-03). | Evita errores de redondeo en sumas, descuentos y divisiones. Los cálculos exactos de 04 §3 (QA-06 a QA-08) se hacen con enteros. | Decimales de punto flotante. |
| DA-12 | Las **fechas y horas se guardan en UTC**. Se muestran en `America/Argentina/Buenos_Aires`. La fecha de la jornada se calcula en hora de Argentina al abrirla y se guarda como fecha (RN-03). | Cron funciona en UTC (H-10). Así no hay ambigüedad con la medianoche. | Guardar en hora local. |
| DA-13 | **"Pidió la cuenta" es una marca** (`pidio_cuenta`) sobre la cuenta Abierta, no un estado aparte. Se borra al cargar un pedido nuevo. | 03 §4 lo deja a criterio del arquitecto. Así la máquina de estados de la cuenta queda en Abierta, Cerrada (antes Cobrada) y Anulada, igual que en 04. | Estado propio. |
| DA-14 | **Despliegue con la integración de GitHub de Hostinger, en dos sitios** (H-18). **Testing** despliega automáticamente con cada *push* a la rama `testing`. **Producción no tiene despliegue automático** (QA-21, opción c): el técnico deja la versión en la rama `produccion` y la **publica el dueño** con **Redeploy**, que toma el último *commit* de esa rama (H-20). Una versión llega a `produccion` solo si antes estuvo en `testing`, con el mismo *commit* y verificada (§9.4), y solo cuando se va a publicar (regla de §9.2). No hay ventana de despliegue: el dueño publica cuando quiere (QA-25), y el procedimiento le recomienda hacerlo con el local cerrado o sin pedidos en curso (PRO-13). | Decisión del dueño (QA-21): ninguna versión llega a producción sin que él la publique. Como no hay vuelta atrás a un *commit*, se vuelve atrás revirtiendo en git y publicando de nuevo. Probar el mismo *commit* en el mismo servidor y con el mismo MySQL que producción detecta lo que las pruebas locales no ven. Si el panel no permite apagar el despliegue automático de un solo sitio (VP-11), se aplica el plan B de §9.2, aceptado por el dueño (QA-33). | Despliegue automático en producción (descartado por el dueño). Subir un .zip a mano: no queda registro de qué está en producción. |
| DA-15 | **Las migraciones corren al arrancar la app**, protegidas con `GET_LOCK` de MySQL. Cada migración solo agrega, sin romper la versión anterior. **Excepciones:** la 0003 de la 2.0.0 (DA-25), que cambia tablas que la 1.x usa, y las migraciones anteriores a la puesta en marcha de producción (DA-29). Se aceptan porque ninguna base con datos reales vuelve a una versión anterior. | Hostinger no tiene un paso "post-despliegue" documentado, y el técnico no tiene acceso al panel ni a una consola. Arrancar es el único momento garantizado. | Correrlas a mano desde el panel (requiere al dueño en cada migración). |
| DA-16 | La **carta QR se genera en el servidor como HTML** (sin la aplicación React), con CSS en línea y fotos con carga diferida. | RNF-06 (menos de 3 s en 4G) y RNF-07 (60 visitantes). Es solo lectura y no necesita JavaScript. | Usar la misma aplicación de una sola página: un primer acceso mucho más pesado. |
| DA-17 | **La URL pública de la carta es `https://<dominio>/carta`**. La aplicación interna queda en `https://<dominio>/app`. La dirección base sale de la variable `PUBLIC_BASE_URL` de cada sitio, y con ella el sistema genera el QR **sin que el gerente ingrese la dirección** (RF-QR-03, QA-24). | El dominio estará libre (§2.1). Un QR único para todo el local (S-06). Producción empieza en una dirección temporal y no hay fecha para el dominio propio (QA-24). Un QR impreso con la dirección temporal deja de servir al cambiar de dirección: por eso se recomienda **no imprimirlo** hasta conectar el dominio propio (PRO-06). | Subdominios separados: más certificados y configuración, sin beneficio. Tomar la dirección del request: un acceso por la dirección temporal generaría un QR viejo. |
| DA-18 | **Script de carga inicial que corre al arrancar** (RF-ACC-10, 04 §5, QA-23). Es código del repositorio (`src/server/db/carga_inicial/`), con un juego de datos por ambiente (`produccion` y `testing`). Al arrancar, después de las migraciones, la app lo ejecuta **una sola vez**: solo si la base no tiene usuarios, la tabla `ambiente` no registra una carga anterior y el juego de datos de su ambiente existe. Elige el juego de datos según la marca de ambiente (DA-22), en una transacción, y registra la fecha en `ambiente.carga_inicial_en`. **Producción:** los datos de 04 §5 (roles, primer gerente, medios de pago, sectores, 12 mesas y configuración), sin la carta ni otros usuarios. El PIN temporal del primer gerente **lo define el dueño** (QA-31) y cumple el mismo mínimo que todos, 4 números (RNF-09): desde la 2.0.0 ya no hay excepción (RN-20 sin efecto). El script guarda solo su hash scrypt. **El juego de datos de producción entra al repositorio recién en la versión de la puesta en marcha.** Hasta entonces, producción arranca sin usuarios y no se puede entrar. **Testing:** los mismos datos de 04 §5, con valores del técnico y PIN como los de todos, **sin carta ni otros usuarios**: así el dueño prueba como lo haría en producción (DV-03). El PIN del gerente de testing tampoco va en el repositorio: solo su hash, y el técnico se la pasa al dueño por mensaje directo. Para **empezar de cero**, el dueño vacía la base de testing (06 PRO-14) y reinicia el sitio: las migraciones y la carga inicial vuelven a correr solas. | Hostinger no permite ejecutar un script a mano sin acceso al panel (QA-04), y arrancar es el único momento garantizado (igual que DA-15). Correr una sola vez y solo sobre una base vacía impide que pise datos reales. Un PIN se descubre en segundos a partir de su hash (§8). Agregar el juego de datos de producción recién al final acorta a minutos el tiempo en que ese hash está en el repositorio y el gerente existe con una contraseña corta: el dueño publica y el gerente la cambia en el mismo paso (PRO-10, RN-20). El límite de intentos de ingreso (§8) frena a quien pruebe contraseñas por la web. El dueño asumió el riesgo restante (QA-31). | Variables cargadas por el dueño en el panel (descartado en QA-23). Contraseña larga generada por el técnico (descartado en QA-31). Contraseña en texto en el repositorio. |
| DA-19 | **Página de diagnóstico** en `/api/diagnostico`, protegida por un token propio (variable `DIAGNOSTICO_TOKEN`), que **no muestra datos del negocio**. Muestra: el ***commit*** desplegado (`origen_commit: git`, H-22) y, como control adicional, la **huella del código** (`build.huella`, que el técnico compara con `npm run huella`), por si algún día el build no tuviera git; la hora de arranque, migraciones aplicadas, motor y versión de la base, estado de la conexión a la base, últimas ejecuciones de cada tarea cron, los últimos errores del servidor (fecha, ruta y mensaje técnico) y la **cantidad de hilos y la memoria del proceso** (O-5 del desarrollador), para vigilar el límite de H-04. | El técnico no ve los logs ni el estado del build (H-11, H-16). Con esta página verifica cada despliegue y diagnostica fallas sin pedirle capturas al dueño en cada caso. Aprobada por el dueño (QA-22). | Depender siempre de capturas del panel. Darle al técnico un usuario Gerente (vería datos del negocio). |
| DA-20 | **Dos sitios desde el comienzo.** El sitio de **testing** está en un subdominio gratuito (`….hostingersite.com`, H-14), con su base de testing, y ahí se hace la prueba técnica (§11). El sitio de **producción** se crea **recién cuando haya en testing una versión funcional** (decisión del dueño, §2.1). Desde el cambio de operatoria, esa versión es la **2.0.0**: producción nace con ella y nunca tiene la 1.x (DA-25). Se crea en el dominio temporal, y se conecta al dominio propio cuando esté listo (PA-01). Primero se publica esa versión **sin** el juego de datos de producción de la carga inicial, para hacer las verificaciones de producción (§11). Ese juego de datos entra después, en la versión de la puesta en marcha (DA-18). Su base se crea vacía y nunca recibe datos de prueba, así que la puesta en marcha no cambia de base (PRO-11). | Confirmado por el responsable del proyecto (§2.1). Separar los sitios desde el inicio evita tener que limpiar datos de prueba de producción. | Usar producción para probar hasta la puesta en marcha (riesgo de dejar restos de prueba). Esperar el dominio propio para empezar (demora la prueba técnica). |
| DA-21 | **Validación en dos pasos.** (1) En la máquina del técnico: lo mismo que hace Hostinger, **`npm install`**, que compila en el `postinstall` (`npm run verificar`, que además comprueba que exista el archivo de entrada), **con `NODE_ENV=production`**, y todas las pruebas contra una base del **mismo motor y versión** que el hosting. (2) En el sitio de testing: el técnico confirma en la página de diagnóstico que el *commit* está activo, que las migraciones corrieron y que no hay errores, y se prueban los recorridos afectados. Recién entonces el mismo *commit* pasa a `produccion`, el dueño lo publica y el técnico repite la verificación del diagnóstico en producción (§9.4). | Un build fallido solo se ve en el panel (H-16). El paso local evita la mayoría de los fallos. El sitio de testing detecta los que dependen del hosting real, antes de que lleguen al local. | Pasar a producción solo con pruebas locales. GitHub Actions: no se activa por ahora (QA-34). El sitio de testing ya frena un build fallido antes de producción. Se puede sumar más adelante sin cambiar nada más. |
| DA-22 | **Marca de ambiente en cada base.** Cada sitio tiene la variable `AMBIENTE` (`testing` o `produccion`). La primera migración guarda ese valor en la tabla `ambiente` de su base. Al arrancar, si la variable no coincide con lo guardado, la app **no arranca** y deja el error en el log. El sitio de testing muestra además una franja fija "TESTING" en todas las pantallas, y su QR no debe imprimirse. **En el hosting** (`NODE_ENV=production`), la app **se niega a arrancar, antes de conectarse a la base**, si `AMBIENTE` vale `desarrollo` o si `PUBLIC_BASE_URL` no empieza con `https://`, y deja en los registros de runtime el nombre de la variable a corregir. El repositorio **no tiene ningún archivo cuyo nombre empiece con `.env`** (el ejemplo se llama `variables-entorno.ejemplo`), para que Hostinger no precargue valores de desarrollo (H-21, OD-02). | Con dos sitios y dos juegos de credenciales cargados a mano (PRO-03), un error de copia podría conectar el sitio de testing a la base de producción, y las migraciones de una versión sin pasar a producción la modificarían (DA-15). La marca también decide qué datos iniciales carga cada sitio (DA-18). La franja evita que alguien cargue operaciones reales en testing. | Confiar solo en el cuidado al cargar las variables. |
| DA-23 | **Vistas previas de *pull requests* desactivadas en los dos sitios** (H-19), desde el panel (06 PRO-01, paso 8). Los cambios siguen pasando entre ramas con *merge* directo, sin *pull requests*: el circuito de §9.4 no los necesita. | Una vista previa podría arrancar con las variables del sitio, contra su base, y correr migraciones no aprobadas (DA-15). La marca de ambiente (DA-22) no protege ese caso. Con la opción del panel, el riesgo se elimina sin tener que hacer la prueba de VP-10. | Usar *pull requests* sin desactivar las vistas previas. Hacer la prueba de VP-10 contra producción. |
| DA-24 | **El crédito de la cuenta, el pagado, lo sin pagar y el saldo se derivan, no se guardan** (04 §3 lo deja a criterio del arquitecto). Los calcula **una sola función de `src/shared`** a partir de las filas de la cuenta: ítems, `pago_item`, `pago_medio`, descuentos y devoluciones, sin lo anulado. El servidor la usa dentro de la transacción, con la cuenta bloqueada (§7.2), y la pantalla, para mostrar lo mismo. Toda operación que mueve dinero de una cuenta (pago, cierre, anulación de un pago o de un ítem pagado, descuento a cuenta) verifica al final que el crédito no quede negativo y que el pagado cuadre con sus medios; si no, se revierte. | Un saldo guardado se puede desincronizar de las filas que lo originan, sobre todo al anular pagos y reabrir cuentas (RN-18, RN-22), que deshacen movimientos viejos. Una cuenta tiene pocas filas (04 §4, unos 15 ítems y un pago por pedido), así que calcularlo siempre es barato, incluso en los listados, que lo piden para hasta 17 cuentas cada 30 s (§7.1). | Columna `credito_centavos` en `cuenta`, actualizada en cada operación: más rápida de leer, pero con un punto más donde puede quedar mal. |
| DA-25 | **Paso a la 2.0.0 con la migración `0003`**, que cambia el modelo (§6.3) **sin convertir datos de operación**. Ninguna base tiene datos de operación para conservar: producción no tiene datos, y los de testing se descartan por decisión del dueño (§2.1). La migración: (1) **antes de cambiar nada**, cuenta las filas de `jornada`; si hay alguna y el ambiente **no** es `testing` (DA-22), **no hace nada**, la app no arranca y el log lo explica, para que nunca se borren datos reales; (2) en testing, **borra los datos de operación** (`arqueo_detalle`, `movimiento_caja`, `pago`, `descuento`, `item`, `pedido`, `cuenta`, `jornada`) y la auditoría de esas entidades, y **conserva** usuarios, roles, sesiones, carta, salón, medios de pago y configuración; (3) cambia las tablas (§6.3); (4) aplica a los usuarios lo que dice 04 §6 de los roles: quien tenía Barman pasa a tener Mozo, `rol.activo = 0` para BARMAN, y se cierran las sesiones abiertas con rol activo BARMAN. Producción se crea con la 2.0.0 y corre las migraciones 0001 a 0003 sobre su base vacía, antes de la carga inicial (DA-18). Los roles los crea la migración 0002, y la 0003 desactiva Barman, así que en producción nace inactivo. | Convertir datos que nadie va a usar agrega riesgo y trabajo sin beneficio. MariaDB confirma cada cambio de tabla por separado (no se puede revertir una migración a medias), por eso el control del paso (1) va primero. El control por ambiente protege a producción el día que tenga datos. Vaciar toda la base de testing con 06 PRO-14 también funcionaría, pero obligaría a cargar otra vez la carta y los usuarios. | Convertir los datos de la 1.x como propone 04 §6: no hay datos para convertir (§2.1). Que el dueño vacíe la base (PRO-14): pierde la carta y los usuarios. |
| DA-26 | **Vaciar los datos de prueba desde la app** (pedido del dueño, decisión 33 del desarrollador). En Administración → Datos de prueba, el gerente escribe VACIAR y se borran la carta, la operación y su auditoría. Se conservan usuarios, mesas y sectores, medios de pago y configuración, y la operación queda auditada. **No existe en producción:** la opción no aparece, y el servidor la rechaza si `AMBIENTE` es `produccion` **o** si la marca de la base (tabla `ambiente`, DA-22) dice `produccion`. Basta una de las dos para rechazar. | Permite repetir una prueba en testing sin el panel y sin perder los usuarios, que 06 PRO-14 sí borra. El doble control hace que un error en una variable no alcance para borrar producción. | Solo PRO-14: obliga al dueño a entrar al panel y a cargar de nuevo los usuarios. |
| DA-27 | **El día de operación se calcula, no se guarda** (RN-03, 04 §3, P-24). Para un rango de días, el servidor calcula en Node, con la zona `America/Argentina/Buenos_Aires` (`Intl`), los límites en UTC: desde las 06:00 hora de Argentina del primer día hasta las 06:00 del día siguiente al último. Elige las jornadas con `abierta_en` en ese rango. Suma **por jornada** en SQL, con las fórmulas de 04 §3, y asigna cada jornada a su día de operación en Node, también con `Intl`. Después junta por día, semana (de lunes a domingo) o mes en `src/shared`. `jornada.fecha` no se usa para esto: es la fecha de apertura, sin la regla de las 06:00. | La segunda entrega no puede cambiar la base (QA-15). Agrupar con `Intl` y no con un desfase fijo en SQL sigue siendo correcto si Argentina vuelve a tener horario de verano. La jornada es la unidad que ya usan RF-REP-01 y el arqueo, y son pocas: unas 150 por año (§6.5). | Una columna `dia_operacion` en `jornada`: cambia la base. Agrupar en SQL con `abierta_en - INTERVAL 9 HOUR`: supone un desfase fijo. |
| DA-28 | **Gráficos con SVG propio, sin biblioteca** (RF-REP-09). Son componentes React en `src/web/componentes/graficos/`: barras, línea, la misma serie con el período anterior superpuesto y barras por día de la semana. Cada gráfico lleva su tabla de valores, que pide RF-REP-09. Se cargan **solo en la pantalla de Reportes**, con `import()` dinámico de Vite, así que el Mozo y el Cocinero nunca los descargan. Colores y tipografías, de las variables CSS de `src/web/theme/` (§5.4). | Son cuatro tipos de gráfico simples, con como mucho unos 370 puntos (un año por día). SVG no tiene dependencias ni licencias que revisar, respeta la `Content-Security-Policy` de §8, se ve nítido en el celular y en la notebook, y se prueba con las mismas herramientas que el resto. Si el desarrollador prefiere una biblioteca, tiene que cumplir: licencia libre registrada en `THIRD_PARTY.md`, servida desde el propio dominio, cargada solo en Reportes, y su peso, informado en el avance. | Una biblioteca de gráficos desde el primer día: más peso y una dependencia más para cuatro gráficos. Gráficos generados en el servidor como imagen: no se adaptan al ancho de la pantalla. |
| DA-29 | **Hasta la puesta en marcha de producción, una migración puede cambiar o quitar columnas**, no solo agregar (excepción a DA-15). La primera es la `0006` de las mesas con nombre (la `0005` quedó para la clave del cierre, DV-12): quita `cuenta.tipo` y cambia la regla de nombre único (§6.2, §6.3). Desde la puesta en marcha rige DA-15 sin excepciones. | DA-15 existe para poder volver a la versión anterior en producción sin perder datos. Antes de la puesta en marcha no hay datos reales ni versión anterior a la cual volver: testing se corrige hacia adelante (§9.4). Dejar `tipo` sin usar mantendría una columna que contradice el modelo de 04, y una regla de unicidad que ya no es la de RN-26. | Conservar `tipo` sin usarlo, y una columna generada nueva al lado de la vieja. |
| DA-30 | **Growlers (P-26): la venta de mostrador es una cuenta, y el inventario de envases se deriva.** (1) **Venta de mostrador:** una fila de `cuenta` con `de_mostrador = 1`, sin mesa ni nombre, que se crea, recibe su pedido, se paga y se cierra **en una sola transacción** (§7.6). Nunca queda abierta, salvo que el gerente la reabra (RN-28). (2) **Préstamos:** una fila de `prestamo_envase` por cada envase prestado, con su estado. (3) **Inventario:** total, prestados y disponibles se calculan siempre con las altas y bajas de `movimiento_envases` y los préstamos, como el crédito (DA-24); no se guarda un stock. (4) **Growlers vendidos:** se reconocen por `item.envase`, que se congela al pedir, y no por la marca actual de la presentación. | Como cuenta, la venta de mostrador usa sin código nuevo los pagos y sus medios, la caja, el arqueo, la anulación de ítems, la reapertura y los reportes. Una entidad aparte obligaría a sumar esas ventas en cada uno de esos lugares. Derivar el inventario evita un stock que se desincronice con los préstamos, que se devuelven y se deshacen. Congelar el envase en el ítem mantiene el reporte de growlers aunque después cambie la carta, como el precio (RN-06). | Una tabla `venta_mostrador` con sus propios pagos. Un contador de envases disponibles. |

## 5. Vista lógica

### 5.1 Contexto

```mermaid
flowchart LR
    subgraph Local["Local Juan Griego"]
        M[Mozo<br/>celular]
        K[Cocinero<br/>tablet de cocina]
        G[Gerente<br/>notebook o celular]
        C[Cliente<br/>celular propio]
    end
    subgraph H["Hostinger Business (un plan)"]
        APP[Sitio de producción<br/>API + app interna + carta QR]
        DB[(MySQL producción)]
        APPP[Sitio de testing<br/>misma app, franja TESTING]
        DBP[(MySQL testing)]
        CRON[Cron]
        HP[hPanel]
    end
    GH[GitHub<br/>repositorio]
    D[Dueño]
    T[Responsable técnico]

    M & K & G -- HTTPS /app y /api --> APP
    C -- HTTPS /carta --> APP
    APP -- 127.0.0.1:3306 --> DB
    APPP -- 127.0.0.1:3306 --> DBP
    CRON -- scripts de mantenimiento --> DB & DBP
    GH -- push a produccion --> APP
    GH -- push a testing --> APPP
    T -- push --> GH
    T -- /api/diagnostico --> APP & APPP
    D -- procedimientos del documento 06 --> HP
    D -- prueba cada versión --> APPP
```

### 5.2 Capas del servidor

Cada módulo funcional (`ACC`, `CAR`, `QR`, `SAL`, `ATE`, `COM`, `COB`, `CAJ`, `REP`) se organiza en las mismas cuatro capas, más tres módulos transversales (`AUD` auditoría, `SEG` seguridad y `DIA` diagnóstico):

```mermaid
flowchart TB
    R[Rutas HTTP<br/>validan el formato con Zod, leen la sesión]
    P[Permisos<br/>matriz de 01 §4.3]
    S[Servicios de aplicación<br/>un servicio por caso de uso, abre la transacción]
    D[Dominio<br/>reglas puras: totales, saldo y crédito, estados, descuentos, división, arqueo]
    RP[Repositorios<br/>consultas Kysely]
    A[Auditoría]
    R --> P --> S
    S --> D
    S --> RP
    S --> A
```

Reglas de dependencia:

- El **dominio** no conoce HTTP ni la base de datos: son funciones puras, que se prueban sin infraestructura. Allí viven las reglas RN-xx, las transiciones de estado de 03 §4 a §6 y los cálculos derivados de 04 §3.
- Los **servicios** abren la transacción, bloquean las filas que van a cambiar (§7.2), aplican el dominio, escriben y auditan, todo dentro de la misma transacción.
- Las **rutas** no tienen lógica de negocio.

### 5.3 Estructura del repositorio

Un solo paquete npm, para que Hostinger lo construya con un único comando de build (H-07):

```text
/
├─ package.json            scripts: dev, build, postinstall (= build), start, test, verificar, huella. "engines": node 24
├─ cl.js                   tarea cron de limpieza: solo carga dist/server/cron/limpieza.js. Va en la raíz
│                          y con nombre corto porque el comando del cron no puede pasar de 255
│                          caracteres (H-25). No moverlo ni renombrarlo: habría que recargar la tarea.
├─ src/
│  ├─ shared/              tipos, esquemas Zod, permisos, importes, descuentos, saldo y crédito (DA-24), división
│  ├─ server/
│  │  ├─ index.ts          archivo de entrada: migraciones + carga inicial + Express
│  │  ├─ http/             app Express, middlewares (sesión, permisos, errores)
│  │  ├─ modules/
│  │  │  ├─ acc/ car/ qr/ sal/ ate/ com/ cob/ caj/ rep/
│  │  │  │   ├─ routes.ts  service.ts  domain.ts  repo.ts
│  │  ├─ audit/
│  │  ├─ diagnostico/
│  │  ├─ db/               conexión, tipos de tablas, migraciones/
│  │  └─ cron/             scripts que ejecuta el cron (§10.3)
│  └─ web/                 aplicación React (Vite)
│     ├─ screens/          una carpeta por pantalla de 03 §7
│     ├─ api/              cliente HTTP y consultas TanStack Query
│     └─ theme/            variables CSS (colores, tipografías, logo)
├─ tests/                  pruebas de integración y de punta a punta
└─ docs/
```

Resultado del build: `dist/server/index.js` (archivo de entrada para Hostinger) y `dist/web/` (archivos estáticos que sirve Express en `/app`).

### 5.4 Relación con los prototipos

Los archivos de `ux/prototipos_1` son **bocetos navegables**: `dc-runtime.js` es un motor de plantillas pensado solo para verlos sin servidor. **No** se reutilizan como código. Sirven como referencia de pantallas, recorridos y estados (por ejemplo, `Estados.html` para datos desactualizados, sin conexión y sin permiso). La paleta y las tipografías de los prototipos se pasan a variables CSS en `src/web/theme/`, así el logo y la identidad definitiva (RNF-15, Q-29) se cambian en un solo lugar. Donde los prototipos no coinciden con los documentos 01 a 05, **mandan los documentos** (respuestas del diseñador, §4). Las pantallas de administración y las demás que faltan llegan en `ux/prototipos_2` (QA-18).

**Tipografías (QA-17).** Se sirven **desde el propio dominio**, sin conexiones a servidores externos:

| Tipografía | Pesos | Respaldo |
|------------|-------|----------|
| Inter | 400, 600, 700 | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` |
| Barlow Condensed | 700 | `"Arial Narrow", "Roboto Condensed", sans-serif` |

- Son 4 archivos WOFF2, con el subconjunto latino U+0000 a U+00FF más `– — “ ” ‘ ’ … •`.
- Se cargan con `font-display: swap` y van acompañados de su licencia (SIL Open Font License).
- La carta QR precarga solo Inter 400 y Barlow Condensed 700 (RNF-06).
- Los archivos tienen su *hash* en el nombre y se sirven con caché larga, como las fotos.

## 6. Vista de datos

### 6.1 Criterios generales

- Una tabla por entidad del modelo conceptual (04), con nombres en `snake_case`, clave primaria `id BIGINT UNSIGNED AUTO_INCREMENT` y codificación `utf8mb4`.
- Importes en centavos con `BIGINT` (DA-11). Fechas y horas con `DATETIME(3)` en UTC (DA-12).
- No se borra nada que tenga historial (RN-15, RN-18): se usan las columnas `activo`, `estado` o `anulado`.
- Todas las claves foráneas se declaran en la base. Se indexan las consultas de las pantallas de operación y de los reportes.

### 6.2 Restricciones que implementan reglas de negocio

MySQL no tiene índices únicos parciales. Para expresar "como máximo una fila abierta", se usa una **columna generada** que vale `NULL` cuando la fila no está abierta. Un índice `UNIQUE` admite muchos `NULL`. Todas estas columnas se declaran **almacenadas** (`STORED`), que funcionan igual en MySQL y en MariaDB (O-2 del desarrollador). Depende de la versión del motor (VP-03).

| Regla | Implementación |
|-------|----------------|
| RN-01 Una sola jornada abierta | `jornada.abierta_flag` generada: `IF(estado='ABIERTA', 1, NULL)` + `UNIQUE(abierta_flag)`. |
| RN-02 Una cuenta abierta por mesa | `cuenta.mesa_abierta` generada: `IF(estado='ABIERTA', mesa_id, NULL)` + `UNIQUE(mesa_abierta)`. |
| RN-26 Nombre o alias único entre las cuentas abiertas | `cuenta.nombre_abierto` generada: `IF(estado='ABIERTA', LOWER(nombre_amistoso), NULL)` + `UNIQUE`, para todas las cuentas abiertas, con mesa o sin ella (reemplaza a `nombre_barra_abierto`, que solo miraba las de barra). |
| RN-26 Una cuenta sin mesa tiene nombre, salvo la venta de mostrador | `cuenta_mesa_o_nombre`: `CHECK (mesa_id IS NOT NULL OR nombre_amistoso IS NOT NULL OR de_mostrador = 1)` en `cuenta` (2.6.0; antes, sin la última condición). Una venta de mostrador reabierta recibe nombre en la reapertura (RN-28, QA-40). |
| RF-GRW-02 El envase solo en growlers | `CHECK (envase IS NULL OR envase IN ('PROPIO', 'PRESTADO'))` en `item`. Que solo lo tengan las presentaciones growler lo valida el servicio. |
| RF-GRW-03 Un envase numerado no se presta dos veces (futuro) | `prestamo_envase.envase_prestado` generada: `IF(estado='PRESTADO', envase_numero, NULL)` + `UNIQUE`. Hoy `envase_numero` está vacío y la restricción no frena nada. |
| RN-16 Un descuento por ítem | `descuento.item_vigente` generada: `IF(anulado=0, item_id, NULL)` + `UNIQUE`. |
| RN-16 Un solo descuento sobre la cuenta | `descuento.cuenta_vigente` generada: `IF(anulado=0 AND item_id IS NULL, cuenta_id, NULL)` + `UNIQUE`. |
| RF-COB-01 Un ítem no se paga dos veces | `pago_item.item_vigente` generada: `IF(anulado=0, item_id, NULL)` + `UNIQUE`. `pago_item.anulado` copia el de su pago y se cambia en la misma transacción que lo anula (§7.6). |
| RF-COB-05 Un solo cierre vigente por cuenta | `pago.cierre_vigente` generada: `IF(anulado=0 AND tipo='CIERRE', cuenta_id, NULL)` + `UNIQUE`. |
| RF-COB-03 Cada medio una vez por pago | `pago_medio.medio_vigente` generada: `IF(anulado=0, IFNULL(medio_pago_id, 0), NULL)` + `UNIQUE(pago_id, medio_vigente)`. El crédito de la cuenta usa `0`. Las filas anuladas por una corrección (CU-24) no cuentan. |
| P-20 Una bebida no pasa por preparación | `CHECK (sector = 'COCINA' OR estado IN ('PENDIENTE', 'ENTREGADO', 'ANULADO'))` en `item`. |
| Confirmación de pedido idempotente (§7.3) | `pedido.clave_idempotencia CHAR(36)` + `UNIQUE`. |
| Nombre de usuario único (CU-03 3a) | `UNIQUE(usuario.nombre_usuario)`. |
| RN-06, RN-13 Precio y volumen congelados | `item.precio_unitario_centavos`, `item.volumen_ml`, `item.nombre_producto` e `item.nombre_presentacion` se copian al confirmar. Los reportes no leen el precio actual. |

Las restricciones de la base son la **última barrera**: aunque dos usuarios pasen las validaciones de la aplicación a la vez, la base rechaza el segundo cambio y el servicio lo traduce a un error de conflicto (§7.2).

### 6.3 Tablas

Las columnas de 04 se mantienen. Esta tabla muestra solo lo que **agrega** el diseño físico.

| Tabla | Agregados técnicos |
|-------|--------------------|
| `usuario`, `rol`, `usuario_rol` | `usuario.contrasena_hash` guarda el hash del PIN (o de la contraseña con letras de antes, que se usa una sola vez). La migración `0004` agrega a `usuario` la cuenta de intentos fallidos seguidos y el bloqueo (RN-25). `rol` con datos fijos y el código como clave (GERENTE, MOZO, BARMAN, COCINERO) y `activo` (2.0.0). **BARMAN tiene `activo = 0`** (P-19): no se asigna, no se elige al ingresar ni al cambiar de rol, y la matriz de permisos no lo incluye. Sigue en la tabla porque lo referencian sesiones, pedidos, pagos y auditoría anteriores. `usuario.contrasena_temporal` (RF-ACC-09). |
| `sesion` | `token_hash` (SHA-256 del token de la *cookie*), `rol_activo`, `creada_en`, `ultimo_uso_en` (no lo actualiza la consulta automática: §7.1), `cerrada_en`, `motivo_cierre` (salida, inactividad, usuario desactivado, nuevo ingreso en el mismo navegador). |
| `intento_login` | `nombre_usuario`, `ip`, `en`, `exitoso`: limita intentos fallidos (§8). |
| `categoria`, `producto`, `presentacion` | Ningún producto ni presentación se borra: se dan de baja (`activo`), porque los ítems los referencian (RN-15, que incluye las presentaciones desde 01 1.10.0). **Disponibilidad con dos marcas** (DV-02): `producto.disponible` y `presentacion.disponible`. El interruptor del producto cambia solo la suya, y cada botón de presentación, solo la de esa presentación. Un producto **se muestra agotado** si su marca está apagada o si todas sus presentaciones activas lo están; eso se calcula al mostrarlo, no se escribe. Una presentación **se puede pedir** solo si las dos marcas están encendidas (RN-11). Cada cambio se guarda en el momento y se audita; el "Deshacer" de la pantalla invierte exactamente la marca que se tocó, como otra operación auditada. El **orden de los productos** dentro de una categoría (alfabético, sin distinguir mayúsculas ni acentos, RF-CAR-01) sale de una sola función de `src/shared`, así se puede cambiar si P-17 pasa a orden manual (DV-05). `producto.foto_id` → `foto`. `carta_version` (fila única) se incrementa con cada cambio de carta o disponibilidad, para el ETag de la carta QR (§7.4). |
| `foto` | Una fila por versión: `producto_id`, `variante` (MINIATURA / GRANDE), `contenido MEDIUMBLOB`, `tipo_mime` (WebP o JPEG), `ancho`, `alto`, `hash`, `bytes`, con `UNIQUE(producto_id, variante)`. El servidor rechaza una miniatura de más de 50 KB o una foto grande de más de 300 KB (DA-10). |
| `sector_salon`, `mesa` | — |
| `jornada` | `fecha` (DATE, fecha local de apertura), `abierta_flag` (§6.2). |
| `cuenta` | `estado` ABIERTA / **CERRADA** / ANULADA (CERRADA reemplaza a COBRADA, P-22). `cerrada_en`, `cerrada_por` y `rol_cierre` (antes `cobrada_*` y `rol_cobro`). `version INT`, que se incrementa con todo lo que cambia los importes: pedidos, anulaciones de ítems, descuentos, pagos y anulaciones de pagos (§7.2). Los cambios de preparación y las entregas no la tocan (decisión 12 del desarrollador). **Sin `tipo` desde la `0006`** (P-25): una cuenta **sin mesa** (`mesa_id` vacío) es una **mesa con nombre**, y una con mesa es de una mesa numerada. `nombre_amistoso` guarda el nombre de una mesa con nombre o el **alias** de una mesa numerada, recortado y vacío como `NULL`. No se borra al cerrar ni al anular: la operación deja de mostrarlo, pero lo usan la comanda de cocina, la franja "Para entregar", el historial y la reapertura (RN-26). `mesa_abierta`, `nombre_abierto` (§6.2), `pidio_cuenta` (DA-13), `clave_cierre CHAR(36) NULL` + `UNIQUE` (DV-12: la clave de idempotencia del cierre va en la cuenta, porque un cierre sin ítems sin pagar no inserta un pago; la reapertura la vacía). **Asignar a una mesa (RF-ATE-08)** es un `UPDATE` que solo pasa `mesa_id` de vacío a una mesa, y nunca al revés. El servicio rechaza volver a dejar sin mesa una cuenta que ya tiene mesa. **Reapertura (CU-17, RN-26, QA-40, decisión del dueño):** la cuenta recupera su mesa y su nombre o alias. Si su mesa tiene otra cuenta abierta, queda como mesa con nombre. Si así queda sin nombre (2a), o si su nombre lo usa otra cuenta abierta (2b), la reapertura exige un nombre en el mismo request; la pantalla sugiere "Mesa 4 (reabierta)" o "Grupo de Ana (2)". La base lo garantiza con el `CHECK` y `UNIQUE(nombre_abierto)` de §6.2. |
| `pedido` | `clave_idempotencia`, `rol_activo`, `ya_entregado` (RF-ATE-04: la opción elegida al confirmar; solo afecta a los ítems de barra). |
| `item` | `estado`, `pendiente_en`, `preparacion_en`, `listo_en`, `entregado_en`, `entregado_por` (2.0.0: quién entregó; en una bebida "Ya entregado", quien confirmó el pedido), `anulado_en`, `anulado_por`, `motivo_anulacion`, `destino_anulacion` (DEVOLUCION / CREDITO, solo si el ítem estaba pagado: RF-COB-13), `aviso_anulacion_descartado_en` (RF-COM-07: el aviso se guarda en el servidor, así no se pierde si se recarga la pantalla de cocina), `item_origen_id` y `item_raiz_id` (separación de un ítem, abajo), `estado_al_anular` (2.2.0: el estado que tenía al anularse; lo usan el aviso de la cocina y el reporte de anulaciones, RF-REP-05). Un ítem de **barra** va de PENDIENTE a ENTREGADO, o nace ENTREGADO (P-20, `CHECK` de §6.2). Que un ítem esté **pagado** no se guarda en el ítem: lo dice una fila vigente de `pago_item`. |
| `descuento` | `tipo` (PORCENTAJE / IMPORTE), `valor` (porcentaje en centésimos de punto, por ejemplo 1250 = 12,5 %, o importe en centavos), `importe_centavos` (resultado redondeado, 04 §3), `a_cuenta` (2.0.0: el ítem ya estaba pagado y el importe pasa al crédito, RF-COB-10), `anulado`, `anulado_en`, `anulado_por`, `motivo_anulacion`, `item_vigente` y `cuenta_vigente` (§6.2). Desde la 2.0.0 el descuento por ítem se registra **en el momento**, con la cuenta abierta, y ya no junto con el cobro (cambia la decisión 18 del desarrollador). El de un ítem sin pagar se quita marcándolo anulado. El descuento sobre la cuenta se registra solo en el cierre, en la misma transacción. |
| `pago` | **Acto de pago** (2.0.0): `cuenta_id`, `tipo` (A_CUENTA / CIERRE), `importe_centavos` (`> 0` en A_CUENTA y `>= 0` en CIERRE, que puede cubrir ítems sin cobrar nada si el descuento sobre la cuenta lo cubre todo), `usuario_id`, `rol_activo`, `en`, `anulado`, `anulado_en`, `anulado_por`, `motivo_anulacion` (RN-18, RN-22), `cierre_vigente` (§6.2), `clave_idempotencia CHAR(36)` + `UNIQUE` (DV-12): si se corta la respuesta y se reintenta con la misma clave, se responde el pago ya registrado, como en el pedido (§7.3). Ya no tiene medio ni recibido: pasan a `pago_medio`. La caja de la jornada sale de la cuenta (`cuenta.jornada_id`). |
| `pago_medio` | `pago_id`, `tipo` (MEDIO / CREDITO), `medio_pago_id` (obligatorio si es MEDIO y vacío si es CREDITO, con `CHECK`), `importe_centavos > 0`, `recibido_centavos` (solo efectivo, para el vuelto), `anulado`, `anulado_en`, `anulado_por`, `motivo_anulacion` (corrección del medio, CU-24: las filas reemplazadas quedan anuladas y son el registro de los medios anteriores), `medio_vigente` (§6.2). Σ importes de las filas vigentes = importe del pago, controlado en el servicio. Una fila CREDITO nunca se anula por una corrección (CU-24 3b). Al anularse el pago entero, sus `pago_medio` no se tocan: lo dice `pago.anulado`. El crédito **no es un medio de caja** (RF-COB-02): el arqueo y las ventas por medio solo suman las filas MEDIO. |
| `pago_item` | `pago_id`, `item_id`, `importe_centavos` (lo que se pagó por ese ítem: su importe menos su descuento por ítem, si no es a cuenta), `anulado`, `item_vigente` (§6.2). Clave `(pago_id, item_id)`. Conserva qué cubría un pago anulado, para el reporte de anulaciones (RF-REP-05). |
| `devolucion` | `cuenta_id`, `jornada_id`, `importe_centavos > 0`, `origen` (ANULACION_ITEM / CREDITO_CIERRE / EXCESO_DESCUENTO), `item_id` (obligatorio si el origen es ANULACION_ITEM y vacío si no, con `CHECK`), `motivo`, `usuario_id`, `rol_activo`, `en`, `anulado`, `anulado_en`, `anulado_por`, `motivo_anulacion`. Siempre en efectivo (RN-23): resta del efectivo esperado de su jornada. Las de origen cierre se anulan al reabrir (RN-18). |
| `medio_pago`, `movimiento_caja`, `arqueo_detalle` | Igual que en 04. |
| `presentacion` (2.6.0) | `es_growler TINYINT(1) DEFAULT 0` (RF-CAR-08). Solo en productos de cerveza tirada, controlado por el servicio, porque un `CHECK` no puede mirar el producto. |
| `cuenta` (2.6.0) | `de_mostrador TINYINT(1) DEFAULT 0` (RN-28). Una venta de mostrador reabierta queda como mesa con nombre, con la marca: sigue contando como venta de mostrador en los reportes, y el servicio le acepta solo pedidos de growlers. |
| `item` (2.6.0) | `envase` (PROPIO / PRESTADO, vacío si no es growler), congelado al confirmar. Una línea de growlers con unidades de los dos tipos se guarda como **dos ítems**, uno por tipo de envase (RF-GRW-02 pregunta por unidad). |
| `prestamo_envase` (2.6.0) | Uno por envase prestado (RF-GRW-03): `item_id` (el ítem del pedido, `COALESCE(item_raiz_id, id)`, que no cambia si el ítem se separa), `cuenta_id`, `jornada_id`, `cliente_nombre` (tal como se escribió), `cliente_busqueda` (el nombre sin mayúsculas ni acentos, que calcula una función de `src/shared`, con índice: RF-GRW-07), `estado` (PRESTADO / DEVUELTO / PERDIDO / ANULADO), `prestado_en`, `prestado_por`, `rol_activo`, `devuelto_en`, `devuelto_por`, `perdido_en`, `perdido_por`, `observacion_perdida`, `anulado_en`, `anulado_por`, `motivo_anulacion`, `envase_numero VARCHAR(20) NULL` (para cuando los envases tengan número, sin rehacer datos) y `envase_prestado` (§6.2). Índice `(estado, prestado_en)` para la lista de préstamos sin devolver. **Deshacer** una devolución o una pérdida (CU-26 3b) vuelve el estado a PRESTADO y vacía sus columnas; lo anterior queda en la auditoría. |
| `movimiento_envases` (2.6.0) | `tipo` (ALTA / BAJA), `cantidad > 0`, `motivo`, `usuario_id`, `rol_activo`, `en`, y `anulado`, `anulado_en`, `anulado_por`, `motivo_anulacion`, para corregir un movimiento cargado por error como en la caja (CU-20 3a). |
| `auditoria` | `en`, `usuario_id`, `rol_activo`, `operacion`, `entidad`, `entidad_id`, `antes JSON`, `despues JSON`, `motivo`. Solo se insertan filas. |
| `configuracion` | Fila única (04 CONFIGURACION), que edita el gerente (RF-ACC-11, CU-21): `inactividad_minutos` (inicial 360, RF-ACC-08), `intervalo_actualizacion_segundos` (inicial 30; `0` = apagado) y `version`. El rango del intervalo, `0` o de 15 a 120 (RF-COM-10), se valida en el servicio y además con un `CHECK` en la base, que MariaDB 11.8.9 aplica (H-23, VP-03). Cada cambio se audita con el valor anterior y el nuevo. |
| `cron_ejecucion` | `tarea`, `inicio_en`, `fin_en`, `resultado`, `detalle`: registra cada ejecución de cron para el diagnóstico (DA-19). |
| `ambiente` | Fila única con `nombre` (`testing` o `produccion`), `creado_en` y `carga_inicial_en`. La escribe la primera migración (DA-22) y la completa la carga inicial (DA-18). No se modifica después. |
| `error_servidor` | `en`, `ruta`, `codigo`, `mensaje`, `traza`: errores 5xx (§10.1). |
| `kysely_migration`, `kysely_migration_lock` | Las crea Kysely para las migraciones. |

**Separación de un ítem (CU-13 1b, CU-16 3a).** Para anular o pagar *k* unidades de un ítem de cantidad *n*, se reduce el ítem a *n − k* y se crea una fila hermana con cantidad *k*, con los mismos datos congelados, el mismo estado y horas, y una referencia `item_origen_id`. La hermana es la que se anula o se paga. Así cada fila tiene un único estado y un único pago, y los reportes no necesitan casos especiales. La hermana guarda además `item_raiz_id`: el ítem del pedido del que viene, aunque se haya separado más de una vez (el `item_raiz_id` de su origen o, si no tiene, el `id` de su origen). **Comanda de cocina (QA-39, decisión del diseñador aprobada por el dueño, [entrega de prototipos 3](../exchanges/entrega_prototipos3_diseno_beer_house.md), §3):** las partes de un mismo ítem en el mismo estado se muestran como **una sola línea**, con la cantidad sumada. La clave de la línea es `COALESCE(item_raiz_id, id)` + `estado`: si las partes cambian de estado por separado se ven separadas, y cuando vuelven a coincidir se juntan solas. El botón de una línea agrupada manda los `id` de todas sus partes, y el servidor las cambia juntas en una transacción; si alguna ya cambió, rechaza todo con el estado vigente (§7.2). El cocinero no ve que el ítem se separó por un pago. **Si el ítem tiene un descuento por ítem**, la separación lo reparte en la misma transacción (QA-37, decisión del dueño). La fila del descuento original queda con la parte del ítem original y se inserta otra fila de descuento para la hermana, con el mismo tipo, motivo, usuario, `a_cuenta` y hora:
- un **porcentaje** queda igual en las dos, y cada importe se recalcula con el redondeo de siempre; si las dos partes no suman el importe original, el centavo de diferencia se ajusta en la parte que sigue sin pagar o sin anular;
- un **importe fijo** se reparte por unidades: la hermana lleva importe × *k* ÷ *n*, truncado al centavo, y el original, el resto. En el ejemplo de 01 RF-COB-10 ($ 1.000 entre 3, se paga 1), $ 333,33 y $ 666,67.

La suma de los dos descuentos es siempre la del original, y cada uno cumple `UNIQUE(item_vigente)` porque queda en un ítem distinto. La función de reparto está en `src/shared`. Rige para pagar, para anular y para un descuento a cuenta.

### 6.4 Auditoría

- La escribe el servicio, **en la misma transacción** que la operación: si la operación se revierte, la auditoría también.
- Cubre **toda operación que modifica datos**, además del inicio y cierre de sesión y el cambio de rol (RNF-10). La consulta automática y las lecturas no se auditan.
- Guarda `antes` y `despues` en JSON solo con los campos que cambiaron. Nunca guarda contraseñas ni tokens.
- El usuario de la base que usa la app tiene permiso de `INSERT` y `SELECT` sobre `auditoria`, pero no de `UPDATE` ni de `DELETE`, si el panel de Hostinger permite configurar permisos por tabla (VP-03). Si no lo permite, la regla se cumple en el código y en las pruebas.

### 6.5 Volumen

| Dato | Valor | Fuente |
|------|-------|--------|
| Dispositivos internos en paralelo | Hasta 6 | 04 §4, confirmado |
| Cuentas abiertas a la vez | Unas 17 | 04 §4, derivado |
| Visitantes simultáneos de la carta QR | 60 | RNF-07 |
| Ítems por año | ≈ 190.000: 3 jornadas × 52 semanas × 80 cuentas × 15 ítems (máximos de 04 §4) | Estimado |
| Pagos por cuenta | Hasta uno por pedido, más el del cierre (04 §4, P-22). Una fila de `pago_item` por ítem pagado y una o dos de `pago_medio` por pago. Suman unos 20 MB por año, y el total sigue por debajo de 100 MB | Derivado |

Con unos 300 bytes por fila, incluidos índices, son unos 60 MB por año entre ítems y auditoría. Las fotos suman menos de 20 MB. Es un volumen chico para MySQL y para el espacio del plan (H-13), incluso conservando los datos indefinidamente (RNF-17). Las pantallas de operación consultan solo la jornada abierta (como mucho unas 17 cuentas abiertas), así que su tiempo de respuesta no crece con el historial. Los reportes se calculan en el momento, sin tablas de resumen. El de anulaciones, devoluciones y descuentos (RF-REP-05) muestra también la jornada abierta y las cuentas que siguen abiertas (D-8, decisión del dueño). Los demás leen solo cuentas cerradas. Las ventas de mostrador (`de_mostrador = 1`) suman a las ventas y a los medios de pago, pero no a la cantidad de cuentas cerradas ni al ticket promedio (RF-REP-01, 04 §3). Sus filas salen de las tablas, sin leer la auditoría: ítems anulados (con `estado_al_anular`), cuentas anuladas, pagos anulados, `pago_medio` anulados por una corrección, devoluciones y descuentos. **Historial (RF-REP-07 a 09, segunda entrega):** "este año" por día recorre unas 150 jornadas, unas 12.000 cuentas y unos 190.000 ítems. Se resuelve con sumas por jornada sobre índices que ya existen (`cuenta(jornada_id, estado)`, `item(cuenta_id)`), sin tablas de resumen (DA-27). Se mide en VP-12. Si no alcanza, el primer recurso no toca la base: guardar en la memoria del proceso las sumas de las **jornadas cerradas**, que ya no cambian (RF-CAJ-06). Ese guardado se pierde al reiniciar y se rehace solo. Solo si eso tampoco alcanza, se agregan resúmenes por jornada al cerrarla, sin cambiar los datos de origen. Eso sí cambia la base, y entonces lo tiene que decidir el dueño, porque contradice QA-15.

## 7. Comportamiento en ejecución

### 7.1 Actualización automática y a pedido

- Cada pantalla de operación (mesas, mesas con nombre, detalle de cuenta, comanda de cocina) corresponde a **una sola consulta** de la API que devuelve todo lo necesario y la hora del servidor (`servidor_en`), con la que se muestra "Actualizado hace N min" (RF-COM-06).
- **Actualización automática (RF-COM-10):** la comanda de cocina y el listado de mesas y barra repiten su consulta cada `intervalo_actualizacion_segundos` (30 s iniciales). Desde la 2.0.0 no hay comanda de barra (P-20), y mesas y barra son una sola consulta. Cada respuesta de esas dos consultas incluye el intervalo vigente, así que un cambio del gerente se aplica en cada dispositivo **en su siguiente actualización** (CU-21, paso 5), sin volver a iniciar sesión. Con `0` la función se apaga, sin cambiar las pantallas: se sigue actualizando al abrir la pantalla, con el botón y después de cada operación propia. El detalle de cuenta y las demás pantallas no se actualizan solas.
  - La actualización **no pisa lo que el usuario está haciendo** (RNF-05): los datos nuevos se muestran, pero un formulario o un borrador abierto se conserva, y las acciones en curso no se interrumpen.
  - Las consultas automáticas llevan el encabezado `X-Actualizacion-Automatica: 1`. El servidor **no** las cuenta como actividad: no actualizan `sesion.ultimo_uso_en` (RF-ACC-08).
  - Si la pantalla queda oculta (otra pestaña, pantalla apagada), el navegador deja de consultar. Al volver, consulta de inmediato. Por eso la tablet fija de la cocina queda enchufada y con la pantalla siempre encendida durante el servicio (S-04, QA-28). Como complemento, la pantalla de la comanda de cocina pide al navegador que no apague la pantalla mientras están visibles (API Wake Lock, `navigator.wakeLock.request('screen')`, solo con HTTPS) y la vuelven a pedir al recuperar la visibilidad (O-4 del desarrollador). No reemplaza la regla operativa: si alguien bloquea la tablet, se apaga igual. Se verifica en VP-09.
  - Carga estimada: hasta 6 dispositivos cada 30 s (la tablet de cocina y los celulares con los listados abiertos), unas 0,2 consultas por segundo, muy por debajo de los límites del plan (H-04). Durante el servicio, estas consultas además evitan que Hostinger detenga la app por inactividad (H-05).
- El botón **Actualizar** repite la consulta en el momento. Después de cada operación propia, el cliente marca como vencidas las consultas afectadas.
- **Ítems nuevos (RF-COM-08):** el cliente compara los ID recibidos con los de la actualización anterior y resalta los nuevos. No hace falta estado en el servidor.
- **Listado de mesas (RF-SAL-02, 2.0.0):** es **una sola pantalla con dos pestañas**, Mesas y Mesas con nombre (antes Barra, P-25), con las dos franjas arriba ([entrega de prototipos 3](../exchanges/entrega_prototipos3_diseno_beer_house.md), §2.1), y **una sola consulta** trae las dos pestañas y las franjas. Es la pantalla de inicio del Mozo. Las mesas numeradas muestran su alias junto al número. Cada cuenta abierta trae su total consumido, su **saldo pendiente** y su **crédito**, calculados con la función de DA-24 en la misma consulta.
- **Las dos franjas viajan en la misma respuesta del listado**, así que se actualizan con la misma consulta automática, sin un request más por dispositivo. Ninguna cambia el estado de la mesa, que puede tener una cuenta nueva.
  - **"Para preparar en barra" (RF-COM-12, P-20):** los ítems de **barra Pendientes** de la jornada abierta, de cuentas abiertas o cerradas, con el número de mesa y su alias, o el nombre de la mesa con nombre, cantidad, observación, quién lo pidió y `pendiente_en` para el "hace N min".
  - **"Para entregar" (RF-COM-11, P-18):** los ítems de cocina **Listos** de cuentas **Cerradas** de la jornada abierta, agrupados por cuenta.
- **Comanda de cocina y cuentas cerradas (DV-01):** muestra también los ítems sin terminar de cuentas Cerradas, con la marca "cerrada". Solo muestra la jornada abierta: al cerrarla, lo que haya quedado sin entregar deja de verse.
- **Avisos de anulación (RF-COM-07, QA-39):** la consulta de la comanda de cocina incluye los ítems anulados de cocina que todavía no tienen `aviso_anulacion_descartado_en`. Desde la 2.0.0 se anula en cualquier estado (P-21), y el aviso es el mismo en cualquier estado, con `estado_al_anular` como etiqueta ("ya estaba lista"; si estaba Lista, la pantalla agrega "No la entregues"). **Si el ítem ya estaba Entregado, no se genera aviso:** la consulta filtra `estado_al_anular <> 'ENTREGADO'`. Una anulación parcial avisa solo la cantidad anulada, que es la de la fila hermana anulada (§6.3). "Descartar" llama a la API y queda auditado (RNF-10).

### 7.2 Concurrencia y datos desactualizados (RNF-08, RF-COM-09)

Toda operación que cambia datos sigue el mismo patrón dentro de **una transacción**:

1. Bloquear las filas involucradas con `SELECT … FOR UPDATE`, siempre en el mismo orden (jornada → cuenta → ítems), para evitar bloqueos mutuos.
2. Validar el **estado vigente**, no el que vio el cliente. Por ejemplo: el ítem no está Anulado, la mesa está libre, la cuenta sigue Abierta, la jornada sigue Abierta. **Excepción (RN-10, DV-01):** en una cuenta **Cerrada** se aceptan los cambios de preparación y entrega de sus ítems (En preparación, Listo, Entregado), que no cambian ningún importe. Todo lo demás (pedidos, pagos, anulaciones, descuentos, nombre) se rechaza con `CUENTA_CERRADA` (antes `CUENTA_YA_COBRADA`).
3. Si el cliente mandó la `version` de la cuenta que vio y la operación depende del saldo de toda la cuenta (el **cierre**), compararla con la vigente. Un **pago a cuenta** no compara la versión, porque otro mozo puede estar cargando un pedido en la misma mesa: compara sus propios ítems (§7.6).
4. Escribir, incrementar `cuenta.version` y auditar.
5. Si algo no coincide, o la base rechaza el cambio por una restricción única (§6.2), se revierte la transacción y se responde **409** con un código y un texto que explican **qué cambió** (§7.5). El cliente muestra el mensaje y vuelve a pedir los datos de la pantalla.

Casos de 02 resueltos con este patrón:

| Caso | Validación |
|------|------------|
| CU-09 1a Mesa ocupada por otro | `UNIQUE(mesa_abierta)` → `MESA_OCUPADA`, con el ID de la cuenta existente para ofrecer abrirla. |
| CU-14 Dos mozos asignan o mueven cuentas a la misma mesa libre | La misma barrera: `UNIQUE(mesa_abierta)` → `MESA_OCUPADA` para el segundo. Asignar exige además que la cuenta siga sin mesa, con la cuenta bloqueada. |
| CU-09, RF-ATE-11 Dos cuentas abiertas con el mismo nombre o alias | `UNIQUE(nombre_abierto)` → `NOMBRE_EN_USO`, con la cuenta que ya lo usa. |
| CU-11 2a Preparar un ítem anulado | Estado vigente del ítem → `ITEM_ANULADO`. |
| CU-11 2b, CU-12 3a Preparar o entregar un ítem de una cuenta ya cerrada | Se acepta (excepción del paso 2). Un pedido nuevo, un pago o una anulación sobre esa cuenta → `CUENTA_CERRADA`. |
| CU-12, RF-COM-12 Dos mozos entregan la misma bebida de la franja "Para preparar en barra" | `UPDATE … WHERE id = ? AND estado = 'PENDIENTE'`. Si no cambia ninguna fila, el segundo recibe `ITEM_YA_ENTREGADO`, con `entregado_por` y `entregado_en` del primero. |
| CU-16 7a Dos pagos del mismo ítem, o un ítem que se anuló o cambió de descuento mientras se armaba el pago | Con la cuenta bloqueada, cada ítem elegido tiene que seguir sin pagar, no anulado y con el importe que vio el cliente; `UNIQUE(pago_item.item_vigente)` es la última barrera → `PAGO_CAMBIO`, con los ítems sin pagar vigentes y, si otro los pagó, quién y cuándo. |
| CU-22 6a Cierre doble | La cuenta ya no está Abierta → `CUENTA_CERRADA`, con quién la cerró y cuándo. `UNIQUE(pago.cierre_vigente)` es la última barrera. |
| CU-22 6b Se agregaron ítems, pagos o descuentos después de abrir el cierre | `version` distinta → `CUENTA_CAMBIO`, con el saldo nuevo. |
| CU-26 3a Dos usuarios registran a la vez la devolución y la pérdida del mismo préstamo | `UPDATE … WHERE id = ? AND estado = 'PRESTADO'`. Si no cambia ninguna fila → `PRESTAMO_CAMBIO`, con el estado vigente, quién y cuándo. Lo mismo al deshacer: `WHERE estado IN ('DEVUELTO', 'PERDIDO')`. |
| RN-27 Anular un growler prestado mientras otro registra la devolución de ese préstamo | La anulación bloquea la cuenta y anula solo préstamos que sigan PRESTADO, con la misma condición. Si ya no quedan, lo informa. |
| CU-23 Dos usuarios anulan el mismo pago | `UPDATE … WHERE id = ? AND anulado = 0`. Si no cambia ninguna fila → `PAGO_YA_ANULADO`. |
| CU-24 5a Corregir un pago que otro anuló o corrigió mientras tanto | Con la cuenta bloqueada, el pago tiene que seguir vigente y sus medios vigentes tienen que ser los que vio el cliente → `PAGO_CAMBIO`, con el estado vigente. |
| CU-10 5a Producto agotado durante el borrador | Disponibilidad vigente de cada presentación → `PRODUCTO_NO_DISPONIBLE`, con la lista de ítems a quitar del borrador. |
| CU-18 2a Cerrar con cuentas abiertas | Consulta dentro de la transacción, con la jornada bloqueada → `HAY_CUENTAS_ABIERTAS`, con la lista. |

El nivel de aislamiento es el que trae InnoDB por defecto (`REPEATABLE READ`). La protección la dan los bloqueos explícitos y las restricciones únicas.

**MariaDB 11.8 trae `innodb_snapshot_isolation` activado** (decisión 38 del [avance de la 2.0.0](../exchanges/avance_version_2_0_beer_house.md)): si una transacción lee una fila sin bloquearla y después intenta bloquearla, y otra transacción la cambió en el medio, falla con "Record has changed since last read". Por eso, dentro de la transacción, **lo primero es bloquear** (paso 1): lo que haga falta leer para saber qué bloquear (por ejemplo, la cuenta de un pago) se lee **antes** de abrir la transacción, y adentro se vuelve a validar después de bloquear. Si aun así aparece ese error, el servicio lo traduce a un 409 de datos desactualizados, como cualquier conflicto.

### 7.3 Borrador de pedido y pérdida de conexión (RNF-02, RNF-05, CU-10)

```mermaid
sequenceDiagram
    actor U as Mozo
    participant W as App (navegador)
    participant LS as Almacenamiento local
    participant API as Servidor
    participant DB as MySQL

    U->>W: Agrega ítems al borrador
    W->>LS: Guarda el borrador (por usuario y cuenta) + clave de idempotencia
    U->>W: Confirmar pedido
    W->>API: POST /api/cuentas/{id}/pedidos (ítems, clave)
    API->>DB: BEGIN; bloquea jornada y cuenta; valida disponibilidad
    alt clave ya registrada
        API-->>W: 200 con el pedido ya creado (no lo duplica)
    else pedido nuevo
        API->>DB: inserta el pedido y los ítems con precio y volumen congelados; audita; COMMIT
        API-->>W: 201
    end
    W->>LS: Borra el borrador
    Note over W,API: Si la respuesta no llega (sin conexión),<br/>el borrador sigue en el dispositivo y<br/>se reintenta con la MISMA clave
```

- El borrador vive solo en el dispositivo (03 §5): el servidor nunca guarda ítems en borrador.
- La **clave de idempotencia** evita el riesgo más grave de una red móvil inestable: que el servidor haya registrado el pedido pero la respuesta no llegue, y que el reintento lo duplique en barra y cocina.
- **Sin conexión:** el cliente detecta la caída (evento `offline` del navegador o un request fallido), muestra un aviso permanente y deshabilita los botones de operación hasta que vuelve la conexión. No hay cola de operaciones sin conexión (Q-27).
- La actualización, sea automática o manual, no borra el borrador (RNF-05): el borrador está en el almacenamiento local, no en los datos de la consulta.
- El borrador se guarda **por usuario**: si en una tablet compartida cambia la persona (RN-19), no ve el borrador de la anterior. Al **cerrar sesión** con un borrador sin confirmar, el sistema avisa que se pierde; si el usuario confirma, el borrador **se borra del dispositivo**. Cambiar de rol no lo borra (menú del usuario, prototipos 2).

### 7.4 Carta QR (RF-QR, RNF-06, RNF-07)

- `GET /carta` devuelve HTML generado en el servidor con la carta vigente (RF-QR-02), con `ETag` igual a `carta_version`. Si el navegador ya tiene esa versión, recibe un 304 sin contenido. La CDN de Hostinger convierte el `ETag` en débil (`W/"…"`, H-24), así que la comparación ignora el prefijo `W/`.
- Las fotos salen de `GET /carta/fotos/{hash}` con `Cache-Control: public, max-age=31536000, immutable`: el *hash* cambia si cambia la foto. En el listado va la **miniatura**, de 72 × 72 px en pantalla, con `loading="lazy"` y ancho y alto declarados. La **foto grande** se pide solo al tocar la miniatura (DA-10, QA-18). Un producto sin foto no deja hueco.
- La carta QR no usa *cookies* ni sesión y solo muestra datos de la carta (RNF-09).
- **Disponibilidad (QA-16, confirmado por el diseñador):**

  | Caso | Cómo se muestra |
  |------|-----------------|
  | Producto no disponible | En su lugar, con nombre, descripción y precios atenuados y la etiqueta de texto "Agotado por hoy" |
  | Presentación no disponible | El producto normal; esa línea atenuada, con "agotada" en lugar del precio |
  | Categoría con todos sus productos no disponibles | Se muestra, con sus productos marcados |
  | Producto o categoría inactivos (RN-15) | No se muestran |

  La etiqueta siempre lleva texto: no depende solo del color.
- El QR se genera en el servidor (biblioteca `qrcode`, JavaScript puro) como PNG y SVG descargables (RF-QR-03), con la URL de DA-17.

### 7.5 Formato de errores de la API

```json
{ "codigo": "CUENTA_CAMBIO", "mensaje": "Se agregaron ítems a la cuenta. El total ahora es $ 12.400,00.", "datos": { "total_centavos": 1240000, "version": 7 } }
```

| HTTP | Uso |
|------|-----|
| 400 / 422 | Formato inválido / regla de negocio no cumplida (por ejemplo, descuento mayor que su base, RN-16). |
| 401 | Sin sesión o sesión vencida. |
| 403 | El rol activo no tiene permiso (RF-ACC-05), o el usuario debe cambiar su contraseña temporal (`CAMBIO_CONTRASENA_REQUERIDO`, RF-ACC-09). |
| 409 | Datos desactualizados o conflicto (§7.2). |
| 503 | Base de datos no disponible o límite del hosting (H-04). El cliente lo muestra como "sin conexión con el servidor". |

### 7.6 Pagos, cierre y devoluciones (CU-13, CU-16, CU-22, CU-23, CU-24)

Desde la 2.0.0, una cuenta se paga **por ítem**, en uno o más pagos, y se **cierra** aparte (P-22). Cada operación de esta sección es **un solo request y una sola transacción**, que bloquea la jornada y la cuenta (§7.2), calcula con la función de DA-24 y, al final, verifica que el crédito no quede negativo. Todas incrementan `cuenta.version` y se auditan.

**Importes (04 §3), en centavos enteros, con las funciones de `src/shared`:**

- importe de un ítem = cantidad × precio congelado;
- importe a pagar de un ítem = su importe − su descuento por ítem, si el descuento no es a cuenta;
- un porcentaje se convierte en importe redondeando al centavo más cercano (el medio centavo, hacia arriba) y, si el redondeo supera la base, se usa la base (QA-08, RN-16);
- las mismas funciones calculan lo que muestra la pantalla, así el cliente y el servidor dan el mismo número.

**Registrar un pago a cuenta (CU-16).** El cliente manda los ítems elegidos, con la cantidad a pagar de cada uno, el importe que vio de cada ítem, los medios con su importe (y el recibido en efectivo) y una clave de idempotencia, como la del pedido (§7.3). El servidor:

1. Verifica que cada ítem siga sin pagar, no anulado y con el importe que vio el cliente. Si no, responde `PAGO_CAMBIO` (§7.2).
2. Separa los ítems que se pagan en parte (§6.3, separación de un ítem).
3. Calcula el importe del pago, Σ importe a pagar de los ítems elegidos, y verifica que Σ medios = importe (RF-COB-03), sin recargos (RF-COB-11) y con cada medio una sola vez. El crédito usado no puede superar el crédito disponible.
4. Inserta `pago` (A_CUENTA), sus `pago_medio` y un `pago_item` por ítem.

**Descuento por ítem (RF-COB-10 a).** Se registra en el momento. Si el ítem está sin pagar, reduce su importe a pagar y se puede quitar mientras siga sin pagar. Si el ítem ya está pagado, se guarda con `a_cuenta = 1` y su importe suma al crédito: ya no se puede quitar.

**Anular un ítem pagado (CU-13 3a, RF-COB-13).** Además de lo de CU-13, el cliente manda el destino elegido. El ítem queda Anulado con `destino_anulacion`. Su `pago_item` **no se toca**: el dinero se cobró y el pago sigue vigente. Con DEVOLUCION se inserta una `devolucion` de origen ANULACION_ITEM, en efectivo, que resta de la caja. Con CREDITO, el importe pasa al crédito de la cuenta. El **importe a devolver o acreditar** es el `pago_item.importe_centavos` del ítem menos su descuento a cuenta vigente, si tiene (04 §3, QA-36): así el cliente recupera exactamente lo que pagó. La función de DA-24 usa ese mismo importe para el crédito.

**Anular un pago (CU-23, RN-22).** Con la cuenta abierta, se marcan anulados el `pago` y sus `pago_item`, con motivo. Sus ítems vuelven a quedar sin pagar, y el crédito que se usó en él vuelve a la cuenta, porque se deriva (DA-24). **No se anula** si alguno de sus ítems se anuló después de pagarlo o tiene un descuento a cuenta vigente (QA-38, decisión del dueño): se responde `PAGO_CON_MOVIMIENTOS`, y la pantalla lo explica y ofrece corregir el medio. Un pago de cierre no se anula así: se anula al reabrir la cuenta (§7.7).

**Corregir el medio de pago (CU-24, RF-COB-16).** Con la cuenta abierta, sobre un pago A_CUENTA vigente. El cliente manda los medios nuevos, el motivo y los `id` de los `pago_medio` vigentes que vio. El servidor:

1. Verifica que el pago siga vigente y que sus medios vigentes sean los que vio el cliente. Si no, responde `PAGO_CAMBIO` con el estado vigente (CU-24 5a).
2. Marca anuladas las filas MEDIO vigentes del pago, con fecha, usuario y motivo. Las filas anuladas son el registro de los medios anteriores.
3. Inserta las filas MEDIO nuevas, que tienen que sumar el importe del pago menos lo pagado con crédito. La fila CREDITO, si la hay, **no se toca**: el crédito no es un medio de caja (CU-24 3b).
4. Incrementa `cuenta.version` y audita los medios anteriores y los nuevos.

El pago, su importe y sus `pago_item` no cambian, así que la corrección sirve aunque sus ítems se hayan anulado o tengan descuento a cuenta.

**Cerrar la cuenta (CU-22, RF-COB-05).** El cliente manda la `version` que vio, el descuento sobre la cuenta (si lo hay), los medios con que cobra el saldo (incluido el crédito, si el usuario lo eligió) y la confirmación de ítems sin entregar (RN-09). El servidor:

1. Verifica que la cuenta siga Abierta (si no, `CUENTA_CERRADA`) y que la `version` coincida (si no, `CUENTA_CAMBIO`).
2. Calcula el descuento sobre la cuenta, sobre todo lo consumido después de los descuentos por ítem, pagado o no, y sin superarlo (QA-07, RN-16). Lo inserta.
3. Calcula el saldo: lo sin pagar − el descuento sobre la cuenta, sin bajar de cero (RN-14). Si hay ítems sin pagar, inserta un `pago` de tipo CIERRE que los cubre, por el saldo, con sus medios (Σ medios = saldo). Si el saldo es $ 0, el pago de cierre no tiene medios.
4. Calcula lo que hay que devolver en efectivo, según 04 §3: el crédito sin usar (`devolucion` de origen CREDITO_CIERRE) y lo que el descuento sobre la cuenta supere a lo sin pagar (EXCESO_DESCUENTO). Las inserta.
5. Verifica que el crédito quede en **cero** (RN-21), pasa la cuenta a Cerrada (la mesa queda libre gracias a §6.2) y audita.

Un pago de cierre de $ 0 con ítems existe para que esos ítems queden pagados y la cuenta Cerrada no tenga ítems sin pagar. Un ítem invitado al 100 % tiene importe a pagar $ 0: no suma al saldo y lo cubre el cierre.

**Caja y arqueo (RF-CAJ-04, CU-18).** Efectivo esperado = efectivo inicial + Σ `pago_medio` MEDIO vigentes en efectivo de pagos vigentes de la jornada − Σ devoluciones vigentes de la jornada − Σ movimientos de caja vigentes. Los demás medios suman sus `pago_medio` MEDIO. El crédito no aparece en el arqueo. Las ventas y los descuentos de la jornada salen de las cuentas Cerradas (04 §3). El efectivo inicial, los movimientos y las devoluciones se cuentan en el primer medio en efectivo, como hasta ahora (decisión 22 del desarrollador).

**Anular una cuenta (CU-17, RN-24) y cerrar una cuenta sin consumo (CU-22 1a, DV-07).** Las dos se rechazan si la cuenta tiene dinero cobrado sin devolver: Σ `pago_medio` MEDIO vigentes de pagos vigentes − Σ devoluciones vigentes > 0. "Cerrar cuenta sin consumo" (Mozo o Gerente) exige además que no haya ítems vigentes, y deja la cuenta Anulada con el motivo "Cuenta sin consumo" (decisión del dueño en DV-07).

**División en partes iguales (RF-ATE-09, QA-06).** Es un cálculo de `src/shared` que solo se muestra, sobre el **saldo pendiente**: cuota base = saldo ÷ N, truncada al centavo (o al peso, si el saldo no tiene centavos), y el resto se reparte de a un centavo (o un peso) entre las primeras personas. No llega al servidor ni se guarda (RN-07).

**Venta de mostrador (CU-25, RF-GRW-01, RN-28, DA-30).** Un solo request con los growlers (presentación, cantidad y envase de cada unidad), el nombre de quien se lleva envases prestados, los medios de pago y una clave de idempotencia. El servidor, en una transacción:

1. Bloquea la jornada, que tiene que estar abierta (RN-01).
2. Verifica que todas las presentaciones sean growlers disponibles.
3. Inserta la cuenta (`de_mostrador = 1`, sin mesa ni nombre), su pedido (`ya_entregado = 1`) y sus ítems, con un ítem por tipo de envase, Entregados.
4. Inserta un `prestamo_envase` por cada envase prestado. Si no quedan envases disponibles, la pantalla ya avisó y el servidor deja seguir (RF-GRW-06).
5. Inserta el pago de CIERRE con sus medios, que tienen que sumar el total (§7.6, cierre), y pasa la cuenta a Cerrada. La clave de idempotencia va en `cuenta.clave_cierre` (DV-12).

**Growlers en la cuenta de una mesa (CU-10 5d):** el pedido trae el envase de cada unidad y el nombre del cliente si hay prestados; los préstamos se insertan en la misma transacción que el pedido.

**Anular un growler prestado (CU-13 3b, RN-27):** el cliente manda cuántos envases **no** se llevó; esos préstamos pasan a ANULADO en la misma transacción que la anulación del ítem. Los demás siguen PRESTADO.

### 7.7 Reapertura de una cuenta cerrada (CU-17, RN-18)

En una transacción: se bloquean la jornada (que tiene que ser la abierta, RN-10) y la cuenta (que tiene que estar Cerrada). Se anula **solo lo hecho al cerrarla**, con fecha, usuario y el motivo de la reapertura: el pago de CIERRE vigente con sus `pago_item`, el descuento sobre la cuenta y las devoluciones de origen CREDITO_CIERRE y EXCESO_DESCUENTO. Los pagos a cuenta, los descuentos por ítem y las devoluciones por anulación de ítems siguen vigentes. Como el crédito se deriva (DA-24), el que se había devuelto al cerrar vuelve solo a la cuenta. La cuenta vuelve a Abierta. Si la mesa ya tiene otra cuenta abierta, la restricción `UNIQUE(mesa_abierta)` lo detecta y la cuenta reabierta queda con `mesa_id = NULL` (02 CU-17). Todos los cálculos de caja, arqueo y reportes filtran `anulado = 0` (04 §3).

## 8. Seguridad

| Tema | Diseño |
|------|--------|
| Transporte | Solo HTTPS, con el certificado SSL del plan (H-15, PRO-06). `Strict-Transport-Security` activado. |
| Autenticación | Usuario y **PIN de solo números, de al menos 4**, para todos (RNF-09, pedido del dueño). No se rechaza ningún PIN por obvio (decisión del dueño). Hash scrypt con sal por usuario (DA-09). Mensaje de error genérico (CU-01 2a). Quien todavía tiene una contraseña con letras, de antes, entra una vez con ella y elige su PIN (RF-ACC-09). |
| Bloqueo (RN-25) | Después de 10 intentos fallidos seguidos, el usuario queda bloqueado y no entra ni con el PIN correcto. Sin rol Gerente, hasta que el gerente le restablece el PIN, que también lo desbloquea. Con rol Gerente, 30 minutos (DV-13 A). Un ingreso correcto vuelve a cero la cuenta. La pantalla avisa del bloqueo sin revelar si el PIN era correcto. Lo cuenta la columna que agrega la migración `0004`. |
| Riesgos que asumió el dueño | **(1) Adivinar el PIN del gerente por la web:** con 4 números, 5 intentos cada 15 minutos y la espera de 30 minutos, unos 10 intentos por hora: en promedio, unas **3 semanas** probando sin parar. Con 6 números serían unos 5 años (DV-14, el dueño mantuvo 4). **(2) PIN obvios** (0000, 1234): se aceptan, y son los primeros que se prueban; con 10 intentos por usuario, una cuenta con un PIN así cae enseguida. **(3) Copias de la base:** un hash de un PIN de 4 a 6 números se descifra en segundos, así que **quien tenga una copia de la base tiene todos los PIN**. El dueño no quiso agregar una clave secreta para los hashes ("pepper"). Por eso la copia mensual se guarda como si tuviera las claves (06 PRO-07). Si cambia de idea, se puede agregar después sin borrar datos: cada PIN se vuelve a cifrar en el siguiente ingreso. |
| Contraseña temporal | Si `usuario.contrasena_temporal` está activa, la sesión solo permite cambiar la contraseña: toda otra operación responde `CAMBIO_CONTRASENA_REQUERIDO` (RF-ACC-09). La nueva tiene que ser distinta de la temporal (CU-01 2b). Desde la 2.0.0, la temporal y la nueva son PIN (RF-ACC-07, 09). |
| Primer gerente | Lo crea la carga inicial, una sola vez y solo sobre una base vacía (DA-18). Su PIN temporal lo define el dueño y cumple el mismo mínimo que todos: desde la 2.0.0 ya no hay excepción (RN-20 sin efecto). Todo ingreso con PIN temporal obliga a elegir uno propio. En el repositorio se guarda solo su hash, y recién en la versión de la puesta en marcha, porque un PIN se descifra en segundos a partir de su hash. |
| Configuración | Solo el rol Gerente la cambia (01 §4.3, RF-ACC-11). Un cambio en la inactividad rige desde el siguiente request de cada sesión. |
| Intentos fallidos | Después de 5 intentos fallidos en 15 minutos para un usuario o una IP, se esperan 15 minutos (tabla `intento_login`). Los valores se pueden configurar. La IP es la real del cliente: Express con `trust proxy` en 1, detrás de la CDN de Hostinger (H-24). |
| Sesión | Token aleatorio de 32 bytes en una *cookie* `HttpOnly`, `Secure`, `SameSite=Lax`. En la base se guarda solo su hash. Se cierra por inactividad: **6 horas** iniciales, que el gerente puede cambiar; la actualización automática no cuenta como actividad (RF-ACC-08, §7.1). También se cierra al desactivar al usuario (CU-03 2a). Si alguien inicia sesión en un navegador que ya tenía una sesión abierta, la anterior se cierra en el servidor, para cumplir RN-19 aunque la persona anterior no haya cerrado la suya. |
| CSRF | *Cookie* `SameSite=Lax`. Además, toda operación que cambia datos exige el encabezado `X-Requested-With` y un `Origin` igual al dominio. |
| Autorización | La matriz de 01 §4.3 está en `src/shared/permisos.ts`, como una tabla de operaciones por rol. Un *middleware* la aplica a cada ruta con el **rol activo de la sesión**, nunca con un dato que mande el cliente. La restricción de sector (CU-05 2a: el Mozo cambia la disponibilidad de barra y el Cocinero la de cocina; el Cocinero cambia los estados de la comanda de cocina) se valida en el servicio, con el sector del producto o del ítem. Desde la 2.0.0, el servicio rechaza además elegir o asignar un rol inactivo (Barman, P-19). El cliente usa la misma tabla solo para ocultar botones (RF-ACC-05). |
| Último gerente | CU-03: el servicio de usuarios rechaza desactivar al último gerente activo o quitarle el rol. |
| Diagnóstico | `/api/diagnostico` exige el encabezado `Authorization: Bearer <DIAGNOSTICO_TOKEN>`, que se compara en tiempo constante. Si la variable no está cargada, la ruta no existe. No muestra datos del negocio: los mensajes de error guardados se limpian de importes, nombres y textos que cargan los usuarios (DA-19). |
| Entradas | Todas se validan con Zod en el servidor. Las consultas son parametrizadas (Kysely). La salida HTML de la carta QR se escapa. |
| Encabezados | `Content-Security-Policy` restrictiva, que solo permite recursos del propio dominio (las tipografías también se sirven desde él, QA-17); `X-Content-Type-Options`, `Referrer-Policy` (con `helmet`). |
| Secretos | Credenciales de la base y token de diagnóstico en variables de entorno de Hostinger (H-08), cargadas por el dueño (PRO-03). Nunca están en el repositorio. Del primer gerente, el repositorio guarda solo el hash del PIN temporal (DA-18). |

## 9. Vista de despliegue

### 9.1 Esquema

```mermaid
flowchart TB
    DEV[Responsable técnico] -- 1. build y pruebas locales --> DEV
    DEV -- 2. push a testing --> GH[(GitHub<br/>arouiller/beer_house)]
    GH -- despliegue automático --> P[Sitio de testing<br/>base de testing]
    DEV -- 3. verifica diagnóstico y recorridos --> P
    DEV -- 4. merge del mismo commit a produccion<br/>y aviso al dueño --> GH
    D[Dueño] -- 5. Redeploy en el panel --> PR[Sitio de producción<br/>base de producción<br/>sin despliegue automático]
    GH -. último commit de produccion .-> PR
    DEV -- 6. verifica diagnóstico --> PR
```

En cada sitio, la app arranca así: comprueba la marca de ambiente (DA-22), corre las migraciones con `GET_LOCK` (DA-15) y, si no hay usuarios, hace la carga inicial (DA-18). Las tareas cron de cada sitio corren un script corto de la raíz (`cl.js` para la limpieza), que carga el de `dist/server/cron/` y trabaja contra la base del propio sitio, con sus variables (H-25).

### 9.2 Ambientes

| Ambiente | Dónde | Rama | Base de datos |
|----------|-------|------|---------------|
| Desarrollo | Computadora del técnico, con `npm run dev` (Vite + servidor con recarga). | Ramas de trabajo | **MariaDB 11.8.9** local, por ejemplo en Docker: el mismo motor y la misma versión que el hosting (H-23). |
| Testing | `https://<subdominio-gratuito>.hostingersite.com` (H-14, H-18). Franja "TESTING" visible (DA-22). | `testing` | Base de testing, con datos inventados. |
| Producción | Dominio temporal al comienzo; `https://<dominio>` cuando esté listo (PA-01). | `produccion` | Base de producción, creada vacía, que arranca directamente con la 2.0.0 (DA-20, DA-25). |

**Cuidados con el sitio de testing**

- Comparte los recursos del plan con producción (H-04). Se puede desplegar en cualquier momento (QA-25), pero las **pruebas de carga** (VP-05) se hacen con el local cerrado.
- Nunca se copian datos de producción a testing, ni al revés.
- Su QR no se imprime.
- Lo usan el técnico y el dueño. El personal del local opera solo en producción. El local llegó a operar en vivo con testing (§2.1): sus datos de operación se descartan al pasar a la 2.0.0 (DA-25), así que nada de lo que se cargue en testing queda como registro del negocio.
- **La 2.0.0 se muestra en dos etapas** (decisión del dueño, §2.1). La etapa A ya está en testing: la migración 0003 corrió y descartó los datos de operación de testing. La etapa B se publica igual, con un *push* a `testing`. Para repetir una prueba desde cero, el gerente usa "Vaciar los datos de prueba" (DA-26) o el dueño vacía toda la base (06 PRO-14).

Variables de entorno: el dueño las carga **en cada sitio**, con valores distintos (PRO-03).

| Variable | Testing | Producción | Quién lo define |
|----------|---------|------------|-----------------|
| `NODE_ENV` | `production` | `production` | Fijo. Con este valor, `npm install` no instala las herramientas de desarrollo (TypeScript, Vite) que necesita el build. Por eso el repositorio tiene un `.npmrc` con `include=dev` (O-1 del desarrollador). |
| `AMBIENTE` | `testing` | `produccion` | Fijo (DA-22) |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | `127.0.0.1` / `3306` | Fijo (H-06) |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Los de la base de testing | Los de la base de producción | El dueño, sin pasar los de producción al técnico |
| `PUBLIC_BASE_URL` | Dirección del sitio de testing | Dirección pública vigente | El dueño |
| `DIAGNOSTICO_TOKEN` | Un texto aleatorio | **Otro** texto aleatorio | El técnico los genera y se los pasa al dueño (aprobado en QA-22) |

Configuración en Hostinger, igual en los dos sitios salvo la rama: Node 24, comando de instalación `npm install` y archivo de entrada `dist/server/index.js` (PRO-01). **El panel no tiene campo para el comando de build** (H-07): el `package.json` compila en el `postinstall`, que npm corre al terminar `npm install`. Se descartó subir `dist` al repositorio: obligaría a compilar a mano antes de cada *push*, y un olvido publicaría código viejo sin aviso. **Testing** con despliegue automático. **Producción sin despliegue automático**: publica el dueño con **Redeploy** (QA-21, DA-14).

**Regla de la rama `produccion`:** como Redeploy publica el **último *commit*** de la rama conectada (H-20), y guardar variables en producción también vuelve a desplegar, la rama `produccion` solo recibe una versión cuando el técnico le pide al dueño que la publique. Así, guardar una variable no publica por sorpresa una versión que el dueño todavía no decidió publicar.

**Plan B, si el panel no permite apagar el despliegue automático solo para producción (VP-11):** se mantiene la decisión del dueño con la misma regla. El técnico hace el *merge* a `produccion` **solo cuando el dueño le dice "publicá"**, y ese *merge* publica. El control sigue siendo del dueño, pero no se ejerce con el botón: se ejerce con la orden. La otra opción documentada, desconectar el repositorio del sitio, impide volver a publicar desde GitHub, así que se descarta. El dueño aceptó este plan B (QA-33).

### 9.3 Quién hace qué

| Tarea | Quién | Cuándo | Procedimiento |
|-------|-------|--------|---------------|
| Crear los dos sitios, sus bases, sus variables y su cron | Dueño (con el técnico al lado o por llamada, si lo desea) | Una vez, al comenzar la prueba técnica | PRO-01 a PRO-05 |
| Desplegar en testing | Técnico, con un *push* a `testing` | Cuando haga falta | — (automático, H-07) |
| Probar una versión en testing | Técnico, y el dueño si quiere verla antes | Antes de cada publicación en producción | §9.4 |
| Dejar lista una versión para producción | Técnico, con un *merge* del mismo *commit* a `produccion`, y aviso al dueño | Cuando la versión pasó testing | §9.4 |
| Copia manual antes de publicar una versión con migraciones | Dueño | Antes de publicar, cuando el técnico lo avise | PRO-08 |
| **Publicar en producción** | **Dueño**, con **Redeploy** en el panel (QA-21) | Cuando el dueño decida (QA-25). Se recomienda hacerlo con el local cerrado o sin pedidos en curso, porque publicar reinicia el sitio (RNF-11). | PRO-13 |
| Revisar un build fallido o los logs | Dueño, que le pasa al técnico capturas o el archivo de logs | Cuando el técnico lo pida (§9.4) | PRO-09 |
| Conectar el dominio propio y activar SSL | Dueño | Cuando el dominio esté listo | PRO-06 |
| Preparar la carga inicial de producción (nombre, usuario y PIN temporal del primer gerente, que define el dueño) | Técnico, con los datos que le pasa el dueño | Solo en la versión de la puesta en marcha (DA-18) | DA-18 |
| Publicar la puesta en marcha y hacer el primer ingreso del gerente, en un solo paso | Dueño y gerente | Una vez | PRO-10, PRO-11 |
| Copia mensual (solo producción) | Gerente | Una vez por mes | PRO-07 |
| Reiniciar un sitio | Dueño | Solo si el técnico lo pide | PRO-12 |

### 9.4 Verificación de una versión

1. **Local** (técnico): `npm ci`, `npm run build` y todas las pruebas, en limpio, con Node 24, `NODE_ENV=production` y una base del mismo motor y versión que el hosting (DA-21).
2. ***Push* a `testing`.** En `/api/diagnostico` del sitio de testing, el técnico verifica que:
   - el *commit* que figura es el que subió (H-22). Solo si figura `desconocido`, la huella coincide con `npm run huella` en ese *commit*;
   - las migraciones nuevas figuran como aplicadas;
   - no aparecen errores nuevos;
   - `/api/salud`, `/app` y `/carta` responden.

   Después prueba en el sitio los recorridos que cambió la versión. Si a los 30 minutos sigue el *commit* anterior (el tiempo máximo de un despliegue trabado, H-07), el build falló: el técnico le pide al dueño la captura y el log (PRO-09).
3. **Versión lista para producción:** el técnico hace *merge* del **mismo *commit*** a `produccion`. Como producción no tiene despliegue automático, todavía no se publica. El técnico le avisa al dueño qué cambia y si trae migraciones. Si trae, el dueño hace antes la copia manual (PRO-08).
4. **Publicación:** el dueño toca **Redeploy** en el sitio de producción (PRO-13), en el momento que elija (QA-25).
5. **Verificación en producción:** el técnico hace los mismos controles del paso 2 en el diagnóstico de producción, sin cargar datos de prueba, y confirma al dueño.
6. **Para volver atrás:** el técnico revierte el *commit* en git y lo pasa por `testing` y `produccion`, y el dueño publica otra vez (Hostinger no permite elegir un *commit* anterior, H-07). Como las migraciones solo agregan (DA-15), la versión anterior del código funciona con la base nueva. La excepción es la 2.0.0 (migración 0003): no se vuelve a la 1.x, y si la 2.0.0 falla en testing se corrige hacia adelante (DA-25).

## 10. Operación

### 10.1 Logs y diagnóstico

- Logs en formato JSON por la consola (H-11): request, código de respuesta, duración y errores con su traza. No se registran contraseñas ni tokens. Solo los ve el dueño en hPanel (PRO-09).
- Como el técnico no ve esos logs, el registro duradero de qué pasó es la **auditoría** (§6.4). Los errores 5xx también se guardan en `error_servidor`, que se borra a los 90 días y se ve en la página de diagnóstico (DA-19).

### 10.2 Respaldo (RNF-12)

Las copias que importan son las de la **base de producción**. La base de testing tiene datos inventados y no se respalda aparte.

| Copia | Quién | Retención | Cómo |
|-------|-------|-----------|------|
| Diaria automática de Hostinger | Hostinger | 7 días | Automática (H-12) |
| Semanal automática de Hostinger | Hostinger | 6 semanas | Automática (H-12) |
| **Mensual**, descargada fuera del hosting | Gerente | La que decida el dueño (se recomienda conservar todas) | PRO-07: descarga de la base en `.sql.gz` desde hPanel, guardada en la computadora del gerente y en una segunda ubicación (por ejemplo, un *pendrive* o una nube personal) |
| Manual antes de un pase a producción con migraciones | Dueño | La de Hostinger | PRO-08 |

La restauración de una copia la hace el dueño desde hPanel, guiado por el técnico. Restaurar reemplaza toda la base: si se hace durante una jornada abierta, se pierde lo cargado desde la copia. Por eso nunca se restaura en horario operativo, salvo que la base sea inutilizable.

### 10.3 Tareas programadas (cron, en UTC)

| Tarea | Sitio | Frecuencia | Qué hace |
|-------|-------|------------|----------|
| Limpieza (`cl.js`) | Los dos | Diaria, a las 12:00 UTC (09:00 en Argentina): `0 12 * * *` | Borra sesiones vencidas, intentos de login de más de 30 días y errores de más de 90 días. Registra su ejecución en `cron_ejecucion`. |
| Precalentamiento | Ninguno | — | **No hace falta** (VP-02, §11.1): después de estar detenida, el primer pedido tardó 3,1 s, por debajo de los 5 s del criterio. Si en producción cambia, se agrega con su propio script corto en la raíz (H-25). |

Las tareas las configura el dueño (PRO-05). El técnico verifica que corren en la página de diagnóstico de cada sitio. Cada tarea es un archivo aparte en la raíz, de nombre corto, porque el comando del cron no puede pasar de 255 caracteres y el panel no deja pasar argumentos (H-25). Una prueba automática controla que el comando completo, con el dominio de cada sitio, entre en el límite.

### 10.4 Salud

`GET /api/salud` responde 200 si la app está viva y la base responde. No muestra datos internos.

### 10.5 Recursos compartidos del plan

El plan aloja también **otros sitios del dueño**, que comparten la memoria, los procesos y los inodos con testing y producción (H-13).

- **Inodos:** el 2026-11-28 estaban al **55 %** (329.324 de 600.000), con testing recién desplegado y sin producción. Es el único recurso con uso alto. El técnico pide el valor de **Uso de recursos** después de varios despliegues de testing y después de crear producción. Si sube con cada despliegue, puede ser que queden copias viejas de `node_modules` en `hbuilds/`. En ese caso se consulta a Hostinger antes de borrar nada.
- **Procesos e hilos:** se miden en VP-05 con los otros sitios del dueño funcionando. Si el margen es chico, se reduce `UV_THREADPOOL_SIZE` (DA-19).

## 11. Prueba técnica inicial (verificaciones de plataforma)

Antes de construir las funcionalidades, el **desarrollador** (QA-20) despliega en el sitio de testing un esqueleto mínimo: Express + Kysely + una tabla + una pantalla React + `/carta` + `/api/diagnostico`. Las verificaciones se hacen en **testing**. Las que se indican para producción (VP-07, VP-08, VP-10 y VP-11) se hacen **al crear producción**, que el dueño posterga hasta que haya en testing una versión funcional (DA-20). Producción todavía no tiene datos reales en ese momento. Con él se confirma lo que la documentación de Hostinger no dice. Si alguna verificación falla, se revisa la decisión indicada antes de seguir.

| ID | Verificación | Ejecuta | Qué se devuelve | Criterio de aceptación | Decisión que depende |
|----|--------------|---------|-----------------|------------------------|----------------------|
| VP-01 | Límites reales del plan Business (RAM, CPU, procesos, tamaño de la base, cantidad de apps Node.js y de tareas cron). | Dueño (PRO-04) | Captura de la página de recursos del plan | Alcanzan para **dos** apps Node.js (testing y producción) y tres tareas cron. | DA-01, DA-20, §10.3 |
| VP-02 | Arranque en frío: cuánto inactivo tiene que estar la app para que la detengan y cuánto tarda el primer request. | Técnico, desde afuera | Mediciones | Primer request en menos de 5 s. Si tarda más, se activa el precalentamiento (§10.3). | RNF-05, RNF-06 |
| VP-03 | Motor y versión de la base: columnas generadas con índice `UNIQUE`, tipo `JSON` y `SELECT … FOR UPDATE`. Permisos por tabla para el usuario de la base. | Técnico (versión, en el diagnóstico). Dueño (permisos, en hPanel). | Versión. Captura de los permisos disponibles. | **MySQL 8.0.16 o superior, o MariaDB 10.6 o superior** (O-2 del desarrollador). La base local y la de las pruebas automáticas pasan a usar ese mismo motor y versión. | §6.2, §6.4, DA-06 |
| VP-04 | Express sirve los archivos estáticos de `dist/web` y `/api` desde la misma app Node.js. El build corre en el `postinstall` (H-07). | Técnico | — | El despliegue termina sin "Entry file not found", y la app interna y la API responden desde el mismo dominio. Primer intento fallido por falta de build (OD-01); corregido con el `postinstall`. | DA-01, §9.2 |
| VP-05 | Carga: 6 dispositivos operando, todos con actualización automática cada 30 s (la tablet de cocina y los celulares con los listados) y 60 accesos simultáneos a `/carta`, con un pool de 5 conexiones a MySQL. | Técnico, desde afuera, sobre el sitio de testing y fuera del horario operativo (comparte recursos con producción). | Mediciones | Sin errores 503. Operaciones en menos de 2 s y carta en menos de 3 s, con la red limitada a 4G en el navegador. Hilos del proceso (en el diagnóstico) con margen frente al límite del plan; si es chico, se reduce `UV_THREADPOOL_SIZE`. Si Hostinger frena muchas conexiones desde una sola IP, se repite desde dos redes. | RNF-05 a RNF-07, H-04 |
| VP-06 | La tarea cron ejecuta un script Node.js (`cl.js`) que se conecta a la base, con las variables del sitio (H-25). | Dueño (configura, PRO-05). Técnico (verifica en el diagnóstico). | — | La limpieza aparece en `cron_ejecucion`. | §10.3 |
| VP-07 | El certificado SSL está activo y se renueva solo. | Dueño (PRO-06). Técnico (verifica desde afuera). | — | Dirección pública con HTTPS sin advertencias en Chrome Android y Safari iOS: primero el dominio temporal, y después el propio. | RNF-09 |
| VP-08 | Las migraciones al arrancar funcionan después de un despliegue desde GitHub. La marca de ambiente detiene la app si `AMBIENTE` no coincide con la base. | Técnico (en los dos sitios). Para probar la marca, el dueño cambia `AMBIENTE` a propósito en el sitio de testing y lo vuelve a su valor. | — | El diagnóstico muestra la migración aplicada. Con la marca cambiada, la app no arranca y el log lo explica. | DA-15, DA-22 |
| VP-09 | La actualización automática en la tablet fija de la cocina (desde la 2.0.0 no hay tablet de barra): sigue funcionando con la pantalla encendida durante horas y retoma al volver de una pantalla apagada. | Técnico, con las tablets del local | — | Cambios visibles en 30 s o menos, durante una jornada simulada de 6 horas. La pantalla no se apaga con la pantalla de comandas abierta (Wake Lock, §7.1). | RF-COM-10, RNF-05 |
| VP-10 | Vistas previas de *pull requests*: **ya no se hace la prueba** (DA-23). Solo se comprueba que la opción quedó desactivada en los dos sitios. | Dueño (captura del menú ⋮ de cada sitio, 06 PRO-01, paso 8) | Capturas | La opción figura desactivada en los dos sitios. **Testing: hecho** (2026-11-28, confirmado por el dueño). Producción: al crearlo. | DA-23 |
| VP-11 | Despliegue automático de producción: si se puede apagar **solo** para el sitio de producción y dónde (H-20). Con el despliegue automático apagado, comprobar que (a) un *merge* a `produccion` no publica, (b) **Redeploy** publica el último *commit* de `produccion` y (c) guardar una variable publica ese mismo *commit*. Se hace al crear producción, antes de la puesta en marcha y antes de agregar el juego de datos de producción (DA-18, DA-20). | Dueño (busca la opción y toca Redeploy, con capturas). Técnico (hace los *merges* y mira el *commit* en el diagnóstico). | Capturas y el *commit* que muestra el diagnóstico después de cada paso | Se cumplen (a), (b) y (c). Si no se puede apagar solo para producción, rige la alternativa de §9.2. | DA-14, §9.2 |
| VP-12 | Tiempo de respuesta de los reportes de la segunda entrega (RF-REP-07 a 09) con muchos datos. | Desarrollador: en su máquina, con MariaDB 11.8.9 y datos inventados de **1 y 3 años**; y en testing, fuera del horario operativo. | Mediciones | Historial de "este año" por día y por semana, y ventas por día de un mes: **menos de 3 s** en testing, con la red limitada a 4G en el navegador. | DA-27, §6.5 |

### 11.1 Estado al 2026-11-29

Detalle y evidencia en los [resultados de la prueba técnica](../exchanges/resultados_prueba_tecnica_beer_house.md).

| VP | Estado | Resultado |
|----|--------|-----------|
| VP-01 | **Relevado en parte** | Límites del plan en H-13 (OD-10). Alcanzan para dos apps. Faltan la cantidad de tareas cron y el tamaño máximo de una base. Vigilar los inodos (55 %, §10.5). Al arrancar, la app usa 11 hilos y 97 MB: con dos sitios, unos 22 de los 120 procesos e hilos del plan. |
| VP-02 | **Cumple** | Con la app detenida por Hostinger, el primer pedido tardó 3,1 s y los siguientes 0,3 s ([avance de la 2.0.0](../exchanges/avance_version_2_0_beer_house.md), §6). No hace falta el precalentamiento (§10.3). No se pudo saber cuánto tiempo inactiva tiene que estar para que la detengan. |
| VP-03 | **Cumple** | MariaDB 11.8.9 (H-23). Las 47 pruebas pasan contra MariaDB 11.8.9 local. Faltan los permisos por tabla (captura del dueño). |
| VP-04 | **Cumple** | `/app`, `/api` y `/carta` responden desde el mismo dominio, en unos 0,3 s, con el build en el `postinstall`. |
| VP-05 | **Cumple en la parte del servidor** | 3 rondas de 60 pedidos simultáneos a `/carta` más 6 a `/api/salud`: ningún 503; carta con mediana de 0,7 a 1,6 s y máximo de 1,8 s; 11 hilos y 120 MB. Faltan las operaciones con sesión de 6 dispositivos y la red limitada a 4G: se miden en la prueba del dueño. |
| VP-06 | **Cumple en testing** | La limpieza corrió el 2026-11-29 a las 12:00:03 UTC, con resultado OK ([respuesta del desarrollador al pedido de la 2.0.0](../exchanges/respuesta_pedido_version_2_0_beer_house.md)). Falta configurarla en producción (PRO-05). |
| VP-07 | **Cumple en parte** | HTTPS válido con `Strict-Transport-Security` en el dominio temporal de testing. Faltan Chrome Android, Safari iOS, producción y el dominio propio. |
| VP-08 | **Cumple en parte** | En testing, la migración corrió al arrancar y la marca quedó en `testing`. Falta cambiar `AMBIENTE` a propósito, y repetirlo en producción. |
| VP-09 | Pendiente | Fecha a definir por el dueño. |
| VP-10 | **Cumple en testing** | Vistas previas desactivadas. Producción, al crearlo. |
| VP-11 | Pendiente | Al crear producción. |
| VP-12 | Pendiente | Con la segunda entrega. |

## 12. Estrategia de pruebas

| Nivel | Qué cubre | Herramienta |
|-------|-----------|-------------|
| Unitarias de dominio | Totales y descuentos combinados, con sus bases y el redondeo al centavo (RN-16, 04 §3); división en partes iguales con resto, en centavos y en pesos (RF-ATE-09); efectivo esperado sin lo anulado; transiciones de estado de la cuenta, el ítem y la jornada; matriz de permisos. | Vitest |
| Integración | Cada servicio contra una base MySQL real: transacciones, restricciones únicas (incluidas las de descuentos), conflictos de §7.2, idempotencia de pedidos, cobro con varios medios, reapertura con anulación de pagos y descuentos (RN-18), contraseña temporal. Carga inicial: crea los datos de 04 §5 según el ambiente, corre una sola vez y no hace nada sobre una base con datos. Configuración: rechaza valores fuera de rango y audita el cambio. | Vitest + MySQL de prueba |
| Saldo y crédito (2.0.0) | La función de DA-24 con los ejemplos de 02 CU-22 2b ($ 30.000 consumidos, $ 25.000 pagados, 10 % sobre la cuenta: se cobran $ 2.000, o se devuelven $ 3.000 si ya estaba todo pagado), pagos parciales, ítems anulados con devolución y a cuenta, descuentos a cuenta (con el ejemplo de QA-36: se devuelven $ 4.000 y el cliente recupera sus $ 5.000), separación de un ítem con descuento (el ejemplo de las empanadas de QA-37: $ 333,33 y $ 666,67), anulación de pagos, corrección del medio y reapertura. En cada caso se comprueba que ventas = Σ medios de caja − Σ devoluciones (04 §3) y que ninguna cuenta Cerrada queda con crédito. | Vitest |
| Growlers | Venta de mostrador de punta a punta en una transacción (con reintento por la clave), un ítem por tipo de envase, préstamos y su anulación parcial, devolución y pérdida simultáneas, deshacer, inventario derivado con altas, bajas y pérdidas, búsqueda por nombre sin mayúsculas ni acentos, y los reportes sin las ventas de mostrador en el ticket. | Vitest + MariaDB 11.8.9 |
| Migración 0003 | Sobre una base de testing con datos de la 1.x: borra solo los datos de operación, conserva la carta y los usuarios, pasa los usuarios Barman a Mozo y cierra sus sesiones. Sobre una base con jornadas y otro ambiente: no cambia nada y la app no arranca. Sobre una base vacía: deja el modelo de la 2.0.0 y la carga inicial corre después. | Vitest + MariaDB 11.8.9 |
| Concurrencia | Dos aperturas simultáneas de la misma mesa, preparar un ítem que se acaba de anular, y los tres casos que suma RNF-08 en la 2.0.0: dos pagos del mismo ítem, dos cierres de la misma cuenta y dos entregas de la misma bebida de la franja. | Pruebas de integración en paralelo |
| Punta a punta | Recorrido de una noche (03 §1): abrir jornada, mesa, pedido con bebidas "Ya entregado" y otro con una bebida para la franja, comanda de cocina (con la actualización automática), entrega, "Cobrar este pedido", pago parcial, cierre con descuento sobre la cuenta, cierre de jornada con arqueo. En el tamaño de pantalla de un celular. | Playwright |
| Build | Lo mismo que hace Hostinger: `npm install` en una copia limpia, con `NODE_ENV=production`, que compila en el `postinstall`; y que exista `dist/server/index.js`. Antes de cada *push* a `testing` o `produccion` (DA-21). | `npm run verificar` |

## 13. Puntos abiertos de arquitectura

| ID | Tema | Pregunta o acción | Mientras tanto |
|----|------|-------------------|----------------|
| PA-01 | Dominio | El dominio está en trámite (QA-01), sin fecha estimada (QA-24). Falta su nombre para `PUBLIC_BASE_URL`, el certificado y el QR. | Se trabaja con el dominio temporal (DA-20). El QR no se imprime hasta conectar el dominio propio (DA-17). |
| PA-06 | Plataforma | Quedan verificaciones pendientes o en parte (estado en §11.1). VP-03 y VP-04 se cumplen. Las de producción esperan a que exista ese sitio (DA-20). | Las decisiones afectadas están señaladas en §11. |

### 13.1 Puntos resueltos

| ID | Resolución | Versión |
|----|------------|---------|
| PA-02 | El respaldo queda en 7 días, más la copia mensual del gerente (QA-02, RNF-12, §10.2). | 1.1.0 |
| PA-03 | Actualización automática cada 30 s en cuatro pantallas (QA-05, RF-COM-10, §7.1). | 1.1.0 |
| PA-04 | Redondeo de la división definido (QA-06, RF-ATE-09, §7.6). | 1.1.0 |
| PA-05 | Volúmenes confirmados (QA-03, 04 §4, §6.5). | 1.1.0 |
| PA-07 | Operación sin acceso al panel: el dueño publica producción a mano (QA-21), aprueba el diagnóstico (QA-22), crea ya los dos sitios (QA-24), publica en cualquier horario (QA-25) y define la contraseña del primer gerente (QA-31). | 1.4.0 |
| PA-09 | El desarrollador confirma las tecnologías sin cambios (QA-19) y hace la prueba técnica (QA-20), en dos fases: esqueleto sin depender del panel, y verificaciones con los sitios creados. Los resultados van a `exchanges/resultados_prueba_tecnica_beer_house.md`. | 1.5.0 |
| PA-08 | Las vistas previas de *pull requests* se pueden desactivar por sitio desde el panel (OD-06). Se desactivan en los dos sitios y no hace falta la prueba de VP-10 (DA-23). | 1.6.0 |
| PA-10 (reglas de dinero) | Las reglas de dinero de la 2.0.0 quedan definidas por el dueño ([respuestas de la ronda 6](../exchanges/respuestas_arquitectura_ronda6_beer_house.md)): producción sin datos (QA-35); al anular un ítem pagado se devuelve lo pagado menos su descuento a cuenta (QA-36); el descuento se reparte al separar un ítem (QA-37); no se anula un pago con ítems anulados o con descuento a cuenta, y se agrega "Corregir el medio de pago" (QA-38). | 2.1.0 |
| PA-10 | QA-39: la comanda de cocina agrupa las partes de un ítem por estado y avisa las anulaciones con el estado previo, salvo las de ítems ya entregados ([entrega de prototipos 3](../exchanges/entrega_prototipos3_diseno_beer_house.md), §3, aprobada por el dueño). | 2.2.0 |
| PA-11 | QA-40: al reabrir una cuenta que queda sin mesa y sin nombre, o con un nombre en uso, el gerente escribe un nombre, con una sugerencia ([respuestas del analista](../exchanges/respuestas_analista_mesas_con_nombre_beer_house.md), aceptado por el dueño). | 2.5.1 |
