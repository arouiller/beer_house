import { sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { prepararBase } from '../../src/server/db/arranque.js';
import type { Db } from '../../src/server/db/conexion.js';
import { verificarContrasena } from '../../src/server/seguridad/contrasenas.js';
import { GERENTE_TESTING } from '../../src/server/db/carga_inicial/juegos.js';
import { baseVacia } from '../ayudas/db.js';

let db: Db | null = null;
afterEach(async () => {
  await db?.destroy();
  db = null;
});

describe('carga inicial (RF-ACC-10, 04 §5, 05 DA-18)', () => {
  it('testing: los datos de 04 §5, sin carta ni otros usuarios (DV-03)', async () => {
    db = await baseVacia();
    const r = await prepararBase(db, 'testing');
    expect(r.cargaInicial).toBe('CARGADA');

    const usuarios = await db.selectFrom('usuario').selectAll().execute();
    expect(usuarios).toHaveLength(1);
    expect(usuarios[0]).toMatchObject({ nombre_usuario: 'gerente', contrasena_temporal: 1, activo: 1 });
    expect(usuarios[0]!.contrasena_hash).toBe(GERENTE_TESTING.contrasenaHash);
    const roles = await db.selectFrom('usuario_rol').select('rol').execute();
    expect(roles.map((x) => x.rol)).toEqual(['GERENTE']);

    // El rol Barman sigue en la tabla, inactivo (P-19, migración 0003).
    expect((await db.selectFrom('rol').select(['codigo', 'activo']).orderBy('orden').execute()).map((x) => `${x.codigo}:${x.activo}`)).toEqual(['GERENTE:1', 'MOZO:1', 'BARMAN:0', 'COCINERO:1']);
    const medios = await db.selectFrom('medio_pago').select(['nombre', 'es_efectivo']).orderBy('orden').execute();
    expect(medios.map((m) => m.nombre)).toEqual(['Efectivo', 'Débito', 'QR', 'Mercado Pago', 'Transferencia']);
    expect(medios.filter((m) => m.es_efectivo === 1).map((m) => m.nombre)).toEqual(['Efectivo']);

    const mesas = await db
      .selectFrom('mesa')
      .innerJoin('sector_salon', 'sector_salon.id', 'mesa.sector_id')
      .select(['mesa.nombre as mesa', 'sector_salon.nombre as sector'])
      .orderBy('sector_salon.orden')
      .orderBy('mesa.orden')
      .execute();
    expect(mesas).toHaveLength(12);
    expect(mesas.filter((m) => m.sector === 'Interior').map((m) => m.mesa)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(mesas.filter((m) => m.sector === 'Exterior').map((m) => m.mesa)).toEqual(['7', '8', '9', '10', '11', '12']);

    const conf = await db.selectFrom('configuracion').selectAll().executeTakeFirstOrThrow();
    expect(conf).toMatchObject({ inactividad_minutos: 360, intervalo_actualizacion_segundos: 30 });
    expect(await db.selectFrom('producto').select('id').execute()).toHaveLength(0);
    expect(await db.selectFrom('categoria').select('id').execute()).toHaveLength(0);

    const marca = await db.selectFrom('ambiente').select('carga_inicial_en').executeTakeFirstOrThrow();
    expect(marca.carga_inicial_en).not.toBeNull();
  });

  it('el hash del gerente de testing es un scrypt válido (la contraseña la tiene el dueño)', async () => {
    expect(GERENTE_TESTING.contrasenaHash).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(await verificarContrasena('cualquier-otra', GERENTE_TESTING.contrasenaHash)).toBe(false);
  });

  it('corre una sola vez', async () => {
    db = await baseVacia();
    await prepararBase(db, 'testing');
    expect((await prepararBase(db, 'testing')).cargaInicial).toBe('YA_HECHA');
    expect(await db.selectFrom('usuario').select('id').execute()).toHaveLength(1);
  });

  it('producción arranca sin usuarios hasta la versión de la puesta en marcha', async () => {
    db = await baseVacia();
    expect((await prepararBase(db, 'produccion')).cargaInicial).toBe('SIN_JUEGO_DE_DATOS');
    expect(await db.selectFrom('usuario').select('id').execute()).toHaveLength(0);
    expect(await db.selectFrom('mesa').select('id').execute()).toHaveLength(0);
  });

  it('después de vaciar la base de testing (06 PRO-14), vuelve a migrar y a cargar sola', async () => {
    db = await baseVacia();
    await prepararBase(db, 'testing');
    await db.insertInto('categoria').values({ nombre: 'Cervezas', orden: 1, activa: 1 }).execute();

    // Lo que hace el dueño en phpMyAdmin: eliminar todas las tablas.
    const tablas = await sql<{ t: string }>`SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()`.execute(db);
    await sql`SET FOREIGN_KEY_CHECKS = 0`.execute(db);
    for (const { t } of tablas.rows) await sql`DROP TABLE ${sql.id(t)}`.execute(db);
    await sql`SET FOREIGN_KEY_CHECKS = 1`.execute(db);
    await db.destroy();

    const { crearDb } = await import('../../src/server/db/conexion.js');
    const { configBasePrueba } = await import('../ayudas/db.js');
    db = crearDb(configBasePrueba());
    const r = await prepararBase(db, 'testing');
    expect(r.migracionesAplicadas).toEqual(['0001_base', '0002_modelo', '0003_operatoria', '0004_pin', '0005_clave_cierre', '0006_mesas_con_nombre', '0007_growlers']);
    expect(r.cargaInicial).toBe('CARGADA');
    expect((await db.selectFrom('ambiente').select('nombre').executeTakeFirstOrThrow()).nombre).toBe('testing');
    expect(await db.selectFrom('categoria').select('id').execute()).toHaveLength(0);
  });
});
