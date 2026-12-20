import { sql, type Kysely, type Transaction } from 'kysely';
import type { ConsultaOperacion, DatosArqueo, MovimientoCaja, PanelJornada, ResultadoCierre } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import type { Rol } from '../../../shared/permisos.js';
import { auditar, type Autor } from '../../audit/auditoria.js';
import type { BaseDatos } from '../../db/esquema.js';
import { ErrorNegocio, esClaveDuplicada, noEncontrado } from '../../errores.js';
import { filasDeCuentas } from '../cob/filas.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;
type AutorRol = Autor & { usuarioId: number; rolActivo: Rol };

/**
 * Jornada y caja (módulo CAJ): CU-08 Abrir jornada y el resumen de caja del
 * panel de la jornada (RF-CAJ-03), CU-20 Registrar movimiento de caja y
 * CU-18 Cerrar jornada con arqueo.
 */

const ZONA = 'America/Argentina/Buenos_Aires';

/** Fecha local de Argentina (RN-03): la jornada se identifica por la fecha en que se abrió. */
export function fechaLocal(en: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(en);
}

function fechaTexto(f: Date | string): string {
  return typeof f === 'string' ? f.slice(0, 10) : f.toISOString().slice(0, 10);
}

export async function jornadaAbierta(db: Db | Trx): Promise<{ id: number; fecha: string } | null> {
  const j = await db.selectFrom('jornada').select(['id', 'fecha']).where('estado', '=', 'ABIERTA').executeTakeFirst();
  return j ? { id: j.id, fecha: fechaTexto(j.fecha) } : null;
}

/** Bloquea la jornada abierta (primer paso del orden de 05 §7.2). Sin jornada no se opera (RN-01). */
export async function bloquearJornadaAbierta(trx: Trx): Promise<{ id: number }> {
  const j = await trx.selectFrom('jornada').select('id').where('estado', '=', 'ABIERTA').forUpdate().executeTakeFirst();
  if (!j) throw new ErrorNegocio(409, 'SIN_JORNADA', 'Todavía no se abrió la jornada. Pedile al gerente que la abra y tocá Actualizar.');
  return j;
}

/** Lo común de las consultas de las pantallas de operación (05 §7.1). */
export async function datosConsulta(db: Db): Promise<ConsultaOperacion> {
  const conf = await db.selectFrom('configuracion').select('intervalo_actualizacion_segundos').where('id', '=', 1).executeTakeFirst();
  return {
    servidor_en: new Date().toISOString(),
    intervalo_actualizacion_segundos: conf?.intervalo_actualizacion_segundos ?? 30,
    jornada: await jornadaAbierta(db),
  };
}

/** CU-08: abre la jornada con el efectivo inicial. Solo una abierta a la vez (RN-01, UNIQUE de 05 §6.2). */
export async function abrirJornada(db: Db, autor: Autor & { usuarioId: number }, efectivoInicialCentavos: number): Promise<number> {
  const ahora = new Date();
  try {
    return await db.transaction().execute(async (trx) => {
      const r = await trx
        .insertInto('jornada')
        .values({
          fecha: fechaLocal(ahora),
          estado: 'ABIERTA',
          efectivo_inicial_centavos: efectivoInicialCentavos,
          abierta_en: ahora,
          abierta_por: autor.usuarioId,
          cerrada_en: null,
          cerrada_por: null,
          observacion_cierre: null,
        })
        .executeTakeFirstOrThrow();
      const id = Number(r.insertId);
      await auditar(trx, autor, { operacion: 'APERTURA_JORNADA', entidad: 'jornada', entidadId: id, despues: { fecha: fechaLocal(ahora), efectivo_inicial_centavos: efectivoInicialCentavos } });
      return id;
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'jornada_una_abierta')) {
      throw new ErrorNegocio(409, 'JORNADA_YA_ABIERTA', 'Ya hay una jornada abierta. Actualizá la pantalla para verla.');
    }
    throw e;
  }
}

