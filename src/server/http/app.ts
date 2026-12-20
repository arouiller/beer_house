import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import helmet from 'helmet';
import { sql } from 'kysely';
import type { ErrorApi, RespuestaAmbiente } from '../../shared/api.js';
import { rutasCartaQr } from '../carta/routes.js';
import { rutasCarta } from '../modules/car/routes.js';
import { rutasOperacion } from '../modules/ate/routes.js';
import { rutasGrowlers } from '../modules/grw/routes.js';
import type { Config } from '../config.js';
import type { Db } from '../db/conexion.js';
import { rutasDiagnostico } from '../diagnostico/routes.js';
import { sanearMensaje, sanearTraza } from '../diagnostico/sanear.js';
import { ErrorNegocio, esClaveDuplicada } from '../errores.js';
import { log } from '../log.js';
import { rutasAcceso } from '../modules/acc/routes.js';
import { rutasQr } from '../modules/adm/qr.js';
import { rutasVaciar } from '../modules/adm/vaciar.js';
import { cargarSesion } from '../modules/acc/sesiones.js';
import type { InfoBuild } from '../version.js';

export type OpcionesApp = {
  config: Config;
  db: Db;
  build: InfoBuild;
  arranqueEn: Date;
  /** Carpeta con el build de Vite. Por defecto, dist/web. */
  carpetaWeb?: string;
};

const INTERVALO_INICIAL_SEGUNDOS = 30; // RF-COM-10, si todavía no hay configuración cargada.

export function crearApp({ config, db, build, arranqueEn, carpetaWeb }: OpcionesApp): express.Express {
  const app = express();
  app.disable('x-powered-by');
  // Detrás del proxy de Hostinger. Cuántos saltos hay se confirma en VP-04
  // (el diagnóstico muestra la IP y el protocolo que ve la app).
  app.set('trust proxy', 1);

  app.use(registrarSolicitud);
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          // La carta QR lleva su CSS en línea (DA-16).
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:'],
          'font-src': ["'self'"],
          'connect-src': ["'self'"],
          'object-src': ["'none'"],
          'base-uri': ["'self'"],
          'frame-ancestors': ["'none'"],
          'form-action': ["'self'"],
        },
      },
      strictTransportSecurity: config.nodeEnv === 'production' ? { maxAge: 15552000 } : false,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(protegerCsrf(config.publicBaseUrl));
  const cookieSegura = config.nodeEnv === 'production';
  app.use('/api', cargarSesion(db, cookieSegura));

  app.get('/api/salud', async (_req, res) => {
    try {
      await sql`SELECT 1`.execute(db);
      res.set('Cache-Control', 'no-store').json({ ok: true });
    } catch {
      res.status(503).set('Cache-Control', 'no-store').json({ ok: false });
    }
  });

  app.get('/api/ambiente', async (_req, res) => {
    const conf = await db.selectFrom('configuracion').select('intervalo_actualizacion_segundos').where('id', '=', 1).executeTakeFirst();
    const cuerpo: RespuestaAmbiente = {
      ambiente: config.ambiente,
      servidor_en: new Date().toISOString(),
      intervalo_actualizacion_segundos: conf?.intervalo_actualizacion_segundos ?? INTERVALO_INICIAL_SEGUNDOS,
    };
    res.set('Cache-Control', 'no-store').json(cuerpo);
  });

  app.use(rutasDiagnostico(config, db, build, arranqueEn));
  app.use(rutasAcceso(db, cookieSegura));
  app.use(rutasCarta(db));
  app.use(rutasVaciar(db, config.ambiente));
  app.use(rutasQr(config.publicBaseUrl));
  app.use(rutasOperacion(db));
  app.use(rutasGrowlers(db));

  app.use('/api', (_req, res) => {
    const cuerpo: ErrorApi = { codigo: 'NO_ENCONTRADO', mensaje: 'La ruta de la API no existe.' };
    res.status(404).json(cuerpo);
  });

  app.use(rutasCartaQr(db, config.ambiente, build.huella));

  montarAppWeb(app, carpetaWeb ?? carpetaWebPorDefecto());

  // TODO(arquitecto): 05 no define qué muestra la raíz del dominio. Por ahora
  // lleva a la app interna; el QR apunta directo a /carta (DA-17).
  app.get('/', (_req, res) => res.redirect(302, '/app/'));

  app.use(manejarError(db));
  return app;
}

