import { createHash, randomBytes } from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Kysely } from 'kysely';
import { esRol, puede, type Operacion, type Rol } from '../../../shared/permisos.js';
import { auditar } from '../../audit/auditoria.js';
import type { BaseDatos } from '../../db/esquema.js';
import { ErrorNegocio, sinPermiso, sinSesion } from '../../errores.js';

/**
 * Sesiones propias en MySQL (05 DA-08, §8): token aleatorio de 32 bytes en una
 * cookie HttpOnly, Secure y SameSite=Lax. En la base se guarda solo su hash.
 */
export const COOKIE_SESION = 'jg_sesion';

/** Sin actividad propia durante este tiempo, no se actualiza `ultimo_uso_en` en cada request. */
const ACTUALIZAR_USO_CADA_MS = 60_000;

export type SesionActual = {
  id: number;
  usuarioId: number;
  nombre: string;
  nombreUsuario: string;
  roles: Rol[];
  rolActivo: Rol | null;
  debeCambiarContrasena: boolean;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      sesion?: SesionActual;
    }
  }
}

export type MotivoCierre = 'SALIDA' | 'INACTIVIDAD' | 'USUARIO_DESACTIVADO' | 'NUEVO_INGRESO';

export function nuevoToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function leerCookie(req: Request, nombre: string): string | undefined {
  const cabecera = req.headers.cookie;
  if (!cabecera) return undefined;
  for (const parte of cabecera.split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nombre) return decodeURIComponent(parte.slice(i + 1).trim());
  }
  return undefined;
}

export function ponerCookieSesion(res: Response, token: string, segura: boolean): void {
  res.cookie(COOKIE_SESION, token, { httpOnly: true, secure: segura, sameSite: 'lax', path: '/', maxAge: 24 * 3600 * 1000 });
}

export function borrarCookieSesion(res: Response, segura: boolean): void {
  res.clearCookie(COOKIE_SESION, { httpOnly: true, secure: segura, sameSite: 'lax', path: '/' });
}

export async function cerrarSesion(
  db: Kysely<BaseDatos>,
  sesionId: number,
  motivo: MotivoCierre,
  autor: { usuarioId: number | null; rolActivo: string | null },
): Promise<void> {
  const r = await db
    .updateTable('sesion')
    .set({ cerrada_en: new Date(), motivo_cierre: motivo })
    .where('id', '=', sesionId)
    .where('cerrada_en', 'is', null)
    .executeTakeFirst();
  if (Number(r.numUpdatedRows) > 0) {
    await auditar(db, autor, { operacion: 'CIERRE_SESION', entidad: 'sesion', entidadId: sesionId, motivo });
  }
}

/** Busca la sesión de la cookie. Devuelve null si no hay o si se cerró. */
export async function buscarSesion(db: Kysely<BaseDatos>, token: string) {
  return db
    .selectFrom('sesion')
    .innerJoin('usuario', 'usuario.id', 'sesion.usuario_id')
    .select([
      'sesion.id as id',
      'sesion.rol_activo as rolActivo',
      'sesion.ultimo_uso_en as ultimoUsoEn',
      'usuario.id as usuarioId',
      'usuario.nombre as nombre',
      'usuario.nombre_usuario as nombreUsuario',
      'usuario.activo as activo',
      'usuario.contrasena_temporal as temporal',
    ])
    .where('sesion.token_hash', '=', hashToken(token))
    .where('sesion.cerrada_en', 'is', null)
    .executeTakeFirst();
}

export async function rolesDeUsuario(db: Kysely<BaseDatos>, usuarioId: number): Promise<Rol[]> {
  const filas = await db
    .selectFrom('usuario_rol')
    .innerJoin('rol', 'rol.codigo', 'usuario_rol.rol')
    .select('usuario_rol.rol')
    .where('usuario_rol.usuario_id', '=', usuarioId)
    .orderBy('rol.orden')
    .execute();
  return filas.map((f) => f.rol).filter(esRol);
}

