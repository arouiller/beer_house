import { sql, type Kysely, type Transaction } from 'kysely';
import type { EstadoSesion, UsuarioListado } from '../../../shared/api.js';
import { esRol, type Rol } from '../../../shared/permisos.js';
import { esPin, INTENTOS_PARA_BLOQUEO, MINUTOS_BLOQUEO_GERENTE, normalizarNombreUsuario } from '../../../shared/usuarios.js';
import { auditar, diferencias, type Autor } from '../../audit/auditoria.js';
import type { BaseDatos } from '../../db/esquema.js';
import { ErrorNegocio, esClaveDuplicada, noEncontrado } from '../../errores.js';
import { hashearContrasena, hashParaUsuarioInexistente, verificarContrasena } from '../../seguridad/contrasenas.js';
import { buscarSesion, cerrarSesion, hashToken, nuevoToken, rolesDeUsuario, type SesionActual } from './sesiones.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;

/**
 * Límite de intentos fallidos (05 §8), en 15 minutos: 5 por usuario y 20 por
 * IP. Por IP el límite es más alto porque todos los dispositivos del local
 * salen a internet con la misma IP: con 5, unos pocos errores de tipeo de
 * distintas personas bloquearían el ingreso de todo el personal.
 */
export const LIMITE_INTENTOS = { porUsuario: 5, porIp: 20, minutos: 15 };

export function autorDe(s: SesionActual): Autor {
  return { usuarioId: s.usuarioId, rolActivo: s.rolActivo };
}

export function estadoDe(s: SesionActual): EstadoSesion {
  return {
    usuario: { id: s.usuarioId, nombre: s.nombre, nombreUsuario: s.nombreUsuario },
    roles: s.roles,
    rolActivo: s.rolActivo,
    debeCambiarContrasena: s.debeCambiarContrasena,
  };
}

// ---------------------------------------------------------------- Ingreso

async function superaIntentos(db: Db, nombreUsuario: string, ip: string | null): Promise<boolean> {
  const desde = new Date(Date.now() - LIMITE_INTENTOS.minutos * 60_000);
  const r = await db
    .selectFrom('intento_login')
    .select([
      sql<number>`SUM(nombre_usuario = ${nombreUsuario})`.as('usuario'),
      sql<number>`SUM(ip <=> ${ip})`.as('ip'),
    ])
    .where('exitoso', '=', 0)
    .where('en', '>=', desde)
    .executeTakeFirstOrThrow();
  return Number(r.usuario ?? 0) >= LIMITE_INTENTOS.porUsuario || (ip !== null && Number(r.ip ?? 0) >= LIMITE_INTENTOS.porIp);
}

export type ResultadoIngreso = { token: string; estado: EstadoSesion };

/**
 * CU-01. Valida usuario y contraseña. El mensaje de error no dice cuál de los
 * dos falló (2a). Si el navegador ya tenía una sesión abierta, la cierra
 * (RN-19). Si el usuario tiene un solo rol, lo asigna (3a).
 */
