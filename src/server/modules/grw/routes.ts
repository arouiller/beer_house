import { Router, type Request, type Response } from 'express';
import type { Kysely } from 'kysely';
import { z } from 'zod';
import { puede, type Operacion } from '../../../shared/permisos.js';
import type { BaseDatos } from '../../db/esquema.js';
import { sinPermiso } from '../../errores.js';
import { idDeRuta, validar } from '../../http/validar.js';
import { requierePermiso, sesionRequerida } from '../acc/sesiones.js';
import { cliente, medios } from '../ate/routes.js';
import * as grw from './service.js';

function autor(req: Request, res: Response, operacion: Operacion) {
  const s = sesionRequerida(req, res);
  if (!puede(s.rolActivo, operacion)) throw sinPermiso();
  return { usuarioId: s.usuarioId, rolActivo: s.rolActivo! };
}

const motivo = z.string().trim().min(1, 'El motivo es obligatorio.').max(300, 'El motivo es demasiado largo.');
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida: AAAA-MM-DD.');
const ids = z.array(z.number().int().positive()).min(1, 'Elegí al menos un envase.').max(100);

/** Growlers y préstamo de envases (módulo GRW, P-26): todo lo hacen el Gerente y el Mozo (01 §4.3). */
export function rutasGrowlers(db: Kysely<BaseDatos>): Router {
  const r = Router();

  // CU-25: venta de mostrador, confirmada y cobrada de una vez.
  r.post('/api/mostrador', async (req, res) => {
    const a = autor(req, res, 'VENDER_MOSTRADOR');
    const datos = validar(
      z.object({
        clave: z.string().uuid('Clave no válida.'),
        items: z
          .array(
            z.object({
              presentacionId: z.number().int().positive(),
              cantidad: z.number().int().min(1, 'La cantidad tiene que ser al menos 1.').max(99, 'Hasta 99 por línea.'),
              prestados: z.number().int().min(0).max(99),
            }),
          )
          .min(1, 'Elegí al menos un growler.')
          .max(30),
        cliente,
        medios: medios.min(1, 'Indicá cómo paga.'),
      }),
      req.body,
    );
    const v = await grw.venderMostrador(db, a, datos);
    res.status(v.repetido ? 200 : 201).json(v);
  });

  // CU-26 y RF-GRW-07: préstamos sin devolver, o el historial de un nombre.
  r.get('/api/prestamos', requierePermiso('GESTIONAR_PRESTAMOS'), async (req, res) => {
    const { buscar } = validar(z.object({ buscar: z.string().max(80).optional() }), req.query);
    res.set('Cache-Control', 'no-store').json(await grw.listarPrestamos(db, buscar ?? null));
  });

  r.post('/api/prestamos/devolucion', async (req, res) => {
    const a = autor(req, res, 'GESTIONAR_PRESTAMOS');
    const datos = validar(z.object({ ids }), req.body);
    await grw.cerrarPrestamos(db, a, { ids: datos.ids, como: 'DEVUELTO', observacion: null });
    res.status(204).end();
  });

  r.post('/api/prestamos/perdida', async (req, res) => {
    const a = autor(req, res, 'GESTIONAR_PRESTAMOS');
    const datos = validar(
      z.object({
        ids,
        observacion: z
          .string()
          .trim()
          .max(300, 'La observación es demasiado larga.')
          .transform((v) => (v === '' ? null : v))
          .nullable()
          .default(null),
      }),
      req.body,
    );
    await grw.cerrarPrestamos(db, a, { ids: datos.ids, como: 'PERDIDO', observacion: datos.observacion });
    res.status(204).end();
  });

  r.post('/api/prestamos/:id/deshacer', async (req, res) => {
    const a = autor(req, res, 'GESTIONAR_PRESTAMOS');
    await grw.deshacerPrestamo(db, a, idDeRuta(req.params.id));
    res.status(204).end();
  });

  // CU-27: inventario de envases.
  r.get('/api/envases', requierePermiso('GESTIONAR_ENVASES'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await grw.inventarioEnvases(db));
  });

  r.post('/api/envases/movimientos', async (req, res) => {
    const a = autor(req, res, 'GESTIONAR_ENVASES');
    const datos = validar(
      z.object({ tipo: z.enum(['ALTA', 'BAJA']), cantidad: z.number().int().min(1, 'La cantidad tiene que ser mayor que cero.').max(1000, 'Hasta 1000 por vez.'), motivo, confirmaNegativo: z.boolean().default(false) }),
      req.body,
    );
    res.status(201).json(await grw.registrarMovimientoEnvases(db, a, datos));
  });

  r.post('/api/envases/movimientos/:id/anular', async (req, res) => {
    const a = autor(req, res, 'GESTIONAR_ENVASES');
    const datos = validar(z.object({ motivo }), req.body);
    res.json(await grw.anularMovimientoEnvases(db, a, idDeRuta(req.params.id), datos.motivo));
  });

  // RF-REP-10: growlers vendidos en un rango de jornadas.
  r.get('/api/reportes/growlers', requierePermiso('VER_REPORTES'), async (req, res) => {
    const { desde, hasta } = validar(z.object({ desde: fecha, hasta: fecha }).refine((d) => d.desde <= d.hasta, { message: '"Desde" tiene que ser anterior a "hasta".', path: ['hasta'] }), req.query);
    res.json(await grw.reporteGrowlers(db, desde, hasta));
  });

  return r;
}
