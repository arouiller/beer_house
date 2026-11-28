import type { Server } from 'node:http';
import { cargarEnvLocal, leerConfig } from './config.js';
import { prepararBase } from './db/arranque.js';
import { crearDb } from './db/conexion.js';
import { crearApp } from './http/app.js';
import { log } from './log.js';
import { leerInfoBuild } from './version.js';

/**
 * Archivo de entrada para Hostinger (dist/server/index.js, 06 PRO-01).
 * Orden de arranque (05 §9.1): marca de ambiente → migraciones → (carga inicial) → Express.
 */
async function main(): Promise<void> {
  cargarEnvLocal();
  const arranqueEn = new Date();
  const config = leerConfig();
  const build = leerInfoBuild();
  log('info', 'arranque', { ambiente: config.ambiente, version: build.version, commit: build.commit, node: process.version });

  const db = crearDb(config.db);
  try {
    const { migracionesAplicadas, cargaInicial } = await prepararBase(db, config.ambiente);
    log('info', 'base_preparada', { migraciones_aplicadas: migracionesAplicadas, carga_inicial: cargaInicial });
  } catch (e) {
    await db.destroy().catch(() => undefined);
    throw e;
  }

  const app = crearApp({ config, db, build, arranqueEn });
  const server: Server = app.listen(config.port, () => log('info', 'escuchando', { puerto: config.port }));

  const cerrar = (senal: string) => {
    log('info', 'cierre', { senal });
    server.close(() => {
      db.destroy().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 10_000).unref();
  };
  process.on('SIGTERM', () => cerrar('SIGTERM'));
  process.on('SIGINT', () => cerrar('SIGINT'));
}

main().catch((e: unknown) => {
  log('error', 'arranque_fallido', {
    tipo: e instanceof Error ? e.name : typeof e,
    mensaje: e instanceof Error ? e.message : String(e),
  });
  process.exit(1);
});
