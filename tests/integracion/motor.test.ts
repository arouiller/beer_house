import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Db } from '../../src/server/db/conexion.js';
import { baseVacia } from '../ayudas/db.js';

/**
 * Lo que la arquitectura necesita del motor de la base (VP-03, 05 §6.2) y de
 * la conexión (O-3). Se corre contra el mismo motor y versión que el hosting.
 */
let db: Db;
beforeAll(async () => {
  db = await baseVacia();
});
afterAll(async () => {
  await db.destroy();
});

describe('tipos de mysql2 (O-3)', () => {
  it('BIGINT y SUM() llegan como número, no como texto', async () => {
    await sql`CREATE TABLE importe (id INT PRIMARY KEY, centavos BIGINT NOT NULL)`.execute(db);
    await sql`INSERT INTO importe VALUES (1, 150000), (2, 20050), (3, 9007199254740)`.execute(db);
    const r = await sql<{ centavos: unknown }>`SELECT centavos FROM importe WHERE id = 1`.execute(db);
    expect(r.rows[0]?.centavos).toBe(150000);
    const s = await sql<{ total: unknown }>`SELECT SUM(centavos) AS total FROM importe WHERE id IN (1, 2)`.execute(db);
    expect(s.rows[0]?.total).toBe(170050);
    expect(typeof s.rows[0]?.total).toBe('number');
    const grande = await sql<{ centavos: unknown }>`SELECT centavos FROM importe WHERE id = 3`.execute(db);
    expect(grande.rows[0]?.centavos).toBe(9007199254740);
  });

  it('DATETIME se guarda y se lee en UTC (DA-12)', async () => {
    await sql`CREATE TABLE momento (id INT PRIMARY KEY, en DATETIME(3) NOT NULL)`.execute(db);
    // 02:30 en Argentina del sábado = 05:30 UTC: la jornada que pasa la medianoche.
    const en = new Date('2026-11-29T05:30:00.123Z');
    await sql`INSERT INTO momento VALUES (1, ${en})`.execute(db);
    const texto = await sql<{ t: string }>`SELECT DATE_FORMAT(en, '%Y-%m-%d %H:%i:%s.%f') AS t FROM momento`.execute(db);
    expect(texto.rows[0]?.t).toBe('2026-11-29 05:30:00.123000');
    const leido = await sql<{ en: Date }>`SELECT en FROM momento`.execute(db);
    expect(leido.rows[0]?.en.toISOString()).toBe(en.toISOString());
  });
});

describe('motor de la base (VP-03, 05 §6.2)', () => {
  it('columna generada STORED con UNIQUE: una sola fila abierta, muchas cerradas', async () => {
    await sql`
      CREATE TABLE cuenta_prueba (
        id INT PRIMARY KEY AUTO_INCREMENT,
        mesa_id INT NOT NULL,
        estado VARCHAR(10) NOT NULL,
        mesa_abierta INT GENERATED ALWAYS AS (IF(estado = 'ABIERTA', mesa_id, NULL)) STORED,
        UNIQUE KEY cuenta_mesa_abierta (mesa_abierta)
      )`.execute(db);
    await sql`INSERT INTO cuenta_prueba (mesa_id, estado) VALUES (5, 'COBRADA'), (5, 'COBRADA'), (5, 'ABIERTA')`.execute(db);
    await expect(sql`INSERT INTO cuenta_prueba (mesa_id, estado) VALUES (5, 'ABIERTA')`.execute(db)).rejects.toThrow(/Duplicate/i);
    await sql`UPDATE cuenta_prueba SET estado = 'COBRADA' WHERE estado = 'ABIERTA'`.execute(db);
    await sql`INSERT INTO cuenta_prueba (mesa_id, estado) VALUES (5, 'ABIERTA')`.execute(db);
  });

  it('nombre de barra único sin distinguir mayúsculas (CU-09 2a)', async () => {
    await sql`
      CREATE TABLE barra_prueba (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nombre VARCHAR(40) NOT NULL,
        estado VARCHAR(10) NOT NULL,
        nombre_abierto VARCHAR(40) GENERATED ALWAYS AS (IF(estado = 'ABIERTA', LOWER(nombre), NULL)) STORED,
        UNIQUE KEY barra_nombre_abierto (nombre_abierto)
      )`.execute(db);
    await sql`INSERT INTO barra_prueba (nombre, estado) VALUES ('Remera Roja', 'ABIERTA')`.execute(db);
    await expect(sql`INSERT INTO barra_prueba (nombre, estado) VALUES ('remera roja', 'ABIERTA')`.execute(db)).rejects.toThrow(/Duplicate/i);
  });

  it('aplica CHECK (configuracion, 05 §6.3)', async () => {
    await sql`
      CREATE TABLE config_prueba (
        id INT PRIMARY KEY,
        intervalo INT NOT NULL,
        CONSTRAINT intervalo_valido CHECK (intervalo = 0 OR intervalo BETWEEN 15 AND 120)
      )`.execute(db);
    await sql`INSERT INTO config_prueba VALUES (1, 30)`.execute(db);
    await expect(sql`UPDATE config_prueba SET intervalo = 10 WHERE id = 1`.execute(db)).rejects.toThrow();
  });

  it('acepta el tipo JSON (auditoría, 05 §6.4)', async () => {
    await sql`CREATE TABLE auditoria_prueba (id INT PRIMARY KEY, antes JSON)`.execute(db);
    await sql`INSERT INTO auditoria_prueba VALUES (1, ${JSON.stringify({ estado: 'ABIERTA' })})`.execute(db);
    const r = await sql<{ e: string }>`SELECT JSON_UNQUOTE(JSON_EXTRACT(antes, '$.estado')) AS e FROM auditoria_prueba`.execute(db);
    expect(r.rows[0]?.e).toBe('ABIERTA');
  });

  it('SELECT … FOR UPDATE bloquea la fila hasta el fin de la transacción (05 §7.2)', async () => {
    await sql`CREATE TABLE bloqueo_prueba (id INT PRIMARY KEY, v INT NOT NULL)`.execute(db);
    await sql`INSERT INTO bloqueo_prueba VALUES (1, 0)`.execute(db);
    const orden: string[] = [];

    let soltar!: () => void;
    const listoParaSoltar = new Promise<void>((r) => (soltar = r));
    let tomado!: () => void;
    const yaTomado = new Promise<void>((r) => (tomado = r));

    const primera = db.transaction().execute(async (t) => {
      await sql`SELECT v FROM bloqueo_prueba WHERE id = 1 FOR UPDATE`.execute(t);
      orden.push('A bloquea');
      tomado();
      await listoParaSoltar;
      await sql`UPDATE bloqueo_prueba SET v = v + 1 WHERE id = 1`.execute(t);
      orden.push('A confirma');
    });

    await yaTomado;
    const segunda = db.transaction().execute(async (t) => {
      const r = await sql<{ v: number }>`SELECT v FROM bloqueo_prueba WHERE id = 1 FOR UPDATE`.execute(t);
      orden.push(`B lee ${r.rows[0]?.v}`);
    });
    await new Promise((r) => setTimeout(r, 300));
    soltar();
    await Promise.all([primera, segunda]);

    // B espera a que A confirme, y lee el valor ya actualizado.
    expect(orden).toEqual(['A bloquea', 'A confirma', 'B lee 1']);
  });
});
