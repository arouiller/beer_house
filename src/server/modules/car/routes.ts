import { Router } from 'express';
import type { Kysely } from 'kysely';
import { z } from 'zod';
import { esquemaCategoria, esquemaProducto } from '../../../shared/carta.js';
import type { BaseDatos } from '../../db/esquema.js';
import { idDeRuta, validar } from '../../http/validar.js';
import { autorDe } from '../acc/service.js';
import { requierePermiso } from '../acc/sesiones.js';
import * as car from './service.js';

/** Carta (módulo CAR): CU-04 (solo Gerente) y CU-05 (Gerente, Barman y Cocinero). */
export function rutasCarta(db: Kysely<BaseDatos>): Router {
  const r = Router();
  const gerente = requierePermiso('GESTIONAR_CARTA');
  const disponibilidad = requierePermiso('CAMBIAR_DISPONIBILIDAD');

  r.get('/api/carta', gerente, async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await car.cartaGerente(db));
  });

  r.post('/api/carta/categorias', gerente, async (req, res) => {
    const datos = validar(esquemaCategoria, req.body);
    res.status(201).json({ id: await car.crearCategoria(db, autorDe(req.sesion!), datos) });
  });

  r.put('/api/carta/categorias/:id', gerente, async (req, res) => {
    const datos = validar(esquemaCategoria, req.body);
    await car.editarCategoria(db, autorDe(req.sesion!), idDeRuta(req.params.id), datos);
    res.status(204).end();
  });

  r.post('/api/carta/categorias/:id/mover', gerente, async (req, res) => {
    const { direccion } = validar(z.object({ direccion: z.enum(['subir', 'bajar']) }), req.body);
    await car.moverCategoria(db, autorDe(req.sesion!), idDeRuta(req.params.id), direccion);
    res.status(204).end();
  });

  r.post('/api/carta/productos', gerente, async (req, res) => {
    const datos = validar(esquemaProducto, req.body);
    res.status(201).json({ id: await car.crearProducto(db, autorDe(req.sesion!), datos) });
  });

  r.put('/api/carta/productos/:id', gerente, async (req, res) => {
    const datos = validar(esquemaProducto, req.body);
    await car.editarProducto(db, autorDe(req.sesion!), idDeRuta(req.params.id), datos);
    res.status(204).end();
  });

  // ----- Disponibilidad (CU-05)

  r.get('/api/disponibilidad', disponibilidad, async (req, res) => {
    res.set('Cache-Control', 'no-store').json(await car.disponibilidad(db, req.sesion!.rolActivo!));
  });

  const cuerpoDisponible = z.object({ disponible: z.boolean() });

  r.put('/api/disponibilidad/productos/:id', disponibilidad, async (req, res) => {
    const { disponible } = validar(cuerpoDisponible, req.body);
    const s = req.sesion!;
    await car.marcarProducto(db, { usuarioId: s.usuarioId, rolActivo: s.rolActivo! }, idDeRuta(req.params.id), disponible);
    res.status(204).end();
  });

  r.put('/api/disponibilidad/presentaciones/:id', disponibilidad, async (req, res) => {
    const { disponible } = validar(cuerpoDisponible, req.body);
    const s = req.sesion!;
    await car.marcarPresentacion(db, { usuarioId: s.usuarioId, rolActivo: s.rolActivo! }, idDeRuta(req.params.id), disponible);
    res.status(204).end();
  });

  return r;
}
