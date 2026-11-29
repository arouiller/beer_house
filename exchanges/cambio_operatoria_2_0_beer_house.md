# Juan Griego Beer House — Cambio de operatoria 2.0.0

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (analista funcional)  | Aviso al arquitecto, al diseñador y al desarrollador del cambio de operatoria que decidió el dueño después de la puesta en marcha (01 P-19 a P-22). Aplicado en 00 (1.2.26), 01 (2.0.0), 02 (2.0.0), 03 (2.0.0) y 04 (2.0.0). |
| 1.1.0   | 2026-11-29 | Claude (analista funcional)  | QA-35: producción no tiene datos; la migración es solo del sitio de testing, con los datos de operación descartados (§4). Remite a las respuestas de la ronda 6 para QA-36 a QA-38 y DV-07. |

---

**Para:** el arquitecto, el diseñador y el desarrollador.

## 1. Por qué cambia

El negocio empezó a usar el sistema y el dueño detectó dos problemas:

- El circuito de las bebidas (el mozo carga, el barman prepara y marca listo, el mozo retira y entrega) agrega demoras sin necesidad. En la práctica, quien pide la bebida casi siempre la tira y la sirve en el momento.
- Los clientes suelen **pagar por adelantado** lo que piden, y el sistema solo permitía un cobro único al final.

Las decisiones se tomaron con el dueño, una por una. Son de cumplimiento obligatorio para la versión que sigue. La versión mayor de 01 a 04 sube a 2.0.0.

## 2. Qué se decidió

| Punto | Decisión | Dónde está |
|-------|----------|------------|
| **P-19** Roles | **Mozo y Barman se funden en el rol Mozo**, con los permisos de los dos. Los usuarios Barman pasan a Mozo. El rol Barman queda desactivado, y el historial conserva el rol con que se hizo cada operación. | 01 §4.1, §4.3; 04 ROL, §6 |
| **P-20** Bebidas | Al confirmar un pedido con bebidas aparece **"Ya entregado"**, marcado por defecto: las bebidas nacen Entregadas. Si el mozo no sabe tirar, lo desmarca y la bebida va a la franja **"Para preparar en barra"**, arriba de los listados, en el celular de todos los mozos. Quien la prepara la marca Entregada desde ahí, sin estados intermedios. Si dos la marcan, gana el primero; la coordinación es de palabra. **Deja de existir la pantalla de comandas de barra**, y la tablet fija queda solo en la cocina. La comida no cambia. | 01 RF-ATE-04, RF-COM-01, RF-COM-12; 02 CU-10, CU-12; 03 §3, §5 |
| **P-21** Anulación | **Cualquier mozo anula cualquier ítem**, bebida o comida, en cualquier estado, con motivo. El dueño asume el riesgo, y el control es el reporte de anulaciones. | 01 RN-08; 02 CU-13 |
| **P-22** Pagos | **Pagos a cuenta por ítem.** Las reglas se detallan en la §3. | 01 §5.7, RN-05, RN-21 a RN-24; 02 CU-16, CU-22, CU-23; 03 §4, §5.1; 04 PAGO, PAGO_MEDIO, DEVOLUCION, §3 |

## 3. Reglas de los pagos a cuenta (P-22)

1. **Qué se paga:** el pago se registra sobre **ítems**. El mozo elige cuáles, y el sistema propone los del último pedido. Después de confirmar un pedido se ofrece "Cobrar este pedido".
2. **Parte de un ítem:** se puede pagar **parte de la cantidad**, y el ítem se separa en una parte pagada y otra sin pagar.
3. **Importe:** es siempre la suma exacta de los ítems elegidos. No hay señas ni saldo a favor elegido por el cliente.
4. **Ítem pagado que se anula:** el mozo elige **"Devolver en efectivo"** o **"Dejar a cuenta"**. La devolución es siempre en efectivo, aunque se haya pagado con otro medio.
5. **Crédito de la cuenta:**
   - es un medio de pago más, "Crédito de la cuenta", y el mozo decide si lo usa y cuánto;
   - lo que no se usa se devuelve en efectivo al cerrar, y ninguna cuenta se cierra con crédito.
6. **Descuentos:**
   - el descuento sobre un ítem ya pagado queda **siempre a cuenta**;
   - el descuento sobre la cuenta se aplica **al cerrar**, sobre todo lo consumido: primero reduce el saldo y lo que sobra se devuelve en efectivo;
   - sigue habiendo uno por ítem y uno por cuenta.
7. **División:** solo informativa, en partes iguales y sobre el **saldo pendiente**. La división por ítems desaparece, porque la reemplaza el pago por ítems.
8. **Cierre:**
   - es **manual** ("Cerrar cuenta"), cuando el cliente se va;
   - la cuenta sigue abierta con saldo $ 0 hasta entonces;
   - el estado **Cobrada pasa a llamarse Cerrada**;
   - el aviso de ítems sin entregar (RN-09) aparece solo al cerrar.
