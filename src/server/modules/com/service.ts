import type { Kysely, Transaction } from 'kysely';
import type { ComandaCocina, LineaComanda } from '../../../shared/api.js';
import { auditar } from '../../audit/auditoria.js';
import type { BaseDatos, EstadoItem } from '../../db/esquema.js';
import { ErrorNegocio, noEncontrado } from '../../errores.js';
import { nombreItem, primerNombre, textoEstado, tituloCuenta, variasPresentaciones, type AutorRol } from '../ate/service.js';
import { bloquearJornadaAbierta, datosConsulta } from '../caj/service.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;

/**
 * Comanda de cocina (módulo COM): CU-11. Desde la 2.0.0 no hay comanda de
 * barra (P-20). Muestra los ítems de cocina de la jornada abierta, agrupados
 * por pedido, del más antiguo al más nuevo (RF-COM-02), con los de cuentas
 * cerradas marcados (DV-01). Las partes de un mismo ítem en el mismo estado
 * se ven como una sola línea (QA-39, 05 §6.3).
 */

type EstadoComanda = LineaComanda['estado'];

export async function comandaCocina(db: Db): Promise<ComandaCocina> {
  const base = await datosConsulta(db);
  if (!base.jornada) return { ...base, pedidos: [], avisos: [] };

  const items = await db
    .selectFrom('item')
    .innerJoin('cuenta', 'cuenta.id', 'item.cuenta_id')
    .innerJoin('pedido', 'pedido.id', 'item.pedido_id')
    .innerJoin('usuario', 'usuario.id', 'pedido.usuario_id')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select([
      'item.id',
      'item.item_raiz_id',
      'item.cantidad',
      'item.nombre_producto',
      'item.nombre_presentacion',
      'item.presentacion_id',
      'item.observacion',
      'item.estado',
      'pedido.id as pedidoId',
      'pedido.confirmado_en',
      'usuario.nombre as usuario',
      'cuenta.id as cuentaId',
      'cuenta.tipo',
      'cuenta.estado as estadoCuenta',
      'cuenta.nombre_amistoso',
      'mesa.nombre as mesa',
    ])
    .where('cuenta.jornada_id', '=', base.jornada.id)
    .where('cuenta.estado', 'in', ['ABIERTA', 'CERRADA'])
    .where('item.sector', '=', 'COCINA')
    .where('item.estado', 'in', ['PENDIENTE', 'EN_PREPARACION', 'LISTO'])
    .orderBy('pedido.confirmado_en')
    .orderBy('item.id')
    .execute();

  const varias = await variasPresentaciones(db, items.map((i) => i.presentacion_id));
  const numeros = await numerosDePedido(db, [...new Set(items.map((i) => i.cuentaId))]);

  const pedidos = new Map<number, ComandaCocina['pedidos'][number] & { claves: Map<string, LineaComanda> }>();
  for (const i of items) {
    let p = pedidos.get(i.pedidoId);
    if (!p) {
      p = {
        id: i.pedidoId,
        destino: tituloCuenta(i),
        numero: numeros.get(i.pedidoId) ?? 1,
        usuario: primerNombre(i.usuario),
        confirmadoEn: i.confirmado_en.toISOString(),
        cerrada: i.estadoCuenta === 'CERRADA',
        lineas: [],
        claves: new Map(),
      };
      pedidos.set(i.pedidoId, p);
    }
    // Clave de la línea: ítem del pedido de origen + estado (QA-39).
    const clave = `${i.item_raiz_id ?? i.id}:${i.estado}`;
    const linea = p.claves.get(clave);
    if (linea) {
      linea.ids.push(i.id);
      linea.cantidad += i.cantidad;
    } else {
      const nueva: LineaComanda = {
        ids: [i.id],
        cantidad: i.cantidad,
        nombre: nombreItem(i.nombre_producto, i.nombre_presentacion, varias.has(i.presentacion_id)),
        observacion: i.observacion,
        estado: i.estado as EstadoComanda,
      };
      p.claves.set(clave, nueva);
      p.lineas.push(nueva);
    }
  }

  const anulados = await db
    .selectFrom('item')
    .innerJoin('cuenta', 'cuenta.id', 'item.cuenta_id')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .innerJoin('usuario', 'usuario.id', 'item.anulado_por')
    .select([
      'item.id',
      'item.cantidad',
      'item.nombre_producto',
      'item.nombre_presentacion',
      'item.presentacion_id',
      'item.motivo_anulacion',
      'item.anulado_en',
      'item.estado_al_anular',
      'cuenta.tipo',
      'cuenta.nombre_amistoso',
      'mesa.nombre as mesa',
      'usuario.nombre as usuario',
    ])
    .where('cuenta.jornada_id', '=', base.jornada.id)
    .where('item.sector', '=', 'COCINA')
    .where('item.estado', '=', 'ANULADO')
    .where('item.aviso_anulacion_descartado_en', 'is', null)
    // Lo que ya estaba entregado no se avisa: no hay nada que frenar en la cocina (QA-39).
    .where('item.estado_al_anular', '!=', 'ENTREGADO')
    .orderBy('item.anulado_en')
    .execute();
  const variasAnulados = await variasPresentaciones(db, anulados.map((a) => a.presentacion_id));

  return {
    ...base,
    pedidos: [...pedidos.values()].map(({ claves: _c, ...p }) => p),
    avisos: anulados.map((a) => ({
      id: a.id,
      destino: tituloCuenta(a),
      cantidad: a.cantidad,
      nombre: nombreItem(a.nombre_producto, a.nombre_presentacion, variasAnulados.has(a.presentacion_id)),
      motivo: a.motivo_anulacion ?? '',
      usuario: primerNombre(a.usuario),
      anuladoEn: a.anulado_en!.toISOString(),
      estadoPrevio: a.estado_al_anular as EstadoItem,
    })),
  };
}

