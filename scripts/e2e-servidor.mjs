// Servidor para las pruebas de punta a punta (Playwright): vacía la base
// DB_NAME_E2E, y arranca la app compilada contra ella, en el puerto 3100.
// Así cada corrida empieza como un sitio recién creado: migraciones y carga
// inicial (05 DA-15, DA-18).
import { existsSync } from 'node:fs';
import { createConnection } from 'mysql2/promise';

if (existsSync('.env')) process.loadEnvFile('.env');
const base = process.env.DB_NAME_E2E ?? 'beer_e2e';
if (!/e2e/.test(base) || base === process.env.DB_NAME) throw new Error('DB_NAME_E2E tiene que tener "e2e" en el nombre y ser distinta de DB_NAME.');

const conn = await createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});
await conn.query(`DROP DATABASE IF EXISTS \`${base}\``);
await conn.query(`CREATE DATABASE \`${base}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
await conn.end();

Object.assign(process.env, {
  AMBIENTE: 'desarrollo',
  DB_NAME: base,
  PORT: '3100',
  PUBLIC_BASE_URL: 'http://localhost:3100',
  DIAGNOSTICO_TOKEN: '',
});
await import('../dist/server/index.js');
