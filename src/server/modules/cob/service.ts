import type { Kysely, Selectable, Transaction } from 'kysely';
import type { CierreRegistrado, MedioEnviado, MedioPago, PagoRegistrado, PedidoCierre, PedidoDescuentoItem, PedidoPago } from '../../../shared/api.js';
import { importeDescuento } from '../../../shared/cobro.js';
import { formatearImporte } from '../../../shared/importes.js';
import { calcularCierre, calcularDinero } from '../../../shared/saldo.js';
import { auditar } from '../../audit/auditoria.js';
import type { BaseDatos, ItemTabla } from '../../db/esquema.js';
import { ErrorNegocio, esClaveDuplicada, noEncontrado } from '../../errores.js';
import { bloquearCuenta, exigirAbierta, hora, nombreItem, primerNombre, separarItem, subirVersion, tituloCuenta, type AutorRol } from '../ate/service.js';
import { bloquearJornadaAbierta } from '../caj/service.js';
import { aFilasCuenta, filasDeCuenta, type FilasDeCuenta } from './filas.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;

/**
 * Pagos (módulo COB), versión 2.0.0 (05 §7.6): una cuenta se paga por ítem,
 * en uno o más pagos a cuenta (CU-16), y se cierra aparte (CU-22). Cada
 * operación es un solo request y una sola transacción que bloquea la jornada
 * y la cuenta, calcula con `src/shared/saldo.ts` (DA-24) y, al final,
 * verifica que el crédito no quede negativo. Todas suben `cuenta.version`.
 */

export async function mediosPago(db: Db): Promise<MedioPago[]> {
  const filas = await db.selectFrom('medio_pago').select(['id', 'nombre', 'es_efectivo']).where('activo', '=', 1).orderBy('orden').execute();
  return filas.map((m) => ({ id: m.id, nombre: m.nombre, esEfectivo: m.es_efectivo === 1 }));
}

/** Cuenta abierta, bloqueada en el orden de 05 §7.2, con sus filas de dinero. */
async function cuentaParaOperar(trx: Trx, cuentaId: number) {
  const j = await bloquearJornadaAbierta(trx);
  const c = await bloquearCuenta(trx, cuentaId, j.id);
  await exigirAbierta(trx, c);
  return { j, c, f: await filasDeCuenta(trx, cuentaId, { bloquear: true }) };
}

/** Al final de toda operación con dinero: el crédito nunca queda negativo (DA-24). */
async function verificarCredito(trx: Trx, cuentaId: number): Promise<FilasDeCuenta> {
  const f = await filasDeCuenta(trx, cuentaId);
  if (f.dinero.creditoCentavos < 0) throw new Error(`La cuenta ${cuentaId} quedaría con crédito negativo: se revierte.`);
  return f;
}

type MedioValidado = { tipo: 'MEDIO' | 'CREDITO'; medio_pago_id: number | null; nombre: string; importe_centavos: number; recibido_centavos: number | null };

/**
 * Los medios de un pago (RF-COB-02 a 04): suman el importe, cada uno una
 * vez, el crédito no supera el disponible y lo recibido va solo en efectivo.
 */
