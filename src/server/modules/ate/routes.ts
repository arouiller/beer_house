import { Router, type Request, type Response } from 'express';
import type { Kysely } from 'kysely';
import { z } from 'zod';
import { puede, type Operacion } from '../../../shared/permisos.js';
import type { BaseDatos } from '../../db/esquema.js';
import { sinPermiso } from '../../errores.js';
import { idDeRuta, validar } from '../../http/validar.js';
import { requierePermiso, sesionRequerida } from '../acc/sesiones.js';
import * as caj from '../caj/service.js';
import * as cor from '../cob/correcciones.js';
import * as cob from '../cob/service.js';
import * as com from '../com/service.js';
import { reporteAnulaciones } from '../rep/anulaciones.js';
import * as ate from './service.js';

/** El autor de la operación: usuario y rol activo de la sesión (nunca un dato del cliente). */
function autor(req: Request, res: Response, operacion: Operacion) {
  const s = sesionRequerida(req, res);
  if (!puede(s.rolActivo, operacion)) throw sinPermiso();
  return { usuarioId: s.usuarioId, rolActivo: s.rolActivo! };
}

/** Nombre de una mesa con nombre o alias de una mesa numerada (RN-26): recortado, hasta 40. */
const nombreCuenta = z.string().trim().min(1, 'Escribí un nombre para la cuenta.').max(40, 'Es demasiado largo: hasta 40 caracteres.');
const motivo = z.string().trim().min(1, 'El motivo es obligatorio.').max(300, 'El motivo es demasiado largo.');
const importe = z.number().int('Importe no válido.').max(99_999_999_99, 'Importe no válido.');
const descuento = z
  .object({ tipo: z.enum(['PORCENTAJE', 'IMPORTE']), valor: z.number().int('Valor no válido.').positive('El descuento tiene que ser mayor que cero.'), motivo })
  .refine((d) => d.tipo === 'IMPORTE' || d.valor <= 10000, { message: 'No puede superar el 100 %.', path: ['valor'] });
/** Nombre y apellido de quien se lleva envases prestados (RF-GRW-02). */
export const cliente = z.string().trim().max(80, 'Es demasiado largo: hasta 80 caracteres.').nullable().default(null);
export const medios = z
  .array(
    z.object({
      tipo: z.enum(['MEDIO', 'CREDITO']),
      medioPagoId: z.number().int().positive().nullable(),
      importeCentavos: importe.positive('Cada importe tiene que ser mayor que cero.'),
      recibidoCentavos: importe.positive().nullable(),
    }),
  )
  .max(10);

