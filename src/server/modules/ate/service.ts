import { sql, type Kysely, type Transaction } from 'kysely';
import type { CartaPedido, CuentaParaEntregar, DetalleCuenta, ItemCuenta, ListadoBarra, ListadoMesas } from '../../../shared/api.js';
import { presentacionPedible } from '../../../shared/carta.js';
import { ordenarProductos } from '../../../shared/orden.js';
import type { Rol } from '../../../shared/permisos.js';
import { auditar, type Autor } from '../../audit/auditoria.js';
import type { BaseDatos, EstadoItem } from '../../db/esquema.js';
import { ErrorNegocio, esClaveDuplicada, noEncontrado } from '../../errores.js';
import { sectorDeRol } from '../car/service.js';
import { bloquearJornadaAbierta, datosConsulta } from '../caj/service.js';
import { resumenCobro } from '../cob/service.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;
type AutorRol = Autor & { usuarioId: number; rolActivo: Rol };

/**
 * Atención y cuentas (módulo ATE): CU-09 Abrir cuenta, CU-10 Cargar pedido,
 * CU-12 Entregar ítems, CU-13 Anular ítem y el detalle de cuenta (RF-ATE-06).
 *
 * Toda operación que cambia datos sigue 05 §7.2: bloquea jornada → cuenta →
 * ítems, valida el estado vigente (no el que vio el cliente), escribe y
 * audita en la misma transacción. Si algo cambió, responde 409 explicando qué.
 */

// ---------------------------------------------------------------- Ayudas

const total = sql<number>`COALESCE(SUM(CASE WHEN item.estado <> 'ANULADO' THEN item.cantidad * item.precio_unitario_centavos ELSE 0 END), 0)`;

/** "Pinta IPA" o "Hamburguesa clásica": la presentación solo si el producto tiene más de una. */
export function nombreItem(producto: string, presentacion: string, conPresentacion: boolean): string {
  return conPresentacion ? `${producto} · ${presentacion}` : producto;
}

/** Productos que tienen más de una presentación (para nombrar los ítems). */
async function productosConVariasPresentaciones(db: Db | Trx, presentacionIds: number[]): Promise<Set<number>> {
  if (presentacionIds.length === 0) return new Set();
  const filas = await db
    .selectFrom('presentacion as p')
    .innerJoin('presentacion as todas', 'todas.producto_id', 'p.producto_id')
    .select(['p.id', sql<number>`COUNT(todas.id)`.as('n')])
    .where('p.id', 'in', presentacionIds)
    .groupBy('p.id')
    .execute();
  return new Set(filas.filter((f) => Number(f.n) > 1).map((f) => f.id));
}

/** Bloquea una cuenta de la jornada abierta. */
export async function bloquearCuenta(trx: Trx, cuentaId: number, jornadaId: number) {
  const c = await trx.selectFrom('cuenta').selectAll().where('id', '=', cuentaId).forUpdate().executeTakeFirst();
  if (!c || c.jornada_id !== jornadaId) throw noEncontrado('la cuenta');
  return c;
}

export function exigirAbierta(c: { estado: string }): void {
  if (c.estado === 'COBRADA') throw new ErrorNegocio(409, 'CUENTA_YA_COBRADA', 'Esta cuenta ya está cobrada: no admite cambios.');
  if (c.estado === 'ANULADA') throw new ErrorNegocio(409, 'CUENTA_ANULADA', 'Esta cuenta está anulada: no admite cambios.');
}

