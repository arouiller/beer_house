import type { Kysely, Transaction } from 'kysely';
import type { MedioEnviado } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { auditar } from '../../audit/auditoria.js';
import type { BaseDatos } from '../../db/esquema.js';
import { ErrorNegocio, esClaveDuplicada, noEncontrado } from '../../errores.js';
import { bloquearCuenta, exigirAbierta, hora, limpiarNombre, primerNombre, subirVersion, sugerirNombre, type AutorRol } from '../ate/service.js';
import { bloquearJornadaAbierta } from '../caj/service.js';
import { filasDeCuenta } from './filas.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;

/**
 * Correcciones de la etapa B de la 2.0.0 (05 §7.6, §7.7): anular un pago
 * (CU-23), corregir su medio (CU-24), anular y reabrir una cuenta (CU-17),
 * moverla a otra mesa (CU-14) y "Pidió la cuenta" (RF-ATE-10). Cada una es
 * una transacción que bloquea jornada → cuenta, valida el estado vigente y
 * se audita.
 */

async function cuentaAbierta(trx: Trx, cuentaId: number) {
  const j = await bloquearJornadaAbierta(trx);
  const c = await bloquearCuenta(trx, cuentaId, j.id);
  await exigirAbierta(trx, c);
  return { j, c };
}

/**
 * La cuenta del pago, leída antes de abrir la transacción: con
 * `innodb_snapshot_isolation` (MariaDB 11.8), una lectura simple dentro de la
 * transacción fija la foto antes de los bloqueos y el bloqueo de la cuenta,
 * si otro la cambió, falla con "Record has changed since last read".
 */
async function pagoDeCuenta(db: Db, pagoId: number) {
  const p = await db.selectFrom('pago').select(['id', 'cuenta_id']).where('id', '=', pagoId).executeTakeFirst();
  if (!p) throw noEncontrado('el pago');
  return p;
}

// ---------------------------------------------------------------- CU-23 Anular un pago

/**
 * Con la cuenta abierta, un pago a cuenta vigente. Sus ítems vuelven a quedar
 * sin pagar y el crédito usado en él vuelve a la cuenta (se deriva, DA-24).
 * No se anula si alguno de sus ítems se anuló después de pagarlo o tiene un
 * descuento a cuenta (QA-38): `PAGO_CON_MOVIMIENTOS`. Dos anulaciones a la vez:
 * la segunda recibe `PAGO_YA_ANULADO`.
 */
export async function anularPago(db: Db, autor: AutorRol, pagoId: number, motivo: string): Promise<void> {
  const previo = await pagoDeCuenta(db, pagoId);
  await db.transaction().execute(async (trx) => {
    const { c } = await cuentaAbierta(trx, previo.cuenta_id);
    const f = await filasDeCuenta(trx, c.id, { bloquear: true });
    const pago = f.pagos.find((p) => p.id === pagoId)!;
    if (pago.anulado === 1) throw yaAnulado();
    if (pago.tipo === 'CIERRE') throw new ErrorNegocio(409, 'PAGO_DE_CIERRE', 'Lo cobrado al cerrar se corrige reabriendo la cuenta.');
    const movimientos: string[] = [];
    for (const pi of pago.items) {
      const it = f.items.find((i) => i.id === pi.item_id)!;
      const nombre = `${it.cantidad} × ${it.nombre_presentacion} ${it.nombre_producto}`;
      if (it.estado === 'ANULADO') movimientos.push(`${nombre} se anuló después de pagarlo`);
      else if (f.descuentos.some((d) => d.item_id === it.id && d.a_cuenta === 1)) movimientos.push(`${nombre} tiene un descuento a cuenta`);
    }
    if (movimientos.length > 0) {
      throw new ErrorNegocio(409, 'PAGO_CON_MOVIMIENTOS', `${movimientos.join('. ')}: este pago ya no se puede anular. Si solo se equivocó el medio, corregilo.`);
    }
    const ahora = new Date();
    const r = await trx
      .updateTable('pago')
      .set({ anulado: 1, anulado_en: ahora, anulado_por: autor.usuarioId, motivo_anulacion: motivo })
      .where('id', '=', pagoId)
      .where('anulado', '=', 0)
      .executeTakeFirst();
    if (Number(r.numUpdatedRows) === 0) throw yaAnulado();
    await trx.updateTable('pago_item').set({ anulado: 1 }).where('pago_id', '=', pagoId).execute();
    await subirVersion(trx, c.id);
    await auditar(trx, autor, {
      operacion: 'ANULACION_PAGO',
      entidad: 'pago',
      entidadId: pagoId,
      antes: { anulado: false, importe_centavos: pago.importe_centavos, items: pago.items.map((x) => x.item_id) },
      despues: { anulado: true },
      motivo,
    });
  });
}

