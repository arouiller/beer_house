import type { Kysely, Transaction } from 'kysely';
import type { MedioPago, PedidoCobro, ResumenCobro } from '../../../shared/api.js';
import { calcularTotales, type Descuento } from '../../../shared/cobro.js';
import { formatearImporte } from '../../../shared/importes.js';
import type { Rol } from '../../../shared/permisos.js';
import { auditar, type Autor } from '../../audit/auditoria.js';
import type { BaseDatos } from '../../db/esquema.js';
import { ErrorNegocio, esClaveDuplicada } from '../../errores.js';
import { bloquearCuenta } from '../ate/service.js';
import { bloquearJornadaAbierta } from '../caj/service.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;
type AutorRol = Autor & { usuarioId: number; rolActivo: Rol };

/**
 * Cobro (módulo COB): CU-16 Cobrar cuenta, con descuentos de cortesía
 * (RF-COB-10, RN-16) y uno o varios medios de pago (RF-COB-03).
 *
 * Los descuentos se arman en la pantalla de cobro y se confirman junto con los
 * pagos, en una sola transacción: hasta confirmar se pueden cambiar o quitar
 * (CU-16 2b), y nunca queda un descuento sin su cobro. El servidor recalcula
 * todo con `src/shared/cobro.ts`, igual que la pantalla (05 §7.6).
 */

export async function mediosPago(db: Db): Promise<MedioPago[]> {
  const filas = await db.selectFrom('medio_pago').select(['id', 'nombre', 'es_efectivo']).where('activo', '=', 1).orderBy('orden').execute();
  return filas.map((m) => ({ id: m.id, nombre: m.nombre, esEfectivo: m.es_efectivo === 1 }));
}

function titulo(c: { tipo: 'MESA' | 'BARRA'; mesa: string | null; nombre_amistoso: string | null }): string {
  return c.tipo === 'MESA' ? `Mesa ${c.mesa ?? '—'}` : (c.nombre_amistoso ?? 'Barra');
}

/** Lo que se cobró de una cuenta cobrada: pagos y descuentos no anulados (RN-18). */
export async function resumenCobro(db: Db | Trx, cuentaId: number): Promise<ResumenCobro | null> {
  const c = await db
    .selectFrom('cuenta')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .leftJoin('usuario', 'usuario.id', 'cuenta.cobrada_por')
    .select(['cuenta.tipo', 'cuenta.estado', 'cuenta.nombre_amistoso', 'cuenta.cobrada_en', 'mesa.nombre as mesa', 'usuario.nombre as cobradaPor'])
    .where('cuenta.id', '=', cuentaId)
    .executeTakeFirst();
  if (!c || c.estado !== 'COBRADA' || !c.cobrada_en) return null;
  const pagos = await db
    .selectFrom('pago')
    .innerJoin('medio_pago', 'medio_pago.id', 'pago.medio_pago_id')
    .select(['medio_pago.nombre', 'pago.importe_centavos', 'pago.recibido_centavos'])
    .where('pago.cuenta_id', '=', cuentaId)
    .where('pago.anulado', '=', 0)
    .orderBy('pago.id')
    .execute();
  const descuentos = await db.selectFrom('descuento').select('importe_centavos').where('cuenta_id', '=', cuentaId).where('anulado', '=', 0).execute();
  const bruto = await db
    .selectFrom('item')
    .select(['cantidad', 'precio_unitario_centavos'])
    .where('cuenta_id', '=', cuentaId)
    .where('estado', '!=', 'ANULADO')
    .execute();
  const totalBruto = bruto.reduce((s, i) => s + i.cantidad * i.precio_unitario_centavos, 0);
  const desc = descuentos.reduce((s, d) => s + d.importe_centavos, 0);
  return {
    titulo: titulo(c),
    cobradaEn: c.cobrada_en.toISOString(),
    cobradaPor: c.cobradaPor ?? '',
    totalBrutoCentavos: totalBruto,
    descuentosCentavos: desc,
    totalCentavos: totalBruto - desc,
    pagos: pagos.map((p) => ({ medio: p.nombre, importeCentavos: p.importe_centavos })),
    vueltoCentavos: pagos.reduce((s, p) => s + (p.recibido_centavos != null ? p.recibido_centavos - p.importe_centavos : 0), 0),
  };
}

function aDescuento(d: { tipo: 'PORCENTAJE' | 'IMPORTE'; valor: number }): Descuento {
  return { tipo: d.tipo, valor: d.valor };
}

