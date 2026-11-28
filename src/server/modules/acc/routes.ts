import { Router } from 'express';
import type { Kysely } from 'kysely';
import { z } from 'zod';
import { ROLES } from '../../../shared/permisos.js';
import { esquemaAltaUsuario, esquemaContrasena, esquemaEdicionUsuario } from '../../../shared/usuarios.js';
import type { BaseDatos } from '../../db/esquema.js';
import { idDeRuta, validar } from '../../http/validar.js';
import * as acc from './service.js';
import { borrarCookieSesion, COOKIE_SESION, leerCookie, ponerCookieSesion, requierePermiso, sesionRequerida } from './sesiones.js';

/** Acceso y usuarios (módulo ACC): CU-01, CU-02, CU-03, RF-ACC-07. */
export function rutasAcceso(db: Kysely<BaseDatos>, cookieSegura: boolean): Router {
  const r = Router();

  // ----- Sesión (CU-01, CU-02)

  r.post('/api/sesion', async (req, res) => {
    const datos = validar(z.object({ usuario: z.string().max(100), contrasena: z.string().max(200) }), req.body);
    const { token, estado } = await acc.ingresar(db, {
      nombreUsuario: datos.usuario,
      contrasena: datos.contrasena,
      ip: req.ip ?? null,
      tokenAnterior: leerCookie(req, COOKIE_SESION),
    });
    ponerCookieSesion(res, token, cookieSegura);
    res.status(201).json(estado);
  });

  r.get('/api/sesion', (req, res) => {
    const s = sesionRequerida(req, res, { permitirTemporal: true, permitirSinRol: true });
    res.set('Cache-Control', 'no-store').json(acc.estadoDe(s));
  });

  r.delete('/api/sesion', async (req, res) => {
    if (req.sesion) await acc.salir(db, req.sesion);
    borrarCookieSesion(res, cookieSegura);
    res.status(204).end();
  });

  r.post('/api/sesion/rol', async (req, res) => {
    const s = sesionRequerida(req, res, { permitirSinRol: true });
    const { rol } = validar(z.object({ rol: z.enum(ROLES) }), req.body);
    res.json(acc.estadoDe(await acc.elegirRol(db, s, rol)));
  });

  r.post('/api/sesion/contrasena', async (req, res) => {
    const s = sesionRequerida(req, res, { permitirTemporal: true, permitirSinRol: true });
    const datos = validar(z.object({ actual: z.string().max(200).optional(), nueva: esquemaContrasena }), req.body);
    res.json(acc.estadoDe(await acc.cambiarContrasena(db, s, datos)));
  });

  // ----- Usuarios (CU-03), solo Gerente

  const gerente = requierePermiso('GESTIONAR_USUARIOS');

  r.get('/api/usuarios', gerente, async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await acc.listarUsuarios(db));
  });

  r.post('/api/usuarios', gerente, async (req, res) => {
    const datos = validar(esquemaAltaUsuario, req.body);
    res.status(201).json(await acc.crearUsuario(db, acc.autorDe(req.sesion!), datos));
  });

  r.put('/api/usuarios/:id', gerente, async (req, res) => {
    const datos = validar(esquemaEdicionUsuario, req.body);
    await acc.editarUsuario(db, acc.autorDe(req.sesion!), idDeRuta(req.params.id), datos);
    res.status(204).end();
  });

  r.post('/api/usuarios/:id/contrasena', gerente, async (req, res) => {
    const { contrasenaTemporal } = validar(z.object({ contrasenaTemporal: esquemaContrasena }), req.body);
    await acc.restablecerContrasena(db, acc.autorDe(req.sesion!), idDeRuta(req.params.id), contrasenaTemporal);
    res.status(204).end();
  });

  r.post('/api/usuarios/:id/desactivar', gerente, async (req, res) => {
    await acc.desactivarUsuario(db, acc.autorDe(req.sesion!), idDeRuta(req.params.id));
    res.status(204).end();
  });

  r.post('/api/usuarios/:id/reactivar', gerente, async (req, res) => {
    await acc.reactivarUsuario(db, acc.autorDe(req.sesion!), idDeRuta(req.params.id));
    res.status(204).end();
  });

  return r;
}