const yaAnulado = () => new ErrorNegocio(409, 'PAGO_YA_ANULADO', 'Este pago ya estaba anulado: otra persona lo anuló recién.');

// ---------------------------------------------------------------- CU-24 Corregir el medio de pago

/**
 * Cambia los medios de caja de un pago a cuenta vigente, sin tocar el pago ni
 * sus ítems (QA-38). Las filas MEDIO anteriores quedan anuladas, como registro
 * de los medios anteriores. Lo pagado con crédito no se corrige (CU-24 3b).
 * Si el pago o sus medios cambiaron desde que se abrió la pantalla:
 * `PAGO_CAMBIO` (5a).
 */
export async function corregirMedio(db: Db, autor: AutorRol, pagoId: number, datos: { mediosVistos: number[]; medios: MedioEnviado[]; motivo: string }): Promise<void> {
  const previo = await pagoDeCuenta(db, pagoId);
  try {
    await db.transaction().execute(async (trx) => {
      const { c } = await cuentaAbierta(trx, previo.cuenta_id);
      const pago = await trx.selectFrom('pago').selectAll().where('id', '=', pagoId).forUpdate().executeTakeFirstOrThrow();
      if (pago.tipo === 'CIERRE') throw new ErrorNegocio(409, 'PAGO_DE_CIERRE', 'Lo cobrado al cerrar se corrige reabriendo la cuenta.');
      const vigentes = await trx.selectFrom('pago_medio').selectAll().where('pago_id', '=', pagoId).where('anulado', '=', 0).forUpdate().execute();
      const deCaja = vigentes.filter((m) => m.tipo === 'MEDIO');
      const mismos = deCaja.length === datos.mediosVistos.length && deCaja.every((m) => datos.mediosVistos.includes(m.id));
      if (pago.anulado === 1 || !mismos) {
        throw new ErrorNegocio(409, 'PAGO_CAMBIO', pago.anulado === 1 ? 'Otra persona anuló este pago recién.' : 'Otra persona corrigió este pago recién. Revisá sus medios vigentes.');
      }
      const credito = vigentes.filter((m) => m.tipo === 'CREDITO').reduce((s, m) => s + m.importe_centavos, 0);
      const aCorregir = pago.importe_centavos - credito;
      if (datos.medios.some((m) => m.tipo !== 'MEDIO')) throw new ErrorNegocio(400, 'MEDIO_INVALIDO', 'Lo pagado con crédito de la cuenta no se corrige.');
      const activos = await trx.selectFrom('medio_pago').select(['id', 'nombre', 'es_efectivo']).where('activo', '=', 1).execute();
      const vistos = new Set<number>();
      for (const m of datos.medios) {
        const medio = activos.find((x) => x.id === m.medioPagoId);
        if (!medio) throw new ErrorNegocio(400, 'MEDIO_INVALIDO', 'Ese medio de pago no está disponible.');
        if (vistos.has(medio.id)) throw new ErrorNegocio(400, 'MEDIO_REPETIDO', 'Cada medio va una sola vez en un pago.');
        vistos.add(medio.id);
        if (m.recibidoCentavos != null && (medio.es_efectivo !== 1 || m.recibidoCentavos < m.importeCentavos)) {
          throw new ErrorNegocio(400, 'RECIBIDO_INVALIDO', 'Lo recibido se indica solo para el efectivo, y no puede ser menos que el importe.');
        }
      }
      const suma = datos.medios.reduce((s, m) => s + m.importeCentavos, 0);
      if (suma !== aCorregir) {
        throw new ErrorNegocio(400, 'PAGOS_NO_SUMAN', `Los medios suman ${formatearImporte(suma)} y tienen que sumar ${formatearImporte(aCorregir)}.`);
      }
      const clave = (xs: { medio_pago_id: number | null; importe_centavos: number }[]) =>
        xs
          .map((m) => `${m.medio_pago_id}:${m.importe_centavos}`)
          .sort()
          .join('|');
      if (clave(deCaja) === clave(datos.medios.map((m) => ({ medio_pago_id: m.medioPagoId, importe_centavos: m.importeCentavos })))) {
        throw new ErrorNegocio(422, 'MEDIOS_IGUALES', 'Los medios quedaron iguales a los registrados: no hay nada que corregir.');
      }
      const ahora = new Date();
      if (deCaja.length > 0) {
        await trx
          .updateTable('pago_medio')
          .set({ anulado: 1, anulado_en: ahora, anulado_por: autor.usuarioId, motivo_anulacion: datos.motivo })
          .where('id', 'in', deCaja.map((m) => m.id))
          .execute();
      }
      await trx
        .insertInto('pago_medio')
        .values(datos.medios.map((m) => ({ pago_id: pagoId, tipo: 'MEDIO' as const, medio_pago_id: m.medioPagoId, importe_centavos: m.importeCentavos, recibido_centavos: m.recibidoCentavos })))
        .execute();
      await subirVersion(trx, c.id);
      const nombre = (id: number | null) => activos.find((x) => x.id === id)?.nombre ?? String(id);
      await auditar(trx, autor, {
        operacion: 'CORRECCION_MEDIO_PAGO',
        entidad: 'pago',
        entidadId: pagoId,
        antes: { medios: deCaja.map((m) => ({ medio: nombre(m.medio_pago_id), importe_centavos: m.importe_centavos })) },
        despues: { medios: datos.medios.map((m) => ({ medio: nombre(m.medioPagoId), importe_centavos: m.importeCentavos })) },
        motivo: datos.motivo,
      });
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'pago_medio_vigente')) throw new ErrorNegocio(409, 'PAGO_CAMBIO', 'Otra persona corrigió este pago recién.');
    throw e;
  }
}

