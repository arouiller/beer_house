import { sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { ErrorAmbiente, prepararBase } from '../../src/server/db/arranque.js';
import { crearDb, type Db } from '../../src/server/db/conexion.js';
import { baseVacia, configBasePrueba } from '../ayudas/db.js';

let abiertas: Db[] = [];
afterEach(async () => {
  await Promise.all(abiertas.map((d) => d.destroy()));
  abiertas = [];
});
function registrar(db: Db): Db {
  abiertas.push(db);
  return db;
}

async function tablas(db: Db): Promise<string[]> {
  const r = await sql<{ t: string }>`SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY t`.execute(db);
  return r.rows.map((x) => x.t.toLowerCase());
}

describe('arranque: marca de ambiente y migraciones (DA-15, DA-22)', () => {
  it('en una base vacía, migra y guarda la marca del ambiente', async () => {
    const db = registrar(await baseVacia());
    const r = await prepararBase(db, 'testing');
    expect(r.migracionesAplicadas).toEqual(['0001_base', '0002_modelo', '0003_operatoria', '0004_pin', '0005_clave_cierre', '0006_mesas_con_nombre', '0007_growlers']);
    const marca = await db.selectFrom('ambiente').selectAll().execute();
    expect(marca).toHaveLength(1);
    expect(marca[0]?.nombre).toBe('testing');
  });

  it('al volver a arrancar no repite migraciones', async () => {
    const db = registrar(await baseVacia());
    await prepararBase(db, 'testing');
    const r = await prepararBase(db, 'testing');
    expect(r.migracionesAplicadas).toEqual([]);
  });

  it('no arranca si la base es de otro ambiente, y no la modifica (VP-08)', async () => {
    const db = registrar(await baseVacia());
    await prepararBase(db, 'produccion');
    const antes = await tablas(db);

    await expect(prepararBase(db, 'testing')).rejects.toThrow(ErrorAmbiente);
    await expect(prepararBase(db, 'testing')).rejects.toThrow(/es de "produccion".*AMBIENTE=testing/);
    expect(await tablas(db)).toEqual(antes);
  });

  it('no arranca sobre una base con tablas ajenas y sin marca', async () => {
    const db = registrar(await baseVacia());
    await sql`CREATE TABLE wp_posts (id INT PRIMARY KEY)`.execute(db);
    await expect(prepararBase(db, 'testing')).rejects.toThrow(/no tiene marca de ambiente/);
    expect(await tablas(db)).toEqual(['wp_posts']);
  });

  it('la marca es una fila única', async () => {
    const db = registrar(await baseVacia());
    await prepararBase(db, 'testing');
    await expect(
      db.insertInto('ambiente').values({ id: 2, nombre: 'produccion', creado_en: new Date(), carga_inicial_en: null }).execute(),
    ).rejects.toThrow();
  });

  it('dos procesos que arrancan a la vez migran una sola vez (GET_LOCK)', async () => {
    await baseVacia(1).then((d) => d.destroy());
    const cfg = configBasePrueba();
    const a = registrar(crearDb(cfg));
    const b = registrar(crearDb(cfg));
    const [ra, rb] = await Promise.all([prepararBase(a, 'testing'), prepararBase(b, 'testing')]);
    expect([...ra.migracionesAplicadas, ...rb.migracionesAplicadas]).toEqual(['0001_base', '0002_modelo', '0003_operatoria', '0004_pin', '0005_clave_cierre', '0006_mesas_con_nombre', '0007_growlers']);
    const marca = await a.selectFrom('ambiente').selectAll().execute();
    expect(marca).toHaveLength(1);
  });
});
