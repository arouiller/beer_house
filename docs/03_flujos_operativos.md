# Juan Griego Beer House — Flujos operativos

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-27 | Claude (analista funcional)  | Versión inicial: noche típica, atención en mesa y barra, ciclo de vida de cuenta, ítem y jornada. |
| 1.1.0   | 2026-11-27 | Claude (analista funcional)  | El cobro lo hace quien atiende (P-02), con descuento de cortesía opcional (P-06). Movimientos de caja pasan a obligatorios (P-04). Actualiza diagramas y tabla de pantallas. |
| 1.2.0   | 2026-11-27 | Claude (analista funcional)  | Por P-14 (hosting compartido) no hay avisos automáticos: los diagramas de atención muestran la actualización manual y se agrega la sección 8, sobre cómo trabajar sin actualización automática. La cuenta de barra usa un nombre amistoso (P-05). |
| 1.3.0   | 2026-11-27 | Claude (analista funcional)  | Aplica QA-05 (P-15): actualización automática cada 30 segundos en comandas de barra y cocina y en el listado de mesas. Se ajustan los diagramas de §2 y §3, la tabla de §7 y §8, que pasa a describir cómo se actualizan las pantallas. |
| 1.4.0   | 2026-11-27 | Claude (analista funcional)  | El listado de cuentas de barra también se actualiza solo (§3, §7, §8). §1: sesión por persona en las tablets fijas (QA-11, RN-19). §4: se quitan las marcas de "deseable" según QA-15. |
| 1.5.0   | 2026-11-28 | Claude (analista funcional)  | Aplica QA-28: regla operativa de pantalla siempre encendida en las tablets fijas durante el servicio (§1, §8). |
| 1.6.0   | 2026-11-28 | Claude (analista funcional)  | Aplica D-1: el cocinero no cobra (§2, §7). Aplica D-2: el listado de mesas del gerente en notebook usa el diseño del celular en la primera versión (§7). |
| 1.7.0   | 2026-11-28 | Claude (analista funcional)  | Aplica DV-01: nota en §5 sobre los ítems sin entregar de una cuenta cobrada. |
| 1.8.0   | 2026-11-28 | Claude (analista funcional)  | Resuelve P-18 (opción C): franja "Para entregar" en §5 y en las pantallas de listado de mesas y de cuentas de barra de §7 (RF-COM-11). |
| 2.0.0   | 2026-11-29 | Claude (analista funcional)  | Cambio de operatoria decidido por el dueño (01 P-19 a P-22). §1: sin barman ni tablet de barra. §2 reescrita: atención en mesa con bebidas "Ya entregado", pagos a cuenta y cierre. §3 reescrita: los tres escenarios de bebidas y la cuenta de barra, que se opera igual que la mesa. §4: la cuenta pasa a Cerrada con cierre manual. §5: nuevo ciclo del ítem, con bebidas sin estados de preparación y anulación en cualquier estado; nueva §5.1, pago de un ítem. §6: devoluciones. §7: pantallas sin comandas de barra, con pago, cierre y franja "Para preparar en barra". §8: actualización sin barra. |
| 2.1.0   | 2026-11-29 | Claude (analista funcional)  | Aplica DV-07 y QA-38, decididos por el dueño: §4 suma "Cerrar sin consumo" por el Mozo o el Gerente; §7 suma "Corregir medio de pago" y "Cerrar cuenta sin consumo" en el detalle de cuenta. §5.1: anular un pago no se permite si sus ítems cambiaron después, y el descuento se reparte al separar un ítem (QA-37). |
| 2.2.0   | 2026-11-29 | Claude (analista funcional)  | §7: el inicio de sesión es con PIN y avisa si el usuario está bloqueado (01 P-23, RN-25). |
| 2.3.0   | 2026-11-29 | Claude (analista funcional)  | §7: la pantalla de reportes suma, para la segunda entrega, ventas y detalle por día e historial de rendimiento (01 P-24). |
| 2.4.0   | 2026-12-03 | Claude (analista funcional)  | Mesas con nombre y alias (01 P-25). "Cuenta de barra" pasa a "mesa con nombre" en todo el documento, salvo en el historial. §3.3: la mesa con nombre sirve también para grupos sin mesa, se asigna a una mesa numerada libre y lleva el nombre como alias; el diagrama suma la asignación. §7: alias en el listado de mesas y acciones nuevas en el detalle de cuenta. |
| 2.4.1   | 2026-12-03 | Claude (analista funcional)  | §7: el alias de una mesa numerada es 01 RF-ATE-11, no RF-ATE-10. Sin cambios de significado. |
| 2.5.0   | 2026-12-20 | Claude (analista funcional)  | Venta de growlers y préstamo de envases (01 P-26). Nueva §3.4, con la venta en el mostrador o en una cuenta, un diagrama de secuencia y el ciclo de vida de un préstamo. §7: pantallas Venta de mostrador y Growlers prestados, y reporte de growlers. |

