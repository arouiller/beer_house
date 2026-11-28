import type { Db } from '../db/conexion.js';
import { log } from '../log.js';

/**
 * Limpieza diaria (05 §10.3). En el esqueleto borra los errores y las
 * ejecuciones de cron de más de 90 días. Las sesiones vencidas y los intentos
 * de ingreso se agregan cuando existan esas tablas (módulo ACC).
 */
export async function limpiar(db: Db, ahora = new Date()): Promise<string> {
  const hace90Dias = new Date(ahora.getTime() - 90 * 24 * 3600 * 1000);
  const errores = await db.deleteFrom('error_servidor').where('en', '<', hace90Dias).executeTakeFirst();
  const crons = await db.deleteFrom('cron_ejecucion').where('inicio_en', '<', hace90Dias).executeTakeFirst();
  return `errores borrados: ${errores.numDeletedRows}; ejecuciones de cron borradas: ${crons.numDeletedRows}`;
}

/** Registra la ejecución en cron_ejecucion, para verla en el diagnóstico (VP-06). */
export async function ejecutarTarea(db: Db, tarea: string, trabajo: (db: Db) => Promise<string>): Promise<void> {
  const inicio = await db
    .insertInto('cron_ejecucion')
    .values({ tarea, inicio_en: new Date(), fin_en: null, resultado: 'EN_CURSO', detalle: null })
    .executeTakeFirstOrThrow();
  const id = Number(inicio.insertId);
  try {
    const detalle = await trabajo(db);
    await db.updateTable('cron_ejecucion').set({ fin_en: new Date(), resultado: 'OK', detalle }).where('id', '=', id).execute();
    log('info', 'cron_ok', { tarea, detalle });
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : String(e);
    await db
      .updateTable('cron_ejecucion')
      .set({ fin_en: new Date(), resultado: 'ERROR', detalle: mensaje.slice(0, 500) })
      .where('id', '=', id)
      .execute();
    throw e;
  }
}
