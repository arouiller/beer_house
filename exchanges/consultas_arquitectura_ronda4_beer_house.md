# Juan Griego Beer House — Consultas de arquitectura, cuarta ronda

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (arquitecto de software) | Cuarta ronda, a partir de las respuestas de la ronda 2 (1.3.0), la ronda 3 (1.2.0) y del diseñador (1.0.0), y de la actualización de 05 (1.4.0) y 06 (1.3.0). |

---

**Documentos revisados:** 00 Índice (1.2.10), 01 Requerimientos (1.8.1), 02 Casos de uso (1.8.0), 03 Flujos operativos (1.5.0), 04 Modelo conceptual (1.4.3), 05 Arquitectura (1.4.0), 06 Procedimientos en el hosting (1.3.0); respuestas de las rondas 1 (1.3.0), 2 (1.3.0) y 3 (1.2.0) y [respuestas del diseñador](respuestas_arquitectura_ronda1_diseno_beer_house.md) (1.0.0).

**Cómo leer este documento:** la numeración sigue la de la ronda 3: empieza en **QA-32**. Cuando hay una **propuesta**, alcanza con responder "sí" o "no, en cambio…".

## Resumen

| Destinatario | Consultas | Bloquean |
|--------------|-----------|----------|
| Dueño | QA-33 | La configuración inicial de producción (PRO-01, paso 7) |
| Analista funcional | QA-32 | Nada |
| **Pendientes de la ronda 1, sin respuesta** | Desarrollador: QA-19 (confirmación de tecnologías) y QA-20 (quién hace la prueba técnica y cuándo), en [consultas_arquitectura_ronda1_beer_house.md](consultas_arquitectura_ronda1_beer_house.md) | QA-19 bloquea el inicio del desarrollo |

**Qué cambió en la arquitectura** (detalle en 05, versión 1.4.0, y 06, versión 1.3.0):

- **Publicación manual de producción (QA-21):** el técnico deja cada versión probada en la rama `produccion` y el dueño la publica con **Redeploy** (nuevo PRO-13). No hay ventana de despliegue (QA-25): el procedimiento recomienda publicar con el local cerrado.
- **Primer gerente (QA-31):**
  - La contraseña corta que define el dueño solo la acepta el script de carga inicial.
  - El juego de datos de producción entra al código recién en la versión de la puesta en marcha.
  - La publicación y el primer ingreso son un solo paso (PRO-10).
- **Diseño (QA-16 a QA-18):** se aplicaron en 05:
  - las reglas de cómo se ven los productos agotados en la carta QR;
  - las tipografías servidas desde el propio dominio (4 archivos);
  - las fotos en dos versiones, miniatura y grande.

---

## 1. Para el dueño

### QA-33. Qué pasa si no se puede apagar el despliegue automático solo en producción

- **Origen:** QA-21 (opción c); 05 H-20, DA-14, §9.2, VP-11; 06 PRO-01, paso 7.
- **Problema:** para cumplir la opción (c), el sitio de producción no debe publicar solo cuando el técnico sube cambios. La documentación de Hostinger menciona que el despliegue automático se puede apagar, pero **no dice dónde ni si se puede apagar para un solo sitio**. Se va a comprobar al crear los sitios (VP-11). Si no se puede, hace falta un plan B decidido de antemano.
- **Plan B propuesto:** el técnico solo sube una versión a la rama `produccion` cuando el dueño le dice **"publicá"**, y en ese momento se publica sola. La decisión de cuándo publicar sigue siendo del dueño, pero la da por mensaje en lugar de tocar Redeploy.
- **Opción descartada:** desconectar el repositorio del sitio de producción. Apaga el despliegue automático, pero después no se puede volver a publicar desde GitHub.
- **Pregunta:** si no se puede apagar el despliegue automático solo en producción, ¿se acepta el plan B?
- **Responde:** dueño. **Bloquea:** la configuración de producción (PRO-01), si VP-11 falla.
- **Documentos afectados:** 05 (§9.2, DA-14), 06 (PRO-01, PRO-13), solo si VP-11 falla.

---

## 2. Para el analista funcional

### QA-32. CU-06, paso 3, todavía dice "a definir con el diseñador"

- **Tipo:** mantenimiento.
- **Dónde:** 02 CU-06, paso 3: "Los productos no disponibles se muestran marcados como tales o se ocultan (a definir con el diseñador)".
- **Problema:** el diseñador ya respondió QA-16: se **marcan**, no se ocultan, con reglas para producto, presentación, categoría e inactivos ([respuestas del diseñador](respuestas_arquitectura_ronda1_diseno_beer_house.md), §1). El diseñador le pidió al analista actualizar CU-06. El documento 05 (§7.4) ya aplica esas reglas.
- **Propuesta:** reemplazar el paso 3 por "Los productos no disponibles se muestran marcados, en su lugar, con la etiqueta 'Agotado por hoy'; los inactivos no se muestran", con referencia a las reglas del diseñador.
- **Otros puntos del diseñador para el analista:** la respuesta del diseñador (§5) deja dos puntos al analista: cómo cobra el cocinero, y el listado de mesas del gerente en la notebook. No afectan a la arquitectura. Se mencionan para que no queden sin registrar.
- **Responde:** analista. **Bloquea:** nada.
- **Documentos afectados:** 02 (CU-06).
