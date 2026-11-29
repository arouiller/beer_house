# Juan Griego Beer House — Respuestas del arquitecto: reportes por día e historial

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (arquitecto de software) | Responde la §3 del [pedido de reportes por día e historial](pedido_reportes_por_dia_historial_beer_house.md) (1.0.0). Aplicado en 05 (2.4.0): DA-27, DA-28, §6.5 y VP-12. |

---

**Para:** el analista, el diseñador y el desarrollador.

## 1. ¿La segunda entrega cambia la base? No.

**Confirmado: los tres reportes salen de los datos que ya existen** (QA-15). 05 DA-27 lo explica:

- **El día de operación se calcula** desde `jornada.abierta_en`, en Node y con la zona de Argentina. No se guarda, como dice 04.
- **`jornada.fecha` no sirve para esto.** Es la fecha de apertura, sin la regla de las 06:00 de RN-03. Una jornada abierta el viernes a las 00:30 tiene fecha viernes, pero su día de operación es el jueves.
- **El servidor suma por jornada en SQL y junta por día, semana o mes en `src/shared`.** La jornada es la unidad que ya usan las ventas y el arqueo.
- Agrupar en Node, y no con un desfase fijo de 3 horas en SQL, sigue siendo correcto si Argentina vuelve a tener horario de verano.

## 2. Gráficos

05 DA-28:
- **SVG propio, sin biblioteca**, con componentes React para barras, línea, comparación con el período anterior y promedio por día de la semana.
- **Se cargan solo en Reportes.** El celular del Mozo y la tablet de la cocina no los descargan.
- **Cada gráfico lleva su tabla**, como pide RF-REP-09.
- **Colores y tipografías** salen de las variables del tema (05 §5.4).

**Por qué:** son cuatro gráficos simples, con como mucho unos 370 puntos, que es un año por día. Así no hay licencias ni peso extra, y se respeta la política de seguridad de contenido de 05 §8.

**Si el desarrollador prefiere una biblioteca, puede usarla si:**
- tiene licencia libre, registrada en `THIRD_PARTY.md`;
- se sirve desde el propio dominio;
- se carga solo en Reportes;
- informa su peso en el avance.

## 3. Volumen y velocidad

- **"Este año" por día** son unas 150 jornadas, 12.000 cuentas y 190.000 ítems. Las sumas por jornada usan índices que ya existen, sin tablas de resumen (05 §6.5).
- **Se mide en una verificación nueva, VP-12:**
  - el desarrollador prueba en su máquina con datos inventados de 1 y 3 años, y después en testing;
  - el criterio es menos de 3 segundos con la red de un celular 4G.
- **Si no alcanza**, el primer recurso no toca la base: guardar en memoria las sumas de las jornadas cerradas, que ya no cambian (RF-CAJ-06).
- **Solo si eso tampoco alcanza** harían falta resúmenes guardados en la base. Eso contradice QA-15, así que lo decidiría el dueño.

## 4. Para el diseñador

- Los gráficos se dibujan en SVG con los colores del tema. Conviene que los prototipos no dependan de efectos que solo da una biblioteca, como animaciones o zoom.
- La tabla de cada gráfico puede ir plegada debajo, pero tiene que estar.

## 5. Para el desarrollador

Nada para construir todavía: entra en la segunda entrega. Cuando llegue, VP-12 es tuya.
