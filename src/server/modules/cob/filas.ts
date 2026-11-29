import type { Kysely, Selectable, Transaction } from 'kysely';
import { calcularDinero, type DineroCuenta, type FilasCuenta } from '../../../shared/saldo.js';
import type { BaseDatos, DescuentoTabla, DevolucionTabla, ItemTabla, PagoMedioTabla, PagoTabla } from '../../db/esquema.js';

type Db = Kysely<BaseDatos> | Transaction<BaseDatos>;

export type PagoConDetalle = Selectable<PagoTabla> & {
  numero: number;
  medios: Selectable<PagoMedioTabla>[];
  items: { item_id: number; importe_centavos: number }[];
};

/** Las filas de dinero de una cuenta, tal como están en la base, y lo que se deriva de ellas (DA-24). */
export type FilasDeCuenta = {
  items: Selectable<ItemTabla>[];
  /** Descuentos vigentes. */
  descuentos: Selectable<DescuentoTabla>[];
  /** Todos los pagos, con su número en la cuenta. Los vigentes tienen `anulado = 0`. */
  pagos: PagoConDetalle[];
  /** Devoluciones vigentes. */
  devoluciones: Selectable<DevolucionTabla>[];
  dinero: DineroCuenta;
};

/** Pasa las filas vigentes al formato de `src/shared/saldo.ts`. */
export function aFilasCuenta(f: Omit<FilasDeCuenta, 'dinero'>): FilasCuenta {
  return {
    items: f.items.map((i) => ({
      id: i.id,
      cantidad: i.cantidad,
      precioUnitarioCentavos: i.precio_unitario_centavos,
      anulado: i.estado === 'ANULADO',
      destinoAnulacion: i.destino_anulacion,
    })),
    descuentos: f.descuentos.map((d) => ({ itemId: d.item_id, importeCentavos: d.importe_centavos, aCuenta: d.a_cuenta === 1 })),
    pagos: f.pagos
      .filter((p) => p.anulado === 0)
      .map((p) => ({
        id: p.id,
        tipo: p.tipo,
        importeCentavos: p.importe_centavos,
        items: p.items.map((x) => ({ itemId: x.item_id, importeCentavos: x.importe_centavos })),
        medios: p.medios.filter((m) => m.anulado === 0).map((m) => ({ tipo: m.tipo, medioPagoId: m.medio_pago_id, importeCentavos: m.importe_centavos })),
      })),
    devoluciones: f.devoluciones.map((d) => ({ origen: d.origen, importeCentavos: d.importe_centavos, itemId: d.item_id })),
  };
}

/**
 * Carga las filas de dinero de varias cuentas de una vez (pocas consultas,
 * para los listados de 05 §7.1). Dentro de una transacción, con `bloquear`,
 * toma los ítems con `FOR UPDATE` (la cuenta ya tiene que estar bloqueada).
 */
export async function filasDeCuentas(db: Db, cuentaIds: number[], opciones: { bloquear?: boolean } = {}): Promise<Map<number, FilasDeCuenta>> {
  const resultado = new Map<number, FilasDeCuenta>();
  if (cuentaIds.length === 0) return resultado;
  const ids = [...new Set(cuentaIds)];

  let qItems = db.selectFrom('item').selectAll().where('cuenta_id', 'in', ids).orderBy('pedido_id').orderBy('id');
  if (opciones.bloquear) qItems = qItems.forUpdate();
  const items = await qItems.execute();
  const descuentos = await db.selectFrom('descuento').selectAll().where('cuenta_id', 'in', ids).where('anulado', '=', 0).orderBy('id').execute();
  const pagos = await db.selectFrom('pago').selectAll().where('cuenta_id', 'in', ids).orderBy('id').execute();
  const pagoIds = pagos.map((p) => p.id);
  const medios = pagoIds.length ? await db.selectFrom('pago_medio').selectAll().where('pago_id', 'in', pagoIds).orderBy('id').execute() : [];
  const pagoItems = pagoIds.length ? await db.selectFrom('pago_item').select(['pago_id', 'item_id', 'importe_centavos', 'anulado']).where('pago_id', 'in', pagoIds).execute() : [];
  const devoluciones = await db.selectFrom('devolucion').selectAll().where('cuenta_id', 'in', ids).where('anulado', '=', 0).orderBy('id').execute();

  const numero = new Map<number, number>();
  for (const id of ids) {
    const deCuenta = pagos.filter((p) => p.cuenta_id === id);
    deCuenta.forEach((p, n) => numero.set(p.id, n + 1));
    const f = {
      items: items.filter((i) => i.cuenta_id === id),
      descuentos: descuentos.filter((d) => d.cuenta_id === id),
      pagos: deCuenta.map((p) => ({
        ...p,
        numero: numero.get(p.id)!,
        medios: medios.filter((m) => m.pago_id === p.id),
        // Un pago anulado conserva qué cubría (RF-REP-05); uno vigente, sus pago_item vigentes.
        items: pagoItems.filter((x) => x.pago_id === p.id).map((x) => ({ item_id: x.item_id, importe_centavos: x.importe_centavos })),
      })),
      devoluciones: devoluciones.filter((d) => d.cuenta_id === id),
    };
    resultado.set(id, { ...f, dinero: calcularDinero(aFilasCuenta(f)) });
  }
  return resultado;
}

export async function filasDeCuenta(db: Db, cuentaId: number, opciones: { bloquear?: boolean } = {}): Promise<FilasDeCuenta> {
  return (await filasDeCuentas(db, [cuentaId], opciones)).get(cuentaId)!;
}
