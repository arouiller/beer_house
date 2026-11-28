import { createHash, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Router, type Request } from 'express';
import { sql } from 'kysely';
import type { Config } from '../config.js';
import type { Db } from '../db/conexion.js';
import type { InfoBuild } from '../version.js';

/**
 * Página de diagnóstico (DA-19, aprobada en QA-22). No muestra datos del
 * negocio: versión, arranque, migraciones, motor de la base, cron, errores
 * técnicos ya saneados y consumo del proceso (O-5).
 *
 * Si DIAGNOSTICO_TOKEN no está cargado, la ruta no existe (404).
 */
export function rutasDiagnostico(config: Config, db: Db, build: InfoBuild, arranqueEn: Date): Router {
  const r = Router();
  const token = config.diagnosticoToken;
  if (!token) return r;
  const esperado = createHash('sha256').update(token).digest();

  r.get('/api/diagnostico', async (req, res) => {
    if (!tokenValido(req, esperado)) {
      res.status(401).json({ codigo: 'NO_AUTORIZADO', mensaje: 'Falta el token de diagnóstico o no es válido.' });
      return;
    }
    res.set('Cache-Control', 'no-store');
    res.json(await armarDiagnostico(config, db, build, arranqueEn, req));
  });
  return r;
}

function tokenValido(req: Request, esperado: Buffer): boolean {
  const cabecera = req.get('authorization') ?? '';
  const m = /^Bearer (.+)$/.exec(cabecera);
  if (!m?.[1]) return false;
  const recibido = createHash('sha256').update(m[1]).digest();
  return timingSafeEqual(recibido, esperado);
}

async function armarDiagnostico(config: Config, db: Db, build: InfoBuild, arranqueEn: Date, req: Request) {
  const base = await estadoBase(db);
  return {
    ambiente: config.ambiente,
    build,
    arranque_en: arranqueEn.toISOString(),
    servidor_en: new Date().toISOString(),
    node: process.version,
    base,
    proceso: estadoProceso(),
    // Para VP-04: cómo llega la solicitud a través del proxy de Hostinger.
    solicitud: {
      protocolo: req.protocol,
      ip_vista: req.ip ?? null,
      tiene_x_forwarded_for: req.get('x-forwarded-for') !== undefined,
      tiene_x_forwarded_proto: req.get('x-forwarded-proto') !== undefined,
    },
  };
}

async function estadoBase(db: Db) {
  try {
    const motor = await sql<{ version: string; zona: string; zona_sistema: string }>`
      SELECT VERSION() AS version, @@session.time_zone AS zona, @@system_time_zone AS zona_sistema
    `.execute(db);
    const marca = await db.selectFrom('ambiente').select(['nombre', 'creado_en', 'carga_inicial_en']).executeTakeFirst();
    const migraciones = await sql<{ name: string; timestamp: string }>`
      SELECT name, timestamp FROM kysely_migration ORDER BY name
    `.execute(db);
    const cron = await sql<{ tarea: string; inicio_en: Date; fin_en: Date | null; resultado: string; detalle: string | null }>`
      SELECT c.tarea, c.inicio_en, c.fin_en, c.resultado, c.detalle
      FROM cron_ejecucion c
      JOIN (SELECT tarea, MAX(id) AS id FROM cron_ejecucion GROUP BY tarea) u ON u.id = c.id
      ORDER BY c.tarea
    `.execute(db);
    const errores = await db
      .selectFrom('error_servidor')
      .select(['en', 'ruta', 'codigo', 'mensaje'])
      .orderBy('id', 'desc')
      .limit(20)
      .execute();
    const fila = motor.rows[0];
    return {
      conectada: true,
      motor: fila?.version ?? null,
      es_mariadb: /mariadb/i.test(fila?.version ?? ''),
      zona_horaria_sesion: fila?.zona ?? null,
      zona_horaria_sistema: fila?.zona_sistema ?? null,
      marca_ambiente: marca ?? null,
      migraciones: migraciones.rows.map((m) => ({ nombre: m.name, aplicada_en: m.timestamp })),
      cron: cron.rows,
      errores_recientes: errores,
    };
  } catch (e) {
    return { conectada: false, error: e instanceof Error ? e.message : String(e) };
  }
}

function estadoProceso() {
  const mem = process.memoryUsage();
  return {
    pid: process.pid,
    activo_segundos: Math.round(process.uptime()),
    hilos: hilosDelProceso(),
    memoria_mb: {
      rss: Math.round(mem.rss / 1048576),
      heap_usado: Math.round(mem.heapUsed / 1048576),
    },
    uv_threadpool_size: process.env.UV_THREADPOOL_SIZE ?? 'por defecto (4)',
  };
}

/** Cantidad de hilos del proceso, en Linux (H-04). En Windows no hay /proc. */
function hilosDelProceso(): number | null {
  try {
    const m = /^Threads:\s+(\d+)/m.exec(readFileSync('/proc/self/status', 'utf8'));
    return m?.[1] ? Number(m[1]) : null;
  } catch {
    return null;
  }
}
