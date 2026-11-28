// Verificación local antes de cada push a testing (05 DA-21, §9.4 paso 1).
//
// Reproduce lo que hace Hostinger sobre el último commit, en una carpeta limpia:
//   1. git clone del commit actual (lo que no está commiteado no cuenta)
//   2. npm ci con NODE_ENV=production (O-1: sin .npmrc fallaría el build)
//   3. npm run build y control de los archivos que espera el panel (06 PRO-01)
//   4. todas las pruebas, contra la base de prueba del .env
//
// Uso: npm run verificar
import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const raiz = resolve('.');
const carpeta = mkdtempSync(join(tmpdir(), 'beer-verificar-'));
const paso = (t) => console.log(`\n=== ${t}`);
const correr = (cmd, env = {}) =>
  execSync(cmd, { cwd: carpeta, stdio: 'inherit', env: { ...process.env, ...env } });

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

  paso('npm ci con NODE_ENV=production (como Hostinger)');
  correr('npm ci --no-audit --no-fund', { NODE_ENV: 'production' });
  for (const herramienta of ['typescript', 'vite']) {
    if (!existsSync(join(carpeta, 'node_modules', herramienta))) {
      throw new Error(`npm ci no instaló ${herramienta}: el build fallaría en Hostinger (revisar .npmrc).`);
    }
  }

  paso('npm run build con NODE_ENV=production');
  correr('npm run build', { NODE_ENV: 'production' });
  for (const archivo of ['dist/server/index.js', 'dist/server/cron/limpieza.js', 'dist/web/index.html', 'dist/build-info.json']) {
    if (!existsSync(join(carpeta, archivo))) throw new Error(`Falta ${archivo} después del build.`);
  }

  paso('Pruebas');
  if (existsSync(join(raiz, '.env'))) copyFileSync(join(raiz, '.env'), join(carpeta, '.env'));
  correr('npm test', { NODE_ENV: 'test' });

  ok = true;
  paso(`Verificación correcta: ${commit.slice(0, 12)} se puede subir a testing.`);
} catch (e) {
  console.error(`\nVerificación fallida: ${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
} finally {
  rmSync(carpeta, { recursive: true, force: true });
  if (!ok) process.exitCode = 1;
}
