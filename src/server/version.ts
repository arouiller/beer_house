import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type InfoBuild = {
  version: string;
  commit: string;
  origen_commit: string;
  /** Hash de los archivos fuente. Se compara con `npm run huella` (OD-01). */
  huella: string;
  construido_en: string | null;
};

/**
 * Lee `dist/build-info.json`, que escribe `scripts/build-info.mjs` al final del
 * build. Con eso el diagnóstico muestra qué versión quedó activa (05 §9.4).
 */
export function leerInfoBuild(): InfoBuild {
  const aqui = dirname(fileURLToPath(import.meta.url));
  for (const ruta of [join(aqui, '..', 'build-info.json'), join(aqui, '..', '..', 'dist', 'build-info.json')]) {
    try {
      return JSON.parse(readFileSync(ruta, 'utf8')) as InfoBuild;
    } catch {
      // Probar la siguiente ruta.
    }
  }
  return { version: 'desarrollo', commit: 'sin-build', origen_commit: 'ninguno', huella: 'sin-build', construido_en: null };
}
