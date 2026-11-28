// Verificación local antes de cada push a testing (05 DA-21, §9.4 paso 1).
//
// Reproduce lo que hace Hostinger sobre el último commit, en una carpeta limpia
// (lo observado en el primer despliegue, OD-01):
//   1. git clone del commit actual (lo que no está commiteado no cuenta)
//   2. `npm install` con NODE_ENV=production. Hostinger no tiene comando de
//      build: compila el postinstall. Sin el .npmrc (O-1), faltarían TypeScript y Vite.
//   3. comprueba que existan el archivo de entrada y lo demás que necesita el sitio
//   4. todas las pruebas, contra la base de prueba del .env
//
// Uso: npm run verificar
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { calcularHuella } from './huella.mjs';

const raiz = resolve('.');
const carpeta = mkdtempSync(join(tmpdir(), 'beer-verificar-'));
const paso = (t) => console.log(`\n=== ${t}`);
const correr = (cmd, env = {}) => execSync(cmd, { cwd: carpeta, stdio: 'inherit', env: { ...process.env, ...env } });

let ok = false;
try {
  const pendientes = execSync('git status --porcelain', { cwd: raiz }).toString().trim();
  if (pendientes) {
    console.log('Aviso: hay cambios sin commitear. Se verifica solo el último commit.');
  }
  const commit = execSync('git rev-parse HEAD', { cwd: raiz }).toString().trim();

  paso(`Clonando ${commit.slice(0, 12)} en ${carpeta}`);
  correr(`git clone --quiet --no-hardlinks "${raiz}" .`);
  correr(`git checkout --quiet ${commit}`);

  // La huella se toma ANTES de instalar: es la que da `npm run huella` en el
  // commit. Si npm install modifica algún archivo (por ejemplo, el lockfile),
  // la del build sería otra y no se podría saber qué versión quedó activa.
  const { huella } = calcularHuella(carpeta);

  paso('npm install con NODE_ENV=production (como Hostinger: el postinstall compila)');
  correr('npm install --no-audit --no-fund', { NODE_ENV: 'production' });
  const modificados = execSync('git status --porcelain', { cwd: carpeta }).toString().trim();
  if (modificados) {
    throw new Error(`npm install modificó archivos del repositorio (regenerar y commitear):\n${modificados}`);
  }

  for (const archivo of ['dist/server/index.js', 'dist/server/cron/limpieza.js', 'dist/web/index.html', 'dist/build-info.json']) {
    if (!existsSync(join(carpeta, archivo))) {
      throw new Error(`Falta ${archivo} después de npm install: Hostinger daría "Entry file not found".`);
    }
  }
  const info = JSON.parse(readFileSync(join(carpeta, 'dist/build-info.json'), 'utf8'));
  if (info.huella !== huella) {
    throw new Error(`La huella del build (${info.huella}) no coincide con la del código (${huella}).`);
  }

  paso('Pruebas');
  if (existsSync(join(raiz, '.env'))) copyFileSync(join(raiz, '.env'), join(carpeta, '.env'));
  correr('npm test', { NODE_ENV: 'test' });

  ok = true;
  paso(`Verificación correcta: ${commit.slice(0, 12)} (huella ${huella}) se puede subir a testing.`);
} catch (e) {
  console.error(`\nVerificación fallida: ${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
} finally {
  rmSync(carpeta, { recursive: true, force: true });
  if (!ok) process.exitCode = 1;
}