async function validarMedios(trx: Trx, medios: MedioEnviado[], importe: number, creditoDisponible: number): Promise<{ filas: MedioValidado[]; vuelto: number }> {
  const activos = await trx.selectFrom('medio_pago').select(['id', 'nombre', 'es_efectivo']).where('activo', '=', 1).execute();
  const vistos = new Set<number>();
  const filas: MedioValidado[] = [];
  for (const m of medios) {
    if (m.tipo === 'CREDITO') {
      if (vistos.has(0)) throw new ErrorNegocio(400, 'MEDIO_REPETIDO', 'Cada medio va una sola vez en un pago.');
      vistos.add(0);
      filas.push({ tipo: 'CREDITO', medio_pago_id: null, nombre: 'Crédito de la cuenta', importe_centavos: m.importeCentavos, recibido_centavos: null });
      continue;
    }
    const medio = activos.find((x) => x.id === m.medioPagoId);
    if (!medio) throw new ErrorNegocio(400, 'MEDIO_INVALIDO', 'Ese medio de pago no está disponible.');
    if (vistos.has(medio.id)) throw new ErrorNegocio(400, 'MEDIO_REPETIDO', 'Cada medio va una sola vez en un pago.');
    vistos.add(medio.id);
    if (m.recibidoCentavos != null) {
      if (medio.es_efectivo !== 1) throw new ErrorNegocio(400, 'RECIBIDO_INVALIDO', 'Lo recibido se indica solo para el efectivo.');
      if (m.recibidoCentavos < m.importeCentavos) throw new ErrorNegocio(400, 'RECIBIDO_INSUFICIENTE', 'Lo recibido es menos que el importe en efectivo.');
    }
    filas.push({ tipo: 'MEDIO', medio_pago_id: medio.id, nombre: medio.nombre, importe_centavos: m.importeCentavos, recibido_centavos: m.recibidoCentavos });
  }
  const suma = filas.reduce((s, m) => s + m.importe_centavos, 0);
  if (suma !== importe) {
    throw new ErrorNegocio(400, 'PAGOS_NO_SUMAN', `Los medios suman ${formatearImporte(suma)} y hay que cobrar ${formatearImporte(importe)}.`, { importeCentavos: importe });
  }
  const credito = filas.filter((m) => m.tipo === 'CREDITO').reduce((s, m) => s + m.importe_centavos, 0);
  if (credito > creditoDisponible) {
    throw new ErrorNegocio(409, 'CREDITO_INSUFICIENTE', `La cuenta tiene ${formatearImporte(creditoDisponible)} de crédito: no se puede usar más.`, { creditoCentavos: creditoDisponible });
  }
  return { filas, vuelto: filas.reduce((s, m) => s + (m.recibido_centavos != null ? m.recibido_centavos - m.importe_centavos : 0), 0) };
}

async function insertarMedios(trx: Trx, pagoId: number, filas: MedioValidado[]): Promise<void> {
  if (filas.length === 0) return;
  await trx
    .insertInto('pago_medio')
    .values(filas.map((m) => ({ pago_id: pagoId, tipo: m.tipo, medio_pago_id: m.medio_pago_id, importe_centavos: m.importe_centavos, recibido_centavos: m.recibido_centavos })))
    .execute();
}

const nombreDe = (i: Selectable<ItemTabla>) => nombreItem(i.nombre_producto, i.nombre_presentacion, false);

// ---------------------------------------------------------------- Descuento por ítem (RF-COB-10 a)

/**
 * Se registra en el momento, con la cuenta abierta. Sobre un ítem sin pagar,
 * reduce lo que falta pagar. Sobre uno ya pagado, queda a cuenta y su importe
 * pasa al crédito. Como máximo uno por ítem (RN-16).
 */
export async function aplicarDescuentoItem(db: Db, autor: AutorRol, itemId: number, d: PedidoDescuentoItem): Promise<void> {
  try {
    await db.transaction().execute(async (trx) => {
      const previo = await trx.selectFrom('item').select('cuenta_id').where('id', '=', itemId).executeTakeFirst();
      if (!previo) throw noEncontrado('el ítem');
      const { c, f } = await cuentaParaOperar(trx, previo.cuenta_id);
      const it = f.items.find((i) => i.id === itemId)!;
      if (it.estado === 'ANULADO') throw new ErrorNegocio(409, 'ITEM_ANULADO', 'Este ítem está anulado.');
      if (f.descuentos.some((x) => x.item_id === itemId)) throw new ErrorNegocio(409, 'DESCUENTO_EXISTENTE', 'Este ítem ya tiene un descuento. Cada ítem admite uno solo.');
      const dinero = f.dinero.items.get(itemId)!;
      const aCuenta = dinero.pagoId !== null;
      const r = importeDescuento(dinero.importeCentavos, { tipo: d.tipo, valor: d.valor });
      if (r.superaBase) throw new ErrorNegocio(422, 'DESCUENTO_SUPERA_BASE', `El descuento supera el importe del ítem (${formatearImporte(dinero.importeCentavos)}).`);
      await trx
        .insertInto('descuento')
        .values({ cuenta_id: c.id, item_id: itemId, tipo: d.tipo, valor: d.valor, importe_centavos: r.importeCentavos, a_cuenta: aCuenta ? 1 : 0, motivo: d.motivo, usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, en: new Date() })
        .execute();
      await subirVersion(trx, c.id);
      await auditar(trx, autor, {
        operacion: 'DESCUENTO_ITEM',
        entidad: 'item',
        entidadId: itemId,
        despues: { tipo: d.tipo, valor: d.valor, importe_centavos: r.importeCentavos, a_cuenta: aCuenta },
        motivo: d.motivo,
      });
      await verificarCredito(trx, c.id);
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'descuento_item_vigente')) throw new ErrorNegocio(409, 'DESCUENTO_EXISTENTE', 'Este ítem ya tiene un descuento. Cada ítem admite uno solo.');
    throw e;
  }
}