/** Número de ronda de cada pedido dentro de su cuenta ("Ronda 2"). */
async function numerosDePedido(db: Db, cuentaIds: number[]): Promise<Map<number, number>> {
  const mapa = new Map<number, number>();
  if (cuentaIds.length === 0) return mapa;
  const pedidos = await db.selectFrom('pedido').select(['id', 'cuenta_id']).where('cuenta_id', 'in', cuentaIds).orderBy('id').execute();
  const contador = new Map<number, number>();
  for (const p of pedidos) {
    const n = (contador.get(p.cuenta_id) ?? 0) + 1;
    contador.set(p.cuenta_id, n);
    mapa.set(p.id, n);
  }
  return mapa;
}

// ---------------------------------------------------------------- Cambios de estado (RF-COM-03)

type Hacia = 'EN_PREPARACION' | 'LISTO';

/** Pendiente → En preparación → Listo; también Listo → En preparación, si se marcó por error (CU-11 3a). */
function transicionValida(desde: EstadoItem, hacia: Hacia): boolean {
  if (hacia === 'EN_PREPARACION') return desde === 'PENDIENTE' || desde === 'LISTO';
  return desde === 'PENDIENTE' || desde === 'EN_PREPARACION';
}

/**
 * Cambia de estado ítems de cocina en una transacción. Con `estricto`, si
 * alguno ya cambió, rechaza todo con el estado vigente: es el botón de una
 * línea, que manda todas sus partes (05 §6.3). Sin `estricto` ("Todo listo"
 * de un pedido) saltea lo que no corresponde.
 */
