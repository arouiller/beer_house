# Juan Griego Beer House — Respuestas a las consultas de arquitectura, quinta ronda

## Control de versiones

| Versión | Fecha      | Autor                           | Cambio |
|---------|------------|---------------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (arquitecto de software) | Registra las respuestas del dueño a QA-34, dadas directamente al arquitecto. Pedidos 1, 3 y 4 respondidos; el pedido 2 queda a confirmar. Aplicado en 05 (1.5.1) y 06 (1.3.2). |
| 1.1.0   | 2026-11-28 | Claude (arquitecto de software) | Pedido 2: el dueño confirma que GitHub Actions **no se activa** por ahora. Aplicado en 05 (1.5.2). |

---

Responde a [consultas_arquitectura_ronda5_beer_house.md](consultas_arquitectura_ronda5_beer_house.md) (1.0.0).

**Estado:**

| Estado | Pedido de QA-34 |
|--------|-----------------|
| Respondido | 1, 2, 3 |
| En curso | 4 |

---

## QA-34. Lo que necesita el desarrollador para empezar

### Pedido 1. Acceso al repositorio

- **Respuesta del dueño:** el desarrollador **puede usar la conexión con GitHub ya configurada** en el equipo del dueño para hacer *commits* y *pushes*. No hace falta agregarlo como colaborador.
- **Consecuencia:** los *commits* quedan a nombre de la cuenta configurada en ese equipo, no a nombre del desarrollador. Para distinguir quién hizo cada cambio, el desarrollador lo indica en el mensaje de cada *commit*.
- **Documentos actualizados:** 06 1.3.2 (PRO-01, "Antes").

### Pedido 2. GitHub Actions

- **Pregunta del dueño:** "¿realmente es necesario?"
- **Respuesta del arquitecto:** **no es necesario.** Con lo que ya está decidido, los fallos de build se detectan igual:
  - toda versión pasa primero por el sitio de testing, así que un build fallido nunca llega a producción;
  - el técnico verifica en la página de diagnóstico qué versión quedó activa (05 §9.4);
  - producción la publica el dueño, después de esa verificación (QA-21).

  GitHub Actions agrega comodidad: un aviso por correo en el momento y pruebas automáticas en un entorno limpio. Se puede sumar más adelante sin cambiar nada más.
- **Recomendación:** no activarlo por ahora.
- **Decisión del dueño (1.1.0):** **no se activa** por ahora. La verificación previa a cada *push* se hace solo en la máquina del técnico (05 DA-21).
- **Documentos actualizados:** 05 1.5.2 (DA-21, §9.4, §12).

### Pedido 3. Creación de los sitios

- **Respuesta del dueño:** **él se encarga de crear los sitios.**
- **Consecuencia:** PRO-01 a PRO-05 los hace el dueño por su cuenta, sin sesión por llamada. Antes de empezar, el técnico le deja por escrito lo que esos procedimientos necesitan:
  - que el esqueleto está listo y que las ramas `testing` y `produccion` existen;
  - los dos valores de `DIAGNOSTICO_TOKEN`;
  - la ruta y el horario de cada tarea cron.

  El dueño devuelve las capturas y las direcciones que pide cada procedimiento. VP-10 y VP-11 se hacen después, cuando el técnico lo pida.
- **Documentos actualizados:** 06 1.3.2 (PRO-01, "Antes").

### Pedido 4. Fecha para probar con las tablets

- **Respuesta del dueño:** "estoy en eso". La fecha está en preparación.
- **Bloquea:** solo VP-09.