async function paraEntregar(db: Db, jornadaId: number, tipo: 'MESA' | 'BARRA'): Promise<CuentaParaEntregar[]> {
  const filas = await db
    .selectFrom('item')
    .innerJoin('cuenta', 'cuenta.id', 'item.cuenta_id')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select([
      'item.id',
      'item.cantidad',
      'item.nombre_producto',
      'item.nombre_presentacion',
      'item.presentacion_id',
      'item.sector',
      'item.observacion',
      'cuenta.id as cuentaId',
      'cuenta.cobrada_en',
      'cuenta.nombre_amistoso',
      'mesa.nombre as mesa',
    ])
    .where('cuenta.jornada_id', '=', jornadaId)
    .where('cuenta.estado', '=', 'COBRADA')
    .where('cuenta.tipo', '=', tipo)
    .where('item.estado', '=', 'LISTO')
    .orderBy('cuenta.cobrada_en')
    .orderBy('item.id')
    .execute();
  const varias = await productosConVariasPresentaciones(db, filas.map((f) => f.presentacion_id));
  const cuentas = new Map<number, CuentaParaEntregar>();
  for (const f of filas) {
    let c = cuentas.get(f.cuentaId);
    if (!c) {
      c = { cuentaId: f.cuentaId, titulo: tipo === 'MESA' ? `Mesa ${f.mesa ?? '—'}` : (f.nombre_amistoso ?? 'Barra'), cobradaEn: f.cobrada_en!.toISOString(), items: [] };
      cuentas.set(f.cuentaId, c);
    }
    c.items.push({ id: f.id, cantidad: f.cantidad, nombre: nombreItem(f.nombre_producto, f.nombre_presentacion, varias.has(f.presentacion_id)), sector: f.sector, observacion: f.observacion });
  }
  return [...cuentas.values()];
}

// ---------------------------------------------------------------- Listados (RF-SAL-02, RF-SAL-03)

export async function listadoMesas(db: Db): Promise<ListadoMesas> {
  const base = await datosConsulta(db);
  const sectores = await db.selectFrom('sector_salon').select(['id', 'nombre']).where('activo', '=', 1).orderBy('orden').execute();
  const mesas = await db.selectFrom('mesa').select(['id', 'nombre', 'sector_id']).where('activa', '=', 1).orderBy('orden').execute();
  const abiertas = base.jornada
    ? await db
        .selectFrom('cuenta')
        .leftJoin('item', 'item.cuenta_id', 'cuenta.id')
        .select([
          'cuenta.id',
          'cuenta.mesa_id',
          'cuenta.abierta_en',
          total.as('total'),
          sql<number>`COALESCE(SUM(item.estado = 'LISTO'), 0)`.as('listos'),
        ])
        .where('cuenta.jornada_id', '=', base.jornada.id)
        .where('cuenta.estado', '=', 'ABIERTA')
        .where('cuenta.tipo', '=', 'MESA')
        .groupBy(['cuenta.id', 'cuenta.mesa_id', 'cuenta.abierta_en'])
        .execute()
    : [];
  return {
    ...base,
    sectores: sectores.map((s) => ({
      id: s.id,
      nombre: s.nombre,
      mesas: mesas
        .filter((m) => m.sector_id === s.id)
        .map((m) => {
          const c = abiertas.find((a) => a.mesa_id === m.id);
          return {
            id: m.id,
            nombre: m.nombre,
            cuenta: c ? { id: c.id, totalCentavos: Number(c.total), abiertaEn: c.abierta_en.toISOString(), itemsListos: Number(c.listos) } : null,
          };
        }),
    })),
    paraEntregar: base.jornada ? await paraEntregar(db, base.jornada.id, 'MESA') : [],
  };
}

export async function listadoBarra(db: Db): Promise<ListadoBarra> {
  const base = await datosConsulta(db);
  const cuentas = base.jornada
    ? await db
        .selectFrom('cuenta')
        .leftJoin('item', 'item.cuenta_id', 'cuenta.id')
        .select([
          'cuenta.id',
          'cuenta.nombre_amistoso',
          'cuenta.abierta_en',
          total.as('total'),
          sql<number>`COALESCE(SUM(CASE WHEN item.estado <> 'ANULADO' THEN item.cantidad ELSE 0 END), 0)`.as('items'),
          sql<number>`COALESCE(SUM(item.estado = 'LISTO'), 0)`.as('listos'),
        ])
        .where('cuenta.jornada_id', '=', base.jornada.id)
        .where('cuenta.estado', '=', 'ABIERTA')
        .where('cuenta.tipo', '=', 'BARRA')
        .groupBy(['cuenta.id', 'cuenta.nombre_amistoso', 'cuenta.abierta_en'])
        .orderBy('cuenta.abierta_en')
        .execute()
    : [];
  return {
    ...base,
    cuentas: cuentas.map((c) => ({
      id: c.id,
      nombre: c.nombre_amistoso ?? '',
      totalCentavos: Number(c.total),
      abiertaEn: c.abierta_en.toISOString(),
      items: Number(c.items),
      itemsListos: Number(c.listos),
    })),
    paraEntregar: base.jornada ? await paraEntregar(db, base.jornada.id, 'BARRA') : [],
  };
}

