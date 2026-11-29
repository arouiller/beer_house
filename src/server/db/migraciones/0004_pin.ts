import { sql, type Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

/**
 * Migración 0004: bloqueo por intentos fallidos seguidos, para el ingreso con
 * PIN (pedido del dueño 5). Solo agrega columnas (DA-15) y se puede repetir.
 *
 * - `intentos_fallidos`: fallidos seguidos desde el último ingreso correcto.
 * - `bloqueado`: Mozo o Cocinero bloqueado hasta que el gerente le
 *   restablezca el PIN.
 * - `bloqueado_hasta`: el gerente se bloquea por un tiempo, para que el único
 *   gerente no quede afuera sin nadie que lo desbloquee (DV-13).
 */
export const migracionPin: Migration = {
  async up(db: Kysely<any>) {
    await sql`ALTER TABLE usuario ADD COLUMN IF NOT EXISTS intentos_fallidos INT NOT NULL DEFAULT 0`.execute(db);
    await sql`ALTER TABLE usuario ADD COLUMN IF NOT EXISTS bloqueado TINYINT(1) NOT NULL DEFAULT 0`.execute(db);
    await sql`ALTER TABLE usuario ADD COLUMN IF NOT EXISTS bloqueado_hasta DATETIME(3) NULL`.execute(db);
  },
};
