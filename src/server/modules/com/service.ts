import type { Kysely, Transaction } from 'kysely';
import type { Comandas } from '../../../shared/api.js';
import type { Rol } from '../../../shared/permisos.js';
import { auditar, type Autor } from '../../audit/auditoria.js';
import type { BaseDatos, EstadoItem } from '../../db/esquema.js';
import { ErrorNegocio, noEncontrado } from '../../errores.js';
import { nombreItem, textoEstado } from '../ate/service.js';
import { sectorDeRol } from '../car/service.js';
import { bloquearJornadaAbierta, datosConsulta } from '../caj/service.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;
type Sector = 'BARRA' | 'COCINA';
type AutorRol = Autor & { usuarioId: number; rolActivo: Rol };

/**
 * Comandas (módulo COM): CU-11 Preparar comanda. Cada sector ve los ítems de
 * su sector de la jornada abierta, agrupados por pedido, del más antiguo al
 * más nuevo (RF-COM-02). Incluye los de cuentas ya cobradas, marcados, que se
 * siguen preparando (DV-01), y los avisos de anulación sin descartar (RF-COM-07).
 */

const hora = (d: Date) => new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);

export async function comandas(db: Db, sector: Sector): Promise<Comandas> {
  const base = await datosConsulta(db);
  if (!base.jornada) return { ...base, sector, pedidos: [], avisos: [] };

  const items = await db
    .selectFrom('item')
    .innerJoin('cuenta', 'cuenta.id', 'item.cuenta_id')
    .innerJoin('pedido', 'pedido.id', 'item.pedido_id')
    .innerJoin('usuario', 'usuario.id', 'pedido.usuario_id')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select([
      'item.id',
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
    .where('cuenta.estado', 'in', ['ABIERTA', 'COBRADA'])
    .where('item.sector', '=', sector)
    .where('item.estado', 'in', ['PENDIENTE', 'EN_PREPARACION', 'LISTO'])
    .orderBy('pedido.confirmado_en')
    .orderBy('item.id')
    .execute();

  const varias = await variasPresentaciones(db, items.map((i) => i.presentacion_id));
  const numeros = await numerosDePedido(db, [...new Set(items.map((i) => i.cuentaId))]);

  const pedidos = new Map<number, Comandas['pedidos'][number]>();
  for (const i of items) {
    let p = pedidos.get(i.pedidoId);
    if (!p) {
      p = {
        id: i.pedidoId,
        destino: i.tipo === 'MESA' ? `Mesa ${i.mesa ?? '—'}` : (i.nombre_amistoso ?? 'Barra'),
        numero: numeros.get(i.pedidoId) ?? 1,
        usuario: i.usuario.split(' ')[0] ?? i.usuario,
        confirmadoEn: i.confirmado_en.toISOString(),
        cobrada: i.estadoCuenta === 'COBRADA',
        items: [],
      };
      pedidos.set(i.pedidoId, p);
    }
    p.items.push({
      id: i.id,
      cantidad: i.cantidad,
      nombre: nombreItem(i.nombre_producto, i.nombre_presentacion, varias.has(i.presentacion_id)),
      observacion: i.observacion,
      estado: i.estado as 'PENDIENTE' | 'EN_PREPARACION' | 'LISTO',
    });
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
      'cuenta.tipo',
      'cuenta.nombre_amistoso',
      'mesa.nombre as mesa',
      'usuario.nombre as usuario',
    ])
    .where('cuenta.jornada_id', '=', base.jornada.id)
    .where('item.sector', '=', sector)
    .where('item.estado', '=', 'ANULADO')
    .where('item.aviso_anulacion_descartado_en', 'is', null)
    // Solo avisa lo que el sector llegó a ver: un ítem anulado antes de que nadie lo prepare igual se avisa.
    .orderBy('item.anulado_en')
    .execute();
  const variasAnulados = await variasPresentaciones(db, anulados.map((a) => a.presentacion_id));

  return {
    ...base,
    sector,
    pedidos: [...pedidos.values()],
    avisos: anulados.map((a) => ({
      id: a.id,
      anuladoEn: a.anulado_en!.toISOString(),
      texto: `${a.cantidad} × ${nombreItem(a.nombre_producto, a.nombre_presentacion, variasAnulados.has(a.presentacion_id))} de ${
        a.tipo === 'MESA' ? `Mesa ${a.mesa ?? '—'}` : (a.nombre_amistoso ?? 'Barra')
      } · ${a.motivo_anulacion ?? 'sin motivo'} (${a.usuario.split(' ')[0]}, ${hora(a.anulado_en!)})`,
    })),
  };
}

async function variasPresentaciones(db: Db, presentacionIds: number[]): Promise<Set<number>> {
  if (presentacionIds.length === 0) return new Set();
  const filas = await db
    .selectFrom('presentacion as p')
    .innerJoin('presentacion as todas', 'todas.producto_id', 'p.producto_id')
    .select(['p.id', (eb) => eb.fn.count('todas.id').as('n')])
    .where('p.id', 'in', [...new Set(presentacionIds)])
    .groupBy('p.id')
    .execute();
  return new Set(filas.filter((f) => Number(f.n) > 1).map((f) => f.id));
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

type EstadoComanda = 'EN_PREPARACION' | 'LISTO';

/** Pendiente → En preparación → Listo; también Listo → En preparación, si se marcó por error (CU-11 3a). */
function transicionValida(desde: EstadoItem, hacia: EstadoComanda): boolean {
  if (hacia === 'EN_PREPARACION') return desde === 'PENDIENTE' || desde === 'LISTO';
  return desde === 'PENDIENTE' || desde === 'EN_PREPARACION';
}

function exigirSector(rol: Rol, sector: Sector): void {
  const propio = sectorDeRol(rol);
  if (propio && propio !== sector) {
    throw new ErrorNegocio(403, 'SECTOR_AJENO', `Solo podés cambiar lo que se prepara en ${propio === 'BARRA' ? 'la barra' : 'la cocina'}.`);
  }
}

async function cambiarEstadoEnTransaccion(trx: Trx, autor: AutorRol, itemIds: number[], hacia: EstadoComanda, estricto: boolean): Promise<number> {
  const j = await bloquearJornadaAbierta(trx);
  const previos = await trx.selectFrom('item').select(['id', 'cuenta_id']).where('id', 'in', itemIds).execute();
  if (previos.length !== itemIds.length) throw noEncontrado('alguno de los ítems');
  for (const cuentaId of [...new Set(previos.map((p) => p.cuenta_id))].sort((a, b) => a - b)) {
    const c = await trx.selectFrom('cuenta').select(['id', 'estado', 'jornada_id']).where('id', '=', cuentaId).forUpdate().executeTakeFirst();
    if (!c || c.jornada_id !== j.id) throw noEncontrado('la cuenta');
    // En una cuenta cobrada se sigue preparando (DV-01); en una anulada, no.
    if (c.estado === 'ANULADA') throw new ErrorNegocio(409, 'CUENTA_ANULADA', 'La cuenta de este pedido se anuló.');
  }
  const items = await trx.selectFrom('item').selectAll().where('id', 'in', itemIds).orderBy('id').forUpdate().execute();
  let cambiados = 0;
  const ahora = new Date();
  for (const it of items) {
    exigirSector(autor.rolActivo, it.sector);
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

export async function cambiarEstadoItem(db: Db, autor: AutorRol, itemId: number, hacia: EstadoComanda): Promise<void> {
  await db.transaction().execute((trx) => cambiarEstadoEnTransaccion(trx, autor, [itemId], hacia, true));
}

/** "Todo en preparación" / "Todo listo" de un pedido, en el sector (RF-COM-03). Saltea lo anulado o ya entregado. */
export async function cambiarEstadoPedido(db: Db, autor: AutorRol, pedidoId: number, sector: Sector, hacia: EstadoComanda): Promise<number> {
  exigirSector(autor.rolActivo, sector);
  const ids = await db
    .selectFrom('item')
    .select('id')
    .where('pedido_id', '=', pedidoId)
    .where('sector', '=', sector)
    .where('estado', 'in', ['PENDIENTE', 'EN_PREPARACION', 'LISTO'])
    .execute();
  if (ids.length === 0) return 0;
  return db.transaction().execute((trx) => cambiarEstadoEnTransaccion(trx, autor, ids.map((i) => i.id), hacia, false));
}

/** RF-COM-07: el responsable del sector descarta el aviso de una anulación. Se guarda en el servidor y se audita. */
export async function descartarAviso(db: Db, autor: AutorRol, itemId: number): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const it = await trx.selectFrom('item').select(['id', 'sector', 'estado', 'aviso_anulacion_descartado_en']).where('id', '=', itemId).forUpdate().executeTakeFirst();
    if (!it || it.estado !== 'ANULADO') throw noEncontrado('el aviso');
    exigirSector(autor.rolActivo, it.sector);
    if (it.aviso_anulacion_descartado_en) return;
    await trx.updateTable('item').set({ aviso_anulacion_descartado_en: new Date() }).where('id', '=', itemId).execute();
    await auditar(trx, autor, { operacion: 'DESCARTE_AVISO_ANULACION', entidad: 'item', entidadId: itemId });
  });
}