/** Quitar el descuento de un ítem que sigue sin pagar (RF-COB-10 a). El de uno pagado, a cuenta, ya no se quita. */
export async function quitarDescuentoItem(db: Db, autor: AutorRol, itemId: number): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const previo = await trx.selectFrom('item').select('cuenta_id').where('id', '=', itemId).executeTakeFirst();
    if (!previo) throw noEncontrado('el ítem');
    const { c, f } = await cuentaParaOperar(trx, previo.cuenta_id);
    const desc = f.descuentos.find((x) => x.item_id === itemId);
    if (!desc) throw new ErrorNegocio(409, 'SIN_DESCUENTO', 'Este ítem ya no tiene descuento.');
    if (desc.a_cuenta === 1 || f.dinero.items.get(itemId)?.pagoId) throw new ErrorNegocio(409, 'DESCUENTO_PAGADO', 'El ítem ya está pagado: su descuento no se quita.');
    await trx.updateTable('descuento').set({ anulado: 1, anulado_en: new Date(), anulado_por: autor.usuarioId, motivo_anulacion: 'Quitado antes de pagar' }).where('id', '=', desc.id).execute();
    await subirVersion(trx, c.id);
    await auditar(trx, autor, { operacion: 'QUITA_DESCUENTO_ITEM', entidad: 'item', entidadId: itemId, antes: { importe_centavos: desc.importe_centavos }, despues: null });
  });
}

// ---------------------------------------------------------------- CU-16 Registrar un pago a cuenta

async function pagoRepetido(db: Db | Trx, clave: string, cuentaId: number): Promise<PagoRegistrado | null> {
  const p = await db.selectFrom('pago').select(['id', 'cuenta_id', 'importe_centavos']).where('clave_idempotencia', '=', clave).executeTakeFirst();
  if (!p) return null;
  if (p.cuenta_id !== cuentaId) throw new ErrorNegocio(409, 'CLAVE_USADA', 'Este pago ya se registró en otra cuenta.');
  const f = await filasDeCuenta(db, cuentaId);
  const pago = f.pagos.find((x) => x.id === p.id)!;
  const vuelto = pago.medios.reduce((s, m) => s + (m.recibido_centavos != null ? m.recibido_centavos - m.importe_centavos : 0), 0);
  return { pagoId: p.id, numero: pago.numero, importeCentavos: p.importe_centavos, vueltoCentavos: vuelto, repetido: true };
}

/**
 * CU-16 (05 §7.6): paga ítems elegidos, enteros o en parte, con uno o más
 * medios y el crédito de la cuenta. No compara la versión de la cuenta, porque
 * otro mozo puede estar cargando un pedido en la misma mesa: compara sus
 * propios ítems (05 §7.2). Es idempotente por la clave (DV-12).
 */