// ---------------------------------------------------------------- CU-09 Abrir cuenta

const nombreRepetido = () =>
  new ErrorNegocio(409, 'NOMBRE_REPETIDO', 'Ya hay una cuenta de barra abierta con ese nombre. Elegí otro.', { campo: 'nombre' });

export async function abrirCuentaMesa(db: Db, autor: AutorRol, mesaId: number): Promise<number> {
  try {
    return await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const mesa = await trx.selectFrom('mesa').select(['id', 'nombre', 'activa']).where('id', '=', mesaId).executeTakeFirst();
      if (!mesa || mesa.activa !== 1) throw noEncontrado('la mesa');
      const r = await trx
        .insertInto('cuenta')
        .values({ jornada_id: j.id, tipo: 'MESA', mesa_id: mesaId, nombre_amistoso: null, estado: 'ABIERTA', abierta_en: new Date(), abierta_por: autor.usuarioId, cobrada_en: null, cobrada_por: null, rol_cobro: null, anulada_en: null, anulada_por: null, motivo_anulacion: null })
        .executeTakeFirstOrThrow();
      const id = Number(r.insertId);
      await auditar(trx, autor, { operacion: 'APERTURA_CUENTA', entidad: 'cuenta', entidadId: id, despues: { tipo: 'MESA', mesa: mesa.nombre } });
      return id;
    });
  } catch (e) {
    // CU-09 1a: otro la ocupó desde la última actualización (UNIQUE de 05 §6.2).
    if (esClaveDuplicada(e, 'cuenta_mesa_abierta')) {
      const otra = await db
        .selectFrom('cuenta')
        .innerJoin('usuario', 'usuario.id', 'cuenta.abierta_por')
        .innerJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
        .select(['cuenta.id', 'usuario.nombre', 'mesa.nombre as mesa', 'cuenta.abierta_en'])
        .where('cuenta.mesa_id', '=', mesaId)
        .where('cuenta.estado', '=', 'ABIERTA')
        .executeTakeFirst();
      throw new ErrorNegocio(
        409,
        'MESA_OCUPADA',
        otra ? `La mesa ${otra.mesa} ya está ocupada: ${otra.nombre.split(' ')[0]} abrió una cuenta recién.` : 'La mesa ya está ocupada.',
        { cuentaId: otra?.id ?? null },
      );
    }
    throw e;
  }
}

export async function abrirCuentaBarra(db: Db, autor: AutorRol, nombre: string): Promise<number> {
  try {
    return await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const r = await trx
        .insertInto('cuenta')
        .values({ jornada_id: j.id, tipo: 'BARRA', mesa_id: null, nombre_amistoso: nombre, estado: 'ABIERTA', abierta_en: new Date(), abierta_por: autor.usuarioId, cobrada_en: null, cobrada_por: null, rol_cobro: null, anulada_en: null, anulada_por: null, motivo_anulacion: null })
        .executeTakeFirstOrThrow();
      const id = Number(r.insertId);
      await auditar(trx, autor, { operacion: 'APERTURA_CUENTA', entidad: 'cuenta', entidadId: id, despues: { tipo: 'BARRA', nombre } });
      return id;
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'cuenta_nombre_barra_abierto')) throw nombreRepetido();
    throw e;
  }
}

