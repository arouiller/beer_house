import { Router } from 'express';
import { sql, type Kysely } from 'kysely';
import { z } from 'zod';
import type { DatosVaciados } from '../../../shared/api.js';
import { puede } from '../../../shared/permisos.js';
import { auditar, type Autor } from '../../audit/auditoria.js';
import type { Ambiente } from '../../config.js';
import type { BaseDatos } from '../../db/esquema.js';
import { ENTIDADES_DE_OPERACION } from '../../db/migraciones/0003_operatoria.js';
import { ErrorNegocio, sinPermiso } from '../../errores.js';
import { validar } from '../../http/validar.js';
import { sesionRequerida } from '../acc/sesiones.js';

/**
 * Vaciar los datos de prueba (pedido del dueño, decisión 33): borra la carta
 * y toda la operación, para empezar de cero una prueba en el sitio de
 * testing. Conserva usuarios, roles, mesas, sectores, medios de pago y
 * configuración.
 *
 * Nunca corre en producción: el servidor la rechaza aunque alguien la pida a
 * mano (producción no recibe datos de prueba, 05 DA-20). La hace el gerente,
 * escribiendo VACIAR para confirmar, y queda auditada.
 */

export const PALABRA_CONFIRMACION = 'VACIAR';

/** Tablas que se vacían, en orden: primero las que referencian a otras. */
const TABLAS = [
  'prestamo_envase',
  'movimiento_envases',
  'pago_item',
  'pago_medio',
  'devolucion',
  'pago',
  'descuento',
  'item',
  'pedido',
  'cuenta',
  'arqueo_detalle',
  'movimiento_caja',
  'jornada',
  'presentacion',
  'producto',
  'categoria',
] as const;

const ENTIDADES_AUDITORIA = [...ENTIDADES_DE_OPERACION, 'categoria', 'producto', 'presentacion', 'prestamo_envase', 'movimiento_envases'];

export function permiteVaciar(ambiente: Ambiente): boolean {
  return ambiente !== 'produccion';
}

export async function vaciarDatosPrueba(db: Kysely<BaseDatos>, ambiente: Ambiente, autor: Autor): Promise<DatosVaciados> {
  if (!permiteVaciar(ambiente)) throw new ErrorNegocio(403, 'NO_PERMITIDO_EN_PRODUCCION', 'En producción no se borran datos: esta operación es solo para el sitio de testing.');
  return db.transaction().execute(async (trx) => {
    // La marca de la base tiene que coincidir: nunca se vacía una base de producción (DA-22).
    const marca = await trx.selectFrom('ambiente').select('nombre').where('id', '=', 1).executeTakeFirst();
    if (marca?.nombre === 'produccion') throw new ErrorNegocio(403, 'NO_PERMITIDO_EN_PRODUCCION', 'La base es de producción: no se borra.');

    const contar = async (t: string) => Number((await sql<{ n: number }>`SELECT COUNT(*) AS n FROM ${sql.table(t)}`.execute(trx)).rows[0]!.n);
    const antes = {
      categorias: await contar('categoria'),
      productos: await contar('producto'),
      presentaciones: await contar('presentacion'),
      jornadas: await contar('jornada'),
      cuentas: await contar('cuenta'),
      pedidos: await contar('pedido'),
      pagos: await contar('pago'),
      movimientos: await contar('movimiento_caja'),
    };
    await trx.deleteFrom('auditoria').where('entidad', 'in', ENTIDADES_AUDITORIA).execute();
    // Un ítem separado apunta a su origen (05 §6.3): se sueltan esas referencias antes de borrar.
    await trx.updateTable('item').set({ item_origen_id: null, item_raiz_id: null }).execute();
    for (const t of TABLAS) await sql`DELETE FROM ${sql.table(t)}`.execute(trx);
    // La carta QR cambia: su ETag tiene que cambiar (05 §7.4).
    await trx.updateTable('carta_version').set({ version: sql`version + 1` }).where('id', '=', 1).execute();
    await auditar(trx, autor, { operacion: 'VACIADO_DATOS_PRUEBA', entidad: 'ambiente', entidadId: 1, despues: { ambiente, borrados: antes } });
    return antes;
  });
}

export function rutasVaciar(db: Kysely<BaseDatos>, ambiente: Ambiente): Router {
  const r = Router();
  r.post('/api/admin/vaciar-datos-prueba', async (req, res) => {
    const s = sesionRequerida(req, res);
    if (!puede(s.rolActivo, 'CONFIGURAR_SISTEMA')) throw sinPermiso();
    validar(z.object({ confirmacion: z.literal(PALABRA_CONFIRMACION, { error: `Escribí ${PALABRA_CONFIRMACION} para confirmar.` }) }), req.body);
    res.json(await vaciarDatosPrueba(db, ambiente, { usuarioId: s.usuarioId, rolActivo: s.rolActivo }));
  });
  return r;
}