export async function registrarPago(db: Db, autor: AutorRol, cuentaId: number, p: PedidoPago): Promise<PagoRegistrado> {
  const previo = await pagoRepetido(db, p.clave, cuentaId);
  if (previo) return previo;
  try {
    return await db.transaction().execute(async (trx) => {
      const { c, f } = await cuentaParaOperar(trx, cuentaId);
      if (new Set(p.items.map((i) => i.itemId)).size !== p.items.length) throw new ErrorNegocio(400, 'ITEM_REPETIDO', 'Cada ítem va una sola vez en un pago.');

      // 7a: cada ítem tiene que seguir sin pagar, no anulado y con el importe que vio el usuario.
      const cambios: string[] = [];
      for (const pedido of p.items) {
        const it = f.items.find((i) => i.id === pedido.itemId);
        const d = it ? f.dinero.items.get(it.id) : undefined;
        if (!it || !d) {
          cambios.push('Un ítem ya no está en la cuenta');
          continue;
        }
        if (it.estado === 'ANULADO') cambios.push(`${it.cantidad} × ${nombreDe(it)} se anuló`);
        else if (d.pagoId) {
          const otro = f.pagos.find((x) => x.id === d.pagoId)!;
          const quien = await trx.selectFrom('usuario').select('nombre').where('id', '=', otro.usuario_id).executeTakeFirst();
          cambios.push(`${quien ? primerNombre(quien.nombre) : 'Otra persona'} ya cobró ${it.cantidad} × ${nombreDe(it)} a las ${hora(otro.en)}`);
        } else if (d.aPagarCentavos !== pedido.aPagarVistoCentavos) cambios.push(`${nombreDe(it)} cambió de importe: ahora debe ${formatearImporte(d.aPagarCentavos)}`);
        else if (pedido.cantidad > it.cantidad) cambios.push(`De ${nombreDe(it)} quedan ${it.cantidad} sin pagar`);
      }
      if (cambios.length > 0) {
        throw new ErrorNegocio(409, 'PAGO_CAMBIO', `${cambios.join('. ')}. No se registró el pago: elegí otra vez.`, {
          sinPagar: f.items.filter((i) => i.estado !== 'ANULADO' && !f.dinero.items.get(i.id)?.pagoId).map((i) => i.id),
        });
      }

      // Separa lo que se paga en parte (05 §6.3) y calcula lo que se paga por cada ítem.
      const pagados: { item: Selectable<ItemTabla>; importe: number }[] = [];
      for (const pedido of p.items) {
        const it = f.items.find((i) => i.id === pedido.itemId)!;
        const parte = pedido.cantidad < it.cantidad ? await separarItem(trx, it, pedido.cantidad) : it;
        const desc = await trx.selectFrom('descuento').select('importe_centavos').where('item_id', '=', parte.id).where('anulado', '=', 0).where('a_cuenta', '=', 0).executeTakeFirst();
        pagados.push({ item: parte, importe: parte.cantidad * parte.precio_unitario_centavos - (desc?.importe_centavos ?? 0) });
      }
      const importe = pagados.reduce((s, x) => s + x.importe, 0);
      // DV-08: lo invitado al 100 % no se paga a cuenta; lo cubre el cierre.
      if (importe <= 0) throw new ErrorNegocio(422, 'PAGO_SIN_IMPORTE', 'Lo elegido no tiene nada para cobrar: lo invitado se cubre al cerrar la cuenta.');

      const { filas: medios, vuelto } = await validarMedios(trx, p.medios, importe, f.dinero.creditoCentavos);
      const r = await trx
        .insertInto('pago')
        .values({ cuenta_id: c.id, tipo: 'A_CUENTA', importe_centavos: importe, clave_idempotencia: p.clave, usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, en: new Date() })
        .executeTakeFirstOrThrow();
      const pagoId = Number(r.insertId);
      await trx
        .insertInto('pago_item')
        .values(pagados.map((x) => ({ pago_id: pagoId, item_id: x.item.id, importe_centavos: x.importe })))
        .execute();
      await insertarMedios(trx, pagoId, medios);
      await subirVersion(trx, c.id);
      await auditar(trx, autor, {
        operacion: 'PAGO',
        entidad: 'pago',
        entidadId: pagoId,
        despues: {
          cuenta_id: c.id,
          importe_centavos: importe,
          items: pagados.map((x) => ({ item_id: x.item.id, cantidad: x.item.cantidad, importe_centavos: x.importe })),
          medios: medios.map((m) => ({ medio: m.nombre, importe_centavos: m.importe_centavos })),
        },
      });
      const despues = await verificarCredito(trx, c.id);
      return { pagoId, numero: despues.pagos.find((x) => x.id === pagoId)!.numero, importeCentavos: importe, vueltoCentavos: vuelto, repetido: false };
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'pago_clave')) {
      const repetido = await pagoRepetido(db, p.clave, cuentaId);
      if (repetido) return repetido;
    }
    // Última barrera: dos pagos del mismo ítem a la vez (05 §6.2).
    if (esClaveDuplicada(e, 'pago_item_vigente')) throw new ErrorNegocio(409, 'PAGO_CAMBIO', 'Otra persona pagó alguno de esos ítems recién. No se registró el pago: elegí otra vez.');
    throw e;
  }
}

