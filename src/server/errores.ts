/**
 * Error de una regla de negocio o de un dato desactualizado (05 §7.2, §7.5).
 * El manejador de errores lo devuelve con su código HTTP y este cuerpo:
 * `{ codigo, mensaje, datos? }`.
 */
export class ErrorNegocio extends Error {
  override name = 'ErrorNegocio';
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 422 | 429,
    readonly codigo: string,
    mensaje: string,
    readonly datos?: Record<string, unknown>,
  ) {
    super(mensaje);
  }
}

export const sinSesion = () => new ErrorNegocio(401, 'SIN_SESION', 'Tu sesión terminó. Volvé a ingresar.');
export const sinPermiso = () => new ErrorNegocio(403, 'SIN_PERMISO', 'Tu rol no puede hacer esta operación.');
export const noEncontrado = (que: string) => new ErrorNegocio(404, 'NO_ENCONTRADO', `No se encontró ${que}.`);

/** Error de MariaDB por un índice UNIQUE (la última barrera de 05 §6.2). */
export function esClaveDuplicada(e: unknown, indice?: string): boolean {
  const err = e as { code?: string; sqlMessage?: string } | null;
  if (err?.code !== 'ER_DUP_ENTRY') return false;
  return indice ? (err.sqlMessage ?? '').includes(indice) : true;
}
