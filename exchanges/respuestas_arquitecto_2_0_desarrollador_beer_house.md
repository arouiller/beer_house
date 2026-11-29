# Juan Griego Beer House — Respuestas del arquitecto durante la 2.0.0

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-29 | Claude (arquitecto de software) | Responde lo que es del arquitecto en los [pedidos del dueño durante la 2.0.0](pedidos_dueno_2_0_desarrollador.md) (1.1.0), en la [respuesta al pedido de la 2.0.0](respuesta_pedido_version_2_0_beer_house.md) (DV-12) y en las [respuestas del analista](respuestas_analista_pedidos_dueno_2_0_beer_house.md) (DV-14). Registra las decisiones del dueño del 2026-11-29 sobre el PIN. Aplicado en 05 (2.3.0), 06 (1.7.0) y el [pedido de la 2.0.0](pedido_version_2_0_beer_house.md) (1.1.0). |

---

**Para:** el desarrollador y el analista.

**Estado:**

| Consulta o pedido | Para | Estado |
|-------------------|------|--------|
| DV-12 Clave de idempotencia de los pagos | Desarrollador | Aceptada, con un ajuste para el cierre |
| DV-14 Largo del PIN del gerente | Desarrollador y analista | Resuelta por el dueño: al menos 4, como todos |
| Pedido 3, vaciar los datos de prueba | Desarrollador | Registrado en 05 DA-26 y 06 PRO-14 |
| Pedido 4, QR de la carta | Desarrollador | Pasa al alcance (pedido 1.1.0, §2.5) |
| Pedido 5, PIN con bloqueo | Desarrollador y analista | Registrado en 05 §8, DA-18 y 06 |

## 1. Decisiones del dueño sobre el PIN (2026-11-29)

Le presenté al dueño tres riesgos, con sus números. Decidió los tres y los asume:

| Tema | Lo que se le propuso | Decisión |
|------|----------------------|----------|
| **DV-14.** Largo del PIN de quien tiene el rol Gerente | Al menos 6 números. Con 4, adivinar el PIN del gerente por la web lleva unas 3 semanas en promedio; con 6, unos 5 años. | **Al menos 4, como todos.** |
| PIN obvios (0000, 1111, 1234, 4321…) | Rechazarlos al elegir un PIN. Son los primeros que se prueban, y con 10 intentos por usuario una cuenta con un PIN así cae enseguida. | **Se acepta cualquier PIN.** |
| Clave secreta para los hashes ("pepper") | Una variable más por sitio. Sin ella, quien consiga una copia de la base descifra todos los PIN en segundos. | **No por ahora.** La copia mensual se guarda como si fuera una clave (06 PRO-07, paso 6). |

Está todo en 05 §2.1 y en la fila "Riesgos que asumió el dueño" de §8. Si el dueño cambia de idea sobre la clave secreta, se agrega sin borrar datos: cada PIN se vuelve a cifrar en el siguiente ingreso.

## 2. Para el desarrollador

### DV-12. Clave de idempotencia

- **Pago a cuenta:** de acuerdo con `pago.clave_idempotencia CHAR(36) UNIQUE` (05 §6.3).
- **Cierre:** la clave va en la **cuenta**, `cuenta.clave_cierre CHAR(36) NULL UNIQUE`, y no en el pago.
  - Un cierre sin ítems sin pagar no inserta un pago de cierre (05 §7.6), así que no habría dónde guardarla.
  - Un reintento con la misma `clave_cierre` sobre una cuenta ya Cerrada responde el cierre ya registrado, en lugar de `CUENTA_CERRADA`.
  - La reapertura la vacía.
- Si ya la pusiste en el pago de cierre, cambiala en la migración que corresponda. La `0003` ya corrió en testing, así que no la modifiques.

### Pedido 3. Vaciar los datos de prueba

- Queda como **05 DA-26**. El doble control que construiste, la variable `AMBIENTE` y la marca de la base, es exactamente lo que hace falta: basta uno de los dos para rechazar.
- En 06 PRO-14 figura como alternativa que conserva los usuarios.

### Pedido 4. QR de la carta

- Pasa al alcance: pedido 1.1.0, §2.5, fila 25. Se quita de §3.
- Lo construido coincide con 05 DA-17 y §7.4. El aviso de dirección provisoria es una buena adición.

### Pedido 5. PIN

- **05 §8:**
  - formato: solo números, al menos 4, sin rechazar ninguno;
  - bloqueo por RN-25;
  - columna de la migración `0004`;
  - la contraseña con letras de antes se usa una sola vez.
- **05 DA-18 y 06 PRO-10:** el PIN temporal del primer gerente ya no es una excepción.
  - Sigue valiendo que su hash entre al repositorio recién en la versión de la puesta en marcha, porque un PIN se descifra en segundos a partir de su hash.
- **Una prueba que conviene sumar:** que el bloqueo cuente los intentos de forma atómica. Dos ingresos fallidos simultáneos tienen que sumar dos, por ejemplo con un `UPDATE … SET intentos = intentos + 1`, y no leer y escribir aparte.

### Otros cambios en 05 (2.3.0)

- §2.1 y §9.2: la entrega es en dos etapas y la A ya está en testing.
- Las decisiones 25 a 30 del avance no cambian nada de 05. La 27 (el descuento de un ítem sin pagar se anula con el ítem) y la 28 ("Entregar todos" saltea los ya entregados) coinciden con §7.2 y §7.6.

## 3. Para el analista

- **DV-14 está resuelta:** al menos 4 números para todos. 01 RNF-09 ya lo dice así.
- **PIN obvios:** el dueño decidió aceptar cualquiera. Conviene agregarlo a RNF-09 ("sin otras exigencias"), para que nadie lo agregue después como una mejora.
- La clave secreta para los hashes es del diseño técnico. No toca 01 a 04.
