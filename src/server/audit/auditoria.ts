import type { Kysely, Transaction } from 'kysely';
import type { BaseDatos } from '../db/esquema.js';

/**
 * Auditoría (RNF-10, 05 §6.4). La escribe el servicio en la misma transacción
 * que la operación: si la operación se revierte, la auditoría también.
 * Solo se insertan filas. Nunca se guardan contraseñas ni tokens.
 */
export type Autor = { usuarioId: number | null; rolActivo: string | null };

export type Registro = {
  operacion: string;
  entidad: string;
  entidadId?: number | null;
  antes?: Record<string, unknown> | null;
  despues?: Record<string, unknown> | null;
  motivo?: string | null;
};

const CAMPOS_PROHIBIDOS = /contrasena|password|token|hash/i;

function limpiar(datos: Record<string, unknown> | null | undefined): string | null {
  if (!datos) return null;
  const limpio = Object.fromEntries(Object.entries(datos).filter(([k]) => !CAMPOS_PROHIBIDOS.test(k)));
  return Object.keys(limpio).length > 0 ? JSON.stringify(limpio) : null;
}

/** Deja solo los campos que cambiaron (05 §6.4). */
export function diferencias<T extends Record<string, unknown>>(antes: T, despues: Partial<T>): { antes: Partial<T>; despues: Partial<T> } {
  const a: Partial<T> = {};
  const d: Partial<T> = {};
  for (const k of Object.keys(despues) as (keyof T)[]) {
    if (JSON.stringify(antes[k]) !== JSON.stringify(despues[k])) {
      a[k] = antes[k];
      d[k] = despues[k];
    }
  }
  return { antes: a, despues: d };
}

export async function auditar(db: Kysely<BaseDatos> | Transaction<BaseDatos>, autor: Autor, r: Registro): Promise<void> {
  await db
    .insertInto('auditoria')
    .values({
      en: new Date(),
      usuario_id: autor.usuarioId,
      rol_activo: autor.rolActivo,
      operacion: r.operacion,
      entidad: r.entidad,
      entidad_id: r.entidadId ?? null,
      antes: limpiar(r.antes),
      despues: limpiar(r.despues),
      motivo: r.motivo ?? null,
    })
    .execute();
}