async function cambiarEstado(trx: Trx, autor: AutorRol, itemIds: number[], hacia: Hacia, estricto: boolean): Promise<number> {
  const j = await bloquearJornadaAbierta(trx);
  const previos = await trx.selectFrom('item').select(['id', 'cuenta_id']).where('id', 'in', itemIds).execute();
  if (previos.length !== itemIds.length) throw noEncontrado('alguno de los ítems');
  for (const cuentaId of [...new Set(previos.map((p) => p.cuenta_id))].sort((a, b) => a - b)) {
    const c = await trx.selectFrom('cuenta').select(['id', 'estado', 'jornada_id']).where('id', '=', cuentaId).forUpdate().executeTakeFirst();
    if (!c || c.jornada_id !== j.id) throw noEncontrado('la cuenta');
    // En una cuenta cerrada se sigue preparando (DV-01); en una anulada, no.
    if (c.estado === 'ANULADA') throw new ErrorNegocio(409, 'CUENTA_ANULADA', 'La cuenta de este pedido se anuló.');
  }
  const items = await trx.selectFrom('item').selectAll().where('id', 'in', itemIds).orderBy('id').forUpdate().execute();
  let cambiados = 0;
  const ahora = new Date();
  for (const it of items) {
    if (it.sector !== 'COCINA') throw new ErrorNegocio(422, 'NO_ES_COCINA', 'Las bebidas no pasan por preparación: se entregan desde la franja de barra.');
    if (it.estado === hacia) continue;
    if (!transicionValida(it.estado, hacia)) {
      if (!estricto) continue;
      // CU-11 2a: se anuló o se entregó después de la última actualización (FA-DESACT).
      if (it.estado === 'ANULADO') throw new ErrorNegocio(409, 'ITEM_ANULADO', `${it.nombre_producto} se anuló: ya no hay que prepararlo.`);
      throw new ErrorNegocio(409, 'ITEM_CAMBIO', `${it.nombre_producto} ya está ${textoEstado(it.estado)}.`);
    }
    await trx
      .updateTable('item')
      .set(hacia === 'EN_PREPARACION' ? { estado: hacia, preparacion_en: it.preparacion_en ?? ahora } : { estado: hacia, listo_en: ahora })
      .where('id', '=', it.id)
      .execute();
    await auditar(trx, autor, { operacion: 'ESTADO_ITEM', entidad: 'item', entidadId: it.id, antes: { estado: it.estado }, despues: { estado: hacia } });
    cambiados++;
  }
  return cambiados;
}

/** El botón de una línea: todas sus partes juntas (QA-39). */
export async function cambiarEstadoItems(db: Db, autor: AutorRol, itemIds: number[], hacia: Hacia): Promise<number> {
  return db.transaction().execute((trx) => cambiarEstado(trx, autor, itemIds, hacia, true));
}

/** "Todo en preparación" / "Todo listo" de un pedido (RF-COM-03). Saltea lo anulado o ya entregado. */
export async function cambiarEstadoPedido(db: Db, autor: AutorRol, pedidoId: number, hacia: Hacia): Promise<number> {
  const ids = await db
    .selectFrom('item')
    .select('id')
    .where('pedido_id', '=', pedidoId)
    .where('sector', '=', 'COCINA')
    .where('estado', 'in', ['PENDIENTE', 'EN_PREPARACION', 'LISTO'])
    .execute();
  if (ids.length === 0) return 0;
  return db.transaction().execute((trx) => cambiarEstado(trx, autor, ids.map((i) => i.id), hacia, false));
}

/** RF-COM-07: la cocina descarta el aviso de una anulación. Se guarda en el servidor y se audita. */
export async function descartarAviso(db: Db, autor: AutorRol, itemId: number): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const it = await trx.selectFrom('item').select(['id', 'sector', 'estado', 'aviso_anulacion_descartado_en']).where('id', '=', itemId).forUpdate().executeTakeFirst();
    if (!it || it.estado !== 'ANULADO' || it.sector !== 'COCINA') throw noEncontrado('el aviso');
    if (it.aviso_anulacion_descartado_en) return;
    await trx.updateTable('item').set({ aviso_anulacion_descartado_en: new Date() }).where('id', '=', itemId).execute();
    await auditar(trx, autor, { operacion: 'DESCARTE_AVISO_ANULACION', entidad: 'item', entidadId: itemId });
  });
}
