import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hashearContrasena } from '../../src/server/seguridad/contrasenas.js';
import { CONTRASENA_GERENTE_DESARROLLO, gerenteListo, levantarApp, Navegador, type AppPrueba } from '../ayudas/app.js';

let app: AppPrueba;
let gerente: Navegador;

beforeAll(async () => {
  app = await levantarApp('desarrollo');
});
afterAll(async () => {
  await app.cerrar();
});

async function crearUsuario(datos: { nombre: string; nombreUsuario: string; roles: string[]; contrasenaTemporal?: string }) {
  return gerente.post('/api/usuarios', { contrasenaTemporal: '7391', ...datos });
}

/** Un usuario creado por el gerente, que ya eligió su contraseña. */
async function usuarioListo(nombreUsuario: string, roles: string[]) {
  const c = await crearUsuario({ nombre: nombreUsuario, nombreUsuario, roles });
  expect(c.status).toBe(201);
  const n = new Navegador(app.url);
  expect((await n.ingresar(nombreUsuario, '7391')).status).toBe(201);
  expect((await n.post('/api/sesion/contrasena', { nueva: '8264' })).status).toBe(200);
  return { id: c.json.id as number, n };
}

describe('CU-01: ingreso del primer gerente con contraseña temporal', () => {
  it('con usuario o contraseña incorrectos, el mismo mensaje sin decir cuál falló (2a)', async () => {
    const n = new Navegador(app.url);
    const malaClave = await n.ingresar('gerente', 'otra-cosa');
    const noExiste = await n.ingresar('nadie', 'otra-cosa');
    expect(malaClave.status).toBe(401);
    expect(noExiste.status).toBe(401);
    expect(malaClave.json.mensaje).toBe(noExiste.json.mensaje);
    expect(malaClave.json.codigo).toBe('CREDENCIALES_INVALIDAS');
  });

  it('entra sin distinguir mayúsculas, debe elegir su contraseña y no puede operar antes (2b, RF-ACC-09)', async () => {
    const n = new Navegador(app.url);
    const r = await n.ingresar('  GERENTE ', CONTRASENA_GERENTE_DESARROLLO);
    expect(r.status).toBe(201);
    expect(r.json.debeCambiarContrasena).toBe(true);
    expect(r.json.rolActivo).toBe('GERENTE'); // un solo rol: se asigna sin preguntar (3a)

    const bloqueada = await n.get('/api/usuarios');
    expect(bloqueada.status).toBe(403);
    expect(bloqueada.json.codigo).toBe('CAMBIO_CONTRASENA_REQUERIDO');

    expect((await n.post('/api/sesion/contrasena', { nueva: 'corta' })).json.codigo).toBe('FORMATO_INVALIDO');
    // Desde el pedido del dueño 5, la clave es un PIN: solo números, al menos 4.
    expect((await n.post('/api/sesion/contrasena', { nueva: CONTRASENA_GERENTE_DESARROLLO })).json.mensaje).toBe('Solo números.');
    expect((await n.post('/api/sesion/contrasena', { nueva: '123' })).json.mensaje).toBe('Tiene que tener al menos 4 números.');

    const ok = await n.post('/api/sesion/contrasena', { nueva: '4826' });
    expect(ok.status).toBe(200);
    expect(ok.json.debeCambiarContrasena).toBe(false);
    expect((await n.get('/api/usuarios')).status).toBe(200);
    gerente = n;
  });
});