/** CU-09 3a: cambiar el nombre de una cuenta de barra abierta. */
export async function renombrarCuentaBarra(db: Db, autor: AutorRol, cuentaId: number, nombre: string): Promise<void> {
  try {
    await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const c = await bloquearCuenta(trx, cuentaId, j.id);
      exigirAbierta(c);
      if (c.tipo !== 'BARRA') throw new ErrorNegocio(422, 'NO_ES_BARRA', 'Solo las cuentas de barra tienen nombre.');
      if (c.nombre_amistoso === nombre) return;
      await trx.updateTable('cuenta').set({ nombre_amistoso: nombre }).where('id', '=', cuentaId).execute();
      await auditar(trx, autor, { operacion: 'CAMBIO_NOMBRE_CUENTA', entidad: 'cuenta', entidadId: cuentaId, antes: { nombre: c.nombre_amistoso }, despues: { nombre } });
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'cuenta_nombre_barra_abierto')) throw nombreRepetido();
    throw e;
  }
}

// ---------------------------------------------------------------- Detalle de cuenta (RF-ATE-06)

export async function detalleCuenta(db: Db, cuentaId: number): Promise<DetalleCuenta> {
  const base = await datosConsulta(db);
  const c = await db
    .selectFrom('cuenta')
    .innerJoin('usuario', 'usuario.id', 'cuenta.abierta_por')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .leftJoin('sector_salon', 'sector_salon.id', 'mesa.sector_id')
    .select([
      'cuenta.id',
      'cuenta.tipo',
      'cuenta.nombre_amistoso',
      'cuenta.estado',
      'cuenta.version',
      'cuenta.abierta_en',
      'cuenta.jornada_id',
      'usuario.nombre as abiertaPor',
      'mesa.nombre as mesa',
      'sector_salon.nombre as sector',
    ])
    .where('cuenta.id', '=', cuentaId)
    .executeTakeFirst();
  if (!c) throw noEncontrado('la cuenta');

  const pedidos = await db
    .selectFrom('pedido')
    .innerJoin('usuario', 'usuario.id', 'pedido.usuario_id')
    .select(['pedido.id', 'pedido.confirmado_en', 'usuario.nombre'])
    .where('pedido.cuenta_id', '=', cuentaId)
    .orderBy('pedido.id')
    .execute();
  const items = await db.selectFrom('item').selectAll().where('cuenta_id', '=', cuentaId).orderBy('id').execute();
  const varias = await productosConVariasPresentaciones(db, items.map((i) => i.presentacion_id));
  const aItem = (i: (typeof items)[number]): ItemCuenta => ({
    id: i.id,
    cantidad: i.cantidad,
    nombreProducto: i.nombre_producto,
    nombrePresentacion: i.nombre_presentacion,
    conPresentacion: varias.has(i.presentacion_id),
    precioUnitarioCentavos: i.precio_unitario_centavos,
    sector: i.sector,
    observacion: i.observacion,
    estado: i.estado,
  });

  return {
    ...base,
    cuenta: {
      id: c.id,
      tipo: c.tipo,
      titulo: c.tipo === 'MESA' ? `Mesa ${c.mesa ?? '—'}` : (c.nombre_amistoso ?? 'Barra'),
      sector: c.tipo === 'MESA' ? c.sector : 'Barra',
      nombreAmistoso: c.nombre_amistoso,
      estado: c.estado,
      version: c.version,
      abiertaEn: c.abierta_en.toISOString(),
      abiertaPor: c.abiertaPor,
      totalCentavos: items.filter((i) => i.estado !== 'ANULADO').reduce((s, i) => s + i.cantidad * i.precio_unitario_centavos, 0),
    },
    pedidos: pedidos.map((p, n) => ({
      id: p.id,
      numero: n + 1,
      confirmadoEn: p.confirmado_en.toISOString(),
      usuario: p.nombre,
      // Lo anulado no se muestra en la cuenta: no suma (RF-ATE-07) y queda en la auditoría.
      items: items.filter((i) => i.pedido_id === p.id && i.estado !== 'ANULADO').map(aItem),
    })),
    cobro: c.estado === 'COBRADA' ? await resumenCobro(db, cuentaId) : null,
  };
}

// ---------------------------------------------------------------- CU-10 Cargar pedido

