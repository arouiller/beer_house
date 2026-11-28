import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * El panel de Hostinger arma el comando del cron con la ruta del sitio dos
 * veces y lo limita a 255 caracteres: para el nombre del script quedan 9 (OD-07).
 */
const PREFIJO_PANEL_TESTING =
  '/opt/alt/alt-nodejs24/root/bin/node --env-file=/home/u582091346/domains/celestial-mediumaquamarine-crab-91.hostingersite.com/hbuilds/config/.env /home/u582091346/domains/celestial-mediumaquamarine-crab-91.hostingersite.com/hbuilds/current/nodejs/';

const SCRIPTS_CRON = ['cl.js'];

describe('scripts de cron para el panel de Hostinger (OD-07)', () => {
  it.each(SCRIPTS_CRON)('%s entra en el límite de 255 caracteres del comando', (script) => {
    expect(PREFIJO_PANEL_TESTING.length).toBe(246);
    expect((PREFIJO_PANEL_TESTING + script).length).toBeLessThanOrEqual(255);
  });

  it.each(SCRIPTS_CRON)('%s existe en la raíz y apunta a un script que se compila', (script) => {
    expect(existsSync(script)).toBe(true);
    const destino = /import '\.\/dist\/(server\/cron\/[\w-]+)\.js'/.exec(readFileSync(script, 'utf8'))?.[1];
    expect(destino).toBeTruthy();
    expect(existsSync(`src/${destino}.ts`)).toBe(true);
  });
});