---

Los diagramas están en Mermaid y se ven directamente en GitHub, VS Code y la mayoría de los visores de Markdown.

## 1. Una noche típica

```mermaid
flowchart TD
    A[19:00 Llegada del personal] --> B[Cada usuario inicia sesión y elige rol]
    B --> C[Gerente abre la jornada con el efectivo inicial]
    C --> D[Gerente o mozo ajustan disponibilidad de variedades]
    D --> E[19:30 Apertura al público]
    E --> F[Atención en mesas y barra<br/>pedidos, bebidas servidas en el momento,<br/>comanda de cocina, pagos a cuenta, entregas]
    F --> G[02:00 Cierre al público]
    G --> H[Se cierran o anulan las cuentas que quedan abiertas]
    H --> I[Gerente cierra la jornada con arqueo]
    I --> J[Fin de la jornada]
```

Puntos de atención:

- La jornada se identifica por su fecha de apertura: lo cobrado a la 01:30 del viernes pertenece a la jornada del jueves (RN-03).
- Una misma persona puede abrir la jornada como Gerente y luego cambiar a Mozo para atender (S-01).
- Desde la versión 2.0.0 hay un solo rol de atención, el Mozo, que atiende mesas y barra y prepara las bebidas (01 P-19).
- En la tablet fija de cocina, cada persona inicia sesión con su propio usuario al tomar el puesto. Si cambia la persona durante la noche, la anterior cierra sesión y la nueva entra con la suya (RN-19).
- Antes de la apertura, la tablet fija de cocina se deja **enchufada y con la pantalla siempre encendida** (apagado automático desactivado) durante todo el servicio. Con la pantalla apagada o bloqueada no se actualiza, y los pedidos nuevos no se ven hasta volver a encenderla (S-04, QA-28). En la barra no hay tablet fija (01 P-20).

## 2. Atención en mesa

Lo más común es que el mozo cargue las bebidas **en el momento** y las sirva él mismo, y que el cliente pague por adelantado lo que pide (01 P-20, P-22).

```mermaid
sequenceDiagram
    actor C as Cliente
    actor M as Mozo
    participant S as Sistema
    actor K as Cocinero

    C->>C: Escanea el QR y mira la carta
    C->>M: Pide 2 pintas IPA y 1 hamburguesa
    M->>S: Abre cuenta en mesa libre
    M->>S: Carga el pedido y confirma con "Ya entregado" marcado
    S-->>S: Pintas Entregadas · hamburguesa Pendiente
    opt El cliente paga en el momento
        M->>S: "Cobrar este pedido" (uno o varios medios)
        S-->>S: Ítems pagados · cuenta sigue abierta
    end
    M->>C: Tira y sirve las pintas
    S-->>K: Actualización automática (≤ 30 s): comanda nueva, 1 hamburguesa
    K->>S: En preparación → Listo
    S-->>M: Actualización automática (≤ 30 s): mesa 4 con ítems listos
    M->>C: Entrega la hamburguesa
    M->>S: Marca entregado
    Note over C,M: Pueden repetirse más pedidos (rondas), pagados en el momento o no
    C->>M: Se van
    M->>S: Consulta la cuenta y divide el saldo (informativo)
    opt Cortesía
        M->>S: Aplica descuento sobre la cuenta con motivo
    end
    M->>S: Cierra la cuenta: cobra el saldo, si queda, y devuelve el crédito, si hay
    S-->>S: Cuenta cerrada, mesa libre
```

Pueden registrar pagos y cerrar cuentas el gerente y el mozo (RN-17): normalmente lo hace quien atiende la mesa, pero puede hacerlo otro. El cocinero no cobra.

Si la mesa no paga por adelantado, todo queda sin pagar y se cobra al cerrar, como en las versiones anteriores. Si cada persona paga lo suyo, se registra un pago por persona con sus ítems (CU-16 3b).

## 3. Bebidas y barra

### 3.1 Los tres escenarios de bebidas

