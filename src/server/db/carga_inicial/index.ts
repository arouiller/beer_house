import { sql, type Kysely } from 'kysely';
import type { Ambiente } from '../../config.js';
import { hashearContrasena } from '../../seguridad/contrasenas.js';
import { auditar } from '../../audit/auditoria.js';
import type { BaseDatos } from '../esquema.js';
import { DATOS_COMUNES, GERENTE_TESTING, type JuegoDatos } from './juegos.js';

/**
 * Carga inicial (RF-ACC-10, 04 §5, 05 DA-18). Corre al arrancar, después de
 * las migraciones, una sola vez: solo si la base no tiene usuarios, la tabla
 * `ambiente` no registra una carga anterior y existe el juego de datos de su
 * ambiente. Elige el juego según la marca de ambiente (DA-22).
 *
 * - testing: lo de 04 §5 con un gerente de testing, sin carta ni otros
 *   usuarios (DV-03). La contraseña no está en el repositorio: solo su hash.
 * - desarrollo: lo mismo, con una contraseña conocida (solo en la computadora
 *   del técnico y en las pruebas).
 * - produccion: el juego de datos entra recién en la versión de la puesta en
 *   marcha (DA-18). Hasta entonces producción arranca sin usuarios.
 */
async function juegoDeDatos(ambiente: Ambiente): Promise<JuegoDatos | null> {
  switch (ambiente) {
    case 'testing':
      return { ...DATOS_COMUNES, gerente: GERENTE_TESTING };
    case 'desarrollo':
      return {
        ...DATOS_COMUNES,
        gerente: { nombre: 'Gerente de desarrollo', nombreUsuario: 'gerente', contrasenaHash: await hashearContrasena(CONTRASENA_GERENTE_DESARROLLO) },
      };
    case 'produccion':
      return null;
  }
}

/** Solo para la computadora del técnico y las pruebas automáticas. */
export const CONTRASENA_GERENTE_DESARROLLO = 'gerente-desarrollo';

export type ResultadoCarga = 'CARGADA' | 'YA_HECHA' | 'BASE_CON_DATOS' | 'SIN_JUEGO_DE_DATOS';

export async function cargaInicial(db: Kysely<BaseDatos>, ambiente: Ambiente): Promise<ResultadoCarga> {
  const marca = await db.selectFrom('ambiente').select('carga_inicial_en').where('id', '=', 1).executeTakeFirstOrThrow();
  if (marca.carga_inicial_en) return 'YA_HECHA';
  const usuarios = await db.selectFrom('usuario').select(sql<number>`COUNT(*)`.as('n')).executeTakeFirstOrThrow();
  if (Number(usuarios.n) > 0) return 'BASE_CON_DATOS';
  const datos = await juegoDeDatos(ambiente);
  if (!datos) return 'SIN_JUEGO_DE_DATOS';

  await db.transaction().execute(async (trx) => {
    const ahora = new Date();
    const gerente = await trx
      .insertInto('usuario')
      .values({
        nombre: datos.gerente.nombre,
        nombre_usuario: datos.gerente.nombreUsuario,
        contrasena_hash: datos.gerente.contrasenaHash,
        contrasena_temporal: 1,
        activo: 1,
        creado_en: ahora,
      })
      .executeTakeFirstOrThrow();
    const gerenteId = Number(gerente.insertId);
    await trx.insertInto('usuario_rol').values({ usuario_id: gerenteId, rol: 'GERENTE' }).execute();

    await trx
      .insertInto('medio_pago')
      .values(datos.mediosPago.map((m, i) => ({ nombre: m.nombre, es_efectivo: m.esEfectivo ? 1 : 0, orden: i + 1, activo: 1 })))
      .execute();

    for (const [i, sector] of datos.sectores.entries()) {
      const s = await trx.insertInto('sector_salon').values({ nombre: sector.nombre, orden: i + 1, activo: 1 }).executeTakeFirstOrThrow();
      const sectorId = Number(s.insertId);
      await trx
        .insertInto('mesa')
        .values(sector.mesas.map((nombre, j) => ({ sector_id: sectorId, nombre, orden: j + 1, activa: 1 })))
        .execute();
    }

    await trx
      .insertInto('configuracion')
      .values({ id: 1, inactividad_minutos: datos.configuracion.inactividadMinutos, intervalo_actualizacion_segundos: datos.configuracion.intervaloSegundos })
      .execute();

    await trx.updateTable('ambiente').set({ carga_inicial_en: ahora }).where('id', '=', 1).execute();
    await auditar(trx, { usuarioId: null, rolActivo: null }, {
      operacion: 'CARGA_INICIAL',
      entidad: 'ambiente',
      entidadId: 1,
      despues: { ambiente, gerente: datos.gerente.nombreUsuario, mesas: datos.sectores.flatMap((s) => s.mesas).length },
    });
  });
  return 'CARGADA';
}
