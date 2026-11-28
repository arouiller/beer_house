import { cargarEnvLocal, leerConfig } from '../config.js';
import { verificarAmbiente } from '../db/arranque.js';
import { crearDb } from '../db/conexion.js';
import { log } from '../log.js';
import { ejecutarTarea, limpiar } from './tareas.js';

/**
 * Punto de entrada del cron de limpieza. En Hostinger:
 * `node dist/server/cron/limpieza.js`, todos los días a las 12:00 UTC (06 PRO-05).
 */
const TAREA = 'limpieza';

async function main(): Promise<void> {
  cargarEnvLocal();
  const config = leerConfig();
  const db = crearDb(config.db, 1);
  try {
    // No corre contra la base de otro sitio, ni contra una base sin migrar (DA-22).
    await verificarAmbiente(db, config.ambiente, { exigirMarca: true });
    await ejecutarTarea(db, TAREA, (d) => limpiar(d));
  } finally {
    await db.destroy();
  }
}

main().catch((e: unknown) => {
  log('error', 'cron_fallido', { tarea: TAREA, mensaje: e instanceof Error ? e.message : String(e) });
  process.exit(1);
});
