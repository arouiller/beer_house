import { sql, type Kysely, type Selectable, type Transaction } from 'kysely';
import type { BebidaParaPreparar, CartaPedido, CuentaParaEntregar, CuentaResumen, DetalleCuenta, ItemCuenta, ListadoSalon, TipoCuenta } from '../../../shared/api.js';
import { presentacionPedible } from '../../../shared/carta.js';
import { ordenarProductos } from '../../../shared/orden.js';
import type { Rol } from '../../../shared/permisos.js';
import { importeADevolver, repartirDescuento } from '../../../shared/saldo.js';
import { auditar, type Autor } from '../../audit/auditoria.js';
import { limpiarCliente, type Envase } from '../../../shared/growlers.js';
import type { BaseDatos, EstadoItem, ItemTabla } from '../../db/esquema.js';
import { ErrorNegocio, esClaveDuplicada, noEncontrado } from '../../errores.js';
import { bloquearJornadaAbierta, datosConsulta } from '../caj/service.js';
import { filasDeCuenta, filasDeCuentas } from '../cob/filas.js';
import { anularPrestamos, insertarPrestamos } from '../grw/prestamos.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;
export type AutorRol = Autor & { usuarioId: number; rolActivo: Rol };

/**
 * Atención y cuentas (módulo ATE), versión 2.0.0: CU-09 Abrir cuenta, CU-10
 * Cargar pedido con "Ya entregado", CU-12 Entregar (también desde la franja
 * "Para preparar en barra"), CU-13 Anular ítem y el detalle de cuenta
 * (RF-ATE-06), con sus importes derivados (DA-24).
 *
 * Toda operación que cambia datos sigue 05 §7.2: bloquea jornada → cuenta →
 * ítems, valida el estado vigente (no el que vio el cliente), escribe y
 * audita en la misma transacción. Si algo cambió, responde 409 explicando qué.
 */

// ---------------------------------------------------------------- Ayudas

const ZONA = 'America/Argentina/Buenos_Aires';
export const hora = (d: Date) => new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
export const primerNombre = (n: string) => n.split(' ')[0] ?? n;

/** "Pinta IPA" o "Hamburguesa clásica": la presentación solo si el producto tiene más de una (decisión 11). */
export function nombreItem(producto: string, presentacion: string, conPresentacion: boolean): string {
  return conPresentacion ? `${presentacion} ${producto}` : producto;
}

/** Productos que tienen más de una presentación (para nombrar los ítems). */
export async function variasPresentaciones(db: Db | Trx, presentacionIds: number[]): Promise<Set<number>> {
  if (presentacionIds.length === 0) return new Set();
  const filas = await db
    .selectFrom('presentacion as p')
    .innerJoin('presentacion as todas', 'todas.producto_id', 'p.producto_id')
    .select(['p.id', sql<number>`COUNT(todas.id)`.as('n')])
    .where('p.id', 'in', [...new Set(presentacionIds)])
    .groupBy('p.id')
    .execute();
  return new Set(filas.filter((f) => Number(f.n) > 1).map((f) => f.id));
}

/**
 * Cómo se identifica una cuenta (RF-ATE-11, P-25): "Mesa 4", "Mesa 7 · Grupo
 * de Ana" con alias, o el nombre de una mesa con nombre ("Gorra roja"). En
 * una cuenta cerrada se sigue usando, para la cocina y "Para entregar" (RN-26).
 */
export function tituloCuenta(c: { mesa: string | null; nombre_amistoso: string | null }): string {
  if (c.mesa) return c.nombre_amistoso ? `Mesa ${c.mesa} · ${c.nombre_amistoso}` : `Mesa ${c.mesa}`;
  // Sin mesa ni nombre solo puede estar una venta de mostrador (CHECK cuenta_mesa_o_nombre de la 0007).
  return c.nombre_amistoso ?? TITULO_MOSTRADOR;
}

/** Título de una venta de mostrador, que no tiene mesa ni nombre (RN-28). */
export const TITULO_MOSTRADOR = 'Venta de mostrador';

export const tipoCuenta = (c: { mesa_id: number | null }): TipoCuenta => (c.mesa_id === null ? 'NOMBRE' : 'MESA');

/** Recortado; vacío es null (05 §6.3). */
export const limpiarNombre = (n: string | null | undefined): string | null => (n?.trim() ? n.trim() : null);

/**
 * RN-26: el nombre o alias ya lo usa otra cuenta abierta. Sugiere el primero
 * libre de "Nombre (2)", "Nombre (3)"…
 */
export async function nombreEnUso(db: Db | Trx, nombre: string): Promise<ErrorNegocio> {
  return new ErrorNegocio(409, 'NOMBRE_EN_USO', `Otra cuenta abierta ya se llama "${nombre}". Elegí otro nombre.`, { campo: 'nombre', sugerencia: await sugerirNombre(db, nombre) });
}

export async function sugerirNombre(db: Db | Trx, base: string): Promise<string> {
  const usados = new Set((await db.selectFrom('cuenta').select('nombre_abierto').where('nombre_abierto', 'is not', null).execute()).map((c) => c.nombre_abierto!));
  const raiz = base.replace(/ \(\d+\)$/, '').slice(0, 34);
  if (!usados.has(raiz.toLowerCase())) return raiz;
  for (let n = 2; ; n++) if (!usados.has(`${raiz} (${n})`.toLowerCase())) return `${raiz} (${n})`;
}

export function textoEstado(e: EstadoItem): string {
  return { PENDIENTE: 'pendiente', EN_PREPARACION: 'en preparación', LISTO: 'listo', ENTREGADO: 'entregado', ANULADO: 'anulado' }[e];
}