describe('CU-03: gestionar usuarios', () => {
  it('crea un usuario con el nombre de usuario en minúsculas, que debe elegir su contraseña', async () => {
    const r = await crearUsuario({ nombre: 'Martín Ríos', nombreUsuario: 'Martin', roles: ['MOZO'] });
    expect(r.status).toBe(201);
    expect(r.json).toMatchObject({ nombreUsuario: 'martin', roles: ['MOZO'], activo: true, debeCambiarContrasena: true });
  });

  it('rechaza un nombre de usuario repetido sin distinguir mayúsculas (3a, D-7)', async () => {
    const r = await crearUsuario({ nombre: 'Otro Martín', nombreUsuario: 'MARTIN', roles: ['MOZO'] });
    expect(r.status).toBe(409);
    expect(r.json.codigo).toBe('USUARIO_EXISTENTE');
  });

  it('rechaza espacios, falta de roles y PIN temporal corto (3b, 3c, 3d)', async () => {
    const espacios = await crearUsuario({ nombre: 'Juan', nombreUsuario: 'juan perez', roles: ['MOZO'] });
    expect(espacios.json.datos.campos.nombreUsuario).toMatch(/Sin espacios/);
    const sinRoles = await crearUsuario({ nombre: 'Juan', nombreUsuario: 'juanp', roles: [] });
    expect(sinRoles.json.datos.campos.roles).toMatch(/al menos un rol/);
    const corta = await crearUsuario({ nombre: 'Juan', nombreUsuario: 'juanp', roles: ['MOZO'], contrasenaTemporal: '123' });
    expect(corta.json.datos.campos.contrasenaTemporal).toMatch(/al menos 4 números/);
  });

  it('la auditoría registra el alta sin la contraseña', async () => {
    const filas = await app.db.selectFrom('auditoria').selectAll().where('operacion', '=', 'ALTA_USUARIO').execute();
    expect(filas.length).toBeGreaterThan(0);
    for (const f of filas) {
      expect(f.despues).toMatchObject({ roles: expect.any(Array) });
      expect(JSON.stringify(f.despues)).not.toMatch(/7391|contrasena/);
      expect(f.usuario_id).not.toBeNull();
      expect(f.rol_activo).toBe('GERENTE');
    }
  });

  it('no deja quitarle el rol ni desactivar al último gerente activo', async () => {
    const lista = (await gerente.get('/api/usuarios')).json as { id: number; nombreUsuario: string }[];
    const yo = lista.find((u) => u.nombreUsuario === 'gerente')!;
    const quitar = await gerente.put(`/api/usuarios/${yo.id}`, { nombre: 'Gerente', nombreUsuario: 'gerente', roles: ['MOZO'] });
    expect(quitar.status).toBe(422);
    expect(quitar.json.codigo).toBe('ULTIMO_GERENTE');
    expect((await gerente.post(`/api/usuarios/${yo.id}/desactivar`)).json.codigo).toBe('ULTIMO_GERENTE');
  });

  it('con un segundo gerente, sí se puede (regla de CU-03)', async () => {
    const otra = await crearUsuario({ nombre: 'Ana Benítez', nombreUsuario: 'ana', roles: ['GERENTE', 'MOZO'] });
    expect(otra.status).toBe(201);
    expect((await gerente.put(`/api/usuarios/${otra.json.id}`, { nombre: 'Ana Benítez', nombreUsuario: 'ana', roles: ['MOZO'] })).status).toBe(204);
    // Vuelve a ser la única: no se puede desactivar al gerente original.
    const lista = (await gerente.get('/api/usuarios')).json as { id: number; nombreUsuario: string }[];
    const yo = lista.find((u) => u.nombreUsuario === 'gerente')!;
    expect((await gerente.post(`/api/usuarios/${yo.id}/desactivar`)).status).toBe(422);
  });

  it('desactivar cierra la sesión abierta y no deja volver a entrar; reactivar devuelve el acceso con la contraseña anterior (2a, 2c)', async () => {
    const { id, n } = await usuarioListo('diego', ['MOZO']);
    expect((await n.get('/api/sesion')).status).toBe(200);

    expect((await gerente.post(`/api/usuarios/${id}/desactivar`)).status).toBe(204);
    expect((await n.get('/api/sesion')).status).toBe(401);
    expect((await new Navegador(app.url).ingresar('diego', '8264')).status).toBe(401);

    expect((await gerente.post(`/api/usuarios/${id}/reactivar`)).status).toBe(204);
    expect((await new Navegador(app.url).ingresar('diego', '8264')).status).toBe(201);
  });

  it('restablecer la contraseña la vuelve temporal (2b)', async () => {
    const { id } = await usuarioListo('rosa', ['COCINERO']);
    expect((await gerente.post(`/api/usuarios/${id}/contrasena`, { contrasenaTemporal: '4821' })).status).toBe(204);
    const n = new Navegador(app.url);
    const r = await n.ingresar('rosa', '4821');
    expect(r.json.debeCambiarContrasena).toBe(true);
    const igual = await n.post('/api/sesion/contrasena', { nueva: '4821' });
    expect(igual.json.codigo).toBe('CONTRASENA_REPETIDA');
    expect(igual.json.mensaje).toBe('Tiene que ser distinto del PIN temporal que te dieron.');
    expect((await n.ingresar('rosa', '8264')).status).toBe(401);
  });
});

