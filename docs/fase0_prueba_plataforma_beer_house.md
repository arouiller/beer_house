# Juan Griego (beer house): fase 0, prueba de plataforma

## Control de versiones

| Versión | Fecha | Autor | Cambios |
|---|---|---|---|
| v0.3 | 2026-11-27 | Arquitecto de sistemas | Datos de conexión retirados del documento y entregados por separado (Q-43). Base separada resuelta: el plan no permite segunda base (Q-34); el entorno de prueba queda pendiente (Q-47). Referencias: diseño v0.4, arquitectura v0.14, DER v0.11, decisiones v0.6. Rutas `docs/`. |
| v0.2 | 2026-11-27 | Arquitecto de sistemas | Referencias actualizadas: diseño v0.3, arquitectura v0.13, DER v0.10, decisiones v0.5. Versión de MariaDB ya verificada (`11.8.9-MariaDB-log`): el paso 2 queda como control. |
| v0.1 | 2026-11-27 | Arquitecto de sistemas | Primera versión. Alcance, pasos, criterios de éxito y entregable de la prueba de plataforma en Hostinger Business. |

**Documentos de referencia:** `docs/diseno_desarrollador_beer_house.md` (v0.4), `docs/arquitectura_beer_house.md` (v0.14), `docs/der_beer_house.md` (v0.11), `docs/decisiones_beer_house.md` (v0.6).

## 1. Objetivo

Confirmar, antes de construir el sistema, que la plataforma permite lo que el diseño supone. La fase 0 **no es el sistema**: es un sitio de prueba mínimo. Su resultado puede cambiar el diseño (host, hash de PIN, pool de conexiones), por eso se hace primero.

Preguntas que responde:
1. ¿Qué host usa la aplicación desde el mismo sitio de Hostinger: el host remoto (entregado por separado) o `localhost` / socket? (V-02)
2. ¿`mysql2` conecta con MariaDB 11.8.9 y funcionan los tipos y las consultas que usa el diseño? (V-03)
3. ¿Se aplican las restricciones de la base: `UNIQUE`, columnas generadas, `CHECK` y `JSON_VALID`? (DER, sección 5)
4. ¿argon2 compila en el entorno de Hostinger? Si no, se usa `bcryptjs` (AD-20).
5. ¿Qué consumo de memoria y de conexiones tiene un proceso Node.js 22 con el pool propuesto? (V-04)

## 2. Alcance

**Incluido:**
- Un sitio Node.js 22 en Hostinger Business, desde el repositorio de GitHub (cuenta **arouiller**).
- Una ruta de estado que devuelva la versión de la base y el host usado.
- Una ruta de escritura de prueba que inserte y lea una fila en una tabla temporal.
- Una ruta de hash que genere y verifique un PIN con argon2, y con `bcryptjs` si argon2 falla.
- Pruebas de las restricciones de la base, ejecutadas contra MariaDB real.

**Excluido:** interfaz, lógica de negocio, sesiones, polling, bitácora de producción.

## 3. Pasos

1. **Conexión.** Conectar desde el sitio con el host remoto (entregado por separado) y luego con `localhost`/socket. Registrar cuál funciona y cuál no. Usar sólo variables de entorno.
2. **Versión.** Ejecutar `SELECT VERSION();` desde la aplicación. Debe devolver `11.8.9-MariaDB-log` (ya verificado desde el entorno del dueño; este paso confirma que la aplicación ve la misma versión).
3. **Pool.** Configurar `mysql2` con un límite de 10 conexiones. Medir conexiones abiertas y memoria del proceso en reposo y bajo 50 peticiones concurrentes de la ruta de escritura.
4. **Restricciones.** En una tabla de prueba (no las tablas de negocio), crear:
   - Una columna generada `STORED` con índice `UNIQUE` que valga el id cuando una condición se cumple y `NULL` si no.
   - Un `CHECK` sobre un valor.
   - Una columna `LONGTEXT` con `CHECK (JSON_VALID(columna))`.
   Probar que cada violación se rechaza.
5. **Montos.** Insertar y sumar un `DECIMAL(12,2)` con centavos (por ejemplo `0.10 + 0.20`). Debe dar `0.30` exacto.
6. **Hash de PIN.** Generar y verificar un hash argon2id para `1234`. Si la instalación falla en Hostinger, repetir con `bcryptjs` y registrar el error.
7. **Tiempo.** Medir la latencia de la ruta de escritura (mediana y p95) con la base de Hostinger.

## 4. Criterios de éxito

| Criterio | Resultado esperado |
|---|---|
| Conexión desde el sitio | Al menos un host funciona. Se registra cuál. |
| Versión | `11.8.9-MariaDB-log` |
| Restricciones | Todas las violaciones se rechazan. |
| Montos | `0.30` exacto. |
| Pool | No supera 10 conexiones por proceso. |
| argon2 | Compila y verifica. Si no, `bcryptjs` compila y verifica. |
| Latencia de escritura | Mediana y p95 registradas. Se espera ≤ 2 s (RNF-05) con holgura. |

## 5. Entregable

Un informe corto, en `docs/fase0_resultados_beer_house.md`, con:
- Host de conexión que funcionó y el que no.
- Resultado de cada criterio de la sección 4.
- Memoria, conexiones y latencias medidas.
- Errores completos de los pasos que fallaron (sin credenciales).
- Recomendación: seguir con el diseño actual o cambiar algo (host, hash, pool).

## 6. Seguridad y datos

- Las credenciales se cargan como variables de entorno del sitio. No van al repositorio ni al informe.
- Usar la base del plan para la prueba. El plan no permite una segunda base (Q-34), así que la prueba usa la misma base con tablas temporales que se borran al terminar. Un entorno de prueba separado queda pendiente (Q-47).
- Eliminar las tablas de prueba al final. Dejar el sitio de prueba sin datos reales.

## 7. Responsables

| Responsable | Tarea |
|---|---|
| Dueño | Cargar las variables de entorno en el panel. Responder la pregunta de base separada. Revisar el informe. |
| Desarrollador | Construir el sitio de prueba, ejecutar los pasos y entregar el informe. |
| Arquitecto | Revisar el informe y, si corresponde, actualizar DER, arquitectura y diseño. |
