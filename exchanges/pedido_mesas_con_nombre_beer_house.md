# Juan Griego Beer House — Mesas con nombre y alias (versión en curso)

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-12-03 | Claude (analista funcional)  | Pedido del dueño para la versión en curso, la 2.0.0 (P-25). Aplicado en 00 (1.2.36), 01 (2.5.0), 02 (2.5.0), 03 (2.4.0) y 04 (2.4.0). |
| 1.0.1   | 2026-12-03 | Claude (analista funcional)  | El alias de una mesa numerada es RF-ATE-11, no RF-ATE-10 (observación del arquitecto, §3 de su respuesta). |

---

**Para:** el arquitecto, el diseñador y el desarrollador.

**Cuándo:** entra en la **2.0.0**, la versión que se está construyendo. No espera a la segunda entrega.

## 1. Qué pidió el dueño

| # | Pedido | Dónde quedó |
|---|--------|-------------|
| 1 | La **cuenta de barra** pasa a ser la **mesa con nombre**. Sirve para los clientes de la barra y para cualquier grupo que todavía no tiene mesa, con toda la operatoria de una mesa. | 01 RF-ATE-02; 02 CU-09 |
| 2 | Una mesa con nombre se puede **asignar a una mesa numerada libre**. La mesa muestra su número y el nombre como **alias** ("Mesa 4 · Grupo de Ana"). | 01 RF-ATE-08; 02 CU-14 1a |
| 3 | Los mozos pueden **poner, cambiar o quitar el alias** de una mesa numerada. | 01 RF-ATE-11; 02 CU-09 3b |
| 4 | Una mesa con nombre que nunca se asignó se cierra como cualquier mesa. | Ya estaba (RF-COB-05) |
| 5 | Al cerrar la cuenta, el nombre o alias **desaparece**: la mesa queda libre y sin alias. | 01 RN-26 |

El término "cuenta de barra" se reemplazó por "mesa con nombre" en 01 a 04, salvo en las filas de historial.

## 2. Reglas que agregué

El dueño las tiene que confirmar. Las escribí para que lo pedido funcione sin huecos.

- **Nombre y alias únicos (RN-26):** no se repiten entre las cuentas abiertas, sin distinguir mayúsculas. Es la regla que ya tenían las cuentas de barra.
- **Asignación de una sola vía (RF-ATE-08):** una cuenta que ya está en una mesa numerada no vuelve a ser mesa con nombre. Sí puede moverse a otra mesa libre, y se lleva su alias.
- **El nombre "desaparece" de la operación, no de los datos (RN-26):**
  - Deja de mostrarse en los listados y en la mesa.
  - Sigue identificando los ítems sin entregar de una cuenta ya cerrada, en la comanda de cocina y en la franja "Para entregar". Sin el nombre, una mesa con nombre que nunca se asignó no tendría cómo identificarse ahí.
  - Queda en la cuenta, para el historial y la auditoría (RNF-10).
  - Si el gerente reabre la cuenta, la cuenta recupera su nombre.

## 3. Para el arquitecto

- **Cambia el modelo de CUENTA (04):**
  - desaparece el tipo Mesa / Barra;
  - la mesa queda vacía mientras es mesa con nombre;
  - el nombre o alias es opcional cuando la cuenta tiene mesa.
- **Unicidad:** el nombre o alias es único entre las cuentas abiertas, con mesa o sin ella.
- **Concurrencia:** asignar a una mesa libre tiene la misma condición que abrir o mover una cuenta: dos mozos no pueden ocupar la misma mesa (RNF-08).
- **Datos de testing:** las cuentas de barra que haya son mesas con nombre.
- Evaluá el impacto en 05 y en la migración.

## 4. Para el diseñador

- **Listado de mesas:** la mesa numerada muestra el alias junto al número.
- **Listado de mesas con nombre:** reemplaza al de cuentas de barra, con el botón "Nueva mesa con nombre".
- **Detalle de cuenta:** suma "Asignar a una mesa" (mesa con nombre) y "Alias" (mesa numerada), según 03 §7.

## 5. Para el desarrollador

Entra en la 2.0.0. Esperá lo que defina el arquitecto sobre la base antes de construirlo.
