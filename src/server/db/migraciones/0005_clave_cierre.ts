import { sql, type Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

/**
 * Migración 0005 (DV-12, respuesta del arquitecto): la clave de idempotencia
 * del cierre va en la cuenta, no en el pago, porque un cierre sin ítems sin
 * pagar no inserta un pago de cierre. La reapertura la vacía. Solo agrega
 * (DA-15) y se puede repetir.
 */
export const migracionClaveCierre: Migration = {
  async up(db: Kysely<any>) {
    await sql`ALTER TABLE cuenta ADD COLUMN IF NOT EXISTS clave_cierre CHAR(36) NULL`.execute(db);
    await sql`ALTER TABLE cuenta ADD UNIQUE INDEX IF NOT EXISTS cuenta_clave_cierre (clave_cierre)`.execute(db);
  },
};
