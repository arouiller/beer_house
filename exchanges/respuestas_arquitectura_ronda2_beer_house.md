# Juan Griego Beer House — Respuestas a las consultas de arquitectura, segunda ronda

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (analista funcional)  | Respuestas a QA-26 (en parte), QA-27, QA-28 y QA-29. QA-23 queda a la espera de una aclaración del dueño. Aplicado en 01 (1.5.1 y 1.6.0), 02 (1.6.0), 03 (1.5.0) y en las respuestas de la ronda 1 (1.3.0). |
| 1.1.0   | 2026-11-28 | Claude (analista funcional)  | El dueño aclara QA-23 y completa QA-26 (P-16). Aplicado en 01 (1.7.0), 02 (1.7.0) y 04 (1.4.0). El bloque del analista de la ronda 2 queda completo. |
| 1.1.1   | 2026-11-28 | Claude (analista funcional)  | QA-23: el dueño confirma que la carta la carga el gerente y define la distribución de mesas. Aplicado en 01 (1.7.1) y 04 (1.4.1). |
| 1.2.0   | 2026-11-28 | Claude (analista funcional)  | Registra las respuestas del dueño a QA-21 (opción c) y QA-22 (aprobada), y en parte a QA-24 y QA-25. No cambian los documentos funcionales; las aplica el arquitecto en 05 y 06. |
| 1.3.0   | 2026-11-28 | Claude (analista funcional)  | El dueño completa QA-24 y QA-25. QA-24 se aplica en 01 (1.8.1, RF-QR-03). La ronda 2 queda respondida por completo. |

---

Responde a [consultas_arquitectura_ronda2_beer_house.md](consultas_arquitectura_ronda2_beer_house.md) (1.1.0), en las consultas del bloque del analista: QA-23, QA-26, QA-27, QA-28 y QA-29.

**Estado:**

| Estado | Consultas |
|--------|-----------|
| Respondida | QA-23, QA-26, QA-27, QA-28, QA-29 |
| Del dueño, para los documentos 05 y 06: respondida | QA-21, QA-22, QA-24, QA-25 |

---

## QA-21. Cómo se autoriza el pase a producción

- **Respuesta del dueño:** **opción (c), manual en el panel.** Se apaga el despliegue automático de producción y el dueño despliega cada versión desde el panel (botón **Redeploy**), incluidas las correcciones urgentes. El despliegue automático sigue activo solo para testing.
- **Consecuencia:** ninguna versión llega a producción sin que el dueño la despliegue. Una corrección urgente depende de que el dueño esté disponible. Según QA-25, lo está en cualquier día y horario.
- **Documentos a actualizar (arquitecto):** 05 (DA-14, §9.3, §9.4), 06 (PRO-01, PRO-08 y un procedimiento de despliegue manual de producción).

## QA-22. Página de diagnóstico técnico

- **Respuesta del dueño:** **aprobada**, tal como se propuso: protegida por la clave `DIAGNOSTICO_TOKEN`, sin datos del negocio y desactivable por el dueño.
- **Documentos a actualizar (arquitecto):** 05 (DA-19, §8, §9.4, §10.1, §11), 06 (PRO-03).

## QA-24. Direcciones temporales y fecha del dominio propio

- **Respuesta del dueño:** en lugar de responder las preguntas 1 y 2, el dueño pregunta si **el gerente puede generar el código QR** una vez que el sitio esté listo.
- **Respuesta del analista a esa pregunta:** **sí, ya está previsto.** RF-QR-03 establece que el gerente descarga desde el sistema el QR que apunta a la carta pública. El sistema lo genera con la dirección vigente del sitio, así que si se descarga después de conectar el dominio propio, apunta al dominio propio. Lo que no evita es reimprimir: un QR impreso con la dirección temporal deja de servir cuando cambia la dirección.
- **Respuestas del dueño (1.3.0):**
  - **QR:** el sistema genera el QR con la dirección vigente; el gerente **no ingresa la dirección**.
  - **Pregunta 1:** **sí**, se crean ya los dos sitios, con producción en una dirección temporal hasta tener el dominio propio.
  - **Pregunta 2:** **no hay fecha** estimada para el dominio. PA-01 sigue abierto.
- **Recomendación vigente:** no imprimir el QR hasta conectar el dominio propio (PRO-06), para no tener que reimprimirlo.
- **Documentos actualizados:** 01 1.8.1 (RF-QR-03). Para el arquitecto: 05 (DA-17, DA-20, §9.2, PA-01), 06 (PRO-01, PRO-06).

## QA-25. Ventana de despliegue y disponibilidad del dueño

