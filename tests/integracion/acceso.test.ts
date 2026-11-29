import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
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
  return gerente.post('/api/usuarios', { contrasenaTemporal: 'temporal-123', ...datos });
}

/** Un usuario creado por el gerente, que ya eligió su contraseña. */
async function usuarioListo(nombreUsuario: string, roles: string[]) {
  const c = await crearUsuario({ nombre: nombreUsuario, nombreUsuario, roles });
  expect(c.status).toBe(201);
  const n = new Navegador(app.url);
  expect((await n.ingresar(nombreUsuario, 'temporal-123')).status).toBe(201);
  expect((await n.post('/api/sesion/contrasena', { nueva: `${nombreUsuario}-propia` })).status).toBe(200);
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
    const igual = await n.post('/api/sesion/contrasena', { nueva: CONTRASENA_GERENTE_DESARROLLO });
    expect(igual.status).toBe(422);
    expect(igual.json.codigo).toBe('CONTRASENA_REPETIDA');

    const ok = await n.post('/api/sesion/contrasena', { nueva: 'gerente-propia-1' });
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

  it('rechaza espacios, falta de roles y contraseña temporal corta (3b, 3c, 3d)', async () => {
    const espacios = await crearUsuario({ nombre: 'Juan', nombreUsuario: 'juan perez', roles: ['MOZO'] });
    expect(espacios.json.datos.campos.nombreUsuario).toMatch(/Sin espacios/);
    const sinRoles = await crearUsuario({ nombre: 'Juan', nombreUsuario: 'juanp', roles: [] });
    expect(sinRoles.json.datos.campos.roles).toMatch(/al menos un rol/);
    const corta = await crearUsuario({ nombre: 'Juan', nombreUsuario: 'juanp', roles: ['MOZO'], contrasenaTemporal: '1234567' });
    expect(corta.json.datos.campos.contrasenaTemporal).toMatch(/8 caracteres/);
  });

  it('la auditoría registra el alta sin la contraseña', async () => {
    const filas = await app.db.selectFrom('auditoria').selectAll().where('operacion', '=', 'ALTA_USUARIO').execute();
    expect(filas.length).toBeGreaterThan(0);
    for (const f of filas) {
      expect(f.despues).toMatchObject({ roles: expect.any(Array) });
      expect(JSON.stringify(f.despues)).not.toMatch(/temporal-123|contrasena/);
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
    expect((await new Navegador(app.url).ingresar('diego', 'diego-propia')).status).toBe(401);

    expect((await gerente.post(`/api/usuarios/${id}/reactivar`)).status).toBe(204);
    expect((await new Navegador(app.url).ingresar('diego', 'diego-propia')).status).toBe(201);
  });

  it('restablecer la contraseña la vuelve temporal (2b)', async () => {
    const { id } = await usuarioListo('rosa', ['COCINERO']);
    expect((await gerente.post(`/api/usuarios/${id}/contrasena`, { contrasenaTemporal: 'malta4821' })).status).toBe(204);
    const n = new Navegador(app.url);
    const r = await n.ingresar('rosa', 'malta4821');
    expect(r.json.debeCambiarContrasena).toBe(true);
    expect((await n.ingresar('rosa', 'rosa-propia')).status).toBe(401);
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
    expect((await n.post('/api/sesion/contrasena', { nueva: 'lucas-nueva-1' })).json.codigo).toBe('CONTRASENA_ACTUAL_INCORRECTA');
    expect((await n.post('/api/sesion/contrasena', { actual: 'mal', nueva: 'lucas-nueva-1' })).json.codigo).toBe('CONTRASENA_ACTUAL_INCORRECTA');
    expect((await n.post('/api/sesion/contrasena', { actual: 'lucas-propia', nueva: 'lucas-nueva-1' })).status).toBe(200);
    expect((await new Navegador(app.url).ingresar('lucas', 'lucas-nueva-1')).status).toBe(201);
  });
});

describe('sesiones (05 §8)', () => {
  it('un ingreso nuevo en el mismo navegador cierra la sesión anterior (RN-19)', async () => {
    const tablet = new Navegador(app.url);
    await tablet.ingresar('diego', 'diego-propia');
    const anterior = tablet.cookie;
    await tablet.ingresar('sofi', 'sofi-propia');
    const otro = new Navegador(app.url);
    otro.cookie = anterior;
    expect((await otro.get('/api/sesion')).status).toBe(401);
    expect((await tablet.get('/api/sesion')).json.usuario.nombreUsuario).toBe('sofi');
  });

  it('salir cierra la sesión', async () => {
    const n = new Navegador(app.url);
    await n.ingresar('diego', 'diego-propia');
    expect((await n.delete('/api/sesion')).status).toBe(204);
    expect((await n.get('/api/sesion')).status).toBe(401);
  });

  it('se cierra por inactividad, y la consulta automática no cuenta como actividad (RF-ACC-08)', async () => {
    const n = new Navegador(app.url);
    await n.ingresar('diego', 'diego-propia');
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
    expect((await n.ingresar('lucas', 'lucas-nueva-1')).status).toBe(201);
    await sql`DELETE FROM intento_login`.execute(app.db);
  });

  it('después de 5 intentos fallidos en 15 minutos, espera aunque la contraseña sea la correcta', async () => {
    const n = new Navegador(app.url);
    for (let i = 0; i < 5; i++) expect((await n.ingresar('lucas', 'incorrecta')).status).toBe(401);
    const r = await n.ingresar('lucas', 'lucas-nueva-1');
    expect(r.status).toBe(429);
    expect(r.json.codigo).toBe('DEMASIADOS_INTENTOS');
    await sql`DELETE FROM intento_login`.execute(app.db);
  });

  it('en la base solo se guarda el hash del token, nunca el token', async () => {
    const n = new Navegador(app.url);
    await n.ingresar('diego', 'diego-propia');
    const token = decodeURIComponent(n.cookie!.split('=')[1]!);
    const filas = await app.db.selectFrom('sesion').select('token_hash').execute();
    expect(filas.some((f) => f.token_hash === token)).toBe(false);
    expect(filas.every((f) => /^[0-9a-f]{64}$/.test(f.token_hash))).toBe(true);
  });
});