9. **Reapertura:** la hace el gerente y anula **solo lo del cierre**. Los pagos a cuenta de la noche siguen vigentes.
10. **Anular un pago:** cualquier mozo, con la cuenta abierta y con motivo. Sus ítems vuelven a quedar sin pagar.
11. **Anular una cuenta:** no se puede si tiene dinero cobrado sin devolver.
12. **Mesas y barra:** se operan igual.
13. **Reporte:** el de anulaciones, devoluciones y descuentos (RF-REP-05) **pasa a la primera entrega**.
14. **Arqueo:** el efectivo esperado resta las devoluciones, y el crédito no es un medio de caja.

## 4. Qué le toca a cada uno

### Arquitecto

- **Modelo físico.** 04 2.0.0 agrega:
  - en ITEM, el pago que lo cubre, la separación por pago o anulación parcial y el destino del importe al anular un ítem pagado;
  - PAGO como acto, de tipo A cuenta o Cierre, con PAGO_MEDIO y el crédito como medio;
  - DESCUENTO a cuenta;
  - la entidad DEVOLUCION;
  - en CUENTA, el estado Cerrada.
  Cómo representar el crédito, guardado o derivado (04 §3), queda a tu criterio.
- **Migración (corregido en 1.1.0, QA-35).** Producción no tiene datos. Solo se migra el sitio de testing: los datos de operación se descartan y los usuarios Barman pasan a Mozo (04 §6, 05 DA-25).
- **Concurrencia.** RNF-08 suma tres casos: pagar dos veces el mismo ítem, cerrar dos veces la misma cuenta y entregar dos veces la misma bebida de la franja.
- **Actualización automática.** Se quita la comanda de barra, y las dos franjas viajan con los listados.
- **Documentos 05 y 06.** Son tuyos y no los toqué. Lo que puede tocarles:
  - en 05, la tablet fija de barra, los roles y lo que dependa de "Cobrada";
  - en 06, el paso de testing a la 2.0.0.

### Diseñador

Prototipos nuevos o a cambiar:

1. **Confirmación del pedido:** "Ya entregado", marcado por defecto cuando hay bebidas, y después "Cobrar este pedido".
2. **Franja "Para preparar en barra"** en los listados de mesas y de cuentas de barra, junto con la franja "Para entregar". Hay que resolver cómo conviven las dos.
3. **Listado de mesas:** suma el saldo pendiente y el crédito.
4. **Detalle de cuenta:** ítems pagados y sin pagar, pagos registrados, total consumido, pagado, crédito y saldo, y las acciones nuevas.
5. **Pago:** elección de ítems, cantidad parcial, descuento por ítem y medios de pago, con "Crédito de la cuenta".
6. **Cierre de cuenta:** descuento sobre la cuenta, saldo y devolución en efectivo.
7. **Anulación de un ítem pagado:** elegir entre "Devolver en efectivo" y "Dejar a cuenta".
8. **Anular un pago.**
9. **Pantallas que se quitan o cambian:**
   - se quita la pantalla de comandas de barra;
   - la división queda solo en partes iguales sobre el saldo;
   - la marca "cobrada" pasa a ser "cerrada".
10. **Pantalla de inicio del Mozo:** el listado de mesas.

La lista orientativa está en 03 §7.

### Desarrollador

- **Ronda 6:** las respuestas a QA-36 a QA-38 y a DV-07 están en [respuestas_arquitectura_ronda6_beer_house.md](respuestas_arquitectura_ronda6_beer_house.md).
- **Retrabajo** sobre lo ya validado:
  - etapa 3, operación de la noche: comanda de barra, permisos, confirmación del pedido y anulación;
  - etapa 4, cobro y caja: casi todo el cobro, descuentos, reapertura, arqueo y resumen de caja.
- **Casos de uso nuevos o reescritos:** CU-16 Registrar un pago, CU-22 Cerrar cuenta y CU-23 Anular un pago.
- **Reporte:** RF-REP-05 entra en esta entrega.
- **Migración del sitio de testing** (04 §6), según lo que definió el arquitecto (05 DA-25). Producción se crea vacía con la 2.0.0.

## 5. Qué no cambia

- La comanda de cocina y sus estados.
- La franja "Para entregar".
- Que el Cocinero no cobra.
- El cierre de jornada sin cuentas abiertas.
- La carta, la carta QR, los usuarios y la configuración.

## 6. Consultas

Si algo no queda claro o choca con lo ya construido, déjenlo en `exchanges/` como siempre. Las preguntas de negocio se las llevo al dueño.