describe('CU-01 y CU-02: roles', () => {
  it('con varios roles elige uno, y solo puede lo que permite el rol activo (RF-ACC-05)', async () => {
    const { n } = await usuarioListo('sofi', ['MOZO', 'COCINERO']);
    const estado = await n.get('/api/sesion');
    expect(estado.json.rolActivo).toBeNull();
    expect((await n.get('/api/usuarios')).json.codigo).toBe('ROL_NO_ELEGIDO');

    expect((await n.post('/api/sesion/rol', { rol: 'GERENTE' })).json.codigo).toBe('ROL_NO_ASIGNADO');
    expect((await n.post('/api/sesion/rol', { rol: 'COCINERO' })).json.rolActivo).toBe('COCINERO');
    expect((await n.get('/api/usuarios')).json.codigo).toBe('SIN_PERMISO');

    // Cambia de rol sin cerrar sesión, y queda auditado.
    expect((await n.post('/api/sesion/rol', { rol: 'MOZO' })).json.rolActivo).toBe('MOZO');
    const cambio = await app.db.selectFrom('auditoria').selectAll().where('operacion', '=', 'CAMBIO_ROL').orderBy('id', 'desc').executeTakeFirstOrThrow();
    expect(cambio.rol_activo).toBe('MOZO');
  });

  it('si el gerente le quita el rol activo, tiene que volver a elegir', async () => {
    const { id, n } = await usuarioListo('joaco', ['GERENTE', 'MOZO', 'COCINERO']);
    await n.post('/api/sesion/rol', { rol: 'COCINERO' });
    await gerente.put(`/api/usuarios/${id}`, { nombre: 'joaco', nombreUsuario: 'joaco', roles: ['GERENTE', 'MOZO'] });
    expect((await n.get('/api/sesion')).json.rolActivo).toBeNull();
  });

  it('cambiar la contraseña propia pide la actual (RF-ACC-07)', async () => {
    const { n } = await usuarioListo('lucas', ['MOZO']);
    expect((await n.post('/api/sesion/contrasena', { nueva: '5937' })).json.codigo).toBe('CONTRASENA_ACTUAL_INCORRECTA');
    expect((await n.post('/api/sesion/contrasena', { actual: 'mal', nueva: '5937' })).json.codigo).toBe('CONTRASENA_ACTUAL_INCORRECTA');
    expect((await n.post('/api/sesion/contrasena', { actual: '8264', nueva: '5937' })).status).toBe(200);
    expect((await new Navegador(app.url).ingresar('lucas', '5937')).status).toBe(201);
  });
});

