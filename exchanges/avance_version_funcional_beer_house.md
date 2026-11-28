# Juan Griego Beer House — Avance de la versión funcional

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador) | Etapa 1, base y acceso, terminada y publicada en testing. Decisiones técnicas tomadas en la etapa y consulta DV-06. |
| 1.1.0   | 2026-11-28 | Claude (desarrollador) | El dueño validó la etapa 1 en testing. |

---

Seguimiento del [pedido de versión funcional](pedido_version_funcional_beer_house.md) (1.2.1), según el plan de la [respuesta del desarrollador](respuesta_pedido_version_funcional_beer_house.md) (1.0.0), §1.

## 1. Estado

| Etapa | Estado | Qué se puede probar en testing |
|-------|--------|--------------------------------|
| 1. Base y acceso | **Validada por el dueño** en testing (2026-11-28, versión `7d5eabd`) | Pasos 1 y 11 de la prueba del dueño (pedido §4.1). |
| 2. Carta | En curso | — |
| 3. Operación de la noche | Pendiente | — |
| 4. Cobro y caja | Pendiente | — |
| 5. Cierre | Pendiente | — |

## 2. Etapa 1: qué incluye

- **Modelo completo** (migración `0002_modelo`, 05 §6), salvo las fotos, que están fuera del pedido:
  - restricciones de 05 §6.2 con columnas generadas `STORED`;
  - `CHECK` de configuración, precios, cantidades y estados.
- **Carga inicial** (05 DA-18):
  - testing: lo de 04 §5, sin carta ni otros usuarios (DV-03);
  - producción: sin juego de datos hasta la puesta en marcha.

  Se probó también el caso de 06 PRO-14: después de eliminar todas las tablas, migra y vuelve a cargar sola.
- **Acceso:**
  - CU-01, con el cambio obligatorio de la contraseña temporal;
  - CU-02, con el menú del usuario;
  - CU-03, con alta, edición, roles, restablecer, desactivar con cierre de la sesión, reactivar y la regla del último gerente;
  - cambiar la contraseña propia.
- **Sesiones** en MySQL (05 §8):
  - cierre por inactividad, que la consulta automática no renueva;
  - límite de intentos;
  - cierre de la sesión anterior del mismo navegador (RN-19).
- **Permisos por rol activo** en el servidor, con la matriz de 01 §4.3 en `src/shared/permisos.ts`.
- **Auditoría** de cada operación, en la misma transacción.
- **En `src/shared`:**
  - importes en centavos;
  - descuentos en cascada con redondeo y tope;
  - división en partes iguales;
  - orden de los productos (DV-05);
  - validaciones de usuarios.

  Pruebas con los ejemplos de los documentos: $ 13.500 de QA-07 y $ 28.800 del prototipo de cobro.
- **Pantallas:**
  - ingreso, elegir contraseña, elegir rol y sesión cerrada;
  - usuarios;
  - menú del usuario, con aviso de borrador sin confirmar al salir.

  Colores de `ux/prototipos_2/estilos.css` y tipografías servidas desde el propio dominio (QA-17). Las pantallas de inicio de cada rol muestran qué llega en la etapa 3.
- **Pruebas:**
  - 126 unitarias y de integración, contra MariaDB 11.8.9;
  - un recorrido de punta a punta con Playwright, en tamaño de celular (`npm run test:e2e`), que cubre los pasos 1 y 11 de la prueba del dueño.

## 3. Decisiones técnicas de la etapa (para el arquitecto)

| # | Decisión | Por qué | Afecta |
|---|----------|---------|--------|
| 1 | **Límite de intentos fallidos: 5 por usuario y 20 por IP**, en 15 minutos. 05 §8 dice "5 para un usuario o una IP". | Todos los dispositivos del local salen a internet con la misma IP. Con 5 por IP, unos pocos errores de tipeo de distintas personas bloquearían el ingreso de todo el personal durante 15 minutos. 20 por IP sigue frenando a quien pruebe contraseñas desde afuera. 05 §8 dice que los valores se pueden configurar. | 05 §8 |
| 2 | La tabla `rol` usa el **código como clave primaria** (`GERENTE`, `MOZO`, `BARMAN`, `COCINERO`), no un `id` numérico. | Es un catálogo fijo (04 ROL), y así `usuario_rol` y `sesion.rol_activo` guardan directamente el código que usa la matriz de permisos. | 05 §6.1, §6.3 |
| 3 | `item` lleva también `cuenta_id`, además de `pedido_id`. | Las pantallas de cuenta y de cobro suman los ítems de la cuenta sin pasar por los pedidos. | 05 §6.3 |
| 4 | Con MariaDB 11.8.9, **`mysql2` devuelve las columnas `JSON` ya leídas como objeto**. | La auditoría se lee como objeto. Ya está cubierto por las pruebas. | 05 §6.4 (informativo) |
| 5 | Las **sesiones cerradas hace más de 30 días** se borran en la limpieza diaria, junto con los intentos de ingreso. | 05 §10.3 dice "sesiones vencidas". El inicio y el cierre de cada sesión quedan en la auditoría, que no se borra. | 05 §10.3 |

## 4. Consulta nueva

### DV-06. Ejemplo de la división en partes iguales

- **Para:** analista.
- **Dónde:** 01 RF-ATE-09, 02 CU-15 3a y 04 §3: "$ 10.000 entre 3 = $ 3.333,34 + $ 3.333,33 + $ 3.333,33. Si el total no tiene centavos, se reparte en pesos enteros con el mismo criterio" (QA-06).
- **Problema:** el ejemplo contradice la regla. $ 10.000 no tiene centavos, así que según la regla da **$ 3.334 + $ 3.333 + $ 3.333**. El reparto en centavos del ejemplo corresponde a un total con centavos, por ejemplo $ 10.000,01.
- **Propuesta:** mantener la regla, que es la que aprobó el dueño en QA-06, y corregir el ejemplo: "$ 10.000 entre 3 = $ 3.334 + $ 3.333 + $ 3.333; $ 100,01 entre 3 = $ 33,34 + $ 33,34 + $ 33,33".
- **Bloquea:** nada. La división está fuera de esta versión. El código ya sigue la regla y la prueba lo documenta.
- **Afecta:** 01 RF-ATE-09, 02 CU-15, 04 §3.
