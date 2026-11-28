import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargarEnvLocal, leerConfig } from '../config.js';
import { verificarAmbiente } from '../db/arranque.js';
import { crearDb } from '../db/conexion.js';
import { log } from '../log.js';
import { ejecutarTarea, limpiar } from './tareas.js';

/**
 * Punto de entrada del cron de limpieza. En Hostinger se ejecuta a través de
 * `cl.js`, en la raíz, todos los días a las 12:00 UTC (06 PRO-05, OD-07).
 */
const TAREA = 'limpieza';

/**
 * Con el tipo Node.js, el panel pasa `--env-file=…/hbuilds/config/.env` (OD-08).
 * Si el cron se carga como "Personalizado" sin ese parámetro, el script busca
 * el mismo archivo por su cuenta: el proyecto está en hbuilds/current/nodejs/.
 */
function cargarVariablesDelSitio(): void {
  if (process.env.AMBIENTE) return;
  const raizProyecto = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  const archivo = join(raizProyecto, '..', '..', 'config', '.env');
  if (existsSync(archivo)) process.loadEnvFile(archivo);
}

async function main(): Promise<void> {
  cargarVariablesDelSitio();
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