- **Respuesta del dueño:** "cualquier día y horario está bien".
- **Pregunta 2:** el dueño está disponible para las tareas del panel en cualquier día y horario.
- **Pregunta 1 (confirmado en 1.3.0):** **se puede publicar en cualquier horario.** No se adopta la ventana propuesta. El dueño decide cuándo publica en producción (QA-21, opción c), y ya se le informó que publicar reinicia el sitio y corta la atención si el local está abierto (H-02, H-08).
  - **Sugerencia para el arquitecto:** que PRO-08 o el procedimiento de despliegue manual le recuerde al dueño, antes de pulsar Redeploy, que lo haga con el local cerrado o en un momento sin pedidos en curso. Es una recomendación, no una restricción.
- **Canal:** **informal**, el que usen habitualmente el dueño y el técnico. No se fija un canal único.
- **Documentos a actualizar (arquitecto):** 05 (§9.3), 06 (§1, PRO-08).

## QA-23. Carga del primer gerente

- **Respuesta del dueño (textual):** "que se generen los registros en el script inicial".
- **Interpretación:** el dueño prefiere que los registros iniciales los genere el **script de carga inicial**, en lugar del mecanismo propuesto de variables cargadas en el panel. La respuesta no aclara tres cosas, así que **no se aplica todavía**:
  1. **Qué registros:** ¿solo el primer gerente, o también los datos iniciales (roles, medios de pago, sectores, mesas)?
  2. **Quién define la contraseña del gerente:** si va escrita en el script, el técnico la conoce. El riesgo es acotado, porque es temporal y se cambia en el primer ingreso (RF-ACC-09), pero la propuesta del arquitecto buscaba que el técnico nunca la conociera.
  3. **Gerente del sitio de testing:** ¿lo genera el mismo script, con datos que define el técnico?
- **Aclaración del dueño (1.1.0):**
  1. El script genera **todos los datos iniciales**: primer gerente, roles, medios de pago, sectores, mesas y valores iniciales de configuración.
  2. **Acepta** que la contraseña temporal del gerente vaya escrita en el script y que el técnico la conozca, porque se cambia obligatoriamente en el primer ingreso.
  3. **Sí:** el mismo script genera el gerente y los datos del sitio de testing, con valores que define el técnico.
- **Consecuencia:** se descarta el mecanismo de variables en el panel para el primer gerente (propuesta original de QA-23).
- **Carta (confirmado por el dueño, 1.1.1):** "todos los datos iniciales" no incluye la carta (categorías, productos, presentaciones y precios) ni los demás usuarios. Se encarga el gerente, desde el sistema.
- **Mesas (confirmado por el dueño, 1.1.1):** 12 mesas, de la 1 a la 6 en Interior y de la 7 a la 12 en Exterior.
- **Documentos actualizados:**
  - 01 1.7.0: RF-ACC-10.
  - 02 1.7.0: CU-03.
  - 04 1.4.0: nueva §5, Datos iniciales.
  - Para el arquitecto: 05 (DA-18) y 06 (PRO-10), para reemplazar las variables del panel por el script de carga inicial.

## QA-26. Quién cambia el intervalo de actualización automática

- **Respuesta del dueño:** **el gerente.**
- **Valores admitidos (1.1.0):** el dueño **acepta la propuesta**: apagado, o entre 15 y 120 segundos, con un aviso si se elige más de 30. P-16 queda resuelto.
- **Documentos actualizados:**
  - 01 1.6.0 y 1.7.0: RF-COM-10, nuevo RF-ACC-11 (pantalla de configuración del sistema), fila nueva en la matriz de permisos de §4.3, P-16 abierto y resuelto.
  - 02 1.6.0 y 1.7.0: nuevo CU-21 Configurar parámetros del sistema, con el rango y el aviso.
  - 04 1.4.0: entidad CONFIGURACION.
  - Para el arquitecto: 05 §6.3 (`configuracion`).

## QA-27. Correcciones menores en 01

- **Respuesta del analista:** **aplicadas**, en una versión de parche.
  - §9.1, fila P-15: ahora menciona el listado de cuentas de barra.
  - §5.6: RF-COM-09 vuelve a estar antes que RF-COM-10.
- **Documentos actualizados:** 01 1.5.1.

## QA-28. Pantalla siempre encendida en las tablets fijas

- **Respuesta del dueño:** **sí, pueden.** Las tablets de barra y cocina quedan enchufadas y con el apagado automático de pantalla desactivado durante el servicio.
- **Documentos actualizados:**
  - 01 1.6.0: S-04 y RNF-05.
  - 03 1.5.0: regla operativa en §1 y situación en §8.
  - Para el arquitecto: verificarlo en la prueba técnica con las tablets del local (VP-09).

## QA-29. Cambio en la respuesta a QA-04

- **Respuesta del dueño:** **va a haber dos sitios, testing y producción.**
- **Documentos actualizados:** [respuestas_arquitectura_ronda1_beer_house.md](respuestas_arquitectura_ronda1_beer_house.md) 1.3.0: nota en QA-04, pregunta 2, que reemplaza la respuesta original, con fecha y confirmación del dueño.
- **Nota de nombres:** el dueño llama **testing** al sitio que 05 y 06 llaman **pruebas**. Es el mismo sitio.