/** Panel de la jornada con el resumen de caja (RF-CAJ-03). */
export async function panelJornada(db: Db): Promise<PanelJornada> {
  const base = await datosConsulta(db);
  if (!base.jornada) return { ...base, resumen: null };
  const jornadaId = base.jornada.id;

  const j = await db
    .selectFrom('jornada')
    .innerJoin('usuario', 'usuario.id', 'jornada.abierta_por')
    .select(['jornada.efectivo_inicial_centavos', 'jornada.abierta_en', 'usuario.nombre'])
    .where('jornada.id', '=', jornadaId)
    .executeTakeFirstOrThrow();

  const caja = await cajaDeJornada(db, jornadaId, j.efectivo_inicial_centavos);

  const cerradas = await db
    .selectFrom('cuenta')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .innerJoin('usuario', 'usuario.id', 'cuenta.cerrada_por')
    .select(['cuenta.id', 'cuenta.nombre_amistoso', 'cuenta.cerrada_en', 'cuenta.de_mostrador', 'mesa.nombre as mesa', 'usuario.nombre as cerradaPor'])
    .where('cuenta.jornada_id', '=', jornadaId)
    .where('cuenta.estado', '=', 'CERRADA')
    .orderBy('cuenta.cerrada_en', 'desc')
    .execute();
  const filasCerradas = await filasDeCuentas(db, cerradas.map((c) => c.id));
  // Las ventas de mostrador suman a lo cobrado, pero no son cuentas cerradas (RF-REP-01, 04 §3).
  const mostrador = cerradas.filter((c) => c.de_mostrador === 1);

  const abiertas = await db
    .selectFrom('cuenta')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select(['cuenta.id', 'cuenta.mesa_id', 'cuenta.nombre_amistoso', 'cuenta.abierta_en', 'mesa.nombre as mesa'])
    .where('cuenta.jornada_id', '=', jornadaId)
    .where('cuenta.estado', '=', 'ABIERTA')
    .orderBy('cuenta.abierta_en')
    .execute();
  const filas = await filasDeCuentas(db, abiertas.map((c) => c.id));

  return {
    ...base,
    resumen: {
      efectivoInicialCentavos: j.efectivo_inicial_centavos,
      abiertaEn: j.abierta_en.toISOString(),
      abiertaPor: j.nombre,
      efectivoEsperadoCentavos: caja.efectivoEsperado,
      cobradoPorMedio: caja.medios.map((m) => ({ medioPagoId: m.id, nombre: m.nombre, totalCentavos: m.cobrado })),
      devueltoCentavos: caja.devoluciones,
      cuentasCerradas: cerradas.length - mostrador.length,
      ventasMostrador: { cantidad: mostrador.length, totalCentavos: mostrador.reduce((s, c) => s + filasCerradas.get(c.id)!.dinero.consumidoCentavos, 0) },
      cerradas: cerradas.map((c) => ({
        id: c.id,
        titulo: tituloCuentaCaja(c),
        cerradaEn: c.cerrada_en!.toISOString(),
        cerradaPor: c.cerradaPor,
        consumidoCentavos: filasCerradas.get(c.id)!.dinero.consumidoCentavos,
        deMostrador: c.de_mostrador === 1,
      })),
      cuentasAbiertas: abiertas.map((c) => ({
        id: c.id,
        tipo: c.mesa_id === null ? ('NOMBRE' as const) : ('MESA' as const),
        titulo: tituloCuentaCaja(c),
        abiertaEn: c.abierta_en.toISOString(),
        consumidoCentavos: filas.get(c.id)!.dinero.consumidoCentavos,
        saldoCentavos: filas.get(c.id)!.dinero.saldoCentavos,
      })),
      movimientos: await movimientosDe(db, jornadaId),
    },
  };
}

// ---------------------------------------------------------------- Caja de la jornada

/**
 * Caja de la jornada (05 §7.6, 04 §3): lo cobrado por medio sale de los
 * `pago_medio` MEDIO vigentes de pagos vigentes, de cuentas abiertas y
 * cerradas. El crédito de la cuenta no es un medio de caja. Efectivo esperado
 * = inicial + cobrado en efectivo − devoluciones − retiros y gastos.
 */