/** Bloquea una cuenta de la jornada abierta. */
export async function bloquearCuenta(trx: Trx, cuentaId: number, jornadaId: number) {
  const c = await trx.selectFrom('cuenta').selectAll().where('id', '=', cuentaId).forUpdate().executeTakeFirst();
  if (!c || c.jornada_id !== jornadaId) throw noEncontrado('la cuenta');
  return c;
}

/** RN-10: una cuenta Cerrada o Anulada no admite cambios de importes. */
export async function exigirAbierta(trx: Trx, c: { estado: string; cerrada_por: number | null; cerrada_en: Date | null }): Promise<void> {
  if (c.estado === 'CERRADA') {
    const quien = c.cerrada_por ? await trx.selectFrom('usuario').select('nombre').where('id', '=', c.cerrada_por).executeTakeFirst() : undefined;
    throw new ErrorNegocio(
      409,
      'CUENTA_CERRADA',
      `${quien ? primerNombre(quien.nombre) : 'Otra persona'} cerró esta cuenta${c.cerrada_en ? ` a las ${hora(c.cerrada_en)}` : ''}: ya no admite cambios.`,
    );
  }
  if (c.estado === 'ANULADA') throw new ErrorNegocio(409, 'CUENTA_ANULADA', 'Esta cuenta está anulada: no admite cambios.');
}

export async function subirVersion(trx: Trx, cuentaId: number): Promise<void> {
  await trx.updateTable('cuenta').set({ version: sql`version + 1` }).where('id', '=', cuentaId).execute();
}

// ---------------------------------------------------------------- Listado de mesas y barra (RF-SAL-02, 05 §7.1)

async function paraEntregar(db: Db, jornadaId: number): Promise<CuentaParaEntregar[]> {
  const filas = await db
    .selectFrom('item')
    .innerJoin('cuenta', 'cuenta.id', 'item.cuenta_id')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select(['item.id', 'item.cantidad', 'item.nombre_producto', 'item.nombre_presentacion', 'item.presentacion_id', 'item.observacion', 'cuenta.id as cuentaId', 'cuenta.cerrada_en', 'cuenta.nombre_amistoso', 'mesa.nombre as mesa'])
    .where('cuenta.jornada_id', '=', jornadaId)
    .where('cuenta.estado', '=', 'CERRADA')
    .where('item.sector', '=', 'COCINA')
    .where('item.estado', '=', 'LISTO')
    .orderBy('cuenta.cerrada_en')
    .orderBy('item.id')
    .execute();
  const varias = await variasPresentaciones(db, filas.map((f) => f.presentacion_id));
  const cuentas = new Map<number, CuentaParaEntregar>();
  for (const f of filas) {
    let c = cuentas.get(f.cuentaId);
    if (!c) {
      c = { cuentaId: f.cuentaId, titulo: tituloCuenta(f), cerradaEn: f.cerrada_en!.toISOString(), items: [] };
      cuentas.set(f.cuentaId, c);
    }
    c.items.push({ id: f.id, cantidad: f.cantidad, nombre: nombreItem(f.nombre_producto, f.nombre_presentacion, varias.has(f.presentacion_id)), observacion: f.observacion });
  }
  return [...cuentas.values()];
}

async function paraPrepararBarra(db: Db, jornadaId: number): Promise<BebidaParaPreparar[]> {
  const filas = await db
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
      'item.pendiente_en',
      'cuenta.id as cuentaId',
      'cuenta.estado',
      'cuenta.nombre_amistoso',
      'mesa.nombre as mesa',
      'usuario.nombre as usuario',
    ])
    .where('cuenta.jornada_id', '=', jornadaId)
    .where('cuenta.estado', 'in', ['ABIERTA', 'CERRADA'])
    .where('item.sector', '=', 'BARRA')
    .where('item.estado', '=', 'PENDIENTE')
    .orderBy('item.pendiente_en')
    .orderBy('item.id')
    .execute();
  const varias = await variasPresentaciones(db, filas.map((f) => f.presentacion_id));
  return filas.map((f) => ({
    id: f.id,
    cuentaId: f.cuentaId,
    titulo: tituloCuenta(f),
    cantidad: f.cantidad,
    nombre: nombreItem(f.nombre_producto, f.nombre_presentacion, varias.has(f.presentacion_id)),
    observacion: f.observacion,
    pidio: primerNombre(f.usuario),
    pendienteEn: f.pendiente_en.toISOString(),
    cerrada: f.estado === 'CERRADA',
  }));
}

