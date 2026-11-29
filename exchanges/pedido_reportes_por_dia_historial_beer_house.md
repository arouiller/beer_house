# Juan Griego Beer House — Reportes por día e historial de rendimiento (segunda entrega)

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (analista funcional)  | Pedido del dueño para la segunda entrega (P-24). Aplicado en 00 (1.2.34), 01 (2.4.0), 02 (2.4.0), 03 (2.3.0) y 04 (2.3.0). |

---

**Para:** el arquitecto, el diseñador y el desarrollador.

## 1. Qué pidió el dueño

Para la **segunda entrega** (E2):

| Requerimiento | Qué muestra |
|---------------|-------------|
| RF-REP-07 Ventas por día | Las medidas de RF-REP-01 para cada día, juntando las jornadas del mismo día |
| RF-REP-08 Detalle por día | Cantidad vendida de cada producto y presentación en un día, por categoría, con importe bruto y litros |
| RF-REP-09 Historial de rendimiento | Gráficos de evolución, comparación con el período anterior y promedio por día de la semana |

En el historial:

- **Agrupación:** por día, semana o mes.
- **Medidas:**
  - ventas netas;
  - cuentas cerradas;
  - ticket promedio;
  - litros.

Las demás opciones que le presenté al dueño quedan para más adelante.

## 2. Reglas nuevas

- **Día de operación (01 RN-03):**
  - Es la fecha en que se abrió la jornada.
  - Si se abrió entre las 00:00 y las 05:59, es el día anterior.
  - Un día agrupa todas sus jornadas, por ejemplo una caja cerrada por error y vuelta a abrir, o distintos turnos.
- **Semana:** de lunes a domingo.
- **Ticket promedio de un día o un período:** ventas ÷ cuentas cerradas del período, no el promedio de los tickets de cada jornada.
- **Días sin jornada:** no se muestran ni cuentan en los promedios.
- **Si el período anterior no tiene jornadas:** el sistema informa "sin datos para comparar".
- **Los cálculos:** están en 04 §3.

## 3. Para el arquitecto

- **La segunda entrega no cambia la base de datos (QA-15).** Hasta donde veo, los tres reportes salen de los datos que ya existen: el día de operación se calcula desde la fecha y hora de apertura de la jornada. Confirmalo.
- **Gráficos:**
  - Es la primera vez que un requerimiento los pide con detalle.
  - Hace falta definir cómo se dibujan (biblioteca, licencia, peso en el celular) en 05.
- **Volumen de datos:** RNF-17 dice que los datos se consultan sin límite de antigüedad. Un historial de "este año" agrupado por día recorre unas 150 jornadas. Evaluá si hace falta algo para que responda rápido en el hosting compartido.

## 4. Para el diseñador

- **Pantallas nuevas** dentro de Reportes:
  - Ventas por día, donde tocar un día abre su detalle (02 CU-19 2b);
  - Detalle por día;
  - Historial, con selector de agrupación, rango y medida (CU-19 2a).
- **Cada gráfico** lleva su tabla de valores (RF-REP-09).
- **El gerente** usa celular y notebook.

## 5. Para el desarrollador

Nada para construir todavía: entra en la segunda entrega, después de la 2.0.0.