async function cajaDeJornada(db: Db | Trx, jornadaId: number, inicial: number) {
  const medios = await db.selectFrom('medio_pago').select(['id', 'nombre', 'es_efectivo']).where('activo', '=', 1).orderBy('orden').execute();
  const cobrado = await db
    .selectFrom('pago_medio')
    .innerJoin('pago', 'pago.id', 'pago_medio.pago_id')
    .innerJoin('cuenta', 'cuenta.id', 'pago.cuenta_id')
    .select(['pago_medio.medio_pago_id', sql<number>`SUM(pago_medio.importe_centavos)`.as('total')])
    .where('cuenta.jornada_id', '=', jornadaId)
    .where('pago.anulado', '=', 0)
    .where('pago_medio.anulado', '=', 0)
    .where('pago_medio.tipo', '=', 'MEDIO')
    .groupBy('pago_medio.medio_pago_id')
    .execute();
  const cobradoDe = (id: number) => Number(cobrado.find((p) => p.medio_pago_id === id)?.total ?? 0);
  const mov = await db
    .selectFrom('movimiento_caja')
    .select(sql<number>`COALESCE(SUM(importe_centavos), 0)`.as('total'))
    .where('jornada_id', '=', jornadaId)
    .where('anulado', '=', 0)
    .executeTakeFirstOrThrow();
  const dev = await db
    .selectFrom('devolucion')
    .select(sql<number>`COALESCE(SUM(importe_centavos), 0)`.as('total'))
    .where('jornada_id', '=', jornadaId)
    .where('anulado', '=', 0)
    .executeTakeFirstOrThrow();
  const lista = medios.map((m) => ({ id: m.id, nombre: m.nombre, esEfectivo: m.es_efectivo === 1, cobrado: cobradoDe(m.id) }));
  const cobradoEfectivo = lista.filter((m) => m.esEfectivo).reduce((s, m) => s + m.cobrado, 0);
  const movimientos = Number(mov.total);
  const devoluciones = Number(dev.total);
  return { medios: lista, cobradoEfectivo, movimientos, devoluciones, efectivoEsperado: inicial + cobradoEfectivo - devoluciones - movimientos };
}

/** Como `tituloCuenta` de la atención (RF-ATE-11), que no se importa para no cruzar los módulos. */
function tituloCuentaCaja(c: { mesa: string | null; nombre_amistoso: string | null }): string {
  if (c.mesa) return c.nombre_amistoso ? `Mesa ${c.mesa} · ${c.nombre_amistoso}` : `Mesa ${c.mesa}`;
  // Sin mesa ni nombre solo puede estar una venta de mostrador (0007).
  return c.nombre_amistoso ?? 'Venta de mostrador';
}

async function movimientosDe(db: Db, jornadaId: number): Promise<MovimientoCaja[]> {
  const filas = await db
    .selectFrom('movimiento_caja')
    .innerJoin('usuario', 'usuario.id', 'movimiento_caja.usuario_id')
    .select([
      'movimiento_caja.id',
      'movimiento_caja.tipo',
      'movimiento_caja.importe_centavos',
      'movimiento_caja.motivo',
      'movimiento_caja.en',
      'movimiento_caja.anulado',
      'movimiento_caja.motivo_anulacion',
      'usuario.nombre',
    ])
    .where('movimiento_caja.jornada_id', '=', jornadaId)
    .orderBy('movimiento_caja.id')
    .execute();
  return filas.map((m) => ({
    id: m.id,
    tipo: m.tipo,
    importeCentavos: m.importe_centavos,
    motivo: m.motivo,
    en: m.en.toISOString(),
    usuario: m.nombre,
    anulado: m.anulado === 1,
    motivoAnulacion: m.motivo_anulacion,
  }));
}

// ---------------------------------------------------------------- CU-20 Movimiento de caja

/**
 * Retiro o gasto de efectivo. Si supera el efectivo esperado, se advierte y
 * se registra solo con confirmación (2b).
 */
