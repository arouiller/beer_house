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

---

Los diagramas están en Mermaid y se ven directamente en GitHub, VS Code y la mayoría de los visores de Markdown.

## 1. Una noche típica

```mermaid
flowchart TD
    A[19:00 Llegada del personal] --> B[Cada usuario inicia sesión y elige rol]
    B --> C[Gerente abre la jornada con el efectivo inicial]
    C --> D[Gerente o barman ajustan disponibilidad de variedades]
    D --> E[19:30 Apertura al público]
    E --> F[Atención en mesas y barra<br/>pedidos, comandas, entregas, cobros]
    F --> G[02:00 Cierre al público]
    G --> H[Se cobran o anulan las cuentas que quedan abiertas]
    H --> I[Gerente cierra la jornada con arqueo]
    I --> J[Fin de la jornada]
```

Puntos de atención:

- La jornada se identifica por su fecha de apertura: lo cobrado a la 01:30 del viernes pertenece a la jornada del jueves (RN-03).
- Una misma persona puede abrir la jornada como Gerente y luego cambiar a Mozo para atender (S-01).
- En las tablets fijas de barra y cocina, cada persona inicia sesión con su propio usuario al tomar el puesto. Si cambia la persona durante la noche, la anterior cierra sesión y la nueva entra con la suya (RN-19).
- Antes de la apertura, las tablets fijas de barra y cocina se dejan **enchufadas y con la pantalla siempre encendida** (apagado automático desactivado) durante todo el servicio. Con la pantalla apagada o bloqueada no se actualizan, y los pedidos nuevos no se ven hasta volver a encenderla (S-04, QA-28).

## 2. Atención en mesa

```mermaid
sequenceDiagram
    actor C as Cliente
    actor M as Mozo
    participant S as Sistema
    actor B as Barman
    actor K as Cocinero

    C->>C: Escanea el QR y mira la carta
    M->>S: Abre cuenta en mesa libre
    M->>S: Carga y confirma pedido (2 pintas IPA, 1 hamburguesa)
    S-->>B: Actualización automática (≤ 30 s): comanda nueva, 2 pintas IPA
    S-->>K: Actualización automática (≤ 30 s): comanda nueva, 1 hamburguesa
    B->>S: En preparación → Listo
    S-->>M: Actualización automática (≤ 30 s): mesa 4 con ítems listos
    M->>C: Entrega las pintas
    M->>S: Marca entregado
    K->>S: En preparación → Listo
    S-->>M: Actualización automática (≤ 30 s): mesa 4 con ítems listos
    M->>C: Entrega la hamburguesa
    M->>S: Marca entregado
    Note over C,M: Pueden repetirse más pedidos (rondas)
    C->>M: Pide la cuenta
    M->>S: Consulta y divide la cuenta (informativo)
    opt Cortesía
        M->>S: Aplica descuento con motivo
    end
    M->>S: Cobra (uno o varios medios de pago)
    S-->>S: Cuenta cobrada, mesa libre
```

Pueden cobrar el gerente, el mozo y el barman (RN-17): normalmente cobra quien atiende la mesa, pero puede hacerlo otro de ellos. El cocinero no cobra.

## 3. Atención en barra

La barra funciona con cuentas **individuales** por cliente, que atiende el barman (Q-04, Q-15).

```mermaid
sequenceDiagram
    actor C as Cliente en barra
    actor B as Barman
    participant S as Sistema
    actor K as Cocinero

    C->>B: Pide una pinta
    B->>S: Abre cuenta de barra con nombre amistoso "Lucas"
    B->>S: Carga y confirma pedido
    B->>C: Sirve y marca entregado
    C->>B: Pide unas papas
    B->>S: Carga pedido en la cuenta "Lucas"
    S-->>K: Actualización automática (≤ 30 s): comanda nueva, papas
    K->>S: Listo
    S-->>B: Actualización automática (≤ 30 s): "Lucas" con ítems listos
    B->>C: Entrega y marca entregado
    C->>B: Pide la cuenta
    B->>S: Cobra
```

## 4. Ciclo de vida de una cuenta

```mermaid
stateDiagram-v2
    [*] --> Abierta: Abrir cuenta (CU-09)
    Abierta --> Abierta: Cargar pedido / anular ítem / mover de mesa
    Abierta --> PidioCuenta: Marcar "pidió la cuenta"
    PidioCuenta --> Abierta: Nuevo pedido
    Abierta --> Cobrada: Cobrar (CU-16)
    PidioCuenta --> Cobrada: Cobrar (CU-16)
    Abierta --> Anulada: Anular cuenta (Gerente)
    PidioCuenta --> Anulada: Anular cuenta (Gerente)
    Cobrada --> Abierta: Reabrir (Gerente, jornada en curso)
    Cobrada --> [*]
    Anulada --> [*]
```

"Pidió la cuenta" puede implementarse como una marca sobre la cuenta Abierta en lugar de un estado propio; queda a criterio del arquitecto.

## 5. Ciclo de vida de un ítem

```mermaid
stateDiagram-v2
    [*] --> Borrador: Agregado al pedido
    Borrador --> [*]: Quitado antes de confirmar
    Borrador --> Pendiente: Confirmar pedido
    Pendiente --> EnPreparacion: Barman o cocinero lo toma
    EnPreparacion --> Listo: Terminado
    Listo --> EnPreparacion: Corrección
    Listo --> Entregado: Entregado al cliente
    Pendiente --> Anulado: Anular (con motivo)
    EnPreparacion --> Anulado: Anular (con motivo)
    Listo --> Anulado: Anular (solo Gerente)
    Entregado --> Anulado: Anular (solo Gerente)
    Entregado --> [*]
    Anulado --> [*]
```