/** La carta para tomar pedidos: lo activo, con qué se puede pedir (RN-11). */
export async function cartaPedido(db: Db): Promise<CartaPedido> {
  const categorias = await db.selectFrom('categoria').select(['id', 'nombre']).where('activa', '=', 1).orderBy('orden').orderBy('id').execute();
  const productos = await db.selectFrom('producto').selectAll().where('activo', '=', 1).execute();
  const pres = productos.length
    ? await db
        .selectFrom('presentacion')
        .selectAll()
        .where('activa', '=', 1)
        .where(
          'producto_id',
          'in',
          productos.map((p) => p.id),
        )
        .orderBy('orden')
        .orderBy('id')
        .execute()
    : [];
  return {
    categorias: categorias
      .map((c) => ({
        id: c.id,
        nombre: c.nombre,
        productos: ordenarProductos(
          productos
            .filter((p) => p.categoria_id === c.id)
            .map((p) => {
              const marcas = { activo: true, disponible: p.disponible === 1 };
              const ps = pres
                .filter((x) => x.producto_id === p.id)
                .map((x) => ({ id: x.id, nombre: x.nombre, precioCentavos: x.precio_centavos, volumenMl: x.volumen_ml, pedible: presentacionPedible(marcas, { activa: true, disponible: x.disponible === 1 }) }));
              return { id: p.id, nombre: p.nombre, descripcion: p.descripcion, sector: p.sector, pedible: ps.some((x) => x.pedible), presentaciones: ps };
            })
            .filter((p) => p.presentaciones.length > 0),
        ),
      }))
      .filter((c) => c.productos.length > 0),
  };
}

export type ItemPedido = { presentacionId: number; cantidad: number; observacion: string | null };

/**
 * Confirma un pedido (CU-10, 05 §7.3). Es idempotente: si la clave ya se
 * registró (la respuesta anterior no llegó por la conexión), devuelve el mismo
 * pedido sin duplicarlo en barra y cocina. Congela precio, volumen y nombres
 * (RN-06, RN-13). Si un producto pasó a no disponible mientras se armaba el
 * borrador, rechaza todo el pedido con la lista de lo que hay que quitar (5a).
 */
export async function confirmarPedido(
  db: Db,
  autor: AutorRol,
  cuentaId: number,
  clave: string,
  items: ItemPedido[],
): Promise<{ pedidoId: number; nuevo: boolean }> {
  const existente = async () => {
    const p = await db.selectFrom('pedido').select(['id', 'cuenta_id']).where('clave_idempotencia', '=', clave).executeTakeFirst();
    if (p && p.cuenta_id !== cuentaId) throw new ErrorNegocio(409, 'CLAVE_USADA', 'Este pedido ya se confirmó en otra cuenta.');
    return p;
  };
  const previo = await existente();
  if (previo) return { pedidoId: previo.id, nuevo: false };

  try {
    return await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const c = await bloquearCuenta(trx, cuentaId, j.id);
      exigirAbierta(c);

      const ids = [...new Set(items.map((i) => i.presentacionId))];
      const filas = await trx
        .selectFrom('presentacion')
        .innerJoin('producto', 'producto.id', 'presentacion.producto_id')
        .innerJoin('categoria', 'categoria.id', 'producto.categoria_id')
        .select([
          'presentacion.id',
          'presentacion.nombre as presentacion',
          'presentacion.precio_centavos',
          'presentacion.volumen_ml',
          'presentacion.activa',
          'presentacion.disponible as presDisponible',
          'producto.nombre as producto',
          'producto.sector',
          'producto.activo',
          'producto.disponible as prodDisponible',
          'categoria.activa as catActiva',
        ])
        .where('presentacion.id', 'in', ids)
        .execute();
      const noDisponibles = ids.filter((id) => {
        const f = filas.find((x) => x.id === id);
        return !f || f.catActiva !== 1 || !presentacionPedible({ activo: f.activo === 1, disponible: f.prodDisponible === 1 }, { activa: f.activa === 1, disponible: f.presDisponible === 1 });
      });
      if (noDisponibles.length > 0) {
        const nombres = noDisponibles.map((id) => {
          const f = filas.find((x) => x.id === id);
          return f ? `${f.producto} · ${f.presentacion}` : 'Un producto que ya no está en la carta';
        });
        throw new ErrorNegocio(
          409,
          'PRODUCTO_NO_DISPONIBLE',
          `${nombres.join(', ')} ya no se ${noDisponibles.length === 1 ? 'puede' : 'pueden'} pedir. Lo quitamos del pedido: revisalo y confirmalo de nuevo.`,
          { presentaciones: noDisponibles },
        );
      }

      const ahora = new Date();
      const r = await trx
        .insertInto('pedido')
        .values({ cuenta_id: cuentaId, usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, confirmado_en: ahora, clave_idempotencia: clave })
        .executeTakeFirstOrThrow();
      const pedidoId = Number(r.insertId);
      await trx
        .insertInto('item')
        .values(
          items.map((i) => {
            const f = filas.find((x) => x.id === i.presentacionId)!;
            return {
              pedido_id: pedidoId,
              cuenta_id: cuentaId,
              presentacion_id: f.id,
              cantidad: i.cantidad,
              precio_unitario_centavos: f.precio_centavos,
              volumen_ml: f.volumen_ml,
              nombre_producto: f.producto,
              nombre_presentacion: f.presentacion,
              sector: f.sector,
              observacion: i.observacion,
              estado: 'PENDIENTE' as const,
              pendiente_en: ahora,
              preparacion_en: null,
              listo_en: null,
              entregado_en: null,
              anulado_en: null,
              anulado_por: null,
              motivo_anulacion: null,
              aviso_anulacion_descartado_en: null,
              item_origen_id: null,
            };
          }),
        )
        .execute();
      await trx.updateTable('cuenta').set({ version: sql`version + 1`, pidio_cuenta: 0 }).where('id', '=', cuentaId).execute();
      await auditar(trx, autor, {
        operacion: 'PEDIDO',
        entidad: 'pedido',
        entidadId: pedidoId,
        despues: { cuenta_id: cuentaId, items: items.map((i) => ({ presentacion_id: i.presentacionId, cantidad: i.cantidad, observacion: i.observacion })) },
      });
      return { pedidoId, nuevo: true };
    });
  } catch (e) {
    // Dos envíos simultáneos con la misma clave: el segundo devuelve el primero.
    if (esClaveDuplicada(e, 'pedido_clave')) {
      const p = await existente();
      if (p) return { pedidoId: p.id, nuevo: false };
    }
    throw e;
  }
}