export async function ingresar(
  db: Db,
  datos: { nombreUsuario: string; contrasena: string; ip: string | null; tokenAnterior?: string | undefined },
): Promise<ResultadoIngreso> {
  const nombreUsuario = normalizarNombreUsuario(datos.nombreUsuario).slice(0, 40);
  if (await superaIntentos(db, nombreUsuario, datos.ip)) {
    throw new ErrorNegocio(429, 'DEMASIADOS_INTENTOS', `Hubo demasiados intentos fallidos. Esperá ${LIMITE_INTENTOS.minutos} minutos y probá de nuevo.`);
  }

  const usuario = await db.selectFrom('usuario').selectAll().where('nombre_usuario', '=', nombreUsuario).executeTakeFirst();
  // Bloqueado por intentos fallidos seguidos: no se prueba la clave (pedido del dueño 5).
  if (usuario && usuario.activo === 1) {
    if (usuario.bloqueado === 1) throw bloqueadoHastaRestablecer();
    if (usuario.bloqueado_hasta && usuario.bloqueado_hasta > new Date()) throw bloqueadoPorTiempo(usuario.bloqueado_hasta);
  }
  const hash = usuario?.contrasena_hash ?? (await hashParaUsuarioInexistente());
  const valida = await verificarContrasena(datos.contrasena, hash);
  const ok = !!usuario && usuario.activo === 1 && valida;
  await db.insertInto('intento_login').values({ nombre_usuario: nombreUsuario, ip: datos.ip, en: new Date(), exitoso: ok ? 1 : 0 }).execute();
  if (!ok || !usuario) {
    if (usuario && usuario.activo === 1) await contarFallido(db, usuario.id);
    throw new ErrorNegocio(401, 'CREDENCIALES_INVALIDAS', 'El usuario o el PIN no son correctos.');
  }
  // Ingreso correcto: vuelve a cero la cuenta de fallidos. Quien todavía tiene una contraseña
  // con letras (de antes del PIN) entra una vez con ella y tiene que elegir su PIN.
  const pasarAPin = !esPin(datos.contrasena);
  if (usuario.intentos_fallidos > 0 || usuario.bloqueado_hasta || pasarAPin) {
    await db
      .updateTable('usuario')
      .set({ intentos_fallidos: 0, bloqueado_hasta: null, ...(pasarAPin ? { contrasena_temporal: 1 } : {}) })
      .where('id', '=', usuario.id)
      .execute();
  }

  if (datos.tokenAnterior) {
    const anterior = await buscarSesion(db, datos.tokenAnterior);
    if (anterior) await cerrarSesion(db, anterior.id, 'NUEVO_INGRESO', { usuarioId: anterior.usuarioId, rolActivo: anterior.rolActivo });
  }

  const roles = await rolesDeUsuario(db, usuario.id);
  const rolActivo: Rol | null = roles.length === 1 ? roles[0]! : null;
  const token = nuevoToken();
  const ahora = new Date();
  await db.transaction().execute(async (trx) => {
    const r = await trx
      .insertInto('sesion')
      .values({ usuario_id: usuario.id, token_hash: hashToken(token), rol_activo: rolActivo, creada_en: ahora, ultimo_uso_en: ahora, cerrada_en: null, motivo_cierre: null, ip: datos.ip })
      .executeTakeFirstOrThrow();
    const id = Number(r.insertId);
    await auditar(trx, { usuarioId: usuario.id, rolActivo }, { operacion: 'INICIO_SESION', entidad: 'sesion', entidadId: id, despues: { rol_activo: rolActivo } });
  });

  return {
    token,
    estado: {
      usuario: { id: usuario.id, nombre: usuario.nombre, nombreUsuario: usuario.nombre_usuario },
      roles,
      rolActivo,
      debeCambiarContrasena: usuario.contrasena_temporal === 1 || pasarAPin,
    },
  };
}

const bloqueadoHastaRestablecer = () =>
  new ErrorNegocio(429, 'USUARIO_BLOQUEADO', `Tu usuario quedó bloqueado por ${INTENTOS_PARA_BLOQUEO} intentos fallidos seguidos. Pedile al gerente que te restablezca el PIN.`);

const bloqueadoPorTiempo = (hasta: Date) => {
  const minutos = Math.max(1, Math.ceil((hasta.getTime() - Date.now()) / 60_000));
  return new ErrorNegocio(429, 'USUARIO_BLOQUEADO', `Hubo ${INTENTOS_PARA_BLOQUEO} intentos fallidos seguidos. Por seguridad, probá de nuevo en ${minutos === 1 ? '1 minuto' : `${minutos} minutos`}.`);
};

/**
 * Un intento fallido más. Al llegar a `INTENTOS_PARA_BLOQUEO` seguidos, el
 * Mozo o el Cocinero queda bloqueado hasta que el gerente le restablezca el
 * PIN; quien tiene el rol Gerente queda bloqueado un tiempo (DV-13). Queda
 * auditado.
 */
