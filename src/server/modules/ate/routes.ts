import { Router, type Request, type Response } from 'express';
import type { Kysely } from 'kysely';
import { z } from 'zod';
import { puede, type Operacion } from '../../../shared/permisos.js';
import type { BaseDatos } from '../../db/esquema.js';
import { sinPermiso } from '../../errores.js';
import { idDeRuta, validar } from '../../http/validar.js';
import { requierePermiso, sesionRequerida } from '../acc/sesiones.js';
import * as caj from '../caj/service.js';
import * as cob from '../cob/service.js';
import * as com from '../com/service.js';
import * as ate from './service.js';

/** El autor de la operación: usuario y rol activo de la sesión (nunca un dato del cliente). */
function autor(req: Request, res: Response, operacion: Operacion) {
  const s = sesionRequerida(req, res);
  if (!puede(s.rolActivo, operacion)) throw sinPermiso();
  return { usuarioId: s.usuarioId, rolActivo: s.rolActivo! };
}

const nombreBarra = z.string().trim().min(1, 'Escribí un nombre para la cuenta.').max(40, 'Es demasiado largo: hasta 40 caracteres.');
const sectorRuta = z.enum(['barra', 'cocina']).transform((s) => (s === 'barra' ? 'BARRA' : 'COCINA') as 'BARRA' | 'COCINA');

