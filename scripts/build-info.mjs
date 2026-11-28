// Escribe dist/build-info.json con la versión, el commit y la huella del build.
//
// En Hostinger el build corre sin la carpeta .git (OD-01), así que el commit
// puede quedar "desconocido". La huella del código siempre se puede calcular:
// el técnico la compara con `npm run huella` en el commit que subió.
import { execSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { calcularHuella } from './huella.mjs';

function commitDesdeGit() {
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return null;
  }
}

const variables = ['GIT_COMMIT', 'COMMIT_SHA', 'SOURCE_VERSION', 'GITHUB_SHA', 'VERCEL_GIT_COMMIT_SHA'];

let commit = commitDesdeGit();
let origen = 'git';
if (!commit) {
  const v = variables.find((n) => process.env[n]);
  commit = v ? process.env[v] : 'desconocido';
  origen = v ? `variable ${v}` : 'ninguno';
}

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const { huella } = calcularHuella();
const info = { version, commit, origen_commit: origen, huella, construido_en: new Date().toISOString() };

mkdirSync('dist', { recursive: true });
writeFileSync('dist/build-info.json', JSON.stringify(info, null, 2));

// Licencias de las tipografías, junto a los archivos servidos (QA-17, THIRD_PARTY.md).
mkdirSync('dist/web/licencias', { recursive: true });
copyFileSync('node_modules/@fontsource/inter/LICENSE', 'dist/web/licencias/inter-OFL.txt');
copyFileSync('node_modules/@fontsource/barlow-condensed/LICENSE', 'dist/web/licencias/barlow-condensed-OFL.txt');
console.log(`build-info: ${version} ${commit.slice(0, 12)} (${origen}) huella ${huella}`);