/** CU-16: cobra la cuenta, con sus descuentos y pagos, en un solo acto. */
export async function cobrarCuenta(db: Db, autor: AutorRol, cuentaId: number, p: PedidoCobro): Promise<ResumenCobro> {
  try {
    return await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const c = await bloquearCuenta(trx, cuentaId, j.id);

      // 5a: otro ya la cobró (RNF-08, FA-DESACT).
      if (c.estado === 'COBRADA') {
        const quien = c.cobrada_por ? await trx.selectFrom('usuario').select('nombre').where('id', '=', c.cobrada_por).executeTakeFirst() : undefined;
        const hora = c.cobrada_en
          ? new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', hour: '2-digit', minute: '2-digit', hour12: false }).format(c.cobrada_en)
          : '';
        throw new ErrorNegocio(409, 'CUENTA_YA_COBRADA', `${quien?.nombre.split(' ')[0] ?? 'Otra persona'} la cobró a las ${hora}. No se registró ningún pago tuyo.`);
      }
      if (c.estado === 'ANULADA') throw new ErrorNegocio(409, 'CUENTA_ANULADA', 'Esta cuenta está anulada: no se cobra.');

      const items = await trx
        .selectFrom('item')
        .select(['id', 'cantidad', 'precio_unitario_centavos', 'estado'])
        .where('cuenta_id', '=', cuentaId)
        .where('estado', '!=', 'ANULADO')
        .forUpdate()
        .execute();
      const totalActual = items.reduce((s, i) => s + i.cantidad * i.precio_unitario_centavos, 0);

      // 5b: la cuenta cambió (pedidos o anulaciones) después de abrir la pantalla de cobro.
      if (c.version !== p.version) {
        throw new ErrorNegocio(
          409,
          'CUENTA_CAMBIO',
          `Mientras cobrabas, la cuenta cambió: el total bruto ahora es ${formatearImporte(totalActual)}. Revisala y confirmá de nuevo.`,
          { totalCentavos: totalActual, version: c.version },
        );
      }
      // 1a: sin ítems no se cobra.
      if (items.length === 0) throw new ErrorNegocio(409, 'CUENTA_VACIA', 'La cuenta no tiene nada para cobrar. Cerrala como cuenta sin consumo.');
      // 2a, RN-09: lo que no se entregó se cobra solo con confirmación explícita.
      const sinEntregar = items.filter((i) => i.estado !== 'ENTREGADO').length;
      if (sinEntregar > 0 && !p.confirmaSinEntregar) {
        throw new ErrorNegocio(409, 'HAY_SIN_ENTREGAR', `Hay ${sinEntregar === 1 ? '1 ítem' : `${sinEntregar} ítems`} sin entregar. Confirmá que se cobran como consumidos.`);
      }

      // Descuentos (RN-16): como máximo uno por ítem, de ítems de esta cuenta.
      const ids = new Set(items.map((i) => i.id));
      const porItem = new Map<number, Descuento>();
      for (const d of p.descuentosItem) {
        if (!ids.has(d.itemId)) throw new ErrorNegocio(409, 'CUENTA_CAMBIO', 'Un ítem con descuento ya no está en la cuenta. Revisala y confirmá de nuevo.', { totalCentavos: totalActual, version: c.version });
        if (porItem.has(d.itemId)) throw new ErrorNegocio(400, 'DESCUENTO_REPETIDO', 'Cada ítem admite un solo descuento.');
        porItem.set(d.itemId, aDescuento(d));
      }
      const t = calcularTotales(
        items.map((i) => ({ id: i.id, cantidad: i.cantidad, precioUnitarioCentavos: i.precio_unitario_centavos })),
        porItem,
        p.descuentoCuenta ? aDescuento(p.descuentoCuenta) : null,
      );
      if (t.hayDescuentoInvalido) throw new ErrorNegocio(400, 'DESCUENTO_SUPERA_BASE', 'Un descuento supera su base. Cambialo o quitalo para poder cobrar.');

      // Pagos (RF-COB-03, 04): suman el total a cobrar; lo recibido, solo en efectivo y no menos que el importe.
      const medios = await trx.selectFrom('medio_pago').select(['id', 'nombre', 'es_efectivo']).where('activo', '=', 1).execute();
      for (const pg of p.pagos) {
        const m = medios.find((x) => x.id === pg.medioPagoId);
        if (!m) throw new ErrorNegocio(400, 'MEDIO_INVALIDO', 'Ese medio de pago no está disponible.');
        if (pg.recibidoCentavos != null) {
          if (m.es_efectivo !== 1) throw new ErrorNegocio(400, 'RECIBIDO_INVALIDO', 'Lo recibido se indica solo para el efectivo.');
          if (pg.recibidoCentavos < pg.importeCentavos) throw new ErrorNegocio(400, 'RECIBIDO_INSUFICIENTE', 'Lo recibido es menos que el importe en efectivo.');
        }
      }
      const suma = p.pagos.reduce((s, pg) => s + pg.importeCentavos, 0);
      if (suma !== t.totalACobrarCentavos) {
        throw new ErrorNegocio(
          400,
          'PAGOS_NO_SUMAN',
          `Los pagos suman ${formatearImporte(suma)} y el total a cobrar es ${formatearImporte(t.totalACobrarCentavos)}.`,
          { totalCentavos: t.totalACobrarCentavos },
        );
      }

      const ahora = new Date();
      const comun = { cuenta_id: cuentaId, usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, en: ahora, anulado_en: null, anulado_por: null, motivo_anulacion: null };
      for (const d of p.descuentosItem) {
        const importe = t.descuentosPorItem.find((x) => x.itemId === d.itemId)!.importeCentavos;
        await trx.insertInto('descuento').values({ ...comun, item_id: d.itemId, tipo: d.tipo, valor: d.valor, importe_centavos: importe, motivo: d.motivo }).execute();
      }
      if (p.descuentoCuenta && t.descuentoCuenta) {
        const d = p.descuentoCuenta;
        await trx.insertInto('descuento').values({ ...comun, item_id: null, tipo: d.tipo, valor: d.valor, importe_centavos: t.descuentoCuenta.importeCentavos, motivo: d.motivo }).execute();
      }
      for (const pg of p.pagos) {
        await trx.insertInto('pago').values({ ...comun, medio_pago_id: pg.medioPagoId, importe_centavos: pg.importeCentavos, recibido_centavos: pg.recibidoCentavos }).execute();
      }
      await trx
        .updateTable('cuenta')
        .set({ estado: 'COBRADA', cobrada_en: ahora, cobrada_por: autor.usuarioId, rol_cobro: autor.rolActivo, version: c.version + 1 })
        .where('id', '=', cuentaId)
        .execute();
      await auditar(trx, autor, {
        operacion: 'COBRO_CUENTA',
        entidad: 'cuenta',
        entidadId: cuentaId,
        antes: { estado: 'ABIERTA' },
        despues: {
          estado: 'COBRADA',
          total_bruto_centavos: t.totalBrutoCentavos,
          descuentos_item: p.descuentosItem.map((d) => ({ item_id: d.itemId, tipo: d.tipo, valor: d.valor, motivo: d.motivo })),
          descuento_cuenta: p.descuentoCuenta,
          total_centavos: t.totalACobrarCentavos,
          pagos: p.pagos.map((pg) => ({ medio: medios.find((m) => m.id === pg.medioPagoId)!.nombre, importe_centavos: pg.importeCentavos })),
          sin_entregar: sinEntregar,
        },
      });
      return (await resumenCobro(trx, cuentaId))!;
    });
  } catch (e) {
    // Un descuento vigente repetido (índices de 05 §6.2): otro cobro simultáneo de la misma cuenta.
    if (esClaveDuplicada(e, 'descuento_item_vigente') || esClaveDuplicada(e, 'descuento_cuenta_vigente')) {
      throw new ErrorNegocio(409, 'CUENTA_YA_COBRADA', 'Otra persona cobró esta cuenta al mismo tiempo. No se registró ningún pago tuyo.');
    }
    throw e;
  }
}

