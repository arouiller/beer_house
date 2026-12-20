import { sql, type Kysely, type Transaction } from 'kysely';
import { estadoEnvases, nombreDeBusqueda } from '../../../shared/growlers.js';
import type { Rol } from '../../../shared/permisos.js';
import type { BaseDatos } from '../../db/esquema.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;

/**
 * Lo que comparten la atención (growlers en la cuenta de una mesa, CU-10 5d)
 * y la venta de mostrador (CU-25): registrar y anular préstamos, y el estado
 * de los envases. Sin dependencias de otros módulos, para que ATE y GRW lo usen.
 */

/** Un préstamo por envase prestado (RF-GRW-03), en la misma transacción que el pedido (05 §7.6). */
export async function insertarPrestamos(
  trx: Trx,
  autor: { usuarioId: number; rolActivo: Rol },
  datos: { itemId: number; cuentaId: number; jornadaId: number; cantidad: number; cliente: string; en: Date },
): Promise<void> {
  if (datos.cantidad <= 0) return;
  const fila = {
    item_id: datos.itemId,
    cuenta_id: datos.cuentaId,
    jornada_id: datos.jornadaId,
    cliente_nombre: datos.cliente,
    cliente_busqueda: nombreDeBusqueda(datos.cliente),
    estado: 'PRESTADO' as const,
    prestado_en: datos.en,
    prestado_por: autor.usuarioId,
    rol_activo: autor.rolActivo,
  };
  await trx
    .insertInto('prestamo_envase')
    .values(Array.from({ length: datos.cantidad }, () => fila))
    .execute();
}

/**
 * Anular un growler prestado (CU-13 3b, RN-27): de los préstamos de su ítem
 * raíz que sigan Prestados, se anulan tantos como envases no se llevó el
 * cliente, los últimos primero. Con la condición `estado = 'PRESTADO'`, uno que
 * otro usuario devolvió mientras tanto no se toca (05 §7.2). Devuelve cuántos
 * se anularon.
 */
export async function anularPrestamos(trx: Trx, datos: { itemRaizId: number; cantidad: number; usuarioId: number; motivo: string; en: Date }): Promise<number> {
  if (datos.cantidad <= 0) return 0;
  const vigentes = await trx
    .selectFrom('prestamo_envase')
    .select('id')
    .where('item_id', '=', datos.itemRaizId)
    .where('estado', '=', 'PRESTADO')
    .orderBy('id', 'desc')
    .limit(datos.cantidad)
    .forUpdate()
    .execute();
  if (vigentes.length === 0) return 0;
  const r = await trx
    .updateTable('prestamo_envase')
    .set({ estado: 'ANULADO', anulado_en: datos.en, anulado_por: datos.usuarioId, motivo_anulacion: datos.motivo })
    .where(
      'id',
      'in',
      vigentes.map((v) => v.id),
    )
    .where('estado', '=', 'PRESTADO')
    .executeTakeFirst();
  return Number(r.numUpdatedRows);
}

/** Estado de los envases del local (04 §3, RF-GRW-06): se calcula siempre, no se guarda (DA-30). */
export async function envasesDelLocal(db: Db | Trx): Promise<{ total: number; prestados: number; disponibles: number }> {
  const mov = await db
    .selectFrom('movimiento_envases')
    .select([sql<number>`COALESCE(SUM(IF(tipo = 'ALTA', cantidad, 0)), 0)`.as('altas'), sql<number>`COALESCE(SUM(IF(tipo = 'BAJA', cantidad, 0)), 0)`.as('bajas')])
    .where('anulado', '=', 0)
    .executeTakeFirstOrThrow();
  const pres = await db
    .selectFrom('prestamo_envase')
    .select([sql<number>`COALESCE(SUM(estado = 'PRESTADO'), 0)`.as('prestados'), sql<number>`COALESCE(SUM(estado = 'PERDIDO'), 0)`.as('perdidos')])
    .executeTakeFirstOrThrow();
  return estadoEnvases({ altas: Number(mov.altas), bajas: Number(mov.bajas), perdidos: Number(pres.perdidos), prestados: Number(pres.prestados) });
}