function carpetaWebPorDefecto(): string {
  // dist/server/http/app.js → dist/web
  return join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'web');
}

function montarAppWeb(app: express.Express, carpeta: string): void {
  const indice = join(carpeta, 'index.html');
  if (!existsSync(indice)) {
    app.get('/app{/*resto}', (_req, res) => {
      res.status(503).type('text').send('La aplicación web no está compilada. En desarrollo, usar npm run dev (Vite en el puerto 5173).');
    });
    return;
  }
  // Los archivos de assets/ tienen el hash en el nombre: caché larga.
  app.use(
    '/app/assets',
    express.static(join(carpeta, 'assets'), { immutable: true, maxAge: '365d', index: false, fallthrough: false }),
  );
  // Tipografías con nombre fijo de la carta QR: caché de 30 días, no inmutable.
  app.use('/app/fuentes', express.static(join(carpeta, 'fuentes'), { maxAge: '30d', index: false, fallthrough: false }));
  app.use('/app', express.static(carpeta, { index: false, maxAge: 0 }));
  // Rutas de React Router: siempre index.html, sin caché, para tomar la versión nueva al desplegar.
  app.get('/app{/*resto}', (_req, res) => {
    res.set('Cache-Control', 'no-cache').sendFile(indice);
  });
}

const registrarSolicitud: RequestHandler = (req, res, next) => {
  const inicio = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - inicio) / 1e6;
    log(res.statusCode >= 500 ? 'error' : 'info', 'solicitud', {
      metodo: req.method,
      ruta: req.path,
      codigo: res.statusCode,
      ms: Math.round(ms),
      automatica: req.get('x-actualizacion-automatica') === '1' || undefined,
    });
  });
  next();
};

/**
 * CSRF (05 §8): además de la cookie SameSite=Lax, toda operación que cambia
 * datos exige X-Requested-With y un Origin igual al del sitio.
 */
function protegerCsrf(publicBaseUrl: string): RequestHandler {
  const origenSitio = new URL(publicBaseUrl).origin;
  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origen = req.get('origin');
    if (!req.get('x-requested-with') || origen !== origenSitio) {
      const cuerpo: ErrorApi = { codigo: 'ORIGEN_NO_PERMITIDO', mensaje: 'La solicitud no viene de la aplicación.' };
      res.status(403).json(cuerpo);
      return;
    }
    next();
  };
}

function manejarError(db: Db): ErrorRequestHandler {
  return (err, req, res, _next) => {
    if (err instanceof ErrorNegocio) {
      const cuerpo: ErrorApi = { codigo: err.codigo, mensaje: err.message, ...(err.datos ? { datos: err.datos } : {}) };
      res.status(err.status).json(cuerpo);
      return;
    }
    // Una restricción UNIQUE que no tradujo el servicio: dos cambios a la vez (05 §7.2).
    if (esClaveDuplicada(err)) {
      const cuerpo: ErrorApi = { codigo: 'CONFLICTO', mensaje: 'Otro usuario cambió estos datos recién. Actualizá la pantalla y probá de nuevo.' };
      res.status(409).json(cuerpo);
      return;
    }
    if (err?.type === 'entity.parse.failed') {
      res.status(400).json({ codigo: 'FORMATO_INVALIDO', mensaje: 'La solicitud no es válida.' } satisfies ErrorApi);
      return;
    }
    const codigo = typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
    const mensaje = err instanceof Error ? err.message : String(err);
    if (codigo >= 500) {
      log('error', 'error_servidor', { ruta: req.path, codigo, mensaje, traza: err instanceof Error ? err.stack : undefined });
      db.insertInto('error_servidor')
        .values({
          en: new Date(),
          ruta: req.path.slice(0, 200),
          codigo,
          mensaje: sanearMensaje(mensaje),
          traza: sanearTraza(err instanceof Error ? err.stack : undefined),
        })
        .execute()
        .catch((e: unknown) => log('error', 'error_servidor_no_guardado', { mensaje: e instanceof Error ? e.message : String(e) }));
    }
    if (res.headersSent) return;
    const cuerpo: ErrorApi =
      codigo >= 500
        ? { codigo: 'ERROR_INTERNO', mensaje: 'Ocurrió un error en el servidor.' }
        : { codigo: 'SOLICITUD_INVALIDA', mensaje: 'La solicitud no es válida.' };
    res.status(codigo).json(cuerpo);
  };
}
