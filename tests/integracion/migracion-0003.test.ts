import { sql, type Kysely } from 'kysely';
import { Migrator } from 'kysely/migration';
import { afterEach, describe, expect, it } from 'vitest';
import type { Ambiente } from '../../src/server/config.js';
import { prepararBase } from '../../src/server/db/arranque.js';
import type { Db } from '../../src/server/db/conexion.js';
import { migracionOperatoria } from '../../src/server/db/migraciones/0003_operatoria.js';
import { ProveedorMigraciones } from '../../src/server/db/migraciones/index.js';
import { baseVacia } from '../ayudas/db.js';

/**
 * Migración 0003 de la 2.0.0 (05 DA-25, ronda 6 §4.3): en testing borra los
 * datos de operación y conserva usuarios y carta; fuera de testing, con
 * jornadas, no hace nada y la app no arranca; se puede repetir si se corta.
 */
let abiertas: Db[] = [];
afterEach(async () => {
  await Promise.all(abiertas.map((d) => d.destroy()));
  abiertas = [];
});

/** Una base en la versión 1.x (migraciones 0001 y 0002) con datos de una noche, como testing. */
async function baseVersion1(ambiente: Ambiente): Promise<Db> {
  const db = await baseVacia();
  abiertas.push(db);
  const m = new Migrator({ db, provider: new ProveedorMigraciones(ambiente) });
  const r = await m.migrateTo('0002_modelo');
  if (r.error) throw r.error;
  const q = (s: string) => sql.raw(s).execute(db);
  await q(`INSERT INTO usuario (id, nombre, nombre_usuario, contrasena_hash, contrasena_temporal, activo, creado_en) VALUES
    (1, 'Ana', 'ana', 'x', 0, 1, NOW()), (2, 'Sofía', 'sofi', 'x', 0, 1, NOW()), (3, 'Martín', 'martin', 'x', 0, 1, NOW())`);
  await q(`INSERT INTO usuario_rol (usuario_id, rol) VALUES (1, 'GERENTE'), (2, 'MOZO'), (2, 'BARMAN'), (3, 'BARMAN')`);
  await q(`INSERT INTO sesion (usuario_id, token_hash, rol_activo, creada_en, ultimo_uso_en) VALUES
    (3, REPEAT('a', 64), 'BARMAN', NOW(), NOW()), (2, REPEAT('b', 64), 'MOZO', NOW(), NOW())`);
  await q(`INSERT INTO categoria (id, nombre, orden, activa) VALUES (1, 'Cervezas', 1, 1)`);
  await q(`INSERT INTO producto (id, categoria_id, nombre, sector, es_tirada, activo, disponible) VALUES (1, 1, 'IPA', 'BARRA', 0, 1, 1)`);
  await q(`INSERT INTO presentacion (id, producto_id, nombre, precio_centavos, orden, activa, disponible) VALUES (1, 1, 'Pinta', 520000, 1, 1, 1)`);
  await q(`INSERT INTO medio_pago (id, nombre, es_efectivo, orden, activo) VALUES (1, 'Efectivo', 1, 1, 1)`);
  await q(`INSERT INTO jornada (id, fecha, estado, efectivo_inicial_centavos, abierta_en, abierta_por) VALUES (1, '2026-11-27', 'ABIERTA', 0, NOW(), 1)`);
  await q(`INSERT INTO cuenta (id, jornada_id, tipo, nombre_amistoso, estado, abierta_en, abierta_por, cobrada_en, cobrada_por) VALUES (1, 1, 'BARRA', 'Lucas', 'COBRADA', NOW(), 3, NOW(), 3)`);
  await q(`INSERT INTO pedido (id, cuenta_id, usuario_id, rol_activo, confirmado_en, clave_idempotencia) VALUES (1, 1, 3, 'BARMAN', NOW(), UUID())`);
  await q(`INSERT INTO item (pedido_id, cuenta_id, presentacion_id, cantidad, precio_unitario_centavos, nombre_producto, nombre_presentacion, sector, estado, pendiente_en)
    VALUES (1, 1, 1, 1, 520000, 'IPA', 'Pinta', 'BARRA', 'LISTO', NOW())`);
  await q(`INSERT INTO pago (cuenta_id, medio_pago_id, importe_centavos, usuario_id, rol_activo, en) VALUES (1, 1, 520000, 3, 'BARMAN', NOW())`);
  await q(`INSERT INTO movimiento_caja (jornada_id, tipo, importe_centavos, motivo, usuario_id, rol_activo, en) VALUES (1, 'RETIRO', 100, 'x', 1, 'GERENTE', NOW())`);
  await q(`INSERT INTO auditoria (en, operacion, entidad, entidad_id) VALUES (NOW(), 'COBRO_CUENTA', 'cuenta', 1), (NOW(), 'ALTA_USUARIO', 'usuario', 2)`);
  return db;
}

const contar = async (db: Kysely<any>, tabla: string) => Number((await sql<{ n: number }>`SELECT COUNT(*) AS n FROM ${sql.table(tabla)}`.execute(db)).rows[0]!.n);
const columnas = async (db: Kysely<any>, tabla: string) =>
  (await sql<{ c: string }>`SELECT column_name AS c FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ${tabla}`.execute(db)).rows.map((r) => r.c.toLowerCase());