describe('sesiones (05 §8)', () => {
  it('un ingreso nuevo en el mismo navegador cierra la sesión anterior (RN-19)', async () => {
    const tablet = new Navegador(app.url);
    await tablet.ingresar('diego', '8264');
    const anterior = tablet.cookie;
    await tablet.ingresar('sofi', '8264');
    const otro = new Navegador(app.url);
    otro.cookie = anterior;
    expect((await otro.get('/api/sesion')).status).toBe(401);
    expect((await tablet.get('/api/sesion')).json.usuario.nombreUsuario).toBe('sofi');
  });

  it('salir cierra la sesión', async () => {
    const n = new Navegador(app.url);
    await n.ingresar('diego', '8264');
    expect((await n.delete('/api/sesion')).status).toBe(204);
    expect((await n.get('/api/sesion')).status).toBe(401);
  });

  it('se cierra por inactividad, y la consulta automática no cuenta como actividad (RF-ACC-08)', async () => {
    const n = new Navegador(app.url);
    await n.ingresar('diego', '8264');
    const hace = (min: number) => new Date(Date.now() - min * 60_000);
    const sesion = await app.db.selectFrom('sesion').select('id').where('cerrada_en', 'is', null).orderBy('id', 'desc').executeTakeFirstOrThrow();

    await app.db.updateTable('sesion').set({ ultimo_uso_en: hace(10) }).where('id', '=', sesion.id).execute();
    await n.get('/api/sesion', { 'X-Actualizacion-Automatica': '1' });
    const trasAutomatica = await app.db.selectFrom('sesion').select('ultimo_uso_en').where('id', '=', sesion.id).executeTakeFirstOrThrow();
    expect(trasAutomatica.ultimo_uso_en.getTime()).toBeLessThan(hace(9).getTime());

    await app.db.updateTable('sesion').set({ ultimo_uso_en: hace(361) }).where('id', '=', sesion.id).execute();
    const r = await n.get('/api/sesion');
    expect(r.status).toBe(401);
    expect(r.json.codigo).toBe('SESION_VENCIDA');
    const cerrada = await app.db.selectFrom('sesion').select('motivo_cierre').where('id', '=', sesion.id).executeTakeFirstOrThrow();
    expect(cerrada.motivo_cierre).toBe('INACTIVIDAD');
  });

  it('errores de tipeo de distintas personas, desde la misma IP del local, no bloquean a los demás', async () => {
    await sql`DELETE FROM intento_login`.execute(app.db);
    const n = new Navegador(app.url);
    for (const u of ['diego', 'sofi', 'rosa', 'joaco', 'martin', 'ana']) expect((await n.ingresar(u, 'mal-tipeada')).status).toBe(401);
    expect((await n.ingresar('lucas', '5937')).status).toBe(201);
    await sql`DELETE FROM intento_login`.execute(app.db);
  });

  it('después de 5 intentos fallidos en 15 minutos, espera aunque la contraseña sea la correcta', async () => {
    const n = new Navegador(app.url);
    for (let i = 0; i < 5; i++) expect((await n.ingresar('lucas', 'incorrecta')).status).toBe(401);
    const r = await n.ingresar('lucas', '5937');
    expect(r.status).toBe(429);
    expect(r.json.codigo).toBe('DEMASIADOS_INTENTOS');
    await sql`DELETE FROM intento_login`.execute(app.db);
  });

  it('en la base solo se guarda el hash del token, nunca el token', async () => {
    const n = new Navegador(app.url);
    await n.ingresar('diego', '8264');
    const token = decodeURIComponent(n.cookie!.split('=')[1]!);
    const filas = await app.db.selectFrom('sesion').select('token_hash').execute();
    expect(filas.some((f) => f.token_hash === token)).toBe(false);
    expect(filas.every((f) => /^[0-9a-f]{64}$/.test(f.token_hash))).toBe(true);
  });
});

