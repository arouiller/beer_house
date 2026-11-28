# Juan Griego Beer House — Respuestas a las consultas de arquitectura, tercera ronda

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (analista funcional)  | Respuesta a QA-30, aplicada en 04 (1.4.2). Se alinea RF-ACC-10 con 05 DA-18 (01 1.7.2). QA-31 queda pendiente del dueño. |
| 1.1.0   | 2026-11-28 | Claude (analista funcional)  | QA-31: el dueño responde la pregunta 1 (datos del primer gerente). La pregunta 2 queda a la espera de confirmación, porque la contraseña propuesta por el dueño no cumple RNF-09. |
| 1.2.0   | 2026-11-28 | Claude (analista funcional)  | QA-31, pregunta 2: el dueño elige la opción (c), una excepción para la contraseña corta del primer gerente. Aplicado en 01 (1.8.0), 02 (1.8.0) y 04 (1.4.3). |

---

Responde a [consultas_arquitectura_ronda3_beer_house.md](consultas_arquitectura_ronda3_beer_house.md) (1.0.0).

**Estado:**

| Estado | Consultas |
|--------|-----------|
| Respondida | QA-30, QA-31 |

---

## QA-30. Filas desplazadas en 04 §4

- **Respuesta del analista:** **aplicada**, en una versión de parche.
  - "Productos activos en la carta", "Banquetas en la barra" y "Conservación de datos" vuelven a la tabla de §4, Volúmenes estimados.
  - §5, Datos iniciales, queda completa después de §4, sin filas sueltas.
- **Documentos actualizados:** 04 1.4.2.

## Ajuste adicional, detectado al revisar la ronda 3

- **Qué:** 01 RF-ACC-10 y 04 §5 (fila USUARIO) decían que la contraseña temporal del primer gerente iba "escrita en el script". Desde 05 1.3.0 (DA-18), el técnico la genera al azar y el script guarda **solo su versión cifrada**.
- **Corrección:** las dos referencias dicen ahora que la contraseña la genera el técnico, que la conoce hasta el primer ingreso del gerente, y que el script la guarda solo cifrada. No cambia lo que aceptó el dueño en QA-23.
- **Documentos actualizados:** 01 1.7.2, 04 1.4.2.

## QA-31. Datos del primer gerente y entrega de la contraseña temporal

- **Pregunta 1, respondida por el dueño:** el primer gerente es **Alejandro**, con nombre de usuario **`arouiller`**. Son los datos que el técnico usa en el juego de datos de producción del script (04 §5). No se copian en los documentos funcionales.
- **Pregunta 2, a la espera de confirmación:** el dueño pidió una contraseña temporal **fija y corta**. No se aplica todavía porque choca con dos puntos ya acordados:
  1. **RNF-09 (QA-13, aprobada por el dueño):** las contraseñas deben tener al menos 8 caracteres, y CU-03 3c rechaza las contraseñas temporales más cortas.
  2. **Riesgo:** el sitio de producción es público y el nombre de usuario es fácil de deducir. Hasta el primer ingreso, cualquiera que pruebe una contraseña corta y obvia puede entrar como gerente. Además, el cifrado que guarda el script (05 DA-18) no protege una contraseña tan corta: se descubre probando combinaciones en segundos.
- **Opciones planteadas al dueño:**
  - **(a)** Contraseña fija elegida por el dueño, de **al menos 8 caracteres** y no obvia, que se entrega por mensaje directo. Cumple RNF-09.
  - **(b)** La propuesta del arquitecto: el técnico la genera al azar, de 16 caracteres, y la entrega por mensaje directo.
  - **(c)** Mantener la contraseña corta como **excepción** solo para la carga inicial. Para eso hay que modificar RNF-09 y CU-03, y el dueño asume el riesgo. Se mitiga si el primer ingreso se hace apenas se despliega producción.
- **Decisión del dueño (1.2.0): opción (c).** La contraseña temporal del primer gerente de producción es **fija, la define el dueño y es corta**, como excepción a RNF-09. El dueño asume el riesgo.
  - **Mitigación acordada:** el gerente ingresa y cambia la contraseña apenas se publica producción, antes de difundir la dirección o el QR. La contraseña nueva debe cumplir RNF-09.
  - **Alcance:** solo el primer gerente de producción. El gerente de testing y las contraseñas temporales que asigne el gerente siguen con el mínimo de 8 caracteres.
  - **Entrega:** como la define el dueño, no hace falta que el técnico se la entregue. El dueño se la pasa al técnico por mensaje directo, solo para cargarla en el script.
- **Documentos actualizados:**
  - 01 1.8.0: RNF-09, RF-ACC-10 y nueva RN-20.
  - 02 1.8.0: CU-03.
  - 04 1.4.3: §5, fila USUARIO.
- **Para el arquitecto:**
  - 05 DA-18 (contraseña "al azar, de al menos 16 caracteres") y 06 PRO-10 deben ajustarse: la contraseña la define el dueño.
  - El script debe guardarla cifrada sin aplicar la validación de longitud.
  - Conviene que la publicación de producción y el primer ingreso del gerente sean un mismo paso en PRO-10.
- **La contraseña no se registra en este documento ni en ningún otro del repositorio.**