// ---------------------------------------------------------------- CU-17 Anular una cuenta (gerente)

/**
 * Anula una cuenta abierta y sus ítems vigentes, con motivo. No se permite si
 * tiene dinero cobrado sin devolver (RN-24). La mesa queda libre.
 */
export async function anularCuenta(db: Db, autor: AutorRol, cuentaId: number, motivo: string): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const { c } = await cuentaAbierta(trx, cuentaId);
    const f = await filasDeCuenta(trx, c.id, { bloquear: true });
    if (f.dinero.dineroSinDevolverCentavos > 0) {
      throw new ErrorNegocio(
        409,
        'CUENTA_CON_DINERO',
        `La cuenta tiene ${formatearImporte(f.dinero.dineroSinDevolverCentavos)} cobrados sin devolver: antes hay que anular sus pagos, anular sus ítems con devolución en efectivo o cerrarla.`,
      );
    }
    const ahora = new Date();
    for (const it of f.items.filter((i) => i.estado !== 'ANULADO')) {
      await trx
        .updateTable('item')
        .set({ estado: 'ANULADO', anulado_en: ahora, anulado_por: autor.usuarioId, motivo_anulacion: `Cuenta anulada: ${motivo}`, estado_al_anular: it.estado })
        .where('id', '=', it.id)
        .execute();
    }
    await trx
      .updateTable('descuento')
      .set({ anulado: 1, anulado_en: ahora, anulado_por: autor.usuarioId, motivo_anulacion: 'Cuenta anulada' })
      .where('cuenta_id', '=', c.id)
      .where('anulado', '=', 0)
      .where('a_cuenta', '=', 0)
      .execute();
    await trx
      .updateTable('cuenta')
      .set({ estado: 'ANULADA', anulada_en: ahora, anulada_por: autor.usuarioId, motivo_anulacion: motivo, version: c.version + 1, pidio_cuenta: 0 })
      .where('id', '=', c.id)
      .execute();
    await auditar(trx, autor, { operacion: 'ANULACION_CUENTA', entidad: 'cuenta', entidadId: c.id, antes: { estado: 'ABIERTA' }, despues: { estado: 'ANULADA', items_anulados: f.items.filter((i) => i.estado !== 'ANULADO').length }, motivo });
  });
}

// ---------------------------------------------------------------- CU-17 Reabrir una cuenta cerrada (gerente)

/**
 * Anula solo lo hecho al cerrarla (05 §7.7): el pago de CIERRE con sus
 * `pago_item`, el descuento sobre la cuenta y las devoluciones del cierre.
 * Los pagos a cuenta, los descuentos por ítem y las devoluciones por
 * anulación de ítems siguen vigentes. La jornada tiene que ser la abierta.
 * Si la mesa ya tiene otra cuenta abierta, la reabierta queda sin mesa.
 */
