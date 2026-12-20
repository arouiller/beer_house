import { sql, type Kysely, type Selectable, type Transaction } from 'kysely';
import type { EstadoEnvases, InventarioEnvases, ListaPrestamos, PedidoMostrador, PrestamoEnvase, ReporteGrowlers, VentaMostradorRegistrada } from '../../../shared/api.js';
import { diasDesde, limpiarCliente, nombreDeBusqueda } from '../../../shared/growlers.js';
import { calcularDinero } from '../../../shared/saldo.js';
import { auditar } from '../../audit/auditoria.js';
import type { BaseDatos, PrestamoEnvaseTabla } from '../../db/esquema.js';
import { ErrorNegocio, esClaveDuplicada, noEncontrado } from '../../errores.js';
import { hora, insertarItems, lineasDelPedido, nombreItem, presentacionesPedibles, primerNombre, tituloCuenta, variasPresentaciones, type AutorRol } from '../ate/service.js';
import { bloquearJornadaAbierta } from '../caj/service.js';
import { aFilasCuenta, filasDeCuenta } from '../cob/filas.js';
import { insertarMedios, validarMedios } from '../cob/service.js';
import { envasesDelLocal } from './prestamos.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;

/**
 * Growlers y préstamo de envases (módulo GRW, P-26, 05 DA-30): CU-25 Vender
 * growlers en el mostrador, CU-26 Registrar la devolución o la pérdida de un
 * envase, CU-27 Gestionar el inventario de envases y RF-REP-10.
 */

// ---------------------------------------------------------------- CU-25 Venta de mostrador

/**
 * La venta de mostrador es una cuenta `de_mostrador`, sin mesa ni nombre, que
 * se crea, recibe su pedido, se paga y se cierra en una sola transacción
 * (05 §7.6): bloquea la jornada, valida los growlers, inserta cuenta, pedido e
 * ítems Entregados, los préstamos y el pago de cierre. Es idempotente por la
 * clave, que va en el pedido y en `cuenta.clave_cierre` (DV-12).
 */
