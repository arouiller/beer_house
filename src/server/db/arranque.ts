import { sql, type Kysely } from 'kysely';
import { Migrator } from 'kysely/migration';
import type { Ambiente } from '../config.js';
import type { BaseDatos } from './esquema.js';
import { cargaInicial, type ResultadoCarga } from './carga_inicial/index.js';
import { ProveedorMigraciones } from './migraciones/index.js';

const NOMBRE_BLOQUEO = 'beer_house_arranque';
const ESPERA_BLOQUEO_SEGUNDOS = 60;

export class ErrorAmbiente extends Error {
  override name = 'ErrorAmbiente';
}

export type ResultadoArranque = { migracionesAplicadas: string[]; cargaInicial: ResultadoCarga };

/**
 * Pasos de arranque que tocan la base (05 §9.1), con un bloqueo GET_LOCK para
 * que dos procesos que arrancan a la vez no migren al mismo tiempo (DA-15):
 *
 * 1. Verifica la marca de ambiente ANTES de migrar (DA-22). Si la base es de
 *    otro ambiente, o tiene tablas pero no tiene marca, no toca nada.
 * 2. Corre las migraciones pendientes.
 * 3. Vuelve a verificar la marca (en una base nueva, la escribió la migración 0001).
 * 4. Carga inicial, si corresponde (DA-18).
 */
export async function prepararBase(db: Kysely<BaseDatos>, ambiente: Ambiente): Promise<ResultadoArranque> {
  return db.connection().execute(async (conn) => {
    const bloqueo = await sql<{ ok: number | null }>`SELECT GET_LOCK(${NOMBRE_BLOQUEO}, ${ESPERA_BLOQUEO_SEGUNDOS}) AS ok`.execute(conn);
    if (bloqueo.rows[0]?.ok !== 1) {
      throw new Error(`No se obtuvo el bloqueo de arranque en ${ESPERA_BLOQUEO_SEGUNDOS} s. Otro proceso está migrando.`);
    }
    try {
      await verificarAmbiente(conn, ambiente);

      const migrator = new Migrator({ db: conn, provider: new ProveedorMigraciones(ambiente) });
      const { error, results } = await migrator.migrateToLatest();
      const aplicadas = (results ?? []).filter((r) => r.status === 'Success').map((r) => r.migrationName);
      const fallida = (results ?? []).find((r) => r.status === 'Error');
      if (error) {
        const detalle = fallida ? ` (migración ${fallida.migrationName})` : '';
        throw new Error(`Falló una migración${detalle}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
      }

      await verificarAmbiente(conn, ambiente, { exigirMarca: true });
      const cargaInicialResultado = await cargaInicial(conn, ambiente);
      return { migracionesAplicadas: aplicadas, cargaInicial: cargaInicialResultado };
    } finally {
      await sql`SELECT RELEASE_LOCK(${NOMBRE_BLOQUEO})`.execute(conn);
    }
  });
}

/** Compara la variable AMBIENTE con la marca guardada en la base (DA-22). */
export async function verificarAmbiente(
  db: Kysely<BaseDatos>,
  ambiente: Ambiente,
  opciones: { exigirMarca?: boolean } = {},
): Promise<void> {
  const tablas = await sql<{ nombre: string }>`
    SELECT table_name AS nombre FROM information_schema.tables WHERE table_schema = DATABASE()
  `.execute(db);
  const nombres = new Set(tablas.rows.map((t) => t.nombre.toLowerCase()));

  if (!nombres.has('ambiente')) {
    if (opciones.exigirMarca) {
      throw new ErrorAmbiente('La base no tiene marca de ambiente después de migrar.');
    }
    if (nombres.size > 0) {
      throw new ErrorAmbiente(
        `La base ya tiene tablas pero no tiene marca de ambiente: no parece ser la base de este sistema. ` +
          `Revisar DB_NAME y DB_USER (06 PRO-03). Tablas encontradas: ${[...nombres].slice(0, 5).join(', ')}.`,
      );
    }
    return; // Base vacía: la migración 0001 crea la marca.
  }

  const fila = await db.selectFrom('ambiente').select('nombre').where('id', '=', 1).executeTakeFirst();
  if (!fila) {
    throw new ErrorAmbiente('La tabla ambiente existe pero está vacía.');
  }
  if (fila.nombre !== ambiente) {
    throw new ErrorAmbiente(
      `La base es de "${fila.nombre}" y el sitio tiene AMBIENTE=${ambiente}. ` +
        `El sistema no arranca para no modificar la base de otro sitio. Revisar las variables (06 PRO-03).`,
    );
  }
}