/** Una sola consulta para la pantalla de inicio del Mozo: mesas, mesas con nombre y las dos franjas (05 §7.1). */
export async function listadoSalon(db: Db): Promise<ListadoSalon> {
  const base = await datosConsulta(db);
  const envasesPrestados = Number((await db.selectFrom('prestamo_envase').select((eb) => eb.fn.countAll<number>().as('n')).where('estado', '=', 'PRESTADO').executeTakeFirst())?.n ?? 0);
  const sectores = await db.selectFrom('sector_salon').select(['id', 'nombre']).where('activo', '=', 1).orderBy('orden').execute();
  const mesas = await db.selectFrom('mesa').select(['id', 'nombre', 'sector_id']).where('activa', '=', 1).orderBy('orden').execute();
  if (!base.jornada) {
    return { ...base, sectores: sectores.map((s) => ({ id: s.id, nombre: s.nombre, mesas: mesas.filter((m) => m.sector_id === s.id).map((m) => ({ id: m.id, nombre: m.nombre, cuenta: null })) })), conNombre: [], paraPrepararBarra: [], paraEntregar: [], envasesPrestados };
  }
  const abiertas = await db
    .selectFrom('cuenta')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select(['cuenta.id', 'cuenta.mesa_id', 'cuenta.nombre_amistoso', 'cuenta.abierta_en', 'cuenta.pidio_cuenta', 'mesa.nombre as mesa'])
    .where('cuenta.jornada_id', '=', base.jornada.id)
    .where('cuenta.estado', '=', 'ABIERTA')
    .orderBy('cuenta.abierta_en')
    .execute();
  const filas = await filasDeCuentas(db, abiertas.map((c) => c.id));
  const resumen = (c: (typeof abiertas)[number]): CuentaResumen => {
    const f = filas.get(c.id)!;
    const vigentes = f.items.filter((i) => i.estado !== 'ANULADO');
    return {
      id: c.id,
      titulo: tituloCuenta(c),
      nombre: c.nombre_amistoso,
      abiertaEn: c.abierta_en.toISOString(),
      consumidoCentavos: f.dinero.consumidoCentavos,
      saldoCentavos: f.dinero.saldoCentavos,
      creditoCentavos: f.dinero.creditoCentavos,
      itemsListos: vigentes.filter((i) => i.sector === 'COCINA' && i.estado === 'LISTO').length,
      items: vigentes.reduce((s, i) => s + i.cantidad, 0),
      pidioCuenta: c.pidio_cuenta === 1,
    };
  };
  return {
    ...base,
    sectores: sectores.map((s) => ({
      id: s.id,
      nombre: s.nombre,
      mesas: mesas
        .filter((m) => m.sector_id === s.id)
        .map((m) => {
          const c = abiertas.find((a) => a.mesa_id === m.id);
          return { id: m.id, nombre: m.nombre, cuenta: c ? resumen(c) : null };
        }),
    })),
    conNombre: abiertas.filter((a) => a.mesa_id === null).map(resumen),
    paraPrepararBarra: await paraPrepararBarra(db, base.jornada.id),
    paraEntregar: await paraEntregar(db, base.jornada.id),
    envasesPrestados,
  };
}

// ---------------------------------------------------------------- CU-09 Abrir cuenta

const cuentaNueva = { estado: 'ABIERTA' as const, cerrada_en: null, cerrada_por: null, rol_cierre: null, anulada_en: null, anulada_por: null, motivo_anulacion: null };

export async function abrirCuentaMesa(db: Db, autor: AutorRol, mesaId: number): Promise<number> {
  try {
    return await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const mesa = await trx.selectFrom('mesa').select(['id', 'nombre', 'activa']).where('id', '=', mesaId).executeTakeFirst();
      if (!mesa || mesa.activa !== 1) throw noEncontrado('la mesa');
      const r = await trx
        .insertInto('cuenta')
        .values({ ...cuentaNueva, jornada_id: j.id, mesa_id: mesaId, nombre_amistoso: null, abierta_en: new Date(), abierta_por: autor.usuarioId })
        .executeTakeFirstOrThrow();
      const id = Number(r.insertId);
      await auditar(trx, autor, { operacion: 'APERTURA_CUENTA', entidad: 'cuenta', entidadId: id, despues: { mesa: mesa.nombre } });
      return id;
    });
  } catch (e) {
    // CU-09 1a: otro la ocupó desde la última actualización (UNIQUE de 05 §6.2).
    if (esClaveDuplicada(e, 'cuenta_mesa_abierta')) {
      const otra = await db
        .selectFrom('cuenta')
        .innerJoin('usuario', 'usuario.id', 'cuenta.abierta_por')
        .innerJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
        .select(['cuenta.id', 'usuario.nombre', 'mesa.nombre as mesa'])
        .where('cuenta.mesa_id', '=', mesaId)
        .where('cuenta.estado', '=', 'ABIERTA')
        .executeTakeFirst();
      throw new ErrorNegocio(
        409,
        'MESA_OCUPADA',
        otra ? `La mesa ${otra.mesa} ya está ocupada: ${primerNombre(otra.nombre)} abrió una cuenta recién.` : 'La mesa ya está ocupada.',
        { cuentaId: otra?.id ?? null },
      );
    }
    throw e;
  }
}

/** CU-09: abrir una mesa con nombre (antes, cuenta de barra), sin mesa asignada. */
export async function abrirCuentaConNombre(db: Db, autor: AutorRol, nombre: string): Promise<number> {
  try {
    return await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const r = await trx
        .insertInto('cuenta')
        .values({ ...cuentaNueva, jornada_id: j.id, mesa_id: null, nombre_amistoso: nombre, abierta_en: new Date(), abierta_por: autor.usuarioId })
        .executeTakeFirstOrThrow();
      const id = Number(r.insertId);
      await auditar(trx, autor, { operacion: 'APERTURA_CUENTA', entidad: 'cuenta', entidadId: id, despues: { nombre } });
      return id;
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'cuenta_nombre_abierto')) throw await nombreEnUso(db, nombre);
    throw e;
  }
}

/**
 * CU-09 3a y 3b: cambiar el nombre de una mesa con nombre, o poner, cambiar
 * o quitar (null) el alias de una mesa numerada (RF-ATE-11). Una mesa con
 * nombre no se queda sin nombre.
 */
export async function nombrarCuenta(db: Db, autor: AutorRol, cuentaId: number, nombre: string | null): Promise<void> {
  try {
    await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const c = await bloquearCuenta(trx, cuentaId, j.id);
      await exigirAbierta(trx, c);
      if (nombre === null && c.mesa_id === null) throw new ErrorNegocio(422, 'NOMBRE_REQUERIDO', 'Una mesa con nombre necesita un nombre.', { campo: 'nombre' });
      if (c.nombre_amistoso === nombre) return;
      await trx.updateTable('cuenta').set({ nombre_amistoso: nombre }).where('id', '=', cuentaId).execute();
      await auditar(trx, autor, {
        operacion: c.mesa_id === null ? 'CAMBIO_NOMBRE_CUENTA' : 'CAMBIO_ALIAS_MESA',
        entidad: 'cuenta',
        entidadId: cuentaId,
        antes: { nombre: c.nombre_amistoso },
        despues: { nombre },
      });
    });
  } catch (e) {
    if (nombre && esClaveDuplicada(e, 'cuenta_nombre_abierto')) throw await nombreEnUso(db, nombre);
    throw e;
  }
}