| Escenario | Qué pasa | Qué hace el mozo en el sistema |
|-----------|----------|--------------------------------|
| **a. El cliente pide en la barra** | Una persona de una mesa va a la barra y pide una bebida. Se la sirven en el momento. | Abre la cuenta de su mesa (o la crea, si no tiene), carga la bebida con "Ya entregado" y confirma. Si paga en el momento, "Cobrar este pedido". Sirve. |
| **b. El mozo prepara su pedido** | El mozo toma el pedido en la mesa, va a la barra, lo prepara y lo lleva. | Carga el pedido con "Ya entregado" y confirma. Si pagan en el momento, "Cobrar este pedido". Prepara y sirve. |
| **c. Prepara otro mozo** | El mozo toma el pedido pero no sabe tirar cerveza. Otro mozo lo prepara y lo entrega. | Carga el pedido con "Ya entregado" **desmarcado**. La bebida aparece en la franja "Para preparar en barra". Otro mozo la prepara, la lleva y la marca Entregada desde la franja. |

La bebida se carga **en el momento**, al servirla (01 P-20).

### 3.2 Escenario c, paso a paso

```mermaid
sequenceDiagram
    actor C as Cliente
    actor M1 as Mozo que toma el pedido
    participant S as Sistema
    actor M2 as Mozo que tira

    C->>M1: Pide 2 pintas IPA
    M1->>S: Carga el pedido y desmarca "Ya entregado"
    S-->>S: 2 pintas IPA Pendientes en la franja "Para preparar en barra"
    opt El cliente paga en el momento
        M1->>S: "Cobrar este pedido"
    end
    M1-->>M2: Aviso de palabra (opcional, para no esperar la actualización)
    S-->>M2: Actualización automática (≤ 30 s): "Mesa 4: 2 pintas IPA · hace 1 min"
    M2->>M2: Tira las pintas
    M2->>C: Las lleva a la mesa
    M2->>S: Las marca Entregadas desde la franja
    S-->>S: Salen de la franja
```

Si dos mozos ven la misma bebida en la franja, se coordinan de palabra. El sistema acepta solo al primero que la marca Entregada y al segundo le informa que otro ya la entregó (RF-COM-12, RF-COM-09).

### 3.3 Mesa con nombre

La barra funciona con cuentas **individuales** por cliente sentado en la barra (Q-04, Q-15). Desde la 2.5.0 de 01 son **mesas con nombre**: cuentas sin mesa del salón, con un nombre que elige el mozo. Sirven también para un grupo que todavía no tiene mesa (01 P-25). Se operan **igual que una mesa numerada**: pedidos, bebidas "Ya entregado", pagos a cuenta, crédito y cierre manual (01 P-22).

Si el cliente o el grupo pasa a una mesa, el mozo **asigna la mesa con nombre a una mesa numerada libre**. La cuenta se lleva todo lo que tenía, y la mesa muestra su número con el nombre como alias ("Mesa 4 · Lucas"). Una mesa numerada también puede tener un alias que le pone el mozo. El nombre y el alias son temporales: desaparecen al cerrar la cuenta (01 RN-26).

```mermaid
sequenceDiagram
    actor C as Cliente en barra
    actor M as Mozo
    participant S as Sistema
    actor K as Cocinero

    C->>M: Pide una pinta
    M->>S: Abre una mesa con nombre: "Lucas"
    M->>S: Carga y confirma con "Ya entregado"
    M->>S: "Cobrar este pedido"
    M->>C: Sirve la pinta
    C->>M: Pide unas papas
    M->>S: Carga el pedido en la cuenta "Lucas"
    S-->>K: Actualización automática (≤ 30 s): comanda nueva, papas
    K->>S: Listo
    S-->>M: Actualización automática (≤ 30 s): "Lucas" con ítems listos
    M->>C: Entrega y marca entregado
    C->>M: Se pasa a una mesa
    M->>S: Asigna "Lucas" a la mesa 4, que está libre
    S-->>M: "Mesa 4 · Lucas", con la misma cuenta
    C->>M: Se va
    M->>S: Cierra la cuenta y cobra el saldo
    S-->>M: Mesa 4 libre y sin alias
```

### 3.4 Venta de growlers

El local vende cerveza para llevar en **growlers** de 2 litros (01 P-26). Lo habitual es que el cliente traiga su envase. Si no tiene, el local le **presta** uno, gratis y sin plazo, y anota su nombre y apellido. El growler lo llena quien lo vende, en el momento.

- **En el mostrador**, que es lo más común: una venta rápida solo de growlers, que se cobra en el acto y queda cerrada (01 RF-GRW-01).
- **En la cuenta de una mesa**: el growler es un ítem más, y el cliente se lo lleva al irse (01 RF-GRW-02).