export async function venderMostrador(db: Db, autor: AutorRol, p: PedidoMostrador): Promise<VentaMostradorRegistrada> {
  const previa = await ventaRepetida(db, p.clave);
  if (previa) return previa;
  const cliente = p.cliente?.trim() ? limpiarCliente(p.cliente) : null;
  try {
    return await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const filas = await presentacionesPedibles(
        trx,
        p.items.map((i) => i.presentacionId),
      );
      const lineas = lineasDelPedido(
        p.items.map((i) => ({ ...i, observacion: null })),
        filas,
        { cliente, soloGrowlers: true },
      );
      const total = lineas.reduce((s, l) => s + l.cantidad * l.pres.precio_centavos, 0);
      // Sin crédito: la venta nace con la cuenta (RF-GRW-01).
      const { filas: medios, vuelto } = await validarMedios(trx, p.medios, total, 0);

      const ahora = new Date();
      const cuenta = await trx
        .insertInto('cuenta')
        .values({
          jornada_id: j.id,
          mesa_id: null,
          nombre_amistoso: null,
          de_mostrador: 1,
          estado: 'CERRADA',
          abierta_en: ahora,
          abierta_por: autor.usuarioId,
          cerrada_en: ahora,
          cerrada_por: autor.usuarioId,
          rol_cierre: autor.rolActivo,
          anulada_en: null,
          anulada_por: null,
          motivo_anulacion: null,
          clave_cierre: p.clave,
        })
        .executeTakeFirstOrThrow();
      const cuentaId = Number(cuenta.insertId);
      const pedido = await trx
        .insertInto('pedido')
        .values({ cuenta_id: cuentaId, usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, confirmado_en: ahora, clave_idempotencia: p.clave, ya_entregado: 1 })
        .executeTakeFirstOrThrow();
      const pedidoId = Number(pedido.insertId);
      // Los llena quien los vende: nacen Entregados (RF-GRW-01).
      const prestados = await insertarItems(trx, autor, { pedidoId, cuentaId, jornadaId: j.id, lineas, entregado: () => true, cliente, en: ahora });

      const pago = await trx
        .insertInto('pago')
        .values({ cuenta_id: cuentaId, tipo: 'CIERRE', importe_centavos: total, clave_idempotencia: null, usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, en: ahora })
        .executeTakeFirstOrThrow();
      const pagoId = Number(pago.insertId);
      const items = await trx.selectFrom('item').select(['id', 'cantidad', 'precio_unitario_centavos']).where('pedido_id', '=', pedidoId).execute();
      await trx
        .insertInto('pago_item')
        .values(items.map((i) => ({ pago_id: pagoId, item_id: i.id, importe_centavos: i.cantidad * i.precio_unitario_centavos })))
        .execute();
      await insertarMedios(trx, pagoId, medios);

      // Control final, como en el cierre: sin crédito ni ítems sin pagar (RN-21).
      const control = calcularDinero(aFilasCuenta(await filasDeCuenta(trx, cuentaId)));
      if (control.creditoCentavos !== 0 || control.sinPagarCentavos !== 0 || control.consumidoCentavos !== total) {
        throw new Error(`Venta de mostrador ${cuentaId} inconsistente: crédito ${control.creditoCentavos}, sin pagar ${control.sinPagarCentavos}. Se revierte.`);
      }
      await auditar(trx, autor, {
        operacion: 'VENTA_MOSTRADOR',
        entidad: 'cuenta',
        entidadId: cuentaId,
        despues: {
          estado: 'CERRADA',
          items: lineas.map((l) => ({ presentacion_id: l.pres.id, cantidad: l.cantidad, envase: l.envase })),
          total_centavos: total,
          medios: medios.map((m) => ({ medio: m.nombre, importe_centavos: m.importe_centavos })),
          ...(prestados ? { envases_prestados: prestados, cliente } : {}),
        },
      });
      return {
        cuentaId,
        totalCentavos: total,
        medios: medios.map((m) => ({ nombre: m.nombre, importeCentavos: m.importe_centavos })),
        vueltoCentavos: vuelto,
        envasesPrestados: prestados,
        envases: await envasesDelLocal(trx),
        repetido: false,
      };
    });
  } catch (e) {
    // Dos envíos a la vez con la misma clave: el segundo responde la venta del primero.
    if (esClaveDuplicada(e, 'pedido_clave') || esClaveDuplicada(e, 'cuenta_clave_cierre')) {
      const repetida = await ventaRepetida(db, p.clave);
      if (repetida) return repetida;
    }
    throw e;
  }
}

/** La venta ya registrada con esa clave: lo mismo que respondió la primera vez. */
async function ventaRepetida(db: Db, clave: string): Promise<VentaMostradorRegistrada | null> {
  const p = await db
    .selectFrom('pedido')
    .innerJoin('cuenta', 'cuenta.id', 'pedido.cuenta_id')
    .select(['pedido.cuenta_id', 'cuenta.de_mostrador'])
    .where('pedido.clave_idempotencia', '=', clave)
    .executeTakeFirst();
  if (!p) return null;
  if (p.de_mostrador !== 1) throw new ErrorNegocio(409, 'CLAVE_USADA', 'Esta venta ya se registró como un pedido de otra cuenta.');
  const f = await filasDeCuenta(db, p.cuenta_id);
  const cierre = f.pagos.find((x) => x.tipo === 'CIERRE');
  const nombres = new Map((await db.selectFrom('medio_pago').select(['id', 'nombre']).execute()).map((m) => [m.id, m.nombre] as const));
  const medios = (cierre?.medios ?? []).filter((m) => m.anulado === 0);
  const prestados = f.items.filter((i) => i.envase === 'PRESTADO').reduce((s, i) => s + i.cantidad, 0);
  return {
    cuentaId: p.cuenta_id,
    totalCentavos: cierre?.importe_centavos ?? 0,
    medios: medios.map((m) => ({ nombre: nombres.get(m.medio_pago_id!) ?? '', importeCentavos: m.importe_centavos })),
    vueltoCentavos: medios.reduce((s, m) => s + (m.recibido_centavos != null ? m.recibido_centavos - m.importe_centavos : 0), 0),
    envasesPrestados: prestados,
    envases: await envasesDelLocal(db),
    repetido: true,
  };
}

