import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { leerConfig, type Config } from '../../src/server/config.js';
import { prepararBase } from '../../src/server/db/arranque.js';
import type { Db } from '../../src/server/db/conexion.js';
import { crearApp } from '../../src/server/http/app.js';
import { baseVacia, configBasePrueba } from '../ayudas/db.js';

const TOKEN = 'token-de-prueba-123';
let db: Db;
let server: Server;
let url: string;
let carpetaWeb: string;
let config: Config;

// Las respuestas se inspeccionan campo por campo en cada prueba.
const json = (r: Response): Promise<any> => r.json();

async function levantar(cfg: Config, opciones: { conWeb?: boolean; rutaQueFalla?: boolean } = {}) {
  const app = crearApp({
    config: cfg,
    db,
    build: { version: '0.0.0', commit: 'abc123', origen_commit: 'git', huella: 'h1', construido_en: null },
    arranqueEn: new Date(),
    carpetaWeb: opciones.conWeb === false ? join(carpetaWeb, 'no-existe') : carpetaWeb,
  });
  const s = await new Promise<Server>((r) => {
    const x = app.listen(0, () => r(x));
  });
  return { s, url: `http://127.0.0.1:${(s.address() as AddressInfo).port}` };
}

beforeAll(async () => {
  db = await baseVacia();
  await prepararBase(db, 'testing');
  const cfgDb = configBasePrueba();
  config = leerConfig({
    AMBIENTE: 'testing',
    DB_HOST: cfgDb.host,
    DB_NAME: cfgDb.database,
    DB_USER: cfgDb.user,
    DB_PASSWORD: cfgDb.password,
    PUBLIC_BASE_URL: 'https://testing.example.com',
    DIAGNOSTICO_TOKEN: TOKEN,
  });
  carpetaWeb = mkdtempSync(join(tmpdir(), 'beer-web-'));
  mkdirSync(join(carpetaWeb, 'assets'));
  writeFileSync(join(carpetaWeb, 'index.html'), '<!DOCTYPE html><div id="raiz"></div>');
  writeFileSync(join(carpetaWeb, 'assets', 'app-abc.js'), 'console.log(1)');
  ({ s: server, url } = await levantar(config));
});

afterAll(async () => {
  await new Promise((r) => server.close(r));
  await db.destroy();
  rmSync(carpetaWeb, { recursive: true, force: true });
});

describe('API técnica', () => {
  it('/api/salud responde 200 con la base viva', async () => {
    const r = await fetch(`${url}/api/salud`);
    expect(r.status).toBe(200);
    expect(await json(r)).toEqual({ ok: true });
  });

  it('/api/ambiente informa el sitio y el intervalo', async () => {
    const r = await fetch(`${url}/api/ambiente`);
    const cuerpo = await json(r);
    expect(cuerpo.ambiente).toBe('testing');
    expect(cuerpo.intervalo_actualizacion_segundos).toBe(30);
    expect(r.headers.get('cache-control')).toBe('no-store');
  });

  it('una ruta inexistente de la API responde 404 en JSON', async () => {
    const r = await fetch(`${url}/api/no-existe`);
    expect(r.status).toBe(404);
    expect((await json(r)).codigo).toBe('NO_ENCONTRADO');
  });
});