El borrador vive solo en el dispositivo de quien carga el pedido hasta que se confirma; los sectores nunca ven ítems en borrador.

Si la cuenta se cobra con ítems sin entregar, esos ítems siguen este ciclo hasta Entregado, con la marca "cobrada" en la comanda. Ya no se pueden anular (RN-10, DV-01). Cuando quedan Listos, el mozo o el barman los ve en la franja "Para entregar" de su listado, y no en la mesa (RF-COM-11).

## 6. Ciclo de vida de la jornada

```mermaid
stateDiagram-v2
    [*] --> Abierta: Abrir jornada con efectivo inicial
    Abierta --> Abierta: Cobros / retiros y gastos de efectivo
    Abierta --> Cerrada: Cerrar con arqueo (sin cuentas abiertas)
    Cerrada --> [*]
```

## 7. Pantallas que se desprenden de los flujos

Todas las pantallas internas tienen un botón **"Actualizar"** grande y siempre visible, y muestran hace cuánto se actualizaron (RF-COM-06). Las comandas de barra y cocina y los listados de mesas y de cuentas de barra se actualizan además solos cada 30 segundos (RF-COM-10).

Lista orientativa para el diseñador. No es un diseño: indica qué necesita ver y hacer cada rol.

| Pantalla | Rol | Contenido principal |
|----------|-----|---------------------|
| Inicio de sesión y elección de rol | Todos | Usuario, contraseña, roles disponibles. |
| Listado de mesas | Mozo, Gerente | Mesas por sector con estado, total, aviso de ítems listos, "pidió la cuenta". En la notebook del gerente se usa el mismo diseño que en el celular en la primera versión (D-2). Arriba, la franja "Para entregar" con los ítems listos de cuentas ya cobradas, solo cuando hay alguno (RF-COM-11). |
| Cuentas de barra | Barman, Gerente | Cuentas de barra abiertas, con el mismo nivel de información, y la misma franja "Para entregar" (RF-COM-11). |
| Detalle de cuenta | Mozo, Barman, Gerente | Ítems con estado, total, acciones: agregar pedido, entregar, anular, dividir, cobrar. |
| Toma de pedido | Mozo, Barman | Categorías, búsqueda, presentaciones, cantidad, observación, resumen del borrador. |
| Comandas de barra | Barman | Ítems por pedido, tiempo de espera, cambio de estado, ítems nuevos resaltados, avisos de anulación. |
| Comandas de cocina | Cocinero | Ídem, para cocina. Pensada para tablet fija y lectura a distancia. |
| División de cuenta | Mozo, Barman | Partes iguales o por ítems; resultado por persona. |
| Cobro | Gerente, Mozo, Barman | Total bruto, descuento de cortesía con motivo, total a cobrar, medios de pago, importes, vuelto. |
| Panel de jornada | Gerente | Estado de la caja, totales por medio, cuentas abiertas, movimientos de caja, abrir y cerrar jornada. |
| Movimiento de caja | Gerente | Tipo (retiro o gasto), importe, motivo; listado de movimientos de la jornada. |
| Arqueo | Gerente | Esperado, contado, diferencia por medio; observación. |
| Administración | Gerente | Usuarios, carta, mesas, medios de pago, QR. |
| Reportes | Gerente | Ventas, productos más vendidos, litros por variedad. |
| Carta QR | Cliente | Carta pública con precios, disponibilidad e identidad del local. |

## 8. Cómo se actualizan las pantallas

Con el hosting compartido (P-14) no hay actualización instantánea. Se resolvió con una actualización automática cada 30 segundos en las pantallas donde más importa (P-15, RF-COM-10):

| Pantalla | Cómo se actualiza |
|----------|-------------------|
| Comandas de barra y de cocina | Sola, cada 30 segundos. Los ítems nuevos aparecen resaltados (RF-COM-08). Se puede tocar "Actualizar" para no esperar. |
| Listado de mesas | Sola, cada 30 segundos: el mozo ve las mesas con ítems listos sin hacer nada. |
| Listado de cuentas de barra | Sola, cada 30 segundos: el barman ve las cuentas con ítems listos sin hacer nada. |
| Detalle de cuenta y demás pantallas | Al abrirlas, al tocar "Actualizar" y después de cada operación propia. |

Situaciones que siguen requiriendo atención:

| Situación | Cómo se resuelve |
|-----------|------------------|
| La pantalla de una tablet fija se apagó o se bloqueó. | Mientras está apagada no se actualiza; al encenderla se actualiza en el momento. Para evitarlo, las tablets quedan enchufadas y con la pantalla siempre encendida (§1, QA-28). |
| Un pedido o un ítem listo puede tardar hasta 30 segundos en verse. | Ante un pedido urgente, quien lo cargó o quien lo preparó avisa de palabra. |
| Una pantalla muestra datos viejos (por ejemplo, una mesa libre que ya se ocupó). | El servidor valida cada operación con el estado vigente y rechaza la que no corresponde, explicando qué cambió (RF-COM-09, FA-DESACT). Así se evitan errores aunque la pantalla esté desactualizada. |