// ---------------------------------------------------------------- CU-26 Préstamos

async function nombresDeUsuarios(db: Db): Promise<Map<number, string>> {
  return new Map((await db.selectFrom('usuario').select(['id', 'nombre']).execute()).map((u) => [u.id, primerNombre(u.nombre)] as const));
}

/**
 * RF-GRW-07: sin búsqueda, los préstamos sin devolver, del más antiguo al más
 * nuevo. Con búsqueda, el historial de ese nombre en todos los estados, el
 * último primero. La búsqueda compara sin mayúsculas ni acentos, con `LIKE`
 * sobre la columna normalizada.
 */
export async function listarPrestamos(db: Db, buscar: string | null): Promise<ListaPrestamos> {
  const texto = buscar?.trim() ? nombreDeBusqueda(buscar) : null;
  let q = db
    .selectFrom('prestamo_envase as p')
    .innerJoin('item', 'item.id', 'p.item_id')
    .innerJoin('cuenta', 'cuenta.id', 'p.cuenta_id')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select([
      'p.id',
      'p.cliente_nombre',
      'p.estado',
      'p.prestado_en',
      'p.prestado_por',
      'p.devuelto_en',
      'p.devuelto_por',
      'p.perdido_en',
      'p.perdido_por',
      'p.observacion_perdida',
      'p.anulado_en',
      'p.motivo_anulacion',
      'p.cuenta_id',
      'item.nombre_producto',
      'item.nombre_presentacion',
      'item.presentacion_id',
      'cuenta.nombre_amistoso',
      'mesa.nombre as mesa',
    ]);
  if (texto) {
    const patron = `%${texto.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    q = q.where('p.cliente_busqueda', 'like', patron).orderBy('p.prestado_en', 'desc').orderBy('p.id', 'desc');
  } else {
    q = q.where('p.estado', '=', 'PRESTADO').orderBy('p.prestado_en').orderBy('p.id');
  }
  const filas = await q.limit(1000).execute();
  const usuarios = await nombresDeUsuarios(db);
  const varias = await variasPresentaciones(
    db,
    filas.map((f) => f.presentacion_id),
  );
  const ahora = new Date();
  const prestamos: PrestamoEnvase[] = filas.map((f) => ({
    id: f.id,
    cliente: f.cliente_nombre,
    estado: f.estado,
    prestadoEn: f.prestado_en.toISOString(),
    dias: diasDesde(f.prestado_en, ahora),
    prestadoPor: usuarios.get(f.prestado_por) ?? '',
    growler: nombreItem(f.nombre_producto, f.nombre_presentacion, varias.has(f.presentacion_id)),
    cuentaId: f.cuenta_id,
    cuenta: tituloCuenta(f),
    devueltoEn: f.devuelto_en?.toISOString() ?? null,
    devueltoPor: f.devuelto_por ? (usuarios.get(f.devuelto_por) ?? '') : null,
    perdidoEn: f.perdido_en?.toISOString() ?? null,
    perdidoPor: f.perdido_por ? (usuarios.get(f.perdido_por) ?? '') : null,
    observacionPerdida: f.observacion_perdida,
    anuladoEn: f.anulado_en?.toISOString() ?? null,
    motivoAnulacion: f.motivo_anulacion,
  }));
  return { servidor_en: ahora.toISOString(), buscar: buscar?.trim() || null, prestamos, envases: await envasesDelLocal(db) };
}

const TEXTO_ESTADO = { PRESTADO: 'sigue prestado', DEVUELTO: 'ya se devolvió', PERDIDO: 'ya se registró como perdido', ANULADO: 'se anuló' } as const;

/** CU-26 3a: lo que cambió desde la última actualización, con quién y cuándo (FA-DESACT). */
async function prestamoCambio(db: Db | Trx, p: Selectable<PrestamoEnvaseTabla>): Promise<ErrorNegocio> {
  const [quien, en] = p.estado === 'DEVUELTO' ? [p.devuelto_por, p.devuelto_en] : p.estado === 'PERDIDO' ? [p.perdido_por, p.perdido_en] : [p.anulado_por, p.anulado_en];
  const u = quien ? await db.selectFrom('usuario').select('nombre').where('id', '=', quien).executeTakeFirst() : undefined;
  const por = u && en ? ` (${primerNombre(u.nombre)}, a las ${hora(en)})` : '';
  return new ErrorNegocio(409, 'PRESTAMO_CAMBIO', `Un envase de ${p.cliente_nombre} ${TEXTO_ESTADO[p.estado]}${por}. Actualizá la lista y elegí de nuevo.`, { estado: p.estado });
}

/**
 * CU-26: registra la devolución o la pérdida de uno o más envases. Cada uno
 * tiene que seguir Prestado: `UPDATE … WHERE estado = 'PRESTADO'` (05 §7.2).
 * Si alguno cambió, no se registra ninguno y el segundo recibe
 * `PRESTAMO_CAMBIO`. No hace falta la jornada abierta: se devuelve en
 * cualquier momento (P-26).
 */
export async function cerrarPrestamos(db: Db, autor: AutorRol, datos: { ids: number[]; como: 'DEVUELTO' | 'PERDIDO'; observacion: string | null }): Promise<void> {
  const ids = [...new Set(datos.ids)].sort((a, b) => a - b);
  await db.transaction().execute(async (trx) => {
    const filas = await trx.selectFrom('prestamo_envase').selectAll().where('id', 'in', ids).orderBy('id').forUpdate().execute();
    if (filas.length !== ids.length) throw noEncontrado('alguno de los préstamos');
    const cambiado = filas.find((f) => f.estado !== 'PRESTADO');
    if (cambiado) throw await prestamoCambio(trx, cambiado);
    const ahora = new Date();
    const cambios =
      datos.como === 'DEVUELTO'
        ? { estado: 'DEVUELTO' as const, devuelto_en: ahora, devuelto_por: autor.usuarioId }
        : { estado: 'PERDIDO' as const, perdido_en: ahora, perdido_por: autor.usuarioId, observacion_perdida: datos.observacion };
    const r = await trx.updateTable('prestamo_envase').set(cambios).where('id', 'in', ids).where('estado', '=', 'PRESTADO').executeTakeFirst();
    if (Number(r.numUpdatedRows) !== ids.length) throw new ErrorNegocio(409, 'PRESTAMO_CAMBIO', 'Otra persona cambió alguno de esos préstamos recién. Actualizá la lista y elegí de nuevo.');
    for (const f of filas) {
      await auditar(trx, autor, {
        operacion: datos.como === 'DEVUELTO' ? 'DEVOLUCION_ENVASE' : 'PERDIDA_ENVASE',
        entidad: 'prestamo_envase',
        entidadId: f.id,
        antes: { estado: 'PRESTADO' },
        despues: { estado: datos.como, cliente: f.cliente_nombre },
        motivo: datos.observacion,
      });
    }
  });
}

/** CU-26 3b: deshacer una devolución o una pérdida registrada por error. El préstamo vuelve a Prestado; lo anterior queda en la auditoría. */
export async function deshacerPrestamo(db: Db, autor: AutorRol, id: number): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const p = await trx.selectFrom('prestamo_envase').selectAll().where('id', '=', id).forUpdate().executeTakeFirst();
    if (!p) throw noEncontrado('el préstamo');
    if (p.estado !== 'DEVUELTO' && p.estado !== 'PERDIDO') {
      throw new ErrorNegocio(409, 'PRESTAMO_CAMBIO', p.estado === 'PRESTADO' ? `El envase de ${p.cliente_nombre} ya figura como prestado: otra persona lo deshizo recién.` : 'Ese préstamo se anuló: no hay nada que deshacer.', {
        estado: p.estado,
      });
    }
    const r = await trx
      .updateTable('prestamo_envase')
      .set({ estado: 'PRESTADO', devuelto_en: null, devuelto_por: null, perdido_en: null, perdido_por: null, observacion_perdida: null })
      .where('id', '=', id)
      .where('estado', 'in', ['DEVUELTO', 'PERDIDO'])
      .executeTakeFirst();
    if (Number(r.numUpdatedRows) !== 1) throw new ErrorNegocio(409, 'PRESTAMO_CAMBIO', 'Otra persona cambió ese préstamo recién. Actualizá la lista.');
    await auditar(trx, autor, {
      operacion: 'DESHACER_PRESTAMO',
      entidad: 'prestamo_envase',
      entidadId: id,
      antes: { estado: p.estado, devuelto_en: p.devuelto_en?.toISOString() ?? null, devuelto_por: p.devuelto_por, perdido_en: p.perdido_en?.toISOString() ?? null, perdido_por: p.perdido_por, observacion_perdida: p.observacion_perdida },
      despues: { estado: 'PRESTADO' },
    });
  });
}

// ---------------------------------------------------------------- CU-27 Inventario de envases

export async function inventarioEnvases(db: Db): Promise<InventarioEnvases> {
  const usuarios = await nombresDeUsuarios(db);
  const movimientos = await db.selectFrom('movimiento_envases').selectAll().orderBy('en', 'desc').orderBy('id', 'desc').limit(200).execute();
  return {
    ...(await envasesDelLocal(db)),
    movimientos: movimientos.map((m) => ({
      id: m.id,
      tipo: m.tipo,
      cantidad: m.cantidad,
      motivo: m.motivo,
      en: m.en.toISOString(),
      usuario: usuarios.get(m.usuario_id) ?? '',
      anulado: m.anulado === 1,
      motivoAnulacion: m.motivo_anulacion,
    })),
  };
}

/**
 * Alta o baja de envases (RF-GRW-06). Una baja que deja menos envases que los
 * prestados se advierte y se registra solo con confirmación (CU-27 2a), como
 * un retiro que supera el efectivo (CU-20 2b).
 */
export async function registrarMovimientoEnvases(db: Db, autor: AutorRol, datos: { tipo: 'ALTA' | 'BAJA'; cantidad: number; motivo: string; confirmaNegativo: boolean }): Promise<EstadoEnvases> {
  return db.transaction().execute(async (trx) => {
    const antes = await envasesDelLocal(trx);
    if (datos.tipo === 'BAJA' && antes.disponibles - datos.cantidad < 0 && !datos.confirmaNegativo) {
      throw new ErrorNegocio(
        409,
        'ENVASES_NEGATIVO',
        `Hay ${antes.disponibles} ${antes.disponibles === 1 ? 'envase disponible' : 'envases disponibles'}: la baja deja menos envases que los prestados. Confirmá si igual la registrás.`,
        { envases: antes },
      );
    }
    const r = await trx
      .insertInto('movimiento_envases')
      .values({ tipo: datos.tipo, cantidad: datos.cantidad, motivo: datos.motivo, usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, en: new Date() })
      .executeTakeFirstOrThrow();
    await auditar(trx, autor, { operacion: datos.tipo === 'ALTA' ? 'ALTA_ENVASES' : 'BAJA_ENVASES', entidad: 'movimiento_envases', entidadId: Number(r.insertId), despues: { tipo: datos.tipo, cantidad: datos.cantidad }, motivo: datos.motivo });
    return envasesDelLocal(trx);
  });
}

/** Un alta o una baja cargada por error se anula con motivo, como un movimiento de caja (CU-20 3a). */
export async function anularMovimientoEnvases(db: Db, autor: AutorRol, id: number, motivo: string): Promise<EstadoEnvases> {
  return db.transaction().execute(async (trx) => {
    const r = await trx.updateTable('movimiento_envases').set({ anulado: 1, anulado_en: new Date(), anulado_por: autor.usuarioId, motivo_anulacion: motivo }).where('id', '=', id).where('anulado', '=', 0).executeTakeFirst();
    if (Number(r.numUpdatedRows) !== 1) {
      const m = await trx.selectFrom('movimiento_envases').select('id').where('id', '=', id).executeTakeFirst();
      if (!m) throw noEncontrado('el movimiento');
      throw new ErrorNegocio(409, 'MOVIMIENTO_ANULADO', 'Ese movimiento ya estaba anulado.');
    }
    await auditar(trx, autor, { operacion: 'ANULACION_MOVIMIENTO_ENVASES', entidad: 'movimiento_envases', entidadId: id, antes: { anulado: 0 }, despues: { anulado: 1 }, motivo });
    return envasesDelLocal(trx);
  });
}

// ---------------------------------------------------------------- RF-REP-10 Reporte de growlers

/** Inicio del día en Argentina (UTC−3, sin horario de verano), para comparar horas guardadas en UTC. */
const inicioDelDia = (fecha: string) => new Date(`${fecha}T03:00:00.000Z`);

/**
 * Growlers vendidos en un rango de jornadas (por su fecha), de cuentas
 * cerradas y ventas de mostrador, por variedad, envase y lugar (04 §3). Se
 * reconocen por `item.envase`, no por la marca actual de la carta (DA-30). El
 * importe es precio × cantidad, sin descuentos.
 */
export async function reporteGrowlers(db: Db, desde: string, hasta: string): Promise<ReporteGrowlers> {
  const jornadas = await db.selectFrom('jornada').select('id').where(sql<boolean>`fecha BETWEEN ${desde} AND ${hasta}`).execute();
  const ids = jornadas.map((j) => j.id);
  const filas = ids.length
    ? await db
        .selectFrom('item')
        .innerJoin('cuenta', 'cuenta.id', 'item.cuenta_id')
        .select([
          'item.nombre_producto',
          'item.envase',
          'cuenta.de_mostrador',
          sql<number>`SUM(item.cantidad)`.as('cantidad'),
          sql<number>`SUM(item.cantidad * item.precio_unitario_centavos)`.as('importe'),
          sql<number>`SUM(item.cantidad * COALESCE(item.volumen_ml, 0))`.as('ml'),
        ])
        .where('cuenta.jornada_id', 'in', ids)
        .where('cuenta.estado', '=', 'CERRADA')
        .where('item.estado', '!=', 'ANULADO')
        .where('item.envase', 'is not', null)
        .groupBy(['item.nombre_producto', 'item.envase', 'cuenta.de_mostrador'])
        .orderBy('item.nombre_producto')
        .execute()
    : [];
  const fin = new Date(inicioDelDia(hasta).getTime() + 86_400_000);
  const perdidos = await db
    .selectFrom('prestamo_envase')
    .select(['id', 'cliente_nombre', 'prestado_en', 'perdido_en', 'perdido_por', 'observacion_perdida'])
    .where('estado', '=', 'PERDIDO')
    .where('perdido_en', '>=', inicioDelDia(desde))
    .where('perdido_en', '<', fin)
    .orderBy('perdido_en')
    .execute();
  const usuarios = await nombresDeUsuarios(db);
  return {
    desde,
    hasta,
    jornadas: ids.length,
    filas: filas.map((f) => ({
      variedad: f.nombre_producto,
      envase: f.envase!,
      lugar: f.de_mostrador === 1 ? 'MOSTRADOR' : 'CUENTA',
      cantidad: Number(f.cantidad),
      importeCentavos: Number(f.importe),
      volumenMl: Number(f.ml),
    })),
    envases: await envasesDelLocal(db),
    perdidos: perdidos.map((p) => ({ id: p.id, cliente: p.cliente_nombre, prestadoEn: p.prestado_en.toISOString(), perdidoEn: p.perdido_en!.toISOString(), perdidoPor: usuarios.get(p.perdido_por!) ?? '', observacion: p.observacion_perdida })),
  };
}