// ---------------------------------------------------------------- CU-22 Cerrar cuenta

/**
 * CU-22 (05 §7.6): descuento sobre la cuenta, cobro del saldo con un pago de
 * CIERRE que cubre los ítems sin pagar, devolución en efectivo del crédito sin
 * usar y del exceso del descuento, y la cuenta pasa a Cerrada. Compara la
 * versión que vio el usuario (6b). Ninguna cuenta queda con crédito (RN-21).
 */
export async function cerrarCuenta(db: Db, autor: AutorRol, cuentaId: number, p: PedidoCierre): Promise<CierreRegistrado> {
  // DV-12: un reintento con la misma clave responde el cierre ya registrado.
  const previo = await cierreRepetido(db, p.clave, cuentaId);
  if (previo) return previo;
  try {
    return await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const c = await bloquearCuenta(trx, cuentaId, j.id);
      await exigirAbierta(trx, c);
      const f = await filasDeCuenta(trx, cuentaId, { bloquear: true });
      if (c.version !== p.version) {
        throw new ErrorNegocio(
          409,
          'CUENTA_CAMBIO',
          `Mientras cerrabas, la cuenta cambió: ahora debe ${formatearImporte(f.dinero.saldoCentavos)}. Revisala y confirmá de nuevo.`,
          { saldoCentavos: f.dinero.saldoCentavos, version: c.version },
        );
      }
      const vigentes = f.items.filter((i) => i.estado !== 'ANULADO');
      if (vigentes.length === 0 && f.dinero.dineroSinDevolverCentavos === 0) {
        throw new ErrorNegocio(409, 'CUENTA_VACIA', 'La cuenta no tiene consumo: cerrala como cuenta sin consumo.');
      }
      const sinEntregar = vigentes.filter((i) => i.estado !== 'ENTREGADO').length;
      if (sinEntregar > 0 && !p.confirmaSinEntregar) {
        throw new ErrorNegocio(409, 'HAY_SIN_ENTREGAR', `Hay ${sinEntregar === 1 ? '1 ítem' : `${sinEntregar} ítems`} sin entregar. Confirmá que se cobran como consumidos.`);
      }

      const creditoUsado = p.medios.filter((m) => m.tipo === 'CREDITO').reduce((s, m) => s + m.importeCentavos, 0);
      const cierre = calcularCierre(f.dinero, p.descuentoCuenta ? { tipo: p.descuentoCuenta.tipo, valor: p.descuentoCuenta.valor } : null, creditoUsado);
      if (cierre.descuentoSuperaBase) {
        throw new ErrorNegocio(422, 'DESCUENTO_SUPERA_BASE', `El descuento supera lo consumido (${formatearImporte(f.dinero.subtotalCentavos)}).`);
      }
      const { filas: medios, vuelto } = await validarMedios(trx, p.medios, cierre.saldoCentavos, f.dinero.creditoCentavos);

      const ahora = new Date();
      const comun = { usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, en: ahora };
      if (p.descuentoCuenta && cierre.descuentoCuentaCentavos > 0) {
        await trx
          .insertInto('descuento')
          .values({ ...comun, cuenta_id: c.id, item_id: null, tipo: p.descuentoCuenta.tipo, valor: p.descuentoCuenta.valor, importe_centavos: cierre.descuentoCuentaCentavos, motivo: p.descuentoCuenta.motivo })
          .execute();
      }
      // El pago de CIERRE cubre los ítems sin pagar, aunque el saldo sea $ 0 (05 §7.6).
      const sinPagar = vigentes.filter((i) => !f.dinero.items.get(i.id)!.pagoId);
      if (sinPagar.length > 0) {
        const r = await trx
          .insertInto('pago')
          .values({ ...comun, cuenta_id: c.id, tipo: 'CIERRE', importe_centavos: cierre.saldoCentavos, clave_idempotencia: null })
          .executeTakeFirstOrThrow();
        const pagoId = Number(r.insertId);
        await trx
          .insertInto('pago_item')
          .values(sinPagar.map((i) => ({ pago_id: pagoId, item_id: i.id, importe_centavos: f.dinero.items.get(i.id)!.aPagarCentavos })))
          .execute();
        await insertarMedios(trx, pagoId, medios);
      } else if (medios.length > 0) {
        throw new ErrorNegocio(400, 'PAGOS_NO_SUMAN', 'No queda nada por cobrar.');
      }
      const devoluciones = [
        { origen: 'CREDITO_CIERRE' as const, importe: cierre.creditoSinUsarCentavos, motivo: 'Crédito sin usar al cerrar la cuenta' },
        { origen: 'EXCESO_DESCUENTO' as const, importe: cierre.excesoDescuentoCentavos, motivo: 'Descuento sobre la cuenta mayor que lo que faltaba pagar' },
      ].filter((d) => d.importe > 0);
      for (const d of devoluciones) {
        await trx
          .insertInto('devolucion')
          .values({ ...comun, cuenta_id: c.id, jornada_id: j.id, importe_centavos: d.importe, origen: d.origen, item_id: null, motivo: d.motivo })
          .execute();
      }

      // Control final: la cuenta cerrada no queda con crédito ni con ítems sin pagar (RN-21).
      const despues = await filasDeCuenta(trx, c.id);
      const control = calcularDinero(aFilasCuenta(despues));
      if (control.creditoCentavos !== 0 || control.sinPagarCentavos !== 0) {
        throw new Error(`Cierre de la cuenta ${c.id} inconsistente: crédito ${control.creditoCentavos}, sin pagar ${control.sinPagarCentavos}. Se revierte.`);
      }
      await trx
        .updateTable('cuenta')
        .set({ estado: 'CERRADA', cerrada_en: ahora, cerrada_por: autor.usuarioId, rol_cierre: autor.rolActivo, version: c.version + 1, pidio_cuenta: 0, clave_cierre: p.clave })
        .where('id', '=', c.id)
        .execute();
      await auditar(trx, autor, {
        operacion: 'CIERRE_CUENTA',
        entidad: 'cuenta',
        entidadId: c.id,
        antes: { estado: 'ABIERTA' },
        despues: {
          estado: 'CERRADA',
          consumido_centavos: control.consumidoCentavos,
          descuento_cuenta: p.descuentoCuenta ? { ...p.descuentoCuenta, importe_centavos: cierre.descuentoCuentaCentavos } : null,
          cobrado_centavos: cierre.saldoCentavos,
          medios: medios.map((m) => ({ medio: m.nombre, importe_centavos: m.importe_centavos })),
          devoluciones: devoluciones.map((d) => ({ origen: d.origen, importe_centavos: d.importe })),
          sin_entregar: sinEntregar,
        },
      });
      const mesa = c.mesa_id ? await trx.selectFrom('mesa').select('nombre').where('id', '=', c.mesa_id).executeTakeFirst() : undefined;
      return {
        titulo: tituloCuenta({ tipo: c.tipo, mesa: mesa?.nombre ?? null, nombre_amistoso: c.nombre_amistoso }),
        consumidoCentavos: control.consumidoCentavos,
        cobradoCentavos: cierre.saldoCentavos,
        medios: medios.map((m) => ({ nombre: m.nombre, importeCentavos: m.importe_centavos })),
        vueltoCentavos: vuelto,
        devueltoCentavos: cierre.devolverCentavos,
        sinEntregar,
        repetido: false,
      };
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'cuenta_clave_cierre')) {
      const repetido = await cierreRepetido(db, p.clave, cuentaId);
      if (repetido) return repetido;
    }
    // Última barrera del cierre doble (05 §6.2).
    if (esClaveDuplicada(e, 'pago_cierre_vigente')) {
      throw new ErrorNegocio(409, 'CUENTA_CERRADA', 'Otra persona cerró esta cuenta recién: ya no admite cambios.');
    }
    throw e;
  }
}