describe('PIN y bloqueo (pedido del dueño 5)', () => {
  /** Un intento fallido, sin el límite por 15 minutos (como si pasara el tiempo entre intentos). */
  async function fallar(nombreUsuario: string) {
    await app.db.deleteFrom('intento_login').execute();
    return new Navegador(app.url).ingresar(nombreUsuario, '0000');
  }

  it('quien tiene una contraseña con letras, de antes del PIN, entra una vez con ella y elige su PIN', async () => {
    const { id } = await usuarioListo('veterano', ['MOZO']);
    await app.db.updateTable('usuario').set({ contrasena_hash: await hashearContrasena('clave-vieja-1'), contrasena_temporal: 0 }).where('id', '=', id).execute();
    const n = new Navegador(app.url);
    const r = await n.ingresar('veterano', 'clave-vieja-1');
    expect(r.status).toBe(201);
    expect(r.json.debeCambiarContrasena).toBe(true);
    expect((await n.post('/api/sesion/contrasena', { nueva: '6152' })).status).toBe(200);
    expect((await new Navegador(app.url).ingresar('veterano', '6152')).json.debeCambiarContrasena).toBe(false);
  });

  it('un Mozo queda bloqueado a los 10 fallidos seguidos, aunque después ponga bien el PIN, hasta que el gerente se lo restablece', async () => {
    const { id } = await usuarioListo('tito', ['MOZO']);
    // Un ingreso correcto vuelve a cero la cuenta.
    for (let i = 0; i < 9; i++) expect((await fallar('tito')).json.codigo).toBe('CREDENCIALES_INVALIDAS');
    expect((await new Navegador(app.url).ingresar('tito', '8264')).status).toBe(201);
    for (let i = 0; i < 9; i++) await fallar('tito');
    expect((await fallar('tito')).json.codigo).toBe('CREDENCIALES_INVALIDAS');

    const r = await new Navegador(app.url).ingresar('tito', '8264');
    expect(r.status).toBe(429);
    expect(r.json.codigo).toBe('USUARIO_BLOQUEADO');
    expect(r.json.mensaje).toBe('Tu usuario quedó bloqueado por 10 intentos fallidos seguidos. Pedile al gerente que te restablezca el PIN.');
    expect((await gerente.get('/api/usuarios')).json.find((u: { id: number }) => u.id === id).bloqueado).toBe(true);
    const a = await app.db.selectFrom('auditoria').select('operacion').where('entidad', '=', 'usuario').where('entidad_id', '=', id).execute();
    expect(a.map((x) => x.operacion)).toContain('BLOQUEO_USUARIO');

    expect((await gerente.post(`/api/usuarios/${id}/contrasena`, { contrasenaTemporal: '3917' })).status).toBe(204);
    expect((await gerente.get('/api/usuarios')).json.find((u: { id: number }) => u.id === id).bloqueado).toBe(false);
    expect((await new Navegador(app.url).ingresar('tito', '3917')).status).toBe(201);
  });

  it('un gerente no queda bloqueado del todo: espera 30 minutos (DV-13)', async () => {
    const { id } = await usuarioListo('bea', ['GERENTE']);
    for (let i = 0; i < 10; i++) await fallar('bea');
    const r = await new Navegador(app.url).ingresar('bea', '8264');
    expect(r.json.codigo).toBe('USUARIO_BLOQUEADO');
    expect(r.json.mensaje).toBe('Hubo 10 intentos fallidos seguidos. Por seguridad, probá de nuevo en 30 minutos.');
    // Pasado el tiempo, entra.
    await app.db.updateTable('usuario').set({ bloqueado_hasta: new Date(Date.now() - 1000) }).where('id', '=', id).execute();
    expect((await new Navegador(app.url).ingresar('bea', '8264')).status).toBe(201);
  });

  it('dos ingresos fallidos a la vez cuentan dos (pedido del arquitecto)', async () => {
    const { id } = await usuarioListo('dupla', ['MOZO']);
    await app.db.deleteFrom('intento_login').execute();
    const r = await Promise.all([new Navegador(app.url).ingresar('dupla', '0000'), new Navegador(app.url).ingresar('dupla', '0001')]);
    expect(r.map((x) => x.json.codigo)).toEqual(['CREDENCIALES_INVALIDAS', 'CREDENCIALES_INVALIDAS']);
    const u = await app.db.selectFrom('usuario').select('intentos_fallidos').where('id', '=', id).executeTakeFirstOrThrow();
    expect(u.intentos_fallidos).toBe(2);
  });

  it('el PIN temporal que asigna el gerente también es numérico', async () => {
    const r = await crearUsuario({ nombre: 'Pepe', nombreUsuario: 'pepe', roles: ['MOZO'], contrasenaTemporal: 'malta4821' });
    expect(r.status).toBe(400);
    expect(r.json.datos.campos.contrasenaTemporal).toBe('Solo números.');
  });
});
