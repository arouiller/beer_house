import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prepararBase } from '../../src/server/db/arranque.js';
import type { Db } from '../../src/server/db/conexion.js';
import { ejecutarTarea, limpiar } from '../../src/server/cron/tareas.js';
import { baseVacia } from '../ayudas/db.js';

let db: Db;
beforeAll(async () => {
  db = await baseVacia();
  await prepararBase(db, 'testing');
});
afterAll(async () => {
  await db.destroy();
});

describe('cron (05 §10.3, VP-06)', () => {
  it('registra una ejecución correcta', async () => {
    await ejecutarTarea(db, 'prueba_ok', async () => 'listo');
    const fila = await db.selectFrom('cron_ejecucion').selectAll().where('tarea', '=', 'prueba_ok').executeTakeFirstOrThrow();
    expect(fila.resultado).toBe('OK');
    expect(fila.detalle).toBe('listo');
    expect(fila.fin_en).not.toBeNull();
  });

  it('registra una ejecución fallida y propaga el error', async () => {
    await expect(
      ejecutarTarea(db, 'prueba_error', async () => {
        throw new Error('se cayó');
      }),
    ).rejects.toThrow('se cayó');
    const fila = await db.selectFrom('cron_ejecucion').selectAll().where('tarea', '=', 'prueba_error').executeTakeFirstOrThrow();
    expect(fila.resultado).toBe('ERROR');
    expect(fila.detalle).toBe('se cayó');
  });

  it('la limpieza borra lo de más de 90 días y deja lo reciente', async () => {
    const ahora = new Date('2026-11-28T12:00:00Z');
    const viejo = new Date('2026-08-01T00:00:00Z');
    const reciente = new Date('2026-11-01T00:00:00Z');
    await db
      .insertInto('error_servidor')
      .values([
        { en: viejo, ruta: '/a', codigo: 500, mensaje: 'viejo', traza: null },
        { en: reciente, ruta: '/b', codigo: 500, mensaje: 'reciente', traza: null },
      ])
      .execute();
    const detalle = await limpiar(db, ahora);
    expect(detalle).toContain('errores borrados: 1');
    const quedan = await db.selectFrom('error_servidor').select('mensaje').execute();
    expect(quedan.map((e) => e.mensaje)).toEqual(['reciente']);
  });
});