export async function reabrirCuenta(db: Db, autor: AutorRol, cuentaId: number, datos: { motivo: string; nombre: string | null }): Promise<{ sinMesa: boolean }> {
  return db.transaction().execute(async (trx) => {
    const j = await bloquearJornadaAbierta(trx);
    const c = await trx.selectFrom('cuenta').selectAll().where('id', '=', cuentaId).forUpdate().executeTakeFirst();
    if (!c) throw noEncontrado('la cuenta');
    if (c.jornada_id !== j.id) throw new ErrorNegocio(409, 'OTRA_JORNADA', 'Solo se reabren cuentas de la jornada abierta.');
    if (c.estado !== 'CERRADA') throw new ErrorNegocio(409, 'CUENTA_NO_CERRADA', c.estado === 'ABIERTA' ? 'La cuenta ya está abierta: otra persona la reabrió recién.' : 'Una cuenta anulada no se reabre.');
    const ahora = new Date();
    const anulacion = { anulado: 1, anulado_en: ahora, anulado_por: autor.usuarioId, motivo_anulacion: `Reapertura: ${datos.motivo}` };
    const cierre = await trx.selectFrom('pago').select('id').where('cuenta_id', '=', c.id).where('tipo', '=', 'CIERRE').where('anulado', '=', 0).executeTakeFirst();
    if (cierre) {
      await trx.updateTable('pago').set(anulacion).where('id', '=', cierre.id).execute();
      await trx.updateTable('pago_item').set({ anulado: 1 }).where('pago_id', '=', cierre.id).execute();
    }
    await trx.updateTable('descuento').set(anulacion).where('cuenta_id', '=', c.id).where('item_id', 'is', null).where('anulado', '=', 0).execute();
    await trx.updateTable('devolucion').set(anulacion).where('cuenta_id', '=', c.id).where('origen', 'in', ['CREDITO_CIERRE', 'EXCESO_DESCUENTO']).where('anulado', '=', 0).execute();

    // La mesa: si otra cuenta abierta la ocupa, la reabierta queda sin mesa (02 CU-17).
    let mesaId = c.mesa_id;
    if (mesaId !== null) {
      const ocupada = await trx.selectFrom('cuenta').select('id').where('mesa_id', '=', mesaId).where('estado', '=', 'ABIERTA').forUpdate().executeTakeFirst();
      if (ocupada) mesaId = null;
    }
    // QA-40 (02 CU-17 2a y 2b): sin mesa y sin nombre, o con un nombre que ya usa otra cuenta abierta, se pide uno, con una sugerencia.
    const nombre = limpiarNombre(datos.nombre) ?? c.nombre_amistoso;
    if (mesaId === null && nombre === null && c.de_mostrador === 1) {
      // RN-28: una venta de mostrador reabierta queda como mesa con nombre, con la marca de mostrador.
      throw new ErrorNegocio(409, 'NOMBRE_REQUERIDO', 'Es una venta de mostrador: para reabrirla, elegí un nombre. Queda como mesa con nombre.', {
        campo: 'nombre',
        sugerencia: await sugerirNombre(trx, 'Venta de mostrador (reabierta)'),
      });
    }
    if (mesaId === null && nombre === null) {
      // Sin nombre y sin mesa solo puede quedar una cuenta que tenía mesa (el CHECK de 0006 exige una de las dos).
      const mesa = await trx.selectFrom('mesa').select('nombre').where('id', '=', c.mesa_id!).executeTakeFirstOrThrow();
      throw new ErrorNegocio(409, 'NOMBRE_REQUERIDO', `La Mesa ${mesa.nombre} ya tiene otra cuenta: la reabierta queda como mesa con nombre. Elegí un nombre.`, {
        campo: 'nombre',
        sugerencia: await sugerirNombre(trx, `Mesa ${mesa.nombre} (reabierta)`),
      });
    }
    try {
      await trx
        .updateTable('cuenta')
        .set({ estado: 'ABIERTA', mesa_id: mesaId, nombre_amistoso: nombre, cerrada_en: null, cerrada_por: null, rol_cierre: null, clave_cierre: null, version: c.version + 1 })
        .where('id', '=', c.id)
        .execute();
    } catch (e) {
      if (nombre && esClaveDuplicada(e, 'cuenta_nombre_abierto')) {
        throw new ErrorNegocio(409, 'NOMBRE_EN_USO', `Otra cuenta abierta ya se llama "${nombre}". Elegí otro nombre para la cuenta reabierta.`, { campo: 'nombre', sugerencia: await sugerirNombre(trx, nombre) });
      }
      throw e;
    }
    await auditar(trx, autor, {
      operacion: 'REAPERTURA_CUENTA',
      entidad: 'cuenta',
      entidadId: c.id,
      antes: { estado: 'CERRADA', mesa_id: c.mesa_id },
      despues: { estado: 'ABIERTA', mesa_id: mesaId, ...(datos.nombre ? { nombre: datos.nombre } : {}) },
      motivo: datos.motivo,
    });
    return { sinMesa: c.mesa_id !== null && mesaId === null };
  });
}