// ---------------------------------------------------------------- Ítems

async function bloquearItem(trx: Trx, itemId: number) {
  const it = await trx.selectFrom('item').selectAll().where('id', '=', itemId).forUpdate().executeTakeFirst();
  if (!it) throw noEncontrado('el ítem');
  return it;
}

export function textoEstado(e: EstadoItem): string {
  return { PENDIENTE: 'pendiente', EN_PREPARACION: 'en preparación', LISTO: 'listo', ENTREGADO: 'entregado', ANULADO: 'anulado' }[e];
}

/**
 * CU-12: marca ítems como entregados. Un ítem Listo lo entrega cualquiera de
 * los roles que entregan. Uno que todavía no está Listo lo puede entregar
 * directamente solo quien lo prepara (el barman que sirve la pinta en la
 * barra, 03 §3) o el gerente. En una cuenta cobrada se puede (DV-01).
 */
export async function entregarItems(db: Db, autor: AutorRol, itemIds: number[]): Promise<number> {
  return db.transaction().execute(async (trx) => {
    const j = await bloquearJornadaAbierta(trx);
    const items = await trx.selectFrom('item').selectAll().where('id', 'in', itemIds).orderBy('id').execute();
    if (items.length !== itemIds.length) throw noEncontrado('alguno de los ítems');
    const cuentas = [...new Set(items.map((i) => i.cuenta_id))].sort((a, b) => a - b);
    for (const cuentaId of cuentas) {
      const c = await bloquearCuenta(trx, cuentaId, j.id);
      if (c.estado === 'ANULADA') throw new ErrorNegocio(409, 'CUENTA_ANULADA', 'Esta cuenta está anulada.');
    }
    const vigentes = await trx.selectFrom('item').selectAll().where('id', 'in', itemIds).orderBy('id').forUpdate().execute();
    const sectorPropio = sectorDeRol(autor.rolActivo);
    let entregados = 0;
    for (const it of vigentes) {
      if (it.estado === 'ENTREGADO') continue;
      if (it.estado === 'ANULADO') throw new ErrorNegocio(409, 'ITEM_ANULADO', `${it.nombre_producto} se anuló: ya no hay que entregarlo.`);
      const puedeDirecto = autor.rolActivo === 'GERENTE' || sectorPropio === it.sector;
      if (it.estado !== 'LISTO' && !puedeDirecto) {
        throw new ErrorNegocio(409, 'ITEM_NO_LISTO', `${it.nombre_producto} todavía está ${textoEstado(it.estado)}: se entrega cuando esté listo.`);
      }
      const ahora = new Date();
      await trx
        .updateTable('item')
        .set({ estado: 'ENTREGADO', entregado_en: ahora, ...(it.listo_en ? {} : { listo_en: ahora }) })
        .where('id', '=', it.id)
        .execute();
      await auditar(trx, autor, { operacion: 'ENTREGA_ITEM', entidad: 'item', entidadId: it.id, antes: { estado: it.estado }, despues: { estado: 'ENTREGADO' } });
      entregados++;
    }
    return entregados;
  });
}

