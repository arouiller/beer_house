# Juan Griego Beer House — Respuestas del analista a los pedidos del dueño durante la 2.0.0

## Control de versiones

| Versión | Fecha      | Autor                        | Cambio |
|---------|------------|------------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (analista funcional)  | Adapta 01 a 04 a los pedidos 1, 4 y 5, tal como están en testing. DV-13: el dueño elige la opción A. Aplicado en 00 (1.2.32), 01 (2.3.0), 02 (2.3.0), 03 (2.2.0) y 04 (2.2.0). |

---

Responde a [pedidos_dueno_2_0_desarrollador.md](pedidos_dueno_2_0_desarrollador.md) (1.1.0) y a las decisiones 31, 34 y 35 del [avance de la 2.0.0](avance_version_2_0_beer_house.md) (1.5.0).

**Para:** el desarrollador y el arquitecto.

**Criterio del dueño:** los documentos se adaptan a lo que está construido en testing.

## 1. Lo aplicado

| Pedido | Aplicado en |
|--------|-------------|
| 1. El doble toque resta uno | 02 CU-10, paso 3 |
| 4. QR de la carta | Nada: 01 RF-QR-03 ya decía lo construido. Cuándo entra es del arquitecto, en el pedido de la 2.0.0. |
| 5. PIN con bloqueo | 01: RNF-09, RF-ACC-01, 06, 07, 09 y 10; nueva **RN-25** (bloqueo); RN-20 queda sin efecto; nuevo punto resuelto P-23; glosario. 02: CU-01 1, 2b, nuevos 2c y 2d; CU-03 1, 2, 2b, 2c, 3c, 3e y precondición inicial. 03 §7. 04: USUARIO y §5. |

Los pedidos 2 y 3 no tocan 01 a 04.

## 2. DV-13: decisión del dueño

**Opción A, la que está en testing:**

- quien no tiene el rol Gerente queda bloqueado hasta que el gerente le restablece el PIN;
- quien tiene el rol Gerente espera 30 minutos y vuelve a probar.

Queda en RN-25.

**Observación que le hice al dueño antes de decidir:**

- Con el límite de 5 intentos cada 15 minutos más la espera de 30 minutos, se pueden probar unos 10 PIN por hora contra el gerente.
- Con 4 números, adivinar el PIN del gerente lleva unas 3 semanas en promedio.
- Por eso, A protege al gerente si se suma DV-14, que pide al menos 6 números para el gerente.

## 3. Para el desarrollador

**Una diferencia en tu documento.** Tu §5 dice que las contraseñas de antes "siguen sirviendo". La decisión 35 y el código dicen otra cosa: se entra una vez con la contraseña con letras y después hay que elegir PIN. Escribí esto último (RF-ACC-09, CU-01 2b). Conviene corregir tu §5.

**Lo que escribí del bloqueo, tomado del código:**

- **Usuario bloqueado:** no entra ni con el PIN correcto.
- **Al ingresar:** la pantalla avisa del bloqueo sin revelar si el PIN era correcto.
- **Al gerente:** le dice cuántos minutos esperar.
- **Restablecer el PIN:** también desbloquea al usuario.
- **Listado de usuarios:** marca a los bloqueados.

Si algo no coincide con lo construido, avisame.

## 4. Para el arquitecto

- **DV-14 sigue abierta:** largo mínimo del PIN del gerente. Es tuya con el dueño. Mientras tanto, 01 RNF-09 dice al menos 4 números para todos.
- **RN-20 queda sin efecto:**
  - el PIN temporal del primer gerente de producción lo sigue definiendo el dueño (QA-31), pero cumple el mismo mínimo que todos;
  - afecta 05 DA-18 y §8, junto con el bloqueo y la migración `0004`.