export async function registrarMovimiento(
  db: Db,
  autor: AutorRol,
  datos: { tipo: 'RETIRO' | 'GASTO'; importeCentavos: number; motivo: string; confirmaSupera: boolean },
): Promise<number> {
  return db.transaction().execute(async (trx) => {
    const j = await bloquearJornadaAbierta(trx);
    const jornada = await trx.selectFrom('jornada').select('efectivo_inicial_centavos').where('id', '=', j.id).executeTakeFirstOrThrow();
    const caja = await cajaDeJornada(trx, j.id, jornada.efectivo_inicial_centavos);
    if (datos.importeCentavos > caja.efectivoEsperado && !datos.confirmaSupera) {
      throw new ErrorNegocio(
        409,
        'SUPERA_EFECTIVO',
        `El importe supera el efectivo esperado en caja (${formatearImporte(caja.efectivoEsperado)}). Confirmá si igual lo registrás.`,
        { efectivoEsperadoCentavos: caja.efectivoEsperado },
      );
    }
    const r = await trx
      .insertInto('movimiento_caja')
      .values({
        jornada_id: j.id,
        tipo: datos.tipo,
        importe_centavos: datos.importeCentavos,
        motivo: datos.motivo,
        usuario_id: autor.usuarioId,
        rol_activo: autor.rolActivo,
        en: new Date(),
        anulado_en: null,
        anulado_por: null,
        motivo_anulacion: null,
      })
      .executeTakeFirstOrThrow();
    const id = Number(r.insertId);
    await auditar(trx, autor, {
      operacion: 'MOVIMIENTO_CAJA',
      entidad: 'movimiento_caja',
      entidadId: id,
      despues: { tipo: datos.tipo, importe_centavos: datos.importeCentavos, supera_esperado: datos.importeCentavos > caja.efectivoEsperado },
      motivo: datos.motivo,
    });
    return id;
  });
}

/** CU-20 3a: anular un movimiento cargado por error, con motivo, mientras la jornada está abierta. */
export async function anularMovimiento(db: Db, autor: AutorRol, movimientoId: number, motivo: string): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const j = await bloquearJornadaAbierta(trx);
    const m = await trx.selectFrom('movimiento_caja').selectAll().where('id', '=', movimientoId).forUpdate().executeTakeFirst();
    if (!m || m.jornada_id !== j.id) throw noEncontrado('el movimiento');
    if (m.anulado === 1) throw new ErrorNegocio(409, 'MOVIMIENTO_ANULADO', 'Ese movimiento ya estaba anulado.');
    await trx.updateTable('movimiento_caja').set({ anulado: 1, anulado_en: new Date(), anulado_por: autor.usuarioId, motivo_anulacion: motivo }).where('id', '=', movimientoId).execute();
    await auditar(trx, autor, { operacion: 'ANULACION_MOVIMIENTO_CAJA', entidad: 'movimiento_caja', entidadId: movimientoId, antes: { anulado: 0 }, despues: { anulado: 1 }, motivo });
  });
}

// ---------------------------------------------------------------- CU-18 Cerrar jornada con arqueo

async function cuentasAbiertas(db: Db | Trx, jornadaId: number) {
  const abiertas = await db
    .selectFrom('cuenta')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .select(['cuenta.id', 'cuenta.nombre_amistoso', 'mesa.nombre as mesa'])
    .where('cuenta.jornada_id', '=', jornadaId)
    .where('cuenta.estado', '=', 'ABIERTA')
    .orderBy('cuenta.abierta_en')
    .execute();
  const filas = await filasDeCuentas(db, abiertas.map((c) => c.id));
  return abiertas.map((c) => ({ id: c.id, titulo: tituloCuentaCaja(c), totalCentavos: filas.get(c.id)!.dinero.saldoCentavos }));
}

async function arqueo(db: Db | Trx, jornadaId: number): Promise<DatosArqueo> {
  const j = await db.selectFrom('jornada').select(['id', 'fecha', 'efectivo_inicial_centavos']).where('id', '=', jornadaId).executeTakeFirstOrThrow();
  const caja = await cajaDeJornada(db, jornadaId, j.efectivo_inicial_centavos);
  // El inicial, las devoluciones y los movimientos van al primer medio en efectivo (decisión 22).
  const primerEfectivo = caja.medios.find((m) => m.esEfectivo)?.id;
  return {
    jornada: { id: j.id, fecha: fechaTexto(j.fecha) },
    medios: caja.medios.map((m) => ({
      medioPagoId: m.id,
      nombre: m.nombre,
      esEfectivo: m.esEfectivo,
      esperadoCentavos: m.id === primerEfectivo ? m.cobrado + j.efectivo_inicial_centavos - caja.devoluciones - caja.movimientos : m.cobrado,
    })),
    efectivo: { inicialCentavos: j.efectivo_inicial_centavos, cobradoCentavos: caja.cobradoEfectivo, devolucionesCentavos: caja.devoluciones, movimientosCentavos: caja.movimientos },
    cuentasAbiertas: await cuentasAbiertas(db, jornadaId),
  };
}

