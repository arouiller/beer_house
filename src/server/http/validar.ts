import type { z } from 'zod';
import { ErrorNegocio } from '../errores.js';

/**
 * Valida el formato de una entrada con Zod (05 §8). Si falla, responde 400
 * `FORMATO_INVALIDO` con el mensaje de cada campo, para mostrarlo junto al
 * campo en la pantalla (prototipos 2: los errores van junto a cada campo).
 */
export function validar<T extends z.ZodType>(esquema: T, valor: unknown): z.infer<T> {
  const r = esquema.safeParse(valor);
  if (r.success) return r.data;
  const campos: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const campo = issue.path.join('.') || '_';
    campos[campo] ??= issue.message;
  }
  const primero = Object.values(campos)[0] ?? 'Hay datos que no son válidos.';
  throw new ErrorNegocio(400, 'FORMATO_INVALIDO', primero, { campos });
}

export function idDeRuta(valor: unknown): number {
  const n = Number(valor);
  if (!Number.isSafeInteger(n) || n <= 0) throw new ErrorNegocio(400, 'FORMATO_INVALIDO', 'Identificador inválido.');
  return n;
}