describe('diagnóstico (DA-19)', () => {
  it('sin token o con un token incorrecto responde 401', async () => {
    expect((await fetch(`${url}/api/diagnostico`)).status).toBe(401);
    const r = await fetch(`${url}/api/diagnostico`, { headers: { Authorization: 'Bearer otro' } });
    expect(r.status).toBe(401);
  });

  it('con el token muestra versión, base y migraciones, sin datos del negocio', async () => {
    const r = await fetch(`${url}/api/diagnostico`, { headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(r.status).toBe(200);
    const d = await json(r);
    expect(d.build.commit).toBe('abc123');
    expect(d.base.conectada).toBe(true);
    expect(d.base.marca_ambiente.nombre).toBe('testing');
    expect(d.base.migraciones.map((m: { nombre: string }) => m.nombre)).toEqual(['0001_base', '0002_modelo']);
    expect(d.base.zona_horaria_sesion).toBe('+00:00');
    expect(typeof d.proceso.memoria_mb.rss).toBe('number');
  });

  it('sin DIAGNOSTICO_TOKEN la ruta no existe', async () => {
    const otro = await levantar({ ...config, diagnosticoToken: undefined });
    try {
      const r = await fetch(`${otro.url}/api/diagnostico`, { headers: { Authorization: `Bearer ${TOKEN}` } });
      expect(r.status).toBe(404);
    } finally {
      await new Promise((r) => otro.s.close(r));
    }
  });
});

describe('carta QR (DA-16, 05 §7.4)', () => {
  it('HTML con ETag y 304 si no cambió', async () => {
    const r = await fetch(`${url}/carta`);
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toMatch(/text\/html/);
    const html = await r.text();
    expect(html).toContain('TESTING — no imprimir este QR');
    const etag = r.headers.get('etag');
    expect(etag).toBeTruthy();
    const r2 = await fetch(`${url}/carta`, { headers: { 'If-None-Match': etag! } });
    expect(r2.status).toBe(304);
    // Como lo devuelve el navegador detrás de la CDN de Hostinger.
    const r3 = await fetch(`${url}/carta`, { headers: { 'If-None-Match': `W/${etag}` } });
    expect(r3.status).toBe(304);
    const r4 = await fetch(`${url}/carta`, { headers: { 'If-None-Match': 'W/"otra-version"' } });
    expect(r4.status).toBe(200);
  });

  it('la foto se sirve con caché larga e inmutable', async () => {
    const html = await (await fetch(`${url}/carta`)).text();
    const ruta = /\/carta\/fotos\/[a-f0-9]+/.exec(html)?.[0];
    expect(ruta).toBeTruthy();
    const r = await fetch(`${url}${ruta}`);
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect((await fetch(`${url}/carta/fotos/0000`)).status).toBe(404);
  });

  it('no usa cookies', async () => {
    const r = await fetch(`${url}/carta`);
    expect(r.headers.get('set-cookie')).toBeNull();
  });
});

describe('app interna en /app (VP-04)', () => {
  it('sirve index.html en /app y en cualquier ruta de React Router', async () => {
    for (const ruta of ['/app/', '/app/mesas', '/app/cuentas/12']) {
      const r = await fetch(`${url}${ruta}`);
      expect(r.status, ruta).toBe(200);
      expect(await r.text()).toContain('id="raiz"');
      expect(r.headers.get('cache-control')).toBe('no-cache');
    }
  });

  it('los assets llevan caché larga, y un asset inexistente da 404', async () => {
    const r = await fetch(`${url}/app/assets/app-abc.js`);
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toMatch(/max-age=31536000.*immutable/);
    expect((await fetch(`${url}/app/assets/no-existe.js`)).status).toBe(404);
  });

  it('la raíz lleva a /app/', async () => {
    const r = await fetch(`${url}/`, { redirect: 'manual' });
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('/app/');
  });
});

describe('seguridad (05 §8)', () => {
  it('encabezados de seguridad', async () => {
    const r = await fetch(`${url}/api/salud`);
    expect(r.headers.get('content-security-policy')).toMatch(/default-src 'self'/);
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(r.headers.get('x-powered-by')).toBeNull();
  });

  it('una operación que cambia datos sin X-Requested-With u Origin del sitio se rechaza (CSRF)', async () => {
    const sinCabecera = await fetch(`${url}/api/ambiente`, { method: 'POST', headers: { Origin: 'https://testing.example.com' } });
    expect(sinCabecera.status).toBe(403);
    const otroOrigen = await fetch(`${url}/api/ambiente`, {
      method: 'POST',
      headers: { Origin: 'https://malo.example.com', 'X-Requested-With': 'fetch' },
    });
    expect(otroOrigen.status).toBe(403);
    const valida = await fetch(`${url}/api/ambiente`, {
      method: 'POST',
      headers: { Origin: 'https://testing.example.com', 'X-Requested-With': 'fetch' },
    });
    expect(valida.status).toBe(404); // Pasa la protección; la ruta POST no existe.
  });
});
