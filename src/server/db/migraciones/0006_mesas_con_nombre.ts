import { sql, type Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

/**
 * Migración 0006: mesas con nombre (P-25, respuesta del arquitecto §1, 05
 * DA-29). La respuesta la llamaba `0005`, que ya había quedado para DV-12.
 *
 * La cuenta deja de tener tipo: una cuenta sin mesa es una mesa con nombre, y
 * `nombre_amistoso` es su nombre o el alias de su mesa numerada. El nombre es
 * único entre todas las cuentas abiertas, sin distinguir mayúsculas.
 *
 * Quita columnas (lo permite DA-29 hasta la puesta en marcha). Se puede
 * repetir si se corta a mitad de camino.
 */
export const migracionMesasConNombre: Migration = {
  async up(db: Kysely<any>) {
    // 1. Recortados; vacío es NULL. Una cuenta sin mesa y sin nombre (puede haberla en testing, por reaperturas) se llama "Cuenta N".
    await sql`UPDATE cuenta SET nombre_amistoso = NULLIF(TRIM(nombre_amistoso), '') WHERE nombre_amistoso IS NOT NULL`.execute(db);
    await sql`UPDATE cuenta SET nombre_amistoso = CONCAT('Cuenta ', id) WHERE mesa_id IS NULL AND nombre_amistoso IS NULL`.execute(db);

    // 2. El nombre único pasa a mirar todas las cuentas abiertas, no solo las de barra.
    const repetidos = await sql<{ nombre: string }>`
      SELECT LOWER(nombre_amistoso) AS nombre FROM cuenta
      WHERE estado = 'ABIERTA' AND nombre_amistoso IS NOT NULL
      GROUP BY LOWER(nombre_amistoso) HAVING COUNT(*) > 1`.execute(db);
    if (repetidos.rows.length > 0) {
      throw new Error(`Hay cuentas abiertas con el mismo nombre: ${repetidos.rows.map((r) => r.nombre).join(', ')}. Hay que cambiarle el nombre a una antes de migrar.`);
    }
    await sql`ALTER TABLE cuenta DROP INDEX IF EXISTS cuenta_nombre_barra_abierto`.execute(db);
    await sql`ALTER TABLE cuenta DROP COLUMN IF EXISTS nombre_barra_abierto`.execute(db);
    await sql`ALTER TABLE cuenta ADD COLUMN IF NOT EXISTS nombre_abierto VARCHAR(40) GENERATED ALWAYS AS (IF(estado = 'ABIERTA', LOWER(nombre_amistoso), NULL)) STORED`.execute(db);
    await sql`ALTER TABLE cuenta ADD UNIQUE INDEX IF NOT EXISTS cuenta_nombre_abierto (nombre_abierto)`.execute(db);

    // 3. Sin tipo: una cuenta tiene mesa, nombre o las dos cosas.
    await sql`ALTER TABLE cuenta DROP CONSTRAINT IF EXISTS cuenta_tipo`.execute(db);
    await sql`ALTER TABLE cuenta DROP COLUMN IF EXISTS tipo`.execute(db);
    await sql`ALTER TABLE cuenta DROP CONSTRAINT IF EXISTS cuenta_mesa_o_nombre`.execute(db);
    await sql`ALTER TABLE cuenta ADD CONSTRAINT cuenta_mesa_o_nombre CHECK (mesa_id IS NOT NULL OR nombre_amistoso IS NOT NULL)`.execute(db);
  },
};