describe('migración 0003 (DA-25)', () => {
  it('en testing borra la operación, conserva usuarios y carta, y pasa los Barman a Mozo', async () => {
    const db = await baseVersion1('testing');
    const r = await prepararBase(db, 'testing');
    expect(r.migracionesAplicadas).toEqual(['0003_operatoria', '0004_pin', '0005_clave_cierre', '0006_mesas_con_nombre', '0007_growlers']);

    for (const t of ['jornada', 'cuenta', 'pedido', 'item', 'pago', 'movimiento_caja']) expect(await contar(db, t), t).toBe(0);
    expect(await contar(db, 'usuario')).toBeGreaterThanOrEqual(3);
    expect(await contar(db, 'presentacion')).toBe(1);
    expect(await contar(db, 'medio_pago')).toBeGreaterThanOrEqual(1);
    // La auditoría de la operación se borra; la de usuarios, no.
    const auditoria = await db.selectFrom('auditoria').select(['operacion']).execute();
    expect(auditoria.map((a) => a.operacion)).toContain('ALTA_USUARIO');
    expect(auditoria.map((a) => a.operacion)).not.toContain('COBRO_CUENTA');

    // Roles (04 §6): quien tenía Barman tiene Mozo, una sola vez; Barman queda inactivo.
    const roles = await db.selectFrom('usuario_rol').select(['usuario_id', 'rol']).where('usuario_id', 'in', [2, 3]).orderBy('usuario_id').execute();
    expect(roles.map((x) => `${x.usuario_id}:${x.rol}`)).toEqual(['2:MOZO', '3:MOZO']);
    expect((await db.selectFrom('rol').select('activo').where('codigo', '=', 'BARMAN').executeTakeFirstOrThrow()).activo).toBe(0);
    const sesiones = await db.selectFrom('sesion').select(['usuario_id', 'cerrada_en', 'motivo_cierre']).orderBy('usuario_id').execute();
    expect(sesiones.map((s) => [s.usuario_id, s.motivo_cierre])).toEqual([
      [2, null],
      [3, 'ROL_DESACTIVADO'],
    ]);

    // El modelo nuevo (05 §6.3).
    expect(await columnas(db, 'cuenta')).toEqual(expect.arrayContaining(['cerrada_en', 'rol_cierre']));
    expect(await columnas(db, 'cuenta')).not.toContain('cobrada_en');
    expect(await columnas(db, 'pago')).not.toContain('medio_pago_id');
    for (const t of ['pago_medio', 'pago_item', 'devolucion']) expect(await contar(db, t)).toBe(0);
  });

  it('fuera de testing, con jornadas, no cambia nada y la app no arranca', async () => {
    const db = await baseVersion1('produccion');
    await expect(prepararBase(db, 'produccion')).rejects.toThrow(/no se aplicó: la base tiene 1 jornada\(s\) y no es la de testing/);
    expect(await contar(db, 'jornada')).toBe(1);
    expect(await contar(db, 'pago')).toBe(1);
    expect(await columnas(db, 'cuenta')).toContain('cobrada_en');
    expect((await db.selectFrom('usuario_rol').select('rol').where('usuario_id', '=', 3).execute()).map((x) => x.rol)).toEqual(['BARMAN']);
  });

  it('una base de testing marcada como otro ambiente tampoco se toca', async () => {
    const db = await baseVersion1('desarrollo');
    await expect(migracionOperatoria('testing').up(db)).rejects.toThrow(/marca de la base=desarrollo/);
    expect(await contar(db, 'jornada')).toBe(1);
  });

  it('si el arranque se corta a mitad de camino, se puede repetir sin problemas', async () => {
    const db = await baseVersion1('testing');
    // Primera corrida completa, pero sin registrarse (como si se cortara antes de anotarla).
    await migracionOperatoria('testing').up(db);
    // Una base a medio cambiar: falta una tabla nueva y el rol Barman sigue activo.
    await sql`DROP TABLE devolucion`.execute(db);
    await sql`UPDATE rol SET activo = 1 WHERE codigo = 'BARMAN'`.execute(db);
    const r = await prepararBase(db, 'testing');
    expect(r.migracionesAplicadas).toEqual(['0003_operatoria', '0004_pin', '0005_clave_cierre', '0006_mesas_con_nombre', '0007_growlers']);
    expect(await contar(db, 'devolucion')).toBe(0);
    expect((await db.selectFrom('rol').select('activo').where('codigo', '=', 'BARMAN').executeTakeFirstOrThrow()).activo).toBe(0);
  });

  it('en una base sin jornadas corre en cualquier ambiente (producción nace vacía con la 2.0.0)', async () => {
    const db = await baseVacia();
    abiertas.push(db);
    const r = await prepararBase(db, 'produccion');
    expect(r.migracionesAplicadas).toEqual(['0001_base', '0002_modelo', '0003_operatoria', '0004_pin', '0005_clave_cierre', '0006_mesas_con_nombre', '0007_growlers']);
  });
});