async function contarFallido(db: Db, usuarioId: number): Promise<void> {
  await db.transaction().execute(async (trx) => {
    // El incremento lo hace la base, en una sola sentencia: dos fallidos a la vez cuentan dos.
    await trx
      .updateTable('usuario')
      .set((eb) => ({ intentos_fallidos: eb('intentos_fallidos', '+', 1) }))
      .where('id', '=', usuarioId)
      .execute();
    const u = await trx.selectFrom('usuario').select(['intentos_fallidos']).where('id', '=', usuarioId).forUpdate().executeTakeFirstOrThrow();
    const intentos = u.intentos_fallidos;
    if (intentos < INTENTOS_PARA_BLOQUEO) return;
    const gerente = (await rolesDeUsuario(trx, usuarioId)).includes('GERENTE');
    if (gerente) {
      const hasta = new Date(Date.now() + MINUTOS_BLOQUEO_GERENTE * 60_000);
      await trx.updateTable('usuario').set({ intentos_fallidos: 0, bloqueado_hasta: hasta }).where('id', '=', usuarioId).execute();
      await auditar(trx, { usuarioId: null, rolActivo: null }, { operacion: 'BLOQUEO_USUARIO', entidad: 'usuario', entidadId: usuarioId, despues: { hasta: hasta.toISOString(), intentos } });
    } else {
      await trx.updateTable('usuario').set({ intentos_fallidos: intentos, bloqueado: 1 }).where('id', '=', usuarioId).execute();
      await auditar(trx, { usuarioId: null, rolActivo: null }, { operacion: 'BLOQUEO_USUARIO', entidad: 'usuario', entidadId: usuarioId, despues: { bloqueado: true, intentos } });
    }
  });
}

export async function salir(db: Db, s: SesionActual): Promise<void> {
  await cerrarSesion(db, s.id, 'SALIDA', autorDe(s));
}

/** CU-01 paso 3 y CU-02: elegir o cambiar el rol activo, entre los asignados. */
export async function elegirRol(db: Db, s: SesionActual, rol: Rol): Promise<SesionActual> {
  if (!s.roles.includes(rol)) throw new ErrorNegocio(403, 'ROL_NO_ASIGNADO', 'No tenés ese rol asignado.');
  if (s.rolActivo === rol) return s;
  await db.transaction().execute(async (trx) => {
    await trx.updateTable('sesion').set({ rol_activo: rol }).where('id', '=', s.id).execute();
    await auditar(trx, { usuarioId: s.usuarioId, rolActivo: rol }, {
      operacion: s.rolActivo ? 'CAMBIO_ROL' : 'ELECCION_ROL',
      entidad: 'sesion',
      entidadId: s.id,
      antes: s.rolActivo ? { rol_activo: s.rolActivo } : null,
      despues: { rol_activo: rol },
    });
  });
  return { ...s, rolActivo: rol };
}

/**
 * Elegir la contraseña propia (CU-01 2b) o cambiarla (RF-ACC-07). Con una
 * temporal no hace falta escribir la actual: la sesión ya la validó.
 */
export async function cambiarContrasena(db: Db, s: SesionActual, datos: { actual?: string | undefined; nueva: string }): Promise<SesionActual> {
  const u = await db.selectFrom('usuario').select(['contrasena_hash', 'contrasena_temporal']).where('id', '=', s.usuarioId).executeTakeFirstOrThrow();
  const temporal = u.contrasena_temporal === 1;
  if (!temporal) {
    if (!datos.actual || !(await verificarContrasena(datos.actual, u.contrasena_hash))) {
      throw new ErrorNegocio(422, 'CONTRASENA_ACTUAL_INCORRECTA', 'El PIN actual no es correcto.', { campo: 'actual' });
    }
  }
  if (await verificarContrasena(datos.nueva, u.contrasena_hash)) {
    const mensaje = temporal ? 'Tiene que ser distinto del PIN temporal que te dieron.' : 'Tiene que ser distinto del actual.';
    throw new ErrorNegocio(422, 'CONTRASENA_REPETIDA', mensaje, { campo: 'nueva' });
  }
  const hash = await hashearContrasena(datos.nueva);
  await db.transaction().execute(async (trx) => {
    await trx.updateTable('usuario').set({ contrasena_hash: hash, contrasena_temporal: 0 }).where('id', '=', s.usuarioId).execute();
    await auditar(trx, autorDe(s), { operacion: temporal ? 'ELECCION_CONTRASENA' : 'CAMBIO_CONTRASENA', entidad: 'usuario', entidadId: s.usuarioId });
  });
  return { ...s, debeCambiarContrasena: false };
}

// ---------------------------------------------------------------- Usuarios (CU-03)