// ---------------------------------------------------------------- Detalle de cuenta (RF-ATE-06)

export async function detalleCuenta(db: Db, cuentaId: number): Promise<DetalleCuenta> {
  const base = await datosConsulta(db);
  const c = await db
    .selectFrom('cuenta')
    .innerJoin('usuario as abre', 'abre.id', 'cuenta.abierta_por')
    .leftJoin('usuario as cierra', 'cierra.id', 'cuenta.cerrada_por')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .leftJoin('sector_salon', 'sector_salon.id', 'mesa.sector_id')
    .select([
      'cuenta.id',
      'cuenta.mesa_id',
      'cuenta.nombre_amistoso',
      'cuenta.estado',
      'cuenta.version',
      'cuenta.pidio_cuenta',
      'cuenta.de_mostrador',
      'cuenta.abierta_en',
      'cuenta.cerrada_en',
      'abre.nombre as abiertaPor',
      'cierra.nombre as cerradaPor',
      'mesa.nombre as mesa',
      'sector_salon.nombre as sector',
    ])
    .where('cuenta.id', '=', cuentaId)
    .executeTakeFirst();
  if (!c) throw noEncontrado('la cuenta');

  const f = await filasDeCuenta(db, cuentaId);
  const pedidos = await db
    .selectFrom('pedido')
    .innerJoin('usuario', 'usuario.id', 'pedido.usuario_id')
    .select(['pedido.id', 'pedido.confirmado_en', 'usuario.nombre'])
    .where('pedido.cuenta_id', '=', cuentaId)
    .orderBy('pedido.id')
    .execute();
  const varias = await variasPresentaciones(db, f.items.map((i) => i.presentacion_id));
  const nombre = (i: Selectable<ItemTabla>) => nombreItem(i.nombre_producto, i.nombre_presentacion, varias.has(i.presentacion_id));
  const usuarios = new Map(
    (await db.selectFrom('usuario').select(['id', 'nombre']).execute()).map((u) => [u.id, primerNombre(u.nombre)] as const),
  );
  const numeroPago = new Map(f.pagos.map((p) => [p.id, p.numero]));
  // P-26: a quién se prestaron los envases de cada growler, por su ítem raíz.
  const raiz = (i: Selectable<ItemTabla>) => i.item_raiz_id ?? i.id;
  const raices = f.items.filter((i) => i.envase === 'PRESTADO').map(raiz);
  const clienteDe = new Map(
    raices.length ? (await db.selectFrom('prestamo_envase').select(['item_id', 'cliente_nombre']).where('item_id', 'in', raices).orderBy('id').execute()).map((p) => [p.item_id, p.cliente_nombre] as const) : [],
  );

  const items: ItemCuenta[] = f.items
    .filter((i) => i.estado !== 'ANULADO')
    .map((i) => {
      const d = f.dinero.items.get(i.id)!;
      const desc = f.descuentos.find((x) => x.item_id === i.id);
      return {
        id: i.id,
        pedidoId: i.pedido_id,
        cantidad: i.cantidad,
        nombre: nombre(i),
        precioUnitarioCentavos: i.precio_unitario_centavos,
        sector: i.sector,
        observacion: i.observacion,
        estado: i.estado,
        importeCentavos: d.importeCentavos,
        aPagarCentavos: d.aPagarCentavos,
        descuento: desc ? { id: desc.id, tipo: desc.tipo, valor: desc.valor, importeCentavos: desc.importe_centavos, aCuenta: desc.a_cuenta === 1, motivo: desc.motivo } : null,
        pago: d.pagoId ? { id: d.pagoId, numero: numeroPago.get(d.pagoId)! } : null,
        envase: i.envase,
        clienteEnvase: i.envase === 'PRESTADO' ? (clienteDe.get(raiz(i)) ?? null) : null,
      };
    });

  const nombresMedio = new Map((await db.selectFrom('medio_pago').select(['id', 'nombre']).execute()).map((m) => [m.id, m.nombre] as const));
  return {
    ...base,
    cuenta: {
      id: c.id,
      tipo: tipoCuenta(c),
      mesa: c.mesa,
      titulo: tituloCuenta(c),
      sector: c.mesa_id === null ? null : c.sector,
      nombreAmistoso: c.nombre_amistoso,
      estado: c.estado,
      version: c.version,
      pidioCuenta: c.pidio_cuenta === 1,
      deMostrador: c.de_mostrador === 1,
      abiertaEn: c.abierta_en.toISOString(),
      abiertaPor: c.abiertaPor,
      cerradaEn: c.cerrada_en?.toISOString() ?? null,
      cerradaPor: c.cerradaPor,
    },
    dinero: {
      totalBrutoCentavos: f.dinero.totalBrutoCentavos,
      subtotalCentavos: f.dinero.subtotalCentavos,
      descuentoCuentaCentavos: f.dinero.descuentoCuentaCentavos,
      consumidoCentavos: f.dinero.consumidoCentavos,
      pagadoCentavos: f.dinero.pagadoCentavos,
      creditoCentavos: f.dinero.creditoCentavos,
      sinPagarCentavos: f.dinero.sinPagarCentavos,
      saldoCentavos: f.dinero.saldoCentavos,
      dineroSinDevolverCentavos: f.dinero.dineroSinDevolverCentavos,
    },
    pedidos: pedidos.map((p, n) => ({ id: p.id, numero: n + 1, confirmadoEn: p.confirmado_en.toISOString(), usuario: p.nombre })),
    items,
    anulados: f.items
      .filter((i) => i.estado === 'ANULADO')
      .map((i) => ({
        id: i.id,
        cantidad: i.cantidad,
        nombre: nombre(i),
        motivo: i.motivo_anulacion ?? '',
        anuladoEn: i.anulado_en!.toISOString(),
        usuario: usuarios.get(i.anulado_por ?? 0) ?? '',
        estadoAlAnular: i.estado_al_anular,
        envase: i.envase,
      })),
    pagos: f.pagos
      .filter((p) => p.anulado === 0)
      .map((p) => ({
        id: p.id,
        numero: p.numero,
        tipo: p.tipo,
        importeCentavos: p.importe_centavos,
        en: p.en.toISOString(),
        usuario: usuarios.get(p.usuario_id) ?? '',
        medios: p.medios
          .filter((m) => m.anulado === 0)
          .map((m) => ({
            id: m.id,
            tipo: m.tipo,
            medioPagoId: m.medio_pago_id,
            nombre: m.tipo === 'CREDITO' ? 'Crédito de la cuenta' : (nombresMedio.get(m.medio_pago_id!) ?? ''),
            importeCentavos: m.importe_centavos,
            recibidoCentavos: m.recibido_centavos,
          })),
        items: p.items.map((x) => {
          const i = f.items.find((y) => y.id === x.item_id)!;
          return { id: i.id, cantidad: i.cantidad, nombre: nombre(i), importeCentavos: x.importe_centavos };
        }),
      })),
    devoluciones: f.devoluciones.map((d) => ({ id: d.id, origen: d.origen, importeCentavos: d.importe_centavos, en: d.en.toISOString(), usuario: usuarios.get(d.usuario_id) ?? '', motivo: d.motivo })),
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
                .map((x) => ({ id: x.id, nombre: x.nombre, precioCentavos: x.precio_centavos, volumenMl: x.volumen_ml, pedible: presentacionPedible(marcas, { activa: true, disponible: x.disponible === 1 }), esGrowler: x.es_growler === 1 }));
              return { id: p.id, nombre: p.nombre, descripcion: p.descripcion, sector: p.sector, pedible: ps.some((x) => x.pedible), presentaciones: ps };
            })
            .filter((p) => p.presentaciones.length > 0),
        ),
      }))
      .filter((c) => c.productos.length > 0),
  };
}