/** El cierre ya registrado con esa clave (DV-12): lo mismo que respondió la primera vez. */
async function cierreRepetido(db: Db | Trx, clave: string, cuentaId: number): Promise<CierreRegistrado | null> {
  const c = await db
    .selectFrom('cuenta')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select(['cuenta.id', 'cuenta.tipo', 'cuenta.estado', 'cuenta.nombre_amistoso', 'mesa.nombre as mesa'])
    .where('cuenta.clave_cierre', '=', clave)
    .executeTakeFirst();
  if (!c) return null;
  if (c.id !== cuentaId) throw new ErrorNegocio(409, 'CLAVE_USADA', 'Este cierre ya se registró en otra cuenta.');
  if (c.estado !== 'CERRADA') return null;
  const f = await filasDeCuenta(db, cuentaId);
  const cierre = f.pagos.find((x) => x.tipo === 'CIERRE' && x.anulado === 0);
  const nombres = new Map((await db.selectFrom('medio_pago').select(['id', 'nombre']).execute()).map((m) => [m.id, m.nombre] as const));
  const medios = (cierre?.medios ?? []).filter((m) => m.anulado === 0);
  return {
    titulo: tituloCuenta(c),
    consumidoCentavos: f.dinero.consumidoCentavos,
    cobradoCentavos: cierre?.importe_centavos ?? 0,
    medios: medios.map((m) => ({ nombre: m.tipo === 'CREDITO' ? 'Crédito de la cuenta' : (nombres.get(m.medio_pago_id!) ?? ''), importeCentavos: m.importe_centavos })),
    vueltoCentavos: medios.reduce((s, m) => s + (m.recibido_centavos != null ? m.recibido_centavos - m.importe_centavos : 0), 0),
    devueltoCentavos: f.devoluciones.filter((d) => d.origen !== 'ANULACION_ITEM').reduce((s, d) => s + d.importe_centavos, 0),
    sinEntregar: f.items.filter((i) => i.estado !== 'ANULADO' && i.estado !== 'ENTREGADO').length,
    repetido: true,
  };
}