export async function listarUsuarios(db: Db): Promise<UsuarioListado[]> {
  const usuarios = await db.selectFrom('usuario').select(['id', 'nombre', 'nombre_usuario', 'activo', 'contrasena_temporal', 'bloqueado', 'bloqueado_hasta']).orderBy('nombre').execute();
  const roles = await db.selectFrom('usuario_rol').innerJoin('rol', 'rol.codigo', 'usuario_rol.rol').select(['usuario_rol.usuario_id', 'usuario_rol.rol']).orderBy('rol.orden').execute();
  return usuarios.map((u) => ({
    id: u.id,
    nombre: u.nombre,
    nombreUsuario: u.nombre_usuario,
    roles: roles.filter((r) => r.usuario_id === u.id).map((r) => r.rol).filter(esRol),
    activo: u.activo === 1,
    debeCambiarContrasena: u.contrasena_temporal === 1,
    bloqueado: u.bloqueado === 1 || (u.bloqueado_hasta !== null && u.bloqueado_hasta > new Date()),
  }));
}

const usuarioExistente = (nombreUsuario: string) =>
  new ErrorNegocio(409, 'USUARIO_EXISTENTE', `Ya hay un usuario "${nombreUsuario}". Elegí otro.`, { campo: 'nombreUsuario' });

const ultimoGerente = () =>
  new ErrorNegocio(
    422,
    'ULTIMO_GERENTE',
    'Es el único gerente activo: no se le puede quitar el rol Gerente ni desactivarlo. Primero hay que darle el rol a otra persona.',
  );

/**
 * Bloquea los gerentes activos y dice si `usuarioId` es el único (regla de
 * CU-03). Se bloquean en orden de id, para que dos cambios a la vez no dejen
 * el sistema sin gerente.
 */
async function esUltimoGerenteActivo(trx: Trx, usuarioId: number): Promise<boolean> {
  const gerentes = await trx
    .selectFrom('usuario')
    .innerJoin('usuario_rol', 'usuario_rol.usuario_id', 'usuario.id')
    .select('usuario.id')
    .where('usuario_rol.rol', '=', 'GERENTE')
    .where('usuario.activo', '=', 1)
    .orderBy('usuario.id')
    .forUpdate()
    .execute();
  return gerentes.length === 1 && gerentes[0]!.id === usuarioId;
}

async function usuarioBloqueado(trx: Trx, id: number) {
  const u = await trx.selectFrom('usuario').selectAll().where('id', '=', id).forUpdate().executeTakeFirst();
  if (!u) throw noEncontrado('el usuario');
  return u;
}

export async function crearUsuario(
  db: Db,
  autor: Autor,
  datos: { nombre: string; nombreUsuario: string; roles: Rol[]; contrasenaTemporal: string },
): Promise<UsuarioListado> {
  const hash = await hashearContrasena(datos.contrasenaTemporal);
  try {
    return await db.transaction().execute(async (trx) => {
      const r = await trx
        .insertInto('usuario')
        .values({ nombre: datos.nombre, nombre_usuario: datos.nombreUsuario, contrasena_hash: hash, contrasena_temporal: 1, activo: 1, creado_en: new Date() })
        .executeTakeFirstOrThrow();
      const id = Number(r.insertId);
      await trx.insertInto('usuario_rol').values(datos.roles.map((rol) => ({ usuario_id: id, rol }))).execute();
      await auditar(trx, autor, {
        operacion: 'ALTA_USUARIO',
        entidad: 'usuario',
        entidadId: id,
        despues: { nombre: datos.nombre, nombre_usuario: datos.nombreUsuario, roles: datos.roles },
      });
      return { id, nombre: datos.nombre, nombreUsuario: datos.nombreUsuario, roles: datos.roles, activo: true, debeCambiarContrasena: true, bloqueado: false };
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'usuario_nombre_usuario')) throw usuarioExistente(datos.nombreUsuario);
    throw e;
  }
}

