import type { ReporteAnulaciones, RegistroControl } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import type { Db } from '../../db/conexion.js';
import { nombreItem, tituloCuenta, variasPresentaciones } from '../ate/service.js';

/**
 * RF-REP-05: anulaciones, devoluciones y descuentos de una jornada, del más
 * antiguo al más nuevo. Sale de las tablas de la operación; de la auditoría
 * solo se toman el rol de quien anuló y el antes y después de una corrección
 * de medio, que no quedan en otra tabla. Sin jornada indicada: la abierta, o
 * la última cerrada (DV-11).
 */
export async function reporteAnulaciones(db: Db, jornadaPedida: number | null): Promise<ReporteAnulaciones> {
  const jornadas = await db.selectFrom('jornada').select(['id', 'fecha', 'estado', 'abierta_en', 'cerrada_en']).orderBy('abierta_en', 'desc').limit(90).execute();
  const lista = jornadas.map((j) => ({ id: j.id, fecha: fechaIso(j.fecha), abierta: j.estado === 'ABIERTA' }));
  const j = jornadaPedida ? jornadas.find((x) => x.id === jornadaPedida) : jornadas[0];
  if (!j) return { jornadas: lista, jornadaId: null, registros: [] };

  const cuentas = await db
    .selectFrom('cuenta')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select(['cuenta.id', 'cuenta.tipo', 'cuenta.nombre_amistoso', 'cuenta.mesa_id', 'mesa.nombre as mesa', 'cuenta.estado', 'cuenta.anulada_en', 'cuenta.anulada_por', 'cuenta.motivo_anulacion'])
    .where('cuenta.jornada_id', '=', j.id)
    .execute();
  const titulo = new Map(cuentas.map((c) => [c.id, tituloCuenta(c)] as const));
  const ids = cuentas.map((c) => c.id);
  if (ids.length === 0) return { jornadas: lista, jornadaId: j.id, registros: [] };

  const usuarios = new Map((await db.selectFrom('usuario').select(['id', 'nombre']).execute()).map((u) => [u.id, u.nombre] as const));
  const nombre = (id: number | null) => (id == null ? '—' : (usuarios.get(id) ?? '—'));
  const auditoria = await db
    .selectFrom('auditoria')
    .select(['operacion', 'entidad', 'entidad_id', 'rol_activo', 'usuario_id', 'en', 'antes', 'despues', 'motivo'])
    .where('operacion', 'in', ['ANULACION_ITEM', 'ANULACION_CUENTA', 'CIERRE_CUENTA_SIN_CONSUMO', 'ANULACION_PAGO', 'CORRECCION_MEDIO_PAGO', 'REAPERTURA_CUENTA'])
    .where('en', '>=', j.abierta_en)
    .$if(j.cerrada_en != null, (q) => q.where('en', '<=', j.cerrada_en!))
    .orderBy('en')
    .execute();
  const rolDe = (operacion: string, entidadId: number) => auditoria.find((a) => a.operacion === operacion && a.entidad_id === entidadId)?.rol_activo ?? null;
  const registros: RegistroControl[] = [];
  // Los ítems se nombran como en la cuenta: con la presentación solo si el producto tiene varias.
  const presentaciones = (await db.selectFrom('item').select('presentacion_id').where('cuenta_id', 'in', ids).execute()).map((x) => x.presentacion_id);
  const varias = await variasPresentaciones(db, presentaciones);
  const nombre_ = (x: { cantidad: number | null; presentacion_id: number | null; nombre_presentacion: string | null; nombre_producto: string | null }) =>
    `${x.cantidad} × ${nombreItem(x.nombre_producto ?? '', x.nombre_presentacion ?? '', varias.has(x.presentacion_id ?? 0))}`;

  // Ítems anulados de a uno (los que se anularon con su cuenta van en la fila de la cuenta).
  const items = await db.selectFrom('item').selectAll().where('cuenta_id', 'in', ids).where('estado', '=', 'ANULADO').execute();
  const conLaCuenta = (it: (typeof items)[number]) => {
    const c = cuentas.find((x) => x.id === it.cuenta_id)!;
    return c.estado === 'ANULADA' && c.anulada_en != null && it.anulado_en != null && c.anulada_en.getTime() === it.anulado_en.getTime();
  };
  for (const it of items.filter((x) => !conLaCuenta(x) && x.anulado_en)) {
    const a = auditoria.find((x) => x.operacion === 'ANULACION_ITEM' && x.entidad_id === it.id);
    const despues = json(a?.despues);
    const pagado = it.destino_anulacion != null;
    registros.push({
      en: it.anulado_en!.toISOString(),
      tipo: 'ITEM',
      cuenta: titulo.get(it.cuenta_id)!,
      detalle: nombre_(it),
      estadoAlAnular: it.estado_al_anular,
      pagado,
      motivo: it.motivo_anulacion,
      usuario: nombre(it.anulado_por),
      rol: a?.rol_activo ?? null,
      importeCentavos: pagado && typeof despues?.importe_centavos === 'number' ? despues.importe_centavos : it.cantidad * it.precio_unitario_centavos,
      destino: it.destino_anulacion === 'DEVOLUCION' ? 'EFECTIVO' : it.destino_anulacion === 'CREDITO' ? 'CREDITO' : null,
    });
  }

  // Cuentas anuladas, también las cerradas sin consumo.
  for (const c of cuentas.filter((x) => x.estado === 'ANULADA' && x.anulada_en)) {
    const suyos = items.filter((it) => it.cuenta_id === c.id && conLaCuenta(it));
    const sinConsumo = c.motivo_anulacion === 'Cuenta sin consumo';
    registros.push({
      en: c.anulada_en!.toISOString(),
      tipo: 'CUENTA',
      cuenta: titulo.get(c.id)!,
      detalle: sinConsumo ? 'Cerrada sin consumo' : suyos.length === 0 ? 'Anulada, sin ítems' : `Anulada con ${suyos.map(nombre_).join(', ')}`,
      estadoAlAnular: null,
      pagado: null,
      motivo: c.motivo_anulacion,
      usuario: nombre(c.anulada_por),
      rol: rolDe(sinConsumo ? 'CIERRE_CUENTA_SIN_CONSUMO' : 'ANULACION_CUENTA', c.id),
      importeCentavos: suyos.reduce((s, it) => s + it.cantidad * it.precio_unitario_centavos, 0),
      destino: null,
    });
  }

  // Pagos: los anulados a cuenta y los cierres anulados al reabrir.
  const pagos = await db.selectFrom('pago').selectAll().where('cuenta_id', 'in', ids).orderBy('en').orderBy('id').execute();
  const medios = pagos.length ? await db.selectFrom('pago_medio').leftJoin('medio_pago', 'medio_pago.id', 'pago_medio.medio_pago_id').select(['pago_medio.pago_id', 'pago_medio.tipo', 'pago_medio.importe_centavos', 'pago_medio.anulado', 'medio_pago.nombre']).where('pago_medio.pago_id', 'in', pagos.map((p) => p.id)).execute() : [];
  const itemsDePago = pagos.length ? await db.selectFrom('pago_item').innerJoin('item', 'item.id', 'pago_item.item_id').select(['pago_item.pago_id', 'item.cantidad', 'item.presentacion_id', 'item.nombre_presentacion', 'item.nombre_producto']).where('pago_item.pago_id', 'in', pagos.map((p) => p.id)).execute() : [];
  const numero = (p: (typeof pagos)[number]) => pagos.filter((x) => x.cuenta_id === p.cuenta_id && x.tipo === 'A_CUENTA').indexOf(p) + 1;
  const textoMedios = (xs: { tipo: string; importe_centavos: number; nombre: string | null }[]) => xs.map((m) => `${m.tipo === 'CREDITO' ? 'Crédito' : (m.nombre ?? '')} ${formatearImporte(m.importe_centavos)}`).join(' + ');
  for (const p of pagos.filter((x) => x.anulado === 1 && x.anulado_en)) {
    const susMedios = medios.filter((m) => m.pago_id === p.id && m.anulado === 0);
    if (p.tipo === 'CIERRE') {
      registros.push({
        en: p.anulado_en!.toISOString(),
        tipo: 'REAPERTURA',
        cuenta: titulo.get(p.cuenta_id)!,
        detalle: `Se anuló el cierre: ${textoMedios(susMedios) || 'sin cobro'}`,
        estadoAlAnular: null,
        pagado: null,
        motivo: (p.motivo_anulacion ?? '').replace(/^Reapertura: /, ''),
        usuario: nombre(p.anulado_por),
        rol: rolDe('REAPERTURA_CUENTA', p.cuenta_id),
        importeCentavos: p.importe_centavos,
        destino: null,
      });
      continue;
    }
    const susItems = itemsDePago.filter((x) => x.pago_id === p.id).map(nombre_);
    registros.push({
      en: p.anulado_en!.toISOString(),
      tipo: 'PAGO',
      cuenta: titulo.get(p.cuenta_id)!,
      detalle: `Pago ${numero(p)}: ${textoMedios(susMedios)}${susItems.length ? ` · ${susItems.join(', ')}` : ''}`,
      estadoAlAnular: null,
      pagado: null,
      motivo: p.motivo_anulacion,
      usuario: nombre(p.anulado_por),
      rol: rolDe('ANULACION_PAGO', p.id),
      importeCentavos: p.importe_centavos,
      destino: null,
    });
  }
  // Una reapertura sin cobro al cerrar (cierre en $ 0) no anula ningún pago: sale de la auditoría.
  for (const a of auditoria.filter((x) => x.operacion === 'REAPERTURA_CUENTA' && x.entidad_id != null && titulo.has(x.entidad_id))) {
    const yaEsta = registros.some((r) => r.tipo === 'REAPERTURA' && r.cuenta === titulo.get(a.entidad_id!) && Math.abs(new Date(r.en).getTime() - a.en.getTime()) < 2000);
    if (yaEsta) continue;
    registros.push({ en: a.en.toISOString(), tipo: 'REAPERTURA', cuenta: titulo.get(a.entidad_id!)!, detalle: 'Se anuló el cierre: sin cobro', estadoAlAnular: null, pagado: null, motivo: a.motivo, usuario: nombre(a.usuario_id), rol: a.rol_activo, importeCentavos: 0, destino: null });
  }

  // Correcciones de medio: el antes y el después quedan en la auditoría.
  const porPago = new Map(pagos.map((p) => [p.id, p] as const));
  for (const a of auditoria.filter((x) => x.operacion === 'CORRECCION_MEDIO_PAGO' && x.entidad_id != null && porPago.has(x.entidad_id))) {
    const p = porPago.get(a.entidad_id!)!;
    const lado = (v: unknown) => ((json(v)?.medios as { medio: string; importe_centavos: number }[] | undefined) ?? []).map((m) => `${m.medio} ${formatearImporte(m.importe_centavos)}`).join(' + ');
    const despues = (json(a.despues)?.medios as { importe_centavos: number }[] | undefined) ?? [];
    registros.push({
      en: a.en.toISOString(),
      tipo: 'MEDIO',
      cuenta: titulo.get(p.cuenta_id)!,
      detalle: `Pago ${numero(p)}: ${lado(a.antes)} → ${lado(a.despues)}`,
      estadoAlAnular: null,
      pagado: null,
      motivo: a.motivo,
      usuario: nombre(a.usuario_id),
      rol: a.rol_activo,
      importeCentavos: despues.reduce((s, m) => s + m.importe_centavos, 0),
      destino: null,
    });
  }

  // Descuentos vigentes. Uno sobre un ítem ya pagado queda a favor del cliente.
  const descuentos = await db
    .selectFrom('descuento')
    .leftJoin('item', 'item.id', 'descuento.item_id')
    .select(['descuento.cuenta_id', 'descuento.item_id', 'descuento.tipo', 'descuento.valor', 'descuento.importe_centavos', 'descuento.a_cuenta', 'descuento.motivo', 'descuento.usuario_id', 'descuento.rol_activo', 'descuento.en', 'item.cantidad', 'item.presentacion_id', 'item.nombre_presentacion', 'item.nombre_producto'])
    .where('descuento.cuenta_id', 'in', ids)
    .where('descuento.anulado', '=', 0)
    .execute();
  for (const d of descuentos) {
    const cuanto = d.tipo === 'PORCENTAJE' ? `${(d.valor / 100).toLocaleString('es-AR')} %` : formatearImporte(d.valor);
    registros.push({
      en: d.en.toISOString(),
      tipo: 'DESCUENTO',
      cuenta: titulo.get(d.cuenta_id)!,
      detalle: d.item_id == null ? `${cuanto} sobre la cuenta, al cerrar` : `${nombre_(d)}, ${cuanto}${d.a_cuenta === 1 ? ', después de pagarlo' : ''}`,
      estadoAlAnular: null,
      pagado: null,
      motivo: d.motivo,
      usuario: nombre(d.usuario_id),
      rol: d.rol_activo,
      importeCentavos: d.importe_centavos,
      destino: d.a_cuenta === 1 ? 'CREDITO' : null,
    });
  }

  // Devoluciones al cerrar (las de un ítem anulado van en la fila del ítem).
  const devoluciones = await db.selectFrom('devolucion').selectAll().where('jornada_id', '=', j.id).where('anulado', '=', 0).where('origen', '!=', 'ANULACION_ITEM').execute();
  for (const d of devoluciones) {
    registros.push({
      en: d.en.toISOString(),
      tipo: 'DEVOLUCION',
      cuenta: titulo.get(d.cuenta_id) ?? '—',
      detalle: d.origen === 'CREDITO_CIERRE' ? 'Al cerrar: crédito sin usar' : 'Al cerrar: el descuento superó lo que faltaba pagar',
      estadoAlAnular: null,
      pagado: null,
      motivo: null,
      usuario: nombre(d.usuario_id),
      rol: d.rol_activo,
      importeCentavos: d.importe_centavos,
      destino: 'EFECTIVO',
    });
  }

  registros.sort((a, b) => a.en.localeCompare(b.en));
  return { jornadas: lista, jornadaId: j.id, registros };
}

function json(v: unknown): Record<string, unknown> | null {
  if (v == null) return null;
  if (typeof v === 'string') {
    try {
      return JSON.parse(v) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return v as Record<string, unknown>;
}

function fechaIso(f: Date | string): string {
  return typeof f === 'string' ? f.slice(0, 10) : f.toISOString().slice(0, 10);
}