/**
 * Cuenta sin ítems vigentes ni dinero cobrado sin devolver (una mesa abierta
 * por error, o con todo anulado): queda Anulada con el motivo "Cuenta sin
 * consumo" (CU-22 1a, DV-07).
 */
export async function cerrarSinConsumo(db: Db, autor: AutorRol, cuentaId: number): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const { c, f } = await cuentaParaOperar(trx, cuentaId);
    if (f.items.some((i) => i.estado !== 'ANULADO')) throw new ErrorNegocio(409, 'CUENTA_CON_ITEMS', 'La cuenta tiene ítems: se cierra con "Cerrar cuenta".');
    if (f.dinero.dineroSinDevolverCentavos > 0) {
      throw new ErrorNegocio(409, 'CUENTA_CON_DINERO', `La cuenta tiene ${formatearImporte(f.dinero.dineroSinDevolverCentavos)} cobrados sin devolver: se cierra con "Cerrar cuenta", que los devuelve.`);
    }
    await trx
      .updateTable('cuenta')
      .set({ estado: 'ANULADA', anulada_en: new Date(), anulada_por: autor.usuarioId, motivo_anulacion: 'Cuenta sin consumo', version: c.version + 1 })
      .where('id', '=', c.id)
      .execute();
    await auditar(trx, autor, { operacion: 'CIERRE_CUENTA_SIN_CONSUMO', entidad: 'cuenta', entidadId: c.id, antes: { estado: 'ABIERTA' }, despues: { estado: 'ANULADA' }, motivo: 'Cuenta sin consumo' });
  });
}