// ---------------------------------------------------------------- CU-14 Mover una cuenta de mesa

/**
 * CU-14: lleva la cuenta a una mesa libre, con sus pagos, su crédito y su
 * alias. Una mesa con nombre se asigna así a una mesa numerada, y su nombre
 * pasa a ser el alias (RF-ATE-08). Es de una sola vía: no hay forma de volver
 * a dejar sin mesa una cuenta que tiene. Si la mesa la ocupó otro mozo
 * mientras se elegía: `MESA_OCUPADA` (UNIQUE de 05 §6.2).
 */
export async function moverCuenta(db: Db, autor: AutorRol, cuentaId: number, mesaId: number): Promise<void> {
  try {
    await db.transaction().execute(async (trx) => {
      const { c } = await cuentaAbierta(trx, cuentaId);
      if (c.mesa_id === mesaId) throw new ErrorNegocio(422, 'MISMA_MESA', 'La cuenta ya está en esa mesa.');
      const mesa = await trx.selectFrom('mesa').select(['id', 'nombre', 'activa']).where('id', '=', mesaId).executeTakeFirst();
      if (!mesa || mesa.activa !== 1) throw noEncontrado('la mesa');
      await trx.updateTable('cuenta').set({ mesa_id: mesaId }).where('id', '=', c.id).execute();
      const antes = c.mesa_id ? await trx.selectFrom('mesa').select('nombre').where('id', '=', c.mesa_id).executeTakeFirst() : undefined;
      await auditar(trx, autor, {
        operacion: c.mesa_id === null ? 'ASIGNAR_MESA' : 'MOVER_CUENTA',
        entidad: 'cuenta',
        entidadId: c.id,
        antes: { mesa: antes?.nombre ?? null, nombre: c.nombre_amistoso },
        despues: { mesa: mesa.nombre, nombre: c.nombre_amistoso },
      });
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'cuenta_mesa_abierta')) {
      const otra = await db
        .selectFrom('cuenta')
        .innerJoin('usuario', 'usuario.id', 'cuenta.abierta_por')
        .innerJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
        .select(['usuario.nombre', 'mesa.nombre as mesa', 'cuenta.abierta_en'])
        .where('cuenta.mesa_id', '=', mesaId)
        .where('cuenta.estado', '=', 'ABIERTA')
        .executeTakeFirst();
      throw new ErrorNegocio(409, 'MESA_OCUPADA', otra ? `La mesa ${otra.mesa} se ocupó recién: ${primerNombre(otra.nombre)} abrió una cuenta a las ${hora(otra.abierta_en)}. Elegí otra.` : 'Esa mesa se ocupó recién. Elegí otra.');
    }
    throw e;
  }
}

// ---------------------------------------------------------------- RF-ATE-10 Pidió la cuenta

/** Marca o desmarca "Pidió la cuenta". No cambia importes, así que no sube la versión. */
export async function marcarPidioCuenta(db: Db, autor: AutorRol, cuentaId: number, valor: boolean): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const { c } = await cuentaAbierta(trx, cuentaId);
    if ((c.pidio_cuenta === 1) === valor) return;
    await trx.updateTable('cuenta').set({ pidio_cuenta: valor ? 1 : 0 }).where('id', '=', c.id).execute();
    await auditar(trx, autor, { operacion: 'PIDIO_LA_CUENTA', entidad: 'cuenta', entidadId: c.id, antes: { pidio_cuenta: !valor }, despues: { pidio_cuenta: valor } });
  });
}

