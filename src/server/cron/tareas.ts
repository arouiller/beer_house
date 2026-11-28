import type { Db } from '../db/conexion.js';
import { log } from '../log.js';

/**
 * Limpieza diaria (05 §10.3): errores y ejecuciones de cron de más de 90 días,
 * intentos de ingreso de más de 30 días y sesiones cerradas hace más de 30
 * días. El inicio y el cierre de cada sesión quedan en la auditoría.
 */
export async function limpiar(db: Db, ahora = new Date()): Promise<string> {
  const dias = (n: number) => new Date(ahora.getTime() - n * 24 * 3600 * 1000);
  const errores = await db.deleteFrom('error_servidor').where('en', '<', dias(90)).executeTakeFirst();
  const crons = await db.deleteFrom('cron_ejecucion').where('inicio_en', '<', dias(90)).executeTakeFirst();
  const intentos = await db.deleteFrom('intento_login').where('en', '<', dias(30)).executeTakeFirst();
  const sesiones = await db.deleteFrom('sesion').where('cerrada_en', '<', dias(30)).executeTakeFirst();
  return (
    `errores borrados: ${errores.numDeletedRows}; ejecuciones de cron borradas: ${crons.numDeletedRows}; ` +
    `intentos de ingreso borrados: ${intentos.numDeletedRows}; sesiones cerradas borradas: ${sesiones.numDeletedRows}`
  );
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
