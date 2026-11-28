import { sql, type Kysely, type Transaction } from 'kysely';
import type { ConsultaOperacion, PanelJornada } from '../../../shared/api.js';
import { auditar, type Autor } from '../../audit/auditoria.js';
import type { BaseDatos } from '../../db/esquema.js';
import { ErrorNegocio, esClaveDuplicada } from '../../errores.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;

/**
 * Jornada y caja (módulo CAJ): CU-08 Abrir jornada y el resumen de caja del
 * panel de la jornada (RF-CAJ-03). El cierre con arqueo y los movimientos de
 * caja llegan en la etapa 4.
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

  // Cobrado por medio: pagos no anulados de cuentas cobradas de la jornada (04 §3).
  const medios = await db.selectFrom('medio_pago').select(['id', 'nombre', 'es_efectivo']).where('activo', '=', 1).orderBy('orden').execute();
  const pagos = await db
    .selectFrom('pago')
    .innerJoin('cuenta', 'cuenta.id', 'pago.cuenta_id')
    .select(['pago.medio_pago_id', sql<number>`SUM(pago.importe_centavos)`.as('total')])
    .where('cuenta.jornada_id', '=', jornadaId)
    .where('cuenta.estado', '=', 'COBRADA')
    .where('pago.anulado', '=', 0)
    .groupBy('pago.medio_pago_id')
    .execute();
  const totalDe = (id: number) => Number(pagos.find((p) => p.medio_pago_id === id)?.total ?? 0);
  const movimientos = await db
    .selectFrom('movimiento_caja')
    .select(sql<number>`COALESCE(SUM(importe_centavos), 0)`.as('total'))
    .where('jornada_id', '=', jornadaId)
    .where('anulado', '=', 0)
    .executeTakeFirstOrThrow();
  const efectivo = medios.filter((m) => m.es_efectivo === 1).reduce((s, m) => s + totalDe(m.id), 0);

  const cobradas = await db
    .selectFrom('cuenta')
    .select(sql<number>`COUNT(*)`.as('n'))
    .where('jornada_id', '=', jornadaId)
    .where('estado', '=', 'COBRADA')
    .executeTakeFirstOrThrow();

  const abiertas = await db
    .selectFrom('cuenta')
    .leftJoin('mesa', 'mesa.id', 'cuenta.mesa_id')
    .leftJoin('item', (j) => j.onRef('item.cuenta_id', '=', 'cuenta.id').on('item.estado', '!=', 'ANULADO'))
    .select([
      'cuenta.id',
      'cuenta.tipo',
      'cuenta.nombre_amistoso',
      'cuenta.abierta_en',
      'mesa.nombre as mesa',
      sql<number>`COALESCE(SUM(item.cantidad * item.precio_unitario_centavos), 0)`.as('total'),
    ])
    .where('cuenta.jornada_id', '=', jornadaId)
    .where('cuenta.estado', '=', 'ABIERTA')
    .groupBy(['cuenta.id', 'cuenta.tipo', 'cuenta.nombre_amistoso', 'cuenta.abierta_en', 'mesa.nombre'])
    .orderBy('cuenta.abierta_en')
    .execute();

  return {
    ...base,
    resumen: {
      efectivoInicialCentavos: j.efectivo_inicial_centavos,
      abiertaEn: j.abierta_en.toISOString(),
      abiertaPor: j.nombre,
      efectivoEsperadoCentavos: j.efectivo_inicial_centavos + efectivo - Number(movimientos.total),
      cobradoPorMedio: medios.map((m) => ({ medioPagoId: m.id, nombre: m.nombre, totalCentavos: totalDe(m.id) })),
      cuentasCobradas: Number(cobradas.n),
      cuentasAbiertas: abiertas.map((c) => ({
        id: c.id,
        tipo: c.tipo,
        titulo: c.tipo === 'MESA' ? `Mesa ${c.mesa ?? '—'}` : `${c.nombre_amistoso} (barra)`,
        abiertaEn: c.abierta_en.toISOString(),
        totalCentavos: Number(c.total),
      })),
    },
  };
}