/** Jornada (CAJ), atención (ATE) y comandas (COM): la operación de la noche. */
export function rutasOperacion(db: Kysely<BaseDatos>): Router {
  const r = Router();

  // ----- Jornada (CU-08, RF-CAJ-03)

  r.get('/api/jornada', requierePermiso('VER_JORNADA'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await caj.panelJornada(db));
  });

  r.post('/api/jornada', async (req, res) => {
    const a = autor(req, res, 'ABRIR_CERRAR_JORNADA');
    const { efectivoInicialCentavos } = validar(
      z.object({ efectivoInicialCentavos: z.number().int('Importe no válido.').min(0, 'No puede ser negativo.').max(99_999_999_99, 'Importe no válido.') }),
      req.body,
    );
    res.status(201).json({ id: await caj.abrirJornada(db, a, efectivoInicialCentavos) });
  });

  // ----- Listados (RF-SAL-02, RF-SAL-03): se actualizan solos cada 30 s (RF-COM-10)

  r.get('/api/mesas', requierePermiso('ABRIR_CUENTA_MESA'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await ate.listadoMesas(db));
  });

  r.get('/api/cuentas-barra', requierePermiso('ABRIR_CUENTA_BARRA'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await ate.listadoBarra(db));
  });

  // ----- Cuentas (CU-09, RF-ATE-06)

  r.post('/api/cuentas', async (req, res) => {
    const datos = validar(
      z.discriminatedUnion('tipo', [z.object({ tipo: z.literal('MESA'), mesaId: z.number().int().positive() }), z.object({ tipo: z.literal('BARRA'), nombre: nombreBarra })]),
      req.body,
    );
    const id =
      datos.tipo === 'MESA'
        ? await ate.abrirCuentaMesa(db, autor(req, res, 'ABRIR_CUENTA_MESA'), datos.mesaId)
        : await ate.abrirCuentaBarra(db, autor(req, res, 'ABRIR_CUENTA_BARRA'), datos.nombre);
    res.status(201).json({ id });
  });

  r.get('/api/cuentas/:id', requierePermiso('VER_CUENTA'), async (req, res) => {
    res.set('Cache-Control', 'no-store').json(await ate.detalleCuenta(db, idDeRuta(req.params.id)));
  });

  r.put('/api/cuentas/:id/nombre', async (req, res) => {
    const a = autor(req, res, 'ABRIR_CUENTA_BARRA');
    const { nombre } = validar(z.object({ nombre: nombreBarra }), req.body);
    await ate.renombrarCuentaBarra(db, a, idDeRuta(req.params.id), nombre);
    res.status(204).end();
  });

  // ----- Pedidos (CU-10)

  r.get('/api/carta/pedido', requierePermiso('CARGAR_PEDIDO'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await ate.cartaPedido(db));
  });

  r.post('/api/cuentas/:id/pedidos', async (req, res) => {
    const a = autor(req, res, 'CARGAR_PEDIDO');
    const { clave, items } = validar(
      z.object({
        clave: z.string().uuid('Clave de pedido no válida.'),
        items: z
          .array(
            z.object({
              presentacionId: z.number().int().positive(),
              cantidad: z.number().int().min(1, 'La cantidad tiene que ser al menos 1.').max(99, 'Hasta 99 por línea.'),
              observacion: z
                .string()
                .trim()
                .max(200, 'La observación es demasiado larga: hasta 200 caracteres.')
                .transform((v) => (v === '' ? null : v))
                .nullable(),
            }),
          )
          .min(1, 'El pedido está vacío.')
          .max(60, 'Demasiadas líneas en un pedido.'),
      }),
      req.body,
    );
    const r2 = await ate.confirmarPedido(db, a, idDeRuta(req.params.id), clave, items);
    res.status(r2.nuevo ? 201 : 200).json({ pedidoId: r2.pedidoId, repetido: !r2.nuevo });
  });

  // ----- Entregar y anular (CU-12, CU-13)

  r.post('/api/items/entregar', async (req, res) => {
    const a = autor(req, res, 'MARCAR_ENTREGADO');
    const { ids } = validar(z.object({ ids: z.array(z.number().int().positive()).min(1).max(100) }), req.body);
    res.json({ entregados: await ate.entregarItems(db, a, ids) });
  });

  r.post('/api/cuentas/:id/entregar-listos', async (req, res) => {
    const a = autor(req, res, 'MARCAR_ENTREGADO');
    const ids = await ate.itemsListosDeCuenta(db, idDeRuta(req.params.id));
    res.json({ entregados: ids.length ? await ate.entregarItems(db, a, ids) : 0 });
  });

  r.post('/api/items/:id/anular', async (req, res) => {
    const a = autor(req, res, 'ANULAR_ITEM_NO_PREPARADO');
    const { cantidad, motivo } = validar(
      z.object({
        cantidad: z.number().int().min(1, 'Anulá al menos 1.'),
        motivo: z.string().trim().min(1, 'El motivo es obligatorio.').max(300, 'El motivo es demasiado largo.'),
      }),
      req.body,
    );
    await ate.anularItem(db, a, idDeRuta(req.params.id), cantidad, motivo);
    res.status(204).end();
  });

  // ----- Cobro (CU-16)

  r.get('/api/medios-pago', requierePermiso('COBRAR'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await cob.mediosPago(db));
  });

  const descuento = {
    tipo: z.enum(['PORCENTAJE', 'IMPORTE']),
    valor: z.number().int('Valor no válido.').positive('El descuento tiene que ser mayor que cero.'),
    motivo: z.string().trim().min(1, 'El motivo es obligatorio.').max(300, 'El motivo es demasiado largo.'),
  };
  const conTope = <T extends { tipo: 'PORCENTAJE' | 'IMPORTE'; valor: number }>(d: T) => d.tipo === 'IMPORTE' || d.valor <= 10000;

  r.post('/api/cuentas/:id/cobro', async (req, res) => {
    const a = autor(req, res, 'COBRAR');
    const datos = validar(
      z.object({
        version: z.number().int().positive(),
        confirmaSinEntregar: z.boolean(),
        descuentosItem: z
          .array(z.object({ itemId: z.number().int().positive(), ...descuento }).refine(conTope, 'No puede superar el 100 %.'))
          .max(200),
        descuentoCuenta: z.object(descuento).refine(conTope, 'No puede superar el 100 %.').nullable(),
        pagos: z
          .array(
            z.object({
              medioPagoId: z.number().int().positive(),
              importeCentavos: z.number().int().positive('Cada importe tiene que ser mayor que cero.').max(99_999_999_99),
              recibidoCentavos: z.number().int().positive().max(99_999_999_99).nullable(),
            }),
          )
          .max(10)
          .refine((p) => new Set(p.map((x) => x.medioPagoId)).size === p.length, 'Cada medio de pago va una sola vez.'),
      }),
      req.body,
    );
    // Sin pagos solo si el total a cobrar es $ 0 (todo invitado): el servicio controla que los pagos sumen el total.
    res.json(await cob.cobrarCuenta(db, a, idDeRuta(req.params.id), datos));
  });

  r.post('/api/cuentas/:id/cerrar-sin-consumo', async (req, res) => {
    const a = autor(req, res, 'COBRAR');
    await cob.cerrarCuentaVacia(db, a, idDeRuta(req.params.id));
    res.status(204).end();
  });

  // ----- Caja: movimientos (CU-20) y cierre con arqueo (CU-18)

  r.post('/api/jornada/movimientos', async (req, res) => {
    const a = autor(req, res, 'MOVIMIENTO_CAJA');
    const datos = validar(
      z.object({
        tipo: z.enum(['RETIRO', 'GASTO']),
        importeCentavos: z.number().int('Importe no válido.').positive('El importe tiene que ser mayor que cero.').max(99_999_999_99, 'Importe no válido.'),
        motivo: z.string().trim().min(1, 'El motivo es obligatorio.').max(300, 'El motivo es demasiado largo.'),
        confirmaSupera: z.boolean().default(false),
      }),
      req.body,
    );
    res.status(201).json({ id: await caj.registrarMovimiento(db, a, datos) });
  });

  r.post('/api/movimientos/:id/anular', async (req, res) => {
    const a = autor(req, res, 'MOVIMIENTO_CAJA');
    const { motivo } = validar(z.object({ motivo: z.string().trim().min(1, 'El motivo es obligatorio.').max(300, 'El motivo es demasiado largo.') }), req.body);
    await caj.anularMovimiento(db, a, idDeRuta(req.params.id), motivo);
    res.status(204).end();
  });

  r.get('/api/jornada/arqueo', requierePermiso('ABRIR_CERRAR_JORNADA'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ arqueo: await caj.datosArqueo(db) });
  });

  r.post('/api/jornada/cierre', async (req, res) => {
    const a = autor(req, res, 'ABRIR_CERRAR_JORNADA');
    const datos = validar(
      z.object({
        jornadaId: z.number().int().positive(),
        medios: z.array(
          z.object({
            medioPagoId: z.number().int().positive(),
            esperadoCentavos: z.number().int(),
            contadoCentavos: z.number().int('Importe no válido.').min(0, 'No puede ser negativo.').max(99_999_999_99, 'Importe no válido.'),
          }),
        ),
        observacion: z
          .string()
          .trim()
          .max(500, 'La observación es demasiado larga: hasta 500 caracteres.')
          .transform((v) => (v === '' ? null : v))
          .nullable(),
      }),
      req.body,
    );
    res.json(await caj.cerrarJornada(db, a, datos));
  });

  // ----- Comandas (CU-11)

  r.get('/api/comandas/:sector', async (req, res) => {
    const sector = validar(sectorRuta, req.params.sector);
    autor(req, res, sector === 'BARRA' ? 'VER_COMANDAS_BARRA' : 'VER_COMANDAS_COCINA');
    res.set('Cache-Control', 'no-store').json(await com.comandas(db, sector));
  });

  const estadoComanda = z.object({ estado: z.enum(['EN_PREPARACION', 'LISTO']) });

  r.put('/api/items/:id/estado', async (req, res) => {
    const a = autor(req, res, 'CAMBIAR_ESTADO_PREPARACION');
    const { estado } = validar(estadoComanda, req.body);
    await com.cambiarEstadoItem(db, a, idDeRuta(req.params.id), estado);
    res.status(204).end();
  });

  r.put('/api/comandas/:sector/pedidos/:id/estado', async (req, res) => {
    const a = autor(req, res, 'CAMBIAR_ESTADO_PREPARACION');
    const sector = validar(sectorRuta, req.params.sector);
    const { estado } = validar(estadoComanda, req.body);
    res.json({ cambiados: await com.cambiarEstadoPedido(db, a, idDeRuta(req.params.id), sector, estado) });
  });

  r.post('/api/items/:id/descartar-aviso', async (req, res) => {
    const a = autor(req, res, 'CAMBIAR_ESTADO_PREPARACION');
    await com.descartarAviso(db, a, idDeRuta(req.params.id));
    res.status(204).end();
  });

  return r;
}