En los dos casos, al confirmar, el sistema pregunta por cada growler si el envase es del cliente o prestado.

```mermaid
sequenceDiagram
    actor C as Cliente
    actor M as Mozo
    participant S as Sistema

    C->>M: Quiere un growler de IPA y no trajo envase
    M->>S: Venta de mostrador: 1 growler IPA, envase prestado a "Juan Pérez"
    M->>S: Cobra en el momento
    S-->>M: Venta cerrada y préstamo registrado
    M->>C: Llena el growler y se lo da
    Note over C,S: Días después
    C->>M: Vuelve con el envase prestado para llenarlo
    M->>S: Registra la devolución del préstamo de "Juan Pérez"
    M->>S: Venta de mostrador: 1 growler Honey, envase prestado a "Juan Pérez"
    S-->>M: Préstamo nuevo; los días se cuentan desde hoy
```

**Ciclo de vida de un préstamo de envase:**

```mermaid
stateDiagram-v2
    [*] --> Prestado: se vende un growler con envase del local
    Prestado --> Devuelto: el cliente trae el envase
    Prestado --> Perdido: no lo devuelve o lo devuelve roto
    Prestado --> [*]: se anula el ítem y el cliente no se llevó el envase
    Devuelto --> [*]
    Perdido --> [*]
```

- **Sin canje:** si el cliente trae el envase prestado para llenarlo, es una devolución más un préstamo nuevo (01 RN-27).
- **Pérdida:** se registra sin cobrarle nada al cliente, y el envase sale del inventario.
- **Seguimiento:** todos los mozos ven quién tiene envases y hace cuántos días (01 RF-GRW-07).

## 4. Ciclo de vida de una cuenta

```mermaid
stateDiagram-v2
    [*] --> Abierta: Abrir cuenta (CU-09)
    Abierta --> Abierta: Cargar pedido / pagar ítems / anular ítem o pago / descuento por ítem / mover de mesa
    Abierta --> PidioCuenta: Marcar "pidió la cuenta"
    PidioCuenta --> Abierta: Nuevo pedido
    Abierta --> Cerrada: Cerrar cuenta (CU-22)
    PidioCuenta --> Cerrada: Cerrar cuenta (CU-22)
    Abierta --> Anulada: Anular cuenta (Gerente, sin dinero cobrado)
    PidioCuenta --> Anulada: Anular cuenta (Gerente, sin dinero cobrado)
    Abierta --> Anulada: Cerrar sin consumo (Mozo o Gerente, sin ítems ni dinero)
    Cerrada --> Abierta: Reabrir (Gerente, jornada en curso, anula solo el cierre)
    Cerrada --> [*]
    Anulada --> [*]
```

"Pidió la cuenta" puede implementarse como una marca sobre la cuenta Abierta en lugar de un estado propio; queda a criterio del arquitecto.

La cuenta sigue Abierta, con la mesa ocupada, aunque no quede nada sin pagar. Se cierra a mano cuando el cliente se va (RF-COB-05). "Cerrada" reemplaza al estado "Cobrada" de las versiones anteriores.

## 5. Ciclo de vida de un ítem

El estado de preparación y entrega del ítem es independiente de si está pagado (§5.1).

```mermaid
stateDiagram-v2
    [*] --> Borrador: Agregado al pedido
    Borrador --> [*]: Quitado antes de confirmar
    Borrador --> Entregado: Confirmar bebida con "Ya entregado"
    Borrador --> Pendiente: Confirmar comida, o bebida sin "Ya entregado"
    Pendiente --> Entregado: Bebida: otro mozo la prepara y la entrega desde la franja
    Pendiente --> EnPreparacion: Comida: el cocinero la toma
    EnPreparacion --> Listo: Terminado
    Listo --> EnPreparacion: Corrección
    Listo --> Entregado: Entregado al cliente
    Pendiente --> Anulado: Anular (con motivo)
    EnPreparacion --> Anulado: Anular (con motivo)
    Listo --> Anulado: Anular (con motivo)
    Entregado --> Anulado: Anular (con motivo)
    Entregado --> [*]
    Anulado --> [*]
```

