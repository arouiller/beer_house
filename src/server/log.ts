/**
 * Logs en JSON por la consola (05 §10.1). Hostinger solo captura la consola,
 * no los archivos (H-11). Nunca se registran contraseñas ni tokens.
 */
type Nivel = 'info' | 'warn' | 'error';

export function log(nivel: Nivel, evento: string, datos: Record<string, unknown> = {}): void {
  const linea = JSON.stringify({ en: new Date().toISOString(), nivel, evento, ...datos });
  if (nivel === 'error') console.error(linea);
  else console.log(linea);
}
