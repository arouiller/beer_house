import { Kysely, MysqlDialect } from 'kysely';
import { createPool, type Pool } from 'mysql2';
import type { Config } from '../config.js';
import type { BaseDatos } from './esquema.js';

export type Db = Kysely<BaseDatos>;

/**
 * Pool chico (H-04: procesos e hilos compartidos por todo el plan; VP-05).
 *
 * Opciones de tipos y zona horaria (O-3 del desarrollador):
 * - `supportBigNumbers` + `bigNumberStrings: false`: los BIGINT llegan como número
 *   mientras sean exactos en JavaScript (los importes en centavos lo son).
 * - `decimalNumbers`: `SUM()` devuelve DECIMAL; sin esto llega como texto.
 * - `timezone: 'Z'` y `time_zone = '+00:00'` en cada conexión: DATETIME en UTC (DA-12).
 */
export function crearPool(db: Config['db'], conexiones = 5): Pool {
  const pool = createPool({
    host: db.host,
    port: db.port,
    database: db.database,
    user: db.user,
    password: db.password,
    connectionLimit: conexiones,
    waitForConnections: true,
    charset: 'utf8mb4_unicode_ci',
    supportBigNumbers: true,
    bigNumberStrings: false,
    decimalNumbers: true,
    timezone: 'Z',
    dateStrings: false,
  });
  pool.on('connection', (conn) => {
    conn.query("SET time_zone = '+00:00'");
  });
  return pool;
}

export function crearDb(db: Config['db'], conexiones = 5): Db {
  return new Kysely<BaseDatos>({ dialect: new MysqlDialect({ pool: crearPool(db, conexiones) }) });
}