/**
 * Carga la sesión de la cookie en `req.sesion`, si es válida:
 * - la cierra si pasó el tiempo de inactividad configurado (RF-ACC-08);
 * - la consulta automática no cuenta como actividad (05 §7.1);
 * - si el gerente le quitó al usuario el rol activo, el rol vuelve a elegirse.
 * No rechaza nada: eso lo hacen `requiereSesion` y `requierePermiso`.
 */
export function cargarSesion(db: Kysely<BaseDatos>, cookieSegura: boolean): RequestHandler {
  return async (req, res, next) => {
    const token = leerCookie(req, COOKIE_SESION);
    if (!token) return next();
    const s = await buscarSesion(db, token);
    if (!s || !s.activo) {
      borrarCookieSesion(res, cookieSegura);
      return next();
    }

    const config = await db.selectFrom('configuracion').select('inactividad_minutos').where('id', '=', 1).executeTakeFirst();
    const limiteMs = (config?.inactividad_minutos ?? 360) * 60_000;
    const ahora = Date.now();
    if (ahora - s.ultimoUsoEn.getTime() > limiteMs) {
      await cerrarSesion(db, s.id, 'INACTIVIDAD', { usuarioId: s.usuarioId, rolActivo: s.rolActivo });
      borrarCookieSesion(res, cookieSegura);
      res.locals.sesionVencida = true;
      return next();
    }

    const roles = await rolesDeUsuario(db, s.usuarioId);
    let rolActivo: Rol | null = esRol(s.rolActivo) && roles.includes(s.rolActivo) ? s.rolActivo : null;
    if (!rolActivo && roles.length === 1) rolActivo = roles[0]!;

    const automatica = req.get('x-actualizacion-automatica') === '1';
    const cambios: { ultimo_uso_en?: Date; rol_activo?: string | null } = {};
    if (!automatica && ahora - s.ultimoUsoEn.getTime() > ACTUALIZAR_USO_CADA_MS) cambios.ultimo_uso_en = new Date(ahora);
    if (rolActivo !== s.rolActivo) cambios.rol_activo = rolActivo;
    if (Object.keys(cambios).length > 0) await db.updateTable('sesion').set(cambios).where('id', '=', s.id).execute();

    req.sesion = {
      id: s.id,
      usuarioId: s.usuarioId,
      nombre: s.nombre,
      nombreUsuario: s.nombreUsuario,
      roles,
      rolActivo,
      debeCambiarContrasena: s.temporal === 1,
    };
    next();
  };
}

type OpcionesSesion = {
  /** Se puede usar con la contraseña temporal sin cambiar (solo para cambiarla). */
  permitirTemporal?: boolean;
  /** Se puede usar sin haber elegido rol (para elegirlo). */
  permitirSinRol?: boolean;
};

export function sesionRequerida(req: Request, res: Response, opciones: OpcionesSesion = {}): SesionActual {
  const s = req.sesion;
  if (!s) {
    if (res.locals.sesionVencida) throw new ErrorNegocio(401, 'SESION_VENCIDA', 'La sesión se cerró por inactividad. Volvé a ingresar.');
    throw sinSesion();
  }
  if (s.debeCambiarContrasena && !opciones.permitirTemporal) {
    throw new ErrorNegocio(403, 'CAMBIO_CONTRASENA_REQUERIDO', 'Antes de seguir, elegí tu contraseña.');
  }
  if (!s.rolActivo && !opciones.permitirSinRol) {
    throw new ErrorNegocio(403, 'ROL_NO_ELEGIDO', 'Elegí con qué rol vas a trabajar.');
  }
  return s;
}

/** Exige sesión, contraseña propia, rol elegido y permiso del rol activo (RF-ACC-05). */
export function requierePermiso(operacion: Operacion): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const s = sesionRequerida(req, res);
    if (!puede(s.rolActivo, operacion)) throw sinPermiso();
    next();
  };
}