- El borrador vive solo en el dispositivo de quien carga el pedido hasta que se confirma; la cocina y la franja nunca ven ítems en borrador.
- Las bebidas no pasan por En preparación ni Listo (01 P-20).
- Cualquier mozo o el gerente puede anular un ítem en cualquier estado (RN-08, 01 P-21).
- Si la cuenta se cierra con ítems sin entregar, esos ítems siguen este ciclo hasta Entregado, con la marca "cerrada" en la comanda. Ya no se pueden anular (RN-10, DV-01). Cuando quedan Listos, el mozo los ve en la franja "Para entregar" de su listado, y no en la mesa (RF-COM-11).

### 5.1 Pago de un ítem

```mermaid
stateDiagram-v2
    [*] --> SinPagar: Confirmar pedido
    SinPagar --> Pagado: Registrar un pago (CU-16) o cobrar el saldo al cerrar (CU-22)
    Pagado --> SinPagar: Anular el pago (CU-23), si ningún ítem del pago se anuló ni tiene descuento a cuenta
    SinPagar --> AnuladoSinPagar: Anular ítem
    Pagado --> AnuladoPagado: Anular ítem
    AnuladoPagado --> [*]: Devolver en efectivo o dejar a cuenta (crédito)
    AnuladoSinPagar --> [*]
    Pagado --> [*]: Cerrar cuenta
```

- De un ítem con cantidad mayor que 1 se puede pagar o anular una parte: el sistema lo separa en dos ítems con la misma información (RF-COB-01, CU-13 1b). Si tiene descuento, lo reparte entre las dos partes en proporción a la cantidad (QA-37).
- Un medio de pago mal registrado se corrige sin anular el pago (CU-24), aunque sus ítems hayan cambiado (QA-38).
- Un descuento sobre un ítem sin pagar reduce lo que falta pagar. Sobre un ítem pagado, su importe queda como crédito de la cuenta (RF-COB-10).
- El crédito se usa como medio de pago "Crédito de la cuenta" en pagos posteriores, si el mozo lo elige, y lo que sobra se devuelve en efectivo al cerrar (RF-COB-14).

## 6. Ciclo de vida de la jornada

```mermaid
stateDiagram-v2
    [*] --> Abierta: Abrir jornada con efectivo inicial
    Abierta --> Abierta: Pagos / devoluciones / retiros y gastos de efectivo
    Abierta --> Cerrada: Cerrar con arqueo (sin cuentas abiertas)
    Cerrada --> [*]
```

## 7. Pantallas que se desprenden de los flujos

Todas las pantallas internas tienen un botón **"Actualizar"** grande y siempre visible, y muestran hace cuánto se actualizaron (RF-COM-06). La comanda de cocina y los listados de mesas y de mesas con nombre, con sus franjas, se actualizan además solos cada 30 segundos (RF-COM-10).

Lista orientativa para el diseñador. No es un diseño: indica qué necesita ver y hacer cada rol.

