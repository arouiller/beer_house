import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { leerConfig, type Ambiente, type Config } from '../../src/server/config.js';
import { prepararBase } from '../../src/server/db/arranque.js';
import type { Db } from '../../src/server/db/conexion.js';
import { crearApp } from '../../src/server/http/app.js';
import { CONTRASENA_GERENTE_DESARROLLO } from '../../src/server/db/carga_inicial/index.js';
import { baseVacia, configBasePrueba } from './db.js';

export const ORIGEN = 'https://testing.example.com';
export { CONTRASENA_GERENTE_DESARROLLO };

export type AppPrueba = { db: Db; url: string; config: Config; cerrar: () => Promise<void> };

/** Base vacía, migrada y con la carga inicial del ambiente, y la app escuchando en un puerto libre. */
export async function levantarApp(ambiente: Ambiente = 'desarrollo'): Promise<AppPrueba> {
  const db = await baseVacia();
  await prepararBase(db, ambiente);
  const cfgDb = configBasePrueba();
  const config = leerConfig({
    AMBIENTE: ambiente,
    DB_HOST: cfgDb.host,
    DB_NAME: cfgDb.database,
    DB_USER: cfgDb.user,
    DB_PASSWORD: cfgDb.password,
    PUBLIC_BASE_URL: ORIGEN,
  });
  const app = crearApp({
    config,
    db,
    build: { version: '0.0.0', commit: 'prueba', origen_commit: 'git', huella: 'h', construido_en: null },
    arranqueEn: new Date(),
  });
  const server = await new Promise<Server>((r) => {
    const s = app.listen(0, () => r(s));
  });
  return {
    db,
    config,
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    cerrar: async () => {
      await new Promise((r) => server.close(r));
      await db.destroy();
    },
  };
}

/** Un navegador con su propia cookie de sesión, como un dispositivo del local. */
export class Navegador {
  cookie: string | null = null;
  constructor(private readonly base: string) {}

  async pedir(metodo: string, ruta: string, cuerpo?: unknown, cabeceras: Record<string, string> = {}) {
    const h: Record<string, string> = { Accept: 'application/json', ...cabeceras };
    if (this.cookie) h.Cookie = this.cookie;
    if (metodo !== 'GET') {
      h.Origin = ORIGEN;
      h['X-Requested-With'] = 'fetch';
    }
    if (cuerpo !== undefined) h['Content-Type'] = 'application/json';
    const r = await fetch(`${this.base}${ruta}`, { method: metodo, headers: h, ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}) });
    const setCookie = r.headers.get('set-cookie');
    if (setCookie) {
      const valor = setCookie.split(';')[0]!;
      this.cookie = valor.endsWith('=') ? null : valor;
    }
    const texto = await r.text();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json: any = texto ? JSON.parse(texto) : null;
    return { status: r.status, json };
  }

  get(ruta: string, cabeceras?: Record<string, string>) {
    return this.pedir('GET', ruta, undefined, cabeceras);
  }
  post(ruta: string, cuerpo?: unknown) {
    return this.pedir('POST', ruta, cuerpo ?? {});
  }
  put(ruta: string, cuerpo: unknown) {
    return this.pedir('PUT', ruta, cuerpo);
  }
  delete(ruta: string) {
    return this.pedir('DELETE', ruta);
  }

  async ingresar(usuario: string, contrasena: string) {
    return this.post('/api/sesion', { usuario, contrasena });
  }
}

/** Gerente de desarrollo ya con su contraseña propia elegida. */
export async function gerenteListo(url: string, contrasena = 'gerente-propia-1'): Promise<Navegador> {
  const n = new Navegador(url);
  const r = await n.ingresar('gerente', CONTRASENA_GERENTE_DESARROLLO);
  if (r.status !== 201) throw new Error(`No ingresó el gerente: ${JSON.stringify(r.json)}`);
  if (r.json.debeCambiarContrasena) {
    const c = await n.post('/api/sesion/contrasena', { nueva: contrasena });
    if (c.status !== 200) throw new Error(`No cambió la contraseña: ${JSON.stringify(c.json)}`);
  }
  return n;
}