export async function editarUsuario(db: Db, autor: Autor, id: number, datos: { nombre: string; nombreUsuario: string; roles: Rol[] }): Promise<void> {
  try {
    await db.transaction().execute(async (trx) => {
      const u = await usuarioBloqueado(trx, id);
      const rolesAntes = (await trx.selectFrom('usuario_rol').select('rol').where('usuario_id', '=', id).execute()).map((r) => r.rol).filter(esRol);
      const quitaGerente = rolesAntes.includes('GERENTE') && !datos.roles.includes('GERENTE');
      if (quitaGerente && u.activo === 1 && (await esUltimoGerenteActivo(trx, id))) throw ultimoGerente();

      await trx.updateTable('usuario').set({ nombre: datos.nombre, nombre_usuario: datos.nombreUsuario }).where('id', '=', id).execute();
      const quitar = rolesAntes.filter((r) => !datos.roles.includes(r));
      const agregar = datos.roles.filter((r) => !rolesAntes.includes(r));
      if (quitar.length) await trx.deleteFrom('usuario_rol').where('usuario_id', '=', id).where('rol', 'in', quitar).execute();
      if (agregar.length) await trx.insertInto('usuario_rol').values(agregar.map((rol) => ({ usuario_id: id, rol }))).execute();

      const d = diferencias(
        { nombre: u.nombre, nombre_usuario: u.nombre_usuario, roles: rolesAntes },
        { nombre: datos.nombre, nombre_usuario: datos.nombreUsuario, roles: datos.roles },
      );
      if (Object.keys(d.despues).length > 0) {
        await auditar(trx, autor, { operacion: 'EDICION_USUARIO', entidad: 'usuario', entidadId: id, antes: d.antes, despues: d.despues });
      }
    });
  } catch (e) {
    if (esClaveDuplicada(e, 'usuario_nombre_usuario')) throw usuarioExistente(datos.nombreUsuario);
    throw e;
  }
}

/** CU-03 2b: el gerente le asigna un PIN temporal nuevo. También lo desbloquea (pedido del dueño 5). */
export async function restablecerContrasena(db: Db, autor: Autor, id: number, contrasenaTemporal: string): Promise<void> {
  const hash = await hashearContrasena(contrasenaTemporal);
  await db.transaction().execute(async (trx) => {
    const u = await usuarioBloqueado(trx, id);
    await trx.updateTable('usuario').set({ contrasena_hash: hash, contrasena_temporal: 1, intentos_fallidos: 0, bloqueado: 0, bloqueado_hasta: null }).where('id', '=', id).execute();
    await auditar(trx, autor, { operacion: 'RESTABLECER_CONTRASENA', entidad: 'usuario', entidadId: id, ...(u.bloqueado === 1 || u.bloqueado_hasta ? { antes: { bloqueado: true }, despues: { bloqueado: false } } : {}) });
  });
}

/** CU-03 2a: no puede entrar más; si tenía sesión abierta, se cierra. */
export async function desactivarUsuario(db: Db, autor: Autor, id: number): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const u = await usuarioBloqueado(trx, id);
    if (u.activo === 0) return;
    if (await esUltimoGerenteActivo(trx, id)) throw ultimoGerente();
    await trx.updateTable('usuario').set({ activo: 0 }).where('id', '=', id).execute();
    const abiertas = await trx.selectFrom('sesion').select(['id', 'rol_activo']).where('usuario_id', '=', id).where('cerrada_en', 'is', null).execute();
    if (abiertas.length) {
      await trx
        .updateTable('sesion')
        .set({ cerrada_en: new Date(), motivo_cierre: 'USUARIO_DESACTIVADO' })
        .where('id', 'in', abiertas.map((s) => s.id))
        .execute();
    }
    await auditar(trx, autor, {
      operacion: 'DESACTIVAR_USUARIO',
      entidad: 'usuario',
      entidadId: id,
      antes: { activo: true },
      despues: { activo: false, sesiones_cerradas: abiertas.length },
    });
  });
}

/** CU-03 2c (D-6): vuelve a entrar con su contraseña anterior. */
export async function reactivarUsuario(db: Db, autor: Autor, id: number): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const u = await usuarioBloqueado(trx, id);
    if (u.activo === 1) return;
    await trx.updateTable('usuario').set({ activo: 1 }).where('id', '=', id).execute();
    await auditar(trx, autor, { operacion: 'REACTIVAR_USUARIO', entidad: 'usuario', entidadId: id, antes: { activo: false }, despues: { activo: true } });
  });
}