| Pantalla | Rol | Contenido principal |
|----------|-----|---------------------|
| Inicio de sesión y elección de rol | Todos | Usuario, PIN, roles disponibles. Aviso de usuario bloqueado (01 RN-25). |
| Listado de mesas | Mozo, Gerente | Mesas por sector con número y alias si tienen (01 RF-ATE-11), estado, total consumido, saldo pendiente, crédito si hay, aviso de ítems listos y "pidió la cuenta". En la notebook del gerente se usa el mismo diseño que en el celular en la primera versión (D-2). Arriba, dos franjas que solo aparecen cuando tienen algo: **"Para preparar en barra"**, con las bebidas pendientes que tiene que preparar algún mozo (RF-COM-12), y **"Para entregar"**, con los ítems listos de cuentas ya cerradas (RF-COM-11). |
| Mesas con nombre | Mozo, Gerente | Mesas con nombre abiertas (clientes de la barra y grupos sin mesa), con el mismo nivel de información y las mismas franjas, y el botón "Nueva mesa con nombre". |
| Detalle de cuenta | Mozo, Gerente | Ítems con estado y si están pagados o sin pagar; total consumido, pagado, crédito y saldo; pagos registrados. Acciones: agregar pedido, entregar, anular ítem, mover de mesa, cambiar el nombre o "Asignar a una mesa" (mesa con nombre), poner o cambiar el alias (mesa numerada), cobrar, anular pago, corregir medio de pago, descuento por ítem, dividir, cerrar cuenta, y "Cerrar cuenta sin consumo" cuando no hay ítems vigentes ni dinero cobrado (DV-07). |
| Toma de pedido | Mozo | Categorías, búsqueda, presentaciones, cantidad, observación, resumen del borrador. Al confirmar, la opción "Ya entregado" (marcada por defecto si hay bebidas). Después de confirmar, "Cobrar este pedido". |
| Comandas de cocina | Cocinero | Ítems por pedido, tiempo de espera, cambio de estado, ítems nuevos resaltados, avisos de anulación. Pensada para tablet fija y lectura a distancia. Desde la versión 2.0.0 no hay comandas de barra. |
| División del saldo | Mozo | Cantidad de personas y cuánto paga cada una del saldo pendiente. Solo informativa. |
| Pago | Gerente, Mozo | Ítems sin pagar con los del último pedido ya elegidos, cantidad a pagar de cada ítem, descuento por ítem con motivo, importe del pago, medios de pago (incluido "Crédito de la cuenta" si hay), importes, vuelto. |
| Cierre de cuenta | Gerente, Mozo | Resumen de la cuenta, aviso de ítems sin entregar, descuento sobre la cuenta con motivo, saldo a cobrar con sus medios, devolución en efectivo si corresponde. |
| Anulación de ítem | Mozo, Gerente | Motivo, cantidad a anular y, si el ítem está pagado, la elección entre "Devolver en efectivo" y "Dejar a cuenta". |
| Panel de jornada | Gerente | Estado de la caja, totales por medio, devoluciones en efectivo, cuentas abiertas con su saldo, movimientos de caja, abrir y cerrar jornada. |
| Movimiento de caja | Gerente | Tipo (retiro o gasto), importe, motivo; listado de movimientos de la jornada. |
| Arqueo | Gerente | Esperado, contado, diferencia por medio; observación. |
| Administración | Gerente | Usuarios, carta, mesas, medios de pago, QR. |
| Reportes | Gerente | Ventas, productos más vendidos, litros por variedad, y anulaciones, devoluciones y descuentos. En la segunda entrega: ventas por día, detalle por día e historial de rendimiento con gráficos (01 RF-REP-07 a 09). Growlers vendidos, envases y pérdidas (01 RF-REP-10). |
| Venta de mostrador | Mozo, Gerente | Growlers por variedad y cantidad, envase propio o prestado con el nombre y apellido del cliente, total, medios de pago y vuelto (01 RF-GRW-01). |
| Growlers prestados | Mozo, Gerente | Préstamos sin devolver, con cliente, envases, fecha y días que pasaron; búsqueda por nombre e historial del cliente; acciones "Devuelto" y "Perdido". Estado de los envases: total, prestados y disponibles, con altas y bajas (01 RF-GRW-04 a 07). |
| Carta QR | Cliente | Carta pública con precios, disponibilidad e identidad del local. |

## 8. Cómo se actualizan las pantallas

Con el hosting compartido (P-14) no hay actualización instantánea. Se resolvió con una actualización automática cada 30 segundos en las pantallas donde más importa (P-15, RF-COM-10):

| Pantalla | Cómo se actualiza |
|----------|-------------------|
| Comandas de cocina | Sola, cada 30 segundos. Los ítems nuevos aparecen resaltados (RF-COM-08). Se puede tocar "Actualizar" para no esperar. |
| Listado de mesas | Sola, cada 30 segundos: el mozo ve las mesas con ítems listos y las franjas "Para preparar en barra" y "Para entregar" sin hacer nada. |
| Listado de mesas con nombre | Sola, cada 30 segundos, con la misma información y las mismas franjas. |
| Detalle de cuenta y demás pantallas | Al abrirlas, al tocar "Actualizar" y después de cada operación propia. |

Situaciones que siguen requiriendo atención:

| Situación | Cómo se resuelve |
|-----------|------------------|
| La pantalla de la tablet fija de cocina se apagó o se bloqueó. | Mientras está apagada no se actualiza; al encenderla se actualiza en el momento. Para evitarlo, la tablet queda enchufada y con la pantalla siempre encendida (§1, QA-28). |
| Un pedido de cocina, un ítem listo o una bebida pendiente puede tardar hasta 30 segundos en verse. | Ante un pedido urgente, quien lo cargó o quien lo preparó avisa de palabra. |
| Dos mozos ven a la vez la misma bebida pendiente. | Se coordinan de palabra. Si los dos la marcan, el sistema acepta solo al primero (RF-COM-12). |
| Una pantalla muestra datos viejos (por ejemplo, una mesa libre que ya se ocupó, o un ítem que otro ya pagó). | El servidor valida cada operación con el estado vigente y rechaza la que no corresponde, explicando qué cambió (RF-COM-09, FA-DESACT). Así se evitan errores aunque la pantalla esté desactualizada. |