/** Los ítems listos de una cuenta ("Entregar todos" del detalle de cuenta). */
export async function itemsListosDeCuenta(db: Db, cuentaId: number): Promise<number[]> {
  const r = await db.selectFrom('item').select('id').where('cuenta_id', '=', cuentaId).where('estado', '=', 'LISTO').execute();
  return r.map((x) => x.id);
}

/**
 * CU-13: anula un ítem Pendiente o En preparación, con motivo (RN-08). Con
 * cantidad mayor que 1 se puede anular una parte (1b): el ítem queda con la
 * diferencia y se crea una fila hermana Anulada (05 §6.3). La anulación de
 * ítems Listos o Entregados (gerente, CU-13 1a) está fuera de esta versión.
 */
export async function anularItem(db: Db, autor: AutorRol, itemId: number, cantidad: number, motivo: string): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const j = await bloquearJornadaAbierta(trx);
    const previo = await trx.selectFrom('item').select('cuenta_id').where('id', '=', itemId).executeTakeFirst();
    if (!previo) throw noEncontrado('el ítem');
    const c = await bloquearCuenta(trx, previo.cuenta_id, j.id);
    exigirAbierta(c);
    const it = await bloquearItem(trx, itemId);
    if (it.estado === 'ANULADO') throw new ErrorNegocio(409, 'ITEM_ANULADO', 'Este ítem ya está anulado.');
    if (it.estado === 'LISTO' || it.estado === 'ENTREGADO') {
      throw new ErrorNegocio(409, 'ITEM_YA_PREPARADO', `Ya está ${textoEstado(it.estado)}: solo el gerente puede anularlo, y eso llega en una versión posterior.`);
    }
    if (cantidad > it.cantidad) throw new ErrorNegocio(422, 'CANTIDAD_INVALIDA', `Se pueden anular hasta ${it.cantidad}.`);

    const ahora = new Date();
    const anulacion = { estado: 'ANULADO' as const, anulado_en: ahora, anulado_por: autor.usuarioId, motivo_anulacion: motivo };
    let anuladoId = it.id;
    if (cantidad === it.cantidad) {
      await trx.updateTable('item').set(anulacion).where('id', '=', it.id).execute();
    } else {
      await trx.updateTable('item').set({ cantidad: it.cantidad - cantidad }).where('id', '=', it.id).execute();
      const { id: _id, ...resto } = it;
      const r = await trx
        .insertInto('item')
        .values({ ...resto, cantidad, ...anulacion, aviso_anulacion_descartado_en: null, item_origen_id: it.id })
        .executeTakeFirstOrThrow();
      anuladoId = Number(r.insertId);
    }
    await trx.updateTable('cuenta').set({ version: sql`version + 1` }).where('id', '=', c.id).execute();
    await auditar(trx, autor, {
      operacion: 'ANULACION_ITEM',
      entidad: 'item',
      entidadId: anuladoId,
      antes: { estado: it.estado, cantidad: it.cantidad },
      despues: { estado: 'ANULADO', cantidad_anulada: cantidad },
      motivo,
    });
  });
}