/**
 * Cuenta abierta sin nada para cobrar (abierta por error, o con todo
 * anulado): se cierra como anulada, con el motivo "Cuenta sin consumo", para
 * liberar la mesa y poder cerrar la jornada (RN-04). Es la parte mínima de
 * CU-17 que necesita el recorrido (consulta DV-07).
 */
export async function cerrarCuentaVacia(db: Db, autor: AutorRol, cuentaId: number): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const j = await bloquearJornadaAbierta(trx);
    const c = await bloquearCuenta(trx, cuentaId, j.id);
    if (c.estado !== 'ABIERTA') throw new ErrorNegocio(409, c.estado === 'COBRADA' ? 'CUENTA_YA_COBRADA' : 'CUENTA_ANULADA', 'Esta cuenta ya no está abierta.');
    const vivos = await trx.selectFrom('item').select('id').where('cuenta_id', '=', cuentaId).where('estado', '!=', 'ANULADO').forUpdate().execute();
    if (vivos.length > 0) throw new ErrorNegocio(409, 'CUENTA_CON_ITEMS', 'La cuenta tiene ítems: se cobra, no se cierra sin consumo.');
    const ahora = new Date();
    await trx
      .updateTable('cuenta')
      .set({ estado: 'ANULADA', anulada_en: ahora, anulada_por: autor.usuarioId, motivo_anulacion: 'Cuenta sin consumo', version: c.version + 1 })
      .where('id', '=', cuentaId)
      .execute();
    await auditar(trx, autor, { operacion: 'CIERRE_CUENTA_SIN_CONSUMO', entidad: 'cuenta', entidadId: cuentaId, antes: { estado: 'ABIERTA' }, despues: { estado: 'ANULADA' }, motivo: 'Cuenta sin consumo' });
  });
}
