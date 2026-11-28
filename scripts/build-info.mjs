// Escribe dist/build-info.json con la versión y el commit del build.
//
// Todavía no se sabe si el build de Hostinger tiene acceso a la carpeta .git.
// Se prueba en este orden y se informa de dónde salió el dato (VP-04):
//   1. git rev-parse HEAD
//   2. variables de entorno que suelen definir las plataformas de despliegue
//   3. "desconocido"
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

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
const info = { version, commit, origen_commit: origen, construido_en: new Date().toISOString() };

mkdirSync('dist', { recursive: true });
writeFileSync('dist/build-info.json', JSON.stringify(info, null, 2));
console.log(`build-info: ${version} ${commit.slice(0, 12)} (${origen})`);