/** Jornada (CAJ), atención (ATE), comanda de cocina (COM) y pagos (COB): la operación de la noche, 2.0.0. */
export function rutasOperacion(db: Kysely<BaseDatos>): Router {
  const r = Router();

  // ----- Jornada (CU-08, RF-CAJ-03), caja (CU-20) y cierre con arqueo (CU-18)

  r.get('/api/jornada', requierePermiso('VER_JORNADA'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await caj.panelJornada(db));
  });

  r.post('/api/jornada', async (req, res) => {
    const a = autor(req, res, 'ABRIR_CERRAR_JORNADA');
    const { efectivoInicialCentavos } = validar(z.object({ efectivoInicialCentavos: importe.min(0, 'No puede ser negativo.') }), req.body);
    res.status(201).json({ id: await caj.abrirJornada(db, a, efectivoInicialCentavos) });
  });

  r.post('/api/jornada/movimientos', async (req, res) => {
    const a = autor(req, res, 'MOVIMIENTO_CAJA');
    const datos = validar(
      z.object({ tipo: z.enum(['RETIRO', 'GASTO']), importeCentavos: importe.positive('El importe tiene que ser mayor que cero.'), motivo, confirmaSupera: z.boolean().default(false) }),
      req.body,
    );
    res.status(201).json({ id: await caj.registrarMovimiento(db, a, datos) });
  });

  r.post('/api/movimientos/:id/anular', async (req, res) => {
    const a = autor(req, res, 'MOVIMIENTO_CAJA');
    const datos = validar(z.object({ motivo }), req.body);
    await caj.anularMovimiento(db, a, idDeRuta(req.params.id), datos.motivo);
    res.status(204).end();
  });

  // RF-REP-05: anulaciones, devoluciones y descuentos de una jornada.
  r.get('/api/reportes/anulaciones', requierePermiso('VER_REPORTES'), async (req, res) => {
    const { jornada } = validar(z.object({ jornada: z.coerce.number().int().positive().optional() }), req.query);
    res.json(await reporteAnulaciones(db, jornada ?? null));
  });

  r.get('/api/jornada/arqueo', requierePermiso('ABRIR_CERRAR_JORNADA'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ arqueo: await caj.datosArqueo(db) });
  });

  r.post('/api/jornada/cierre', async (req, res) => {
    const a = autor(req, res, 'ABRIR_CERRAR_JORNADA');
    const datos = validar(
      z.object({
        jornadaId: z.number().int().positive(),
        medios: z.array(z.object({ medioPagoId: z.number().int().positive(), esperadoCentavos: z.number().int(), contadoCentavos: importe.min(0, 'No puede ser negativo.') })),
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

  // ----- Listado de mesas y barra, con las dos franjas: se actualiza solo cada 30 s (RF-COM-10)

  r.get('/api/salon', requierePermiso('VER_CUENTA'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await ate.listadoSalon(db));
  });

  // ----- Cuentas (CU-09, RF-ATE-06)

  r.post('/api/cuentas', async (req, res) => {
    const datos = validar(
      z.discriminatedUnion('tipo', [z.object({ tipo: z.literal('MESA'), mesaId: z.number().int().positive() }), z.object({ tipo: z.literal('NOMBRE'), nombre: nombreCuenta })]),
      req.body,
    );
    const id =
      datos.tipo === 'MESA'
        ? await ate.abrirCuentaMesa(db, autor(req, res, 'ABRIR_CUENTA_MESA'), datos.mesaId)
        : await ate.abrirCuentaConNombre(db, autor(req, res, 'ABRIR_CUENTA_NOMBRE'), datos.nombre);
    res.status(201).json({ id });
  });

  r.get('/api/cuentas/:id', requierePermiso('VER_CUENTA'), async (req, res) => {
    res.set('Cache-Control', 'no-store').json(await ate.detalleCuenta(db, idDeRuta(req.params.id)));
  });

  r.put('/api/cuentas/:id/nombre', async (req, res) => {
    // Nombre de una mesa con nombre, o alias de una mesa numerada; null o vacío quita el alias (RF-ATE-11).
    const a = autor(req, res, 'ABRIR_CUENTA_NOMBRE');
    const { nombre } = validar(z.object({ nombre: z.string().max(40, 'Es demasiado largo: hasta 40 caracteres.').nullable() }), req.body);
    await ate.nombrarCuenta(db, a, idDeRuta(req.params.id), ate.limpiarNombre(nombre));
    res.status(204).end();
  });

  // ----- Pedidos (CU-10)

  r.get('/api/carta/pedido', requierePermiso('CARGAR_PEDIDO'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await ate.cartaPedido(db));
  });

  r.post('/api/cuentas/:id/pedidos', async (req, res) => {
    const a = autor(req, res, 'CARGAR_PEDIDO');
    const datos = validar(
      z.object({
        clave: z.string().uuid('Clave de pedido no válida.'),
        yaEntregado: z.boolean(),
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
              // Growlers: cuántas unidades van en envase prestado (RF-GRW-02).
              prestados: z.number().int().min(0).max(99).nullable().optional(),
            }),
          )
          .min(1, 'El pedido está vacío.')
          .max(60, 'Demasiadas líneas en un pedido.'),
        cliente,
      }),
      req.body,
    );
    const r2 = await ate.confirmarPedido(db, a, idDeRuta(req.params.id), datos);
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
    const a = autor(req, res, 'ANULAR_ITEM');
    const datos = validar(
      z.object({
        cantidad: z.number().int().min(1, 'Anulá al menos 1.'),
        motivo,
        destino: z.enum(['DEVOLUCION', 'CREDITO']).nullable().default(null),
        // Growler prestado (CU-13 3b): cuántos envases no se llevó el cliente.
        envasesNoLlevados: z.number().int().min(0).nullable().default(null),
      }),
      req.body,
    );
    res.json(await ate.anularItem(db, a, idDeRuta(req.params.id), datos));
  });

  // ----- Descuento por ítem, pagos y cierre (RF-COB-10, CU-16, CU-22)

  r.get('/api/medios-pago', requierePermiso('COBRAR'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await cob.mediosPago(db));
  });

  r.post('/api/items/:id/descuento', async (req, res) => {
    const a = autor(req, res, 'APLICAR_DESCUENTO');
    const d = validar(descuento, req.body);
    await cob.aplicarDescuentoItem(db, a, idDeRuta(req.params.id), d);
    res.status(204).end();
  });

  r.delete('/api/items/:id/descuento', async (req, res) => {
    const a = autor(req, res, 'APLICAR_DESCUENTO');
    await cob.quitarDescuentoItem(db, a, idDeRuta(req.params.id));
    res.status(204).end();
  });

  r.post('/api/cuentas/:id/pagos', async (req, res) => {
    const a = autor(req, res, 'COBRAR');
    const datos = validar(
      z.object({
        clave: z.string().uuid('Clave de pago no válida.'),
        items: z
          .array(z.object({ itemId: z.number().int().positive(), cantidad: z.number().int().min(1), aPagarVistoCentavos: z.number().int().min(0) }))
          .min(1, 'Elegí al menos un ítem.')
          .max(200),
        medios,
      }),
      req.body,
    );
    const r2 = await cob.registrarPago(db, a, idDeRuta(req.params.id), datos);
    res.status(r2.repetido ? 200 : 201).json(r2);
  });

  r.post('/api/cuentas/:id/cierre', async (req, res) => {
    const a = autor(req, res, 'COBRAR');
    const datos = validar(
      z.object({ clave: z.string().uuid('Clave no válida.'), version: z.number().int().positive(), confirmaSinEntregar: z.boolean(), descuentoCuenta: descuento.nullable(), medios }),
      req.body,
    );
    res.json(await cob.cerrarCuenta(db, a, idDeRuta(req.params.id), datos));
  });

  r.post('/api/cuentas/:id/cerrar-sin-consumo', async (req, res) => {
    const a = autor(req, res, 'CERRAR_SIN_CONSUMO');
    await cob.cerrarSinConsumo(db, a, idDeRuta(req.params.id));
    res.status(204).end();
  });

  // ----- Correcciones (etapa B): pagos, cuentas, mover y "pidió la cuenta"

  r.post('/api/pagos/:id/anular', async (req, res) => {
    const a = autor(req, res, 'ANULAR_PAGO');
    const datos = validar(z.object({ motivo }), req.body);
    await cor.anularPago(db, a, idDeRuta(req.params.id), datos.motivo);
    res.status(204).end();
  });

  r.post('/api/pagos/:id/corregir', async (req, res) => {
    const a = autor(req, res, 'ANULAR_PAGO');
    const datos = validar(z.object({ mediosVistos: z.array(z.number().int().positive()).max(10), medios: medios.min(1, 'Indicá al menos un medio.'), motivo }), req.body);
    await cor.corregirMedio(db, a, idDeRuta(req.params.id), datos);
    res.status(204).end();
  });

  r.post('/api/cuentas/:id/anular', async (req, res) => {
    const a = autor(req, res, 'ANULAR_CUENTA');
    const datos = validar(z.object({ motivo }), req.body);
    await cor.anularCuenta(db, a, idDeRuta(req.params.id), datos.motivo);
    res.status(204).end();
  });

  r.post('/api/cuentas/:id/reabrir', async (req, res) => {
    const a = autor(req, res, 'REABRIR_CUENTA');
    const datos = validar(z.object({ motivo, nombre: nombreCuenta.nullable().default(null) }), req.body);
    res.json(await cor.reabrirCuenta(db, a, idDeRuta(req.params.id), datos));
  });

  r.put('/api/cuentas/:id/mesa', async (req, res) => {
    const a = autor(req, res, 'MOVER_CUENTA');
    const { mesaId } = validar(z.object({ mesaId: z.number().int().positive() }), req.body);
    await cor.moverCuenta(db, a, idDeRuta(req.params.id), mesaId);
    res.status(204).end();
  });

  r.put('/api/cuentas/:id/pidio-la-cuenta', async (req, res) => {
    const a = autor(req, res, 'VER_CUENTA');
    const { valor } = validar(z.object({ valor: z.boolean() }), req.body);
    await cor.marcarPidioCuenta(db, a, idDeRuta(req.params.id), valor);
    res.status(204).end();
  });

  // ----- Comanda de cocina (CU-11). Desde la 2.0.0 no hay comanda de barra (P-20).

  r.get('/api/comandas/cocina', requierePermiso('VER_COMANDAS_COCINA'), async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await com.comandaCocina(db));
  });

  const estadoComanda = z.enum(['EN_PREPARACION', 'LISTO']);

  r.put('/api/comandas/items/estado', async (req, res) => {
    const a = autor(req, res, 'CAMBIAR_ESTADO_PREPARACION');
    const { ids, estado } = validar(z.object({ ids: z.array(z.number().int().positive()).min(1).max(50), estado: estadoComanda }), req.body);
    res.json({ cambiados: await com.cambiarEstadoItems(db, a, ids, estado) });
  });

  r.put('/api/comandas/pedidos/:id/estado', async (req, res) => {
    const a = autor(req, res, 'CAMBIAR_ESTADO_PREPARACION');
    const { estado } = validar(z.object({ estado: estadoComanda }), req.body);
    res.json({ cambiados: await com.cambiarEstadoPedido(db, a, idDeRuta(req.params.id), estado) });
  });

  r.post('/api/items/:id/descartar-aviso', async (req, res) => {
    const a = autor(req, res, 'CAMBIAR_ESTADO_PREPARACION');
    await com.descartarAviso(db, a, idDeRuta(req.params.id));
    res.status(204).end();
  });

  return r;
}