/** Datos para el cierre: lo esperado por medio y las cuentas que faltan cerrar (CU-18 pasos 2 y 3). */
export async function datosArqueo(db: Db): Promise<DatosArqueo | null> {
  const j = await jornadaAbierta(db);
  return j ? arqueo(db, j.id) : null;
}

/**
 * CU-18: cierra la jornada con arqueo. El servidor vuelve a calcular lo
 * esperado: si cambió desde que el gerente abrió la pantalla (un movimiento
 * de caja desde otro dispositivo), rechaza el cierre (FA-DESACT). Con cuentas
 * abiertas no se cierra (RN-04).
 */
export async function cerrarJornada(
  db: Db,
  autor: AutorRol,
  datos: { jornadaId: number; medios: { medioPagoId: number; esperadoCentavos: number; contadoCentavos: number }[]; observacion: string | null },
): Promise<ResultadoCierre> {
  return db.transaction().execute(async (trx) => {
    const j = await bloquearJornadaAbierta(trx);
    if (j.id !== datos.jornadaId) throw new ErrorNegocio(409, 'JORNADA_CAMBIO', 'La jornada que estabas cerrando ya no está abierta. Actualizá la pantalla.');
    const a = await arqueo(trx, j.id);
    if (a.cuentasAbiertas.length > 0) {
      const n = a.cuentasAbiertas.length;
      throw new ErrorNegocio(
        409,
        'HAY_CUENTAS_ABIERTAS',
        `Hay ${n === 1 ? '1 cuenta abierta' : `${n} cuentas abiertas`}: ${a.cuentasAbiertas.map((c) => c.titulo).join(', ')}. Cerralas antes de cerrar la jornada.`,
        { cuentas: a.cuentasAbiertas },
      );
    }
    const detalle = a.medios.map((m) => {
      const d = datos.medios.find((x) => x.medioPagoId === m.medioPagoId);
      if (!d) throw new ErrorNegocio(400, 'FALTA_CONTADO', `Falta lo contado o verificado de ${m.nombre}.`);
      if (d.esperadoCentavos !== m.esperadoCentavos) {
        throw new ErrorNegocio(409, 'ARQUEO_CAMBIO', `Lo esperado en ${m.nombre} cambió: ahora es ${formatearImporte(m.esperadoCentavos)}. Revisá el arqueo y confirmá de nuevo.`);
      }
      return { ...m, contadoCentavos: d.contadoCentavos, diferenciaCentavos: d.contadoCentavos - m.esperadoCentavos };
    });
    for (const d of detalle) {
      await trx
        .insertInto('arqueo_detalle')
        .values({ jornada_id: j.id, medio_pago_id: d.medioPagoId, esperado_centavos: d.esperadoCentavos, contado_centavos: d.contadoCentavos, diferencia_centavos: d.diferenciaCentavos })
        .execute();
    }
    await trx
      .updateTable('jornada')
      .set({ estado: 'CERRADA', cerrada_en: new Date(), cerrada_por: autor.usuarioId, observacion_cierre: datos.observacion })
      .where('id', '=', j.id)
      .execute();
    const diferenciaTotal = detalle.reduce((s, d) => s + d.diferenciaCentavos, 0);
    await auditar(trx, autor, {
      operacion: 'CIERRE_JORNADA',
      entidad: 'jornada',
      entidadId: j.id,
      antes: { estado: 'ABIERTA' },
      despues: {
        estado: 'CERRADA',
        arqueo: detalle.map((d) => ({ medio: d.nombre, esperado_centavos: d.esperadoCentavos, contado_centavos: d.contadoCentavos, diferencia_centavos: d.diferenciaCentavos })),
        diferencia_total_centavos: diferenciaTotal,
      },
      motivo: datos.observacion,
    });
    return {
      fecha: a.jornada.fecha,
      detalle: detalle.map((d) => ({ medio: d.nombre, esperadoCentavos: d.esperadoCentavos, contadoCentavos: d.contadoCentavos, diferenciaCentavos: d.diferenciaCentavos })),
      diferenciaTotalCentavos: diferenciaTotal,
      observacion: datos.observacion,
    };
  });
}
