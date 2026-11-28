import { createConnection } from 'mysql2/promise';
import type { Config } from '../../src/server/config.js';
import { crearDb, type Db } from '../../src/server/db/conexion.js';

/**
 * Datos de la base de prueba (DB_NAME_TEST). Se niega a usar la base de
 * desarrollo, o una que no tenga "test" en el nombre, porque la borra.
 */
export function configBasePrueba(): Config['db'] {
  const nombre = process.env.DB_NAME_TEST;
  if (!nombre || !/test/i.test(nombre) || nombre === process.env.DB_NAME) {
    throw new Error('DB_NAME_TEST tiene que existir, tener "test" en el nombre y ser distinta de DB_NAME.');
  }
  return {
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    database: nombre,
    user: process.env.DB_USER ?? '',
    password: process.env.DB_PASSWORD ?? '',
  };
}

/** Borra y vuelve a crear la base de prueba, vacía. */
export async function recrearBasePrueba(): Promise<Config['db']> {
  const cfg = configBasePrueba();
  const conn = await createConnection({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password });
  try {
    await conn.query(`DROP DATABASE IF EXISTS \`${cfg.database}\``);
    await conn.query(`CREATE DATABASE \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } finally {
    await conn.end();
  }
  return cfg;
}

export async function baseVacia(conexiones = 5): Promise<Db> {
  return crearDb(await recrearBasePrueba(), conexiones);
}
