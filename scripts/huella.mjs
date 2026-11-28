// Huella del código: hash SHA-256 de los archivos que definen la versión.
//
// Sirve para saber qué versión quedó activa en Hostinger aunque el build no
// tenga acceso a .git (OD-01: el diagnóstico mostraba commit "desconocido").
// El técnico corre `npm run huella` en el commit que subió y la compara con
// la que muestra /api/diagnostico.
//
// Los finales de línea se normalizan a LF: en Windows git puede dejar CRLF y
// en Hostinger (Linux) quedan LF, y la huella tiene que dar igual.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENTRADAS = ['src', 'scripts', 'cl.js', 'package.json', 'package-lock.json', 'tsconfig.base.json', 'tsconfig.server.json', 'vite.config.ts', '.npmrc'];

function listar(raiz, ruta) {
  const completa = join(raiz, ruta);
  let info;
  try {
    info = statSync(completa);
  } catch {
    return [];
  }
  if (info.isFile()) return [ruta];
  return readdirSync(completa)
    .sort()
    .flatMap((n) => listar(raiz, join(ruta, n)));
}

export function calcularHuella(raiz = '.') {
  const archivos = ENTRADAS.flatMap((e) => listar(raiz, e))
    .map((r) => r.split(sep).join('/'))
    .sort();
  const hash = createHash('sha256');
  for (const archivo of archivos) {
    const contenido = readFileSync(join(raiz, archivo)).toString('utf8').replace(/\r\n/g, '\n');
    hash.update(`${archivo}\n${contenido.length}\n`).update(contenido);
  }
  return { huella: hash.digest('hex').slice(0, 16), archivos: archivos.length };
}

if (process.argv[1] && relative(fileURLToPath(import.meta.url), process.argv[1]) === '') {
  const { huella, archivos } = calcularHuella();
  console.log(`huella: ${huella} (${archivos} archivos)`);
}