export type ItemPedido = {
  presentacionId: number;
  cantidad: number;
  observacion: string | null;
  /** Growlers (RF-GRW-02): cuántas unidades van en envase prestado; las demás, en envase del cliente. Vacío si no es growler. */
  prestados?: number | null;
};

/**
 * Las presentaciones de un pedido, con lo que se congela en el ítem. Si
 * alguna ya no se puede pedir (RN-11): `PRODUCTO_NO_DISPONIBLE`, con la lista.
 */
export async function presentacionesPedibles(trx: Trx, ids: number[]) {
  const unicos = [...new Set(ids)];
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
      'presentacion.es_growler',
      'producto.nombre as producto',
      'producto.sector',
      'producto.activo',
      'producto.disponible as prodDisponible',
      'categoria.activa as catActiva',
    ])
    .where('presentacion.id', 'in', unicos)
    .execute();
  const noDisponibles = unicos.filter((id) => {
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
  return filas;
}

export type PresentacionPedible = Awaited<ReturnType<typeof presentacionesPedibles>>[number];
export type LineaPedido = { pres: PresentacionPedible; cantidad: number; observacion: string | null; envase: Envase | null };

/**
 * Las líneas que se guardan (RF-GRW-02, 05 §6.3): un growler con unidades en
 * envase prestado y en envase del cliente queda como dos ítems, uno por tipo
 * de envase. Si hay envases prestados hace falta el nombre de quien se los
 * lleva. La venta de mostrador, y una venta de mostrador reabierta, admiten
 * solo growlers (RN-28).
 */
export function lineasDelPedido(items: ItemPedido[], filas: PresentacionPedible[], opciones: { cliente: string | null; soloGrowlers: boolean }): LineaPedido[] {
  const lineas: LineaPedido[] = [];
  for (const i of items) {
    const pres = filas.find((x) => x.id === i.presentacionId)!;
    const nombre = `${pres.producto} · ${pres.presentacion}`;
    if (pres.es_growler !== 1) {
      if (opciones.soloGrowlers) throw new ErrorNegocio(422, 'SOLO_GROWLERS', `${nombre} no es un growler. La venta de mostrador es solo de growlers: para algo más, abrí una mesa con nombre.`);
      if (i.prestados) throw new ErrorNegocio(422, 'ENVASE_INVALIDO', `${nombre} no es un growler: no lleva envase.`);
      lineas.push({ pres, cantidad: i.cantidad, observacion: i.observacion, envase: null });
      continue;
    }
    if (i.prestados == null) throw new ErrorNegocio(422, 'ENVASE_REQUERIDO', `Falta indicar el envase de ${nombre}: del cliente o prestado.`);
    if (i.prestados > i.cantidad) throw new ErrorNegocio(422, 'ENVASE_INVALIDO', `Hay más envases prestados que growlers de ${nombre}.`);
    if (i.prestados > 0) lineas.push({ pres, cantidad: i.prestados, observacion: i.observacion, envase: 'PRESTADO' });
    if (i.cantidad > i.prestados) lineas.push({ pres, cantidad: i.cantidad - i.prestados, observacion: i.observacion, envase: 'PROPIO' });
  }
  if (lineas.some((l) => l.envase === 'PRESTADO') && !opciones.cliente) {
    throw new ErrorNegocio(422, 'CLIENTE_REQUERIDO', 'Escribí el nombre y apellido de quien se lleva el envase prestado.', { campo: 'cliente' });
  }
  return lineas;
}

/**
 * Inserta los ítems de un pedido, con su precio, volumen y nombres congelados
 * (RN-06, RN-13) y el envase de los growlers, y un préstamo por cada envase
 * prestado (05 §7.6). Devuelve cuántos envases se prestaron.
 */
export async function insertarItems(
  trx: Trx,
  autor: AutorRol,
  d: { pedidoId: number; cuentaId: number; jornadaId: number; lineas: LineaPedido[]; entregado: (sector: 'BARRA' | 'COCINA') => boolean; cliente: string | null; en: Date },
): Promise<number> {
  let prestados = 0;
  for (const l of d.lineas) {
    const servida = d.entregado(l.pres.sector);
    const r = await trx
      .insertInto('item')
      .values({
        pedido_id: d.pedidoId,
        cuenta_id: d.cuentaId,
        presentacion_id: l.pres.id,
        cantidad: l.cantidad,
        precio_unitario_centavos: l.pres.precio_centavos,
        volumen_ml: l.pres.volumen_ml,
        nombre_producto: l.pres.producto,
        nombre_presentacion: l.pres.presentacion,
        sector: l.pres.sector,
        observacion: l.observacion,
        estado: servida ? 'ENTREGADO' : 'PENDIENTE',
        pendiente_en: d.en,
        entregado_en: servida ? d.en : null,
        entregado_por: servida ? autor.usuarioId : null,
        envase: l.envase,
      })
      .executeTakeFirstOrThrow();
    if (l.envase === 'PRESTADO') {
      await insertarPrestamos(trx, autor, { itemId: Number(r.insertId), cuentaId: d.cuentaId, jornadaId: d.jornadaId, cantidad: l.cantidad, cliente: d.cliente!, en: d.en });
      prestados += l.cantidad;
    }
  }
  return prestados;
}

/**
 * Confirma un pedido (CU-10, 05 §7.3). Es idempotente: si la clave ya se
 * registró, devuelve el mismo pedido sin duplicarlo. Congela precio, volumen
 * y nombres (RN-06, RN-13). Las bebidas nacen Entregadas si se confirmó con
 * "Ya entregado", o Pendientes en la franja "Para preparar en barra" (P-20).
 * Los growlers llevan su envase, y los prestados, sus préstamos (CU-10 5d).
 */
export async function confirmarPedido(
  db: Db,
  autor: AutorRol,
  cuentaId: number,
  datos: { clave: string; yaEntregado: boolean; items: ItemPedido[]; cliente?: string | null },
): Promise<{ pedidoId: number; nuevo: boolean }> {
  const existente = async () => {
    const p = await db.selectFrom('pedido').select(['id', 'cuenta_id']).where('clave_idempotencia', '=', datos.clave).executeTakeFirst();
    if (p && p.cuenta_id !== cuentaId) throw new ErrorNegocio(409, 'CLAVE_USADA', 'Este pedido ya se confirmó en otra cuenta.');
    return p;
  };
  const previo = await existente();
  if (previo) return { pedidoId: previo.id, nuevo: false };
  const cliente = datos.cliente?.trim() ? limpiarCliente(datos.cliente) : null;

  try {
    return await db.transaction().execute(async (trx) => {
      const j = await bloquearJornadaAbierta(trx);
      const c = await bloquearCuenta(trx, cuentaId, j.id);
      await exigirAbierta(trx, c);
      const filas = await presentacionesPedibles(
        trx,
        datos.items.map((i) => i.presentacionId),
      );
      // Una venta de mostrador reabierta acepta solo growlers (respuesta del arquitecto sobre growlers §1).
      const lineas = lineasDelPedido(datos.items, filas, { cliente, soloGrowlers: c.de_mostrador === 1 });

      const ahora = new Date();
      const r = await trx
        .insertInto('pedido')
        .values({ cuenta_id: cuentaId, usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, confirmado_en: ahora, clave_idempotencia: datos.clave, ya_entregado: datos.yaEntregado ? 1 : 0 })
        .executeTakeFirstOrThrow();
      const pedidoId = Number(r.insertId);
      const prestados = await insertarItems(trx, autor, { pedidoId, cuentaId, jornadaId: j.id, lineas, entregado: (sector) => sector === 'BARRA' && datos.yaEntregado, cliente, en: ahora });
      // Un pedido nuevo cambia el saldo (decisión 12) y apaga "Pidió la cuenta".
      await trx.updateTable('cuenta').set({ version: sql`version + 1`, pidio_cuenta: 0 }).where('id', '=', cuentaId).execute();
      await auditar(trx, autor, {
        operacion: 'PEDIDO',
        entidad: 'pedido',
        entidadId: pedidoId,
        despues: {
          cuenta_id: cuentaId,
          ya_entregado: datos.yaEntregado,
          items: lineas.map((l) => ({ presentacion_id: l.pres.id, cantidad: l.cantidad, observacion: l.observacion, ...(l.envase ? { envase: l.envase } : {}) })),
          ...(prestados ? { envases_prestados: prestados, cliente } : {}),
        },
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

/**
 * Separación de un ítem (05 §6.3): para pagar o anular *k* de sus *n*
 * unidades, el ítem queda con *n − k* y se crea una fila hermana con *k*,
 * mismos datos congelados, estado y horas. Si tiene descuento, se reparte en
 * proporción a la cantidad (QA-37). Devuelve la hermana, que es la que se
 * paga o se anula. El ítem tiene que estar bloqueado y sin pagar.
 */
export async function separarItem(trx: Trx, it: Selectable<ItemTabla>, k: number): Promise<Selectable<ItemTabla>> {
  const n = it.cantidad;
  const { id: _id, ...resto } = it;
  await trx.updateTable('item').set({ cantidad: n - k }).where('id', '=', it.id).execute();
  const r = await trx
    .insertInto('item')
    .values({ ...resto, cantidad: k, item_origen_id: it.id, item_raiz_id: it.item_raiz_id ?? it.id })
    .executeTakeFirstOrThrow();
  const hermanaId = Number(r.insertId);
  const desc = await trx.selectFrom('descuento').selectAll().where('item_id', '=', it.id).where('anulado', '=', 0).forUpdate().executeTakeFirst();
  let descSeparada = 0;
  if (desc) {
    const parte = repartirDescuento({ tipo: desc.tipo, valor: desc.valor, importeCentavos: desc.importe_centavos }, it.precio_unitario_centavos, n, k);
    await trx.updateTable('descuento').set({ importe_centavos: parte.restoCentavos }).where('id', '=', desc.id).execute();
    const { id: _d, item_vigente: _iv, cuenta_vigente: _cv, ...datos } = desc;
    await trx
      .insertInto('descuento')
      .values({ ...datos, item_id: hermanaId, importe_centavos: parte.separadaCentavos })
      .execute();
    // Lo que se pagó ya descontaba el descuento que no es a cuenta.
    if (desc.a_cuenta === 0) descSeparada = parte.separadaCentavos;
  }
  // Un ítem pagado (anular parte de un ítem pagado, CU-13 1b y 3a): lo pagado
  // también se reparte, para que cada parte tenga su pago_item.
  const pagoItem = await trx.selectFrom('pago_item').selectAll().where('item_id', '=', it.id).where('anulado', '=', 0).forUpdate().executeTakeFirst();
  if (pagoItem) {
    const separado = Math.min(pagoItem.importe_centavos, k * it.precio_unitario_centavos - descSeparada);
    await trx.updateTable('pago_item').set({ importe_centavos: pagoItem.importe_centavos - separado }).where('pago_id', '=', pagoItem.pago_id).where('item_id', '=', it.id).execute();
    await trx.insertInto('pago_item').values({ pago_id: pagoItem.pago_id, item_id: hermanaId, importe_centavos: separado }).execute();
  }
  return (await trx.selectFrom('item').selectAll().where('id', '=', hermanaId).executeTakeFirstOrThrow());
}

/**
 * CU-12: marca ítems como entregados.
 * - Una bebida Pendiente de la franja "Para preparar en barra" la entrega
 *   cualquier mozo. Si otro ya la entregó, `ITEM_YA_ENTREGADO` con quién y
 *   cuándo (05 §7.2).
 * - Un ítem de cocina se entrega cuando está Listo. Solo el gerente lo
 *   entrega directo (decisión 13).
 * En una cuenta cerrada se puede (DV-01).
 */
export async function entregarItems(db: Db, autor: AutorRol, itemIds: number[]): Promise<number> {
  return db.transaction().execute(async (trx) => {
    const j = await bloquearJornadaAbierta(trx);
    const previos = await trx.selectFrom('item').select(['id', 'cuenta_id']).where('id', 'in', itemIds).execute();
    if (previos.length !== itemIds.length) throw noEncontrado('alguno de los ítems');
    for (const cuentaId of [...new Set(previos.map((i) => i.cuenta_id))].sort((a, b) => a - b)) {
      const c = await bloquearCuenta(trx, cuentaId, j.id);
      if (c.estado === 'ANULADA') throw new ErrorNegocio(409, 'CUENTA_ANULADA', 'Esta cuenta está anulada.');
    }
    const items = await trx.selectFrom('item').selectAll().where('id', 'in', itemIds).orderBy('id').forUpdate().execute();
    let entregados = 0;
    const ahora = new Date();
    for (const it of items) {
      if (it.estado === 'ANULADO') throw new ErrorNegocio(409, 'ITEM_ANULADO', `${it.nombre_producto} se anuló: ya no hay que entregarlo.`);
      if (it.estado === 'ENTREGADO') {
        if (itemIds.length === 1) {
          const quien = it.entregado_por ? await trx.selectFrom('usuario').select('nombre').where('id', '=', it.entregado_por).executeTakeFirst() : undefined;
          throw new ErrorNegocio(
            409,
            'ITEM_YA_ENTREGADO',
            `${quien ? primerNombre(quien.nombre) : 'Otra persona'} ya la entregó${it.entregado_en ? ` a las ${hora(it.entregado_en)}` : ''}. No hace falta prepararla.`,
          );
        }
        continue;
      }
      if (it.sector === 'COCINA' && it.estado !== 'LISTO' && autor.rolActivo !== 'GERENTE') {
        throw new ErrorNegocio(409, 'ITEM_NO_LISTO', `${it.nombre_producto} todavía está ${textoEstado(it.estado)}: se entrega cuando esté listo.`);
      }
      await trx
        .updateTable('item')
        .set({ estado: 'ENTREGADO', entregado_en: ahora, entregado_por: autor.usuarioId, ...(it.sector === 'COCINA' && !it.listo_en ? { listo_en: ahora } : {}) })
        .where('id', '=', it.id)
        .execute();
      await auditar(trx, autor, { operacion: 'ENTREGA_ITEM', entidad: 'item', entidadId: it.id, antes: { estado: it.estado }, despues: { estado: 'ENTREGADO' } });
      entregados++;
    }
    return entregados;
  });
}

/** Los ítems de cocina listos de una cuenta ("Entregar todos" del detalle de cuenta). */
export async function itemsListosDeCuenta(db: Db, cuentaId: number): Promise<number[]> {
  const r = await db.selectFrom('item').select('id').where('cuenta_id', '=', cuentaId).where('estado', '=', 'LISTO').execute();
  return r.map((x) => x.id);
}

/**
 * CU-13: anula un ítem, en cualquier estado (P-21), con motivo (RN-08). Con
 * cantidad mayor que 1 se puede anular una parte (1b): se separa y se anula
 * la hermana, con su parte del descuento (QA-37) y de lo pagado. El aviso a la
 * cocina sale de `estado_al_anular` (QA-39).
 *
 * - Sin pagar: su descuento (que no es a cuenta) se anula con él.
 * - Pagado (3a, RF-COB-13): hay que elegir el destino. Con DEVOLUCION se
 *   registra una devolución en efectivo; con CREDITO, el importe pasa al
 *   crédito de la cuenta. El importe es lo pagado menos su descuento a cuenta
 *   (QA-36). Su `pago_item` no se toca: el dinero se cobró (05 §7.6).
 * - Growler con envase prestado (3b, RN-27): el cliente manda cuántos envases
 *   no se llevó, y esos préstamos se anulan. Los demás siguen Prestados.
 */
export async function anularItem(
  db: Db,
  autor: AutorRol,
  itemId: number,
  datos: { cantidad: number; motivo: string; destino: 'DEVOLUCION' | 'CREDITO' | null; envasesNoLlevados?: number | null },
): Promise<{ devueltoCentavos: number; acreditadoCentavos: number; prestamosAnulados: number }> {
  return db.transaction().execute(async (trx) => {
    const j = await bloquearJornadaAbierta(trx);
    const previo = await trx.selectFrom('item').select('cuenta_id').where('id', '=', itemId).executeTakeFirst();
    if (!previo) throw noEncontrado('el ítem');
    const c = await bloquearCuenta(trx, previo.cuenta_id, j.id);
    await exigirAbierta(trx, c);
    const f = await filasDeCuenta(trx, c.id, { bloquear: true });
    const it = f.items.find((i) => i.id === itemId)!;
    if (it.estado === 'ANULADO') throw new ErrorNegocio(409, 'ITEM_ANULADO', 'Este ítem ya está anulado.');
    if (datos.cantidad > it.cantidad) throw new ErrorNegocio(422, 'CANTIDAD_INVALIDA', `Se pueden anular hasta ${it.cantidad}.`);
    const pagado = !!f.dinero.items.get(it.id)?.pagoId;
    if (pagado && !datos.destino) {
      throw new ErrorNegocio(409, 'ITEM_PAGADO', 'Este ítem ya está pagado: elegí si se devuelve en efectivo o queda a cuenta.');
    }
    if (it.envase === 'PRESTADO') {
      if (datos.envasesNoLlevados == null) throw new ErrorNegocio(422, 'ENVASE_PREGUNTA', 'Es un growler con envase prestado: indicá cuántos envases no se llevó el cliente.', { campo: 'envasesNoLlevados' });
      if (datos.envasesNoLlevados > datos.cantidad) throw new ErrorNegocio(422, 'ENVASE_INVALIDO', `Se anulan ${datos.cantidad}: no pueden quedar más envases sin llevar.`);
    }

    const anulado = datos.cantidad === it.cantidad ? it : await separarItem(trx, it, datos.cantidad);
    const ahora = new Date();
    await trx
      .updateTable('item')
      .set({ estado: 'ANULADO', anulado_en: ahora, anulado_por: autor.usuarioId, motivo_anulacion: datos.motivo, estado_al_anular: it.estado, destino_anulacion: pagado ? datos.destino : null })
      .where('id', '=', anulado.id)
      .execute();
    let devuelto = 0;
    let acreditado = 0;
    if (!pagado) {
      await trx
        .updateTable('descuento')
        .set({ anulado: 1, anulado_en: ahora, anulado_por: autor.usuarioId, motivo_anulacion: 'Ítem anulado' })
        .where('item_id', '=', anulado.id)
        .where('anulado', '=', 0)
        .where('a_cuenta', '=', 0)
        .execute();
    } else {
      const pi = await trx.selectFrom('pago_item').select('importe_centavos').where('item_id', '=', anulado.id).where('anulado', '=', 0).executeTakeFirstOrThrow();
      const aCuenta = await trx.selectFrom('descuento').select('importe_centavos').where('item_id', '=', anulado.id).where('anulado', '=', 0).where('a_cuenta', '=', 1).executeTakeFirst();
      const importe = importeADevolver(pi.importe_centavos, aCuenta?.importe_centavos ?? 0);
      if (datos.destino === 'DEVOLUCION') {
        devuelto = importe;
        if (importe > 0) {
          await trx
            .insertInto('devolucion')
            .values({ cuenta_id: c.id, jornada_id: j.id, importe_centavos: importe, origen: 'ANULACION_ITEM', item_id: anulado.id, motivo: datos.motivo, usuario_id: autor.usuarioId, rol_activo: autor.rolActivo, en: ahora })
            .execute();
        }
      } else acreditado = importe;
    }
    const prestamosAnulados =
      it.envase === 'PRESTADO'
        ? await anularPrestamos(trx, { itemRaizId: it.item_raiz_id ?? it.id, cantidad: datos.envasesNoLlevados ?? 0, usuarioId: autor.usuarioId, motivo: datos.motivo, en: ahora })
        : 0;
    await subirVersion(trx, c.id);
    await auditar(trx, autor, {
      operacion: 'ANULACION_ITEM',
      entidad: 'item',
      entidadId: anulado.id,
      antes: { estado: it.estado, cantidad: it.cantidad, pagado },
      despues: {
        estado: 'ANULADO',
        cantidad_anulada: datos.cantidad,
        ...(pagado ? { destino: datos.destino, importe_centavos: devuelto || acreditado } : {}),
        ...(it.envase === 'PRESTADO' ? { envases_no_llevados: datos.envasesNoLlevados, prestamos_anulados: prestamosAnulados } : {}),
      },
      motivo: datos.motivo,
    });
    // El crédito nunca queda negativo (DA-24).
    const despues = await filasDeCuenta(trx, c.id);
    if (despues.dinero.creditoCentavos < 0) throw new Error(`La cuenta ${c.id} quedaría con crédito negativo: se revierte.`);
    return { devueltoCentavos: devuelto, acreditadoCentavos: acreditado, prestamosAnulados };
  });
}
