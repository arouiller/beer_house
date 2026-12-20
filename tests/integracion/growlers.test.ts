import { randomUUID } from 'node:crypto';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ListaPrestamos, PanelJornada, ReporteGrowlers } from '../../src/shared/api.js';
import { nombreDeBusqueda } from '../../src/shared/growlers.js';
import { fechaLocal } from '../../src/server/modules/caj/service.js';
import { gerenteListo, levantarApp, type AppPrueba, type Navegador } from '../ayudas/app.js';
import { Escenario, pesos } from '../ayudas/operacion.js';

/**
 * Growlers y préstamo de envases (P-26, 05 DA-30, §7.2 y §7.6): venta de
 * mostrador de punta a punta en una transacción, un ítem por tipo de envase,
 * préstamos y su anulación parcial, devolución y pérdida simultáneas,
 * deshacer, inventario derivado, búsqueda sin mayúsculas ni acentos, y el
 * panel y el reporte sin las ventas de mostrador en las cuentas.
 */
let app: AppPrueba;
let e: Escenario;
let sofi: Navegador;
let martin: Navegador;
let cocina: Navegador;
let growlerIpa = 0;
let growlerGolden = 0;

beforeAll(async () => {
  app = await levantarApp('desarrollo');
  e = new Escenario(app, await gerenteListo(app.url));
  sofi = await e.usuario('sofi', ['MOZO']);
  martin = await e.usuario('martin', ['MOZO']);
  cocina = await e.usuario('tito', ['COCINERO']);
  const cat = (await e.gerente.post('/api/carta/categorias', { nombre: 'Tiradas', activa: true })).json.id;
  for (const [nombre, precioGrowler] of [
    ['IPA', 12000],
    ['Golden', 10000],
  ] as const) {
    const r = await e.gerente.post('/api/carta/productos', {
      categoriaId: cat,
      nombre,
      descripcion: null,
      sector: 'BARRA',
      esTirada: true,
      activo: true,
      presentaciones: [
        { nombre: 'Pinta', precioCentavos: pesos(5200), volumenMl: 473, activa: true },
        { nombre: 'Growler', precioCentavos: pesos(precioGrowler), volumenMl: 2000, activa: true, esGrowler: true },
      ],
    });
    expect(r.status, JSON.stringify(r.json)).toBe(201);
  }
  const carta = (await e.gerente.get('/api/carta')).json;
  const pres = (producto: string, p: string) => carta.productos.find((x: { nombre: string }) => x.nombre === producto).presentaciones.find((x: { nombre: string }) => x.nombre === p).id;
  growlerIpa = pres('IPA', 'Growler');
  growlerGolden = pres('Golden', 'Growler');
  e.pres['Pinta IPA'] = pres('IPA', 'Pinta');
  e.pres['Growler IPA'] = growlerIpa;
  await e.producto(cat, 'Papas', 'COCINA', [['Unidad', 4000]]);
  await e.cargarMedios(sofi);
  await e.gerente.post('/api/jornada', { efectivoInicialCentavos: pesos(10000) });
  // Inventario inicial: 10 envases.
  expect((await e.gerente.post('/api/envases/movimientos', { tipo: 'ALTA', cantidad: 10, motivo: 'Envases iniciales' })).status).toBe(201);
});
afterAll(async () => {
  await app.cerrar();
});

const vender = (n: Navegador, items: { presentacionId: number; cantidad: number; prestados: number }[], cliente: string | null, medios: ReturnType<Escenario['m']>[], clave = randomUUID()) =>
  n.post('/api/mostrador', { clave, items, cliente, medios });
const prestamos = async (buscar?: string): Promise<ListaPrestamos> => (await sofi.get(`/api/prestamos${buscar ? `?buscar=${encodeURIComponent(buscar)}` : ''}`)).json;
const panel = async (): Promise<PanelJornada> => (await e.gerente.get('/api/jornada')).json;

describe('RF-CAR-08: la marca de growler en la carta', () => {
  it('solo en una cerveza tirada; al editar sin el dato, queda como estaba; la carta de pedidos la muestra', async () => {
    const cat = (await e.gerente.get('/api/carta')).json.categorias[0].id;
    const r = await e.gerente.post('/api/carta/productos', {
      categoriaId: cat,
      nombre: 'Agua',
      descripcion: null,
      sector: 'BARRA',
      esTirada: false,
      activo: true,
      presentaciones: [{ nombre: 'Unidad', precioCentavos: 100, volumenMl: null, activa: true, esGrowler: true }],
    });
    expect(r.status).toBe(400);
    expect(r.json.datos.campos['presentaciones.0.esGrowler']).toBe('Solo una cerveza tirada se vende en growler.');

    const ipa = (await e.gerente.get('/api/carta')).json.productos.find((p: { nombre: string }) => p.nombre === 'IPA');
    const editado = await e.gerente.pedir('PUT', `/api/carta/productos/${ipa.id}`, {
      categoriaId: ipa.categoriaId,
      nombre: ipa.nombre,
      descripcion: null,
      sector: 'BARRA',
      esTirada: true,
      activo: true,
      presentaciones: ipa.presentaciones.map((x: { id: number; nombre: string; precioCentavos: number; volumenMl: number }) => ({ id: x.id, nombre: x.nombre, precioCentavos: x.precioCentavos, volumenMl: x.volumenMl, activa: true })),
    });
    expect(editado.status, JSON.stringify(editado.json)).toBe(204);
    const pedido = (await sofi.get('/api/carta/pedido')).json;
    const growler = pedido.categorias.flatMap((c: { productos: { presentaciones: { id: number; esGrowler: boolean }[] }[] }) => c.productos.flatMap((p) => p.presentaciones)).find((x: { id: number }) => x.id === growlerIpa);
    expect(growler.esGrowler).toBe(true);
  });
});

describe('CU-25: venta de mostrador', () => {
  let ventaId = 0;

  it('se confirma y se cobra de una vez: cuenta cerrada de mostrador, un ítem por tipo de envase, Entregados, y un préstamo por envase', async () => {
    const clave = randomUUID();
    const r = await vender(
      sofi,
      [
        { presentacionId: growlerIpa, cantidad: 3, prestados: 2 },
        { presentacionId: growlerGolden, cantidad: 1, prestados: 0 },
      ],
      '  José   Pérez ',
      [e.m('Efectivo', 46000, 50000)],
      clave,
    );
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    expect(r.json).toMatchObject({ totalCentavos: pesos(46000), vueltoCentavos: pesos(4000), envasesPrestados: 2, envases: { total: 10, prestados: 2, disponibles: 8 }, repetido: false });
    ventaId = r.json.cuentaId;

    const d = await e.cuenta(e.gerente, ventaId);
    expect(d.cuenta).toMatchObject({ estado: 'CERRADA', deMostrador: true, titulo: 'Venta de mostrador', mesa: null });
    expect(d.items.map((i) => [i.nombre, i.cantidad, i.envase, i.estado, !!i.pago])).toEqual([
      ['Growler IPA', 2, 'PRESTADO', 'ENTREGADO', true],
      ['Growler IPA', 1, 'PROPIO', 'ENTREGADO', true],
      ['Growler Golden', 1, 'PROPIO', 'ENTREGADO', true],
    ]);
    expect(d.dinero).toMatchObject({ consumidoCentavos: pesos(46000), saldoCentavos: 0, creditoCentavos: 0 });

    const lista = await prestamos();
    expect(lista.prestamos.map((p) => [p.cliente, p.estado, p.growler, p.cuenta, p.dias, p.prestadoPor])).toEqual([
      ['José Pérez', 'PRESTADO', 'Growler IPA', 'Venta de mostrador', 0, 'sofi'],
      ['José Pérez', 'PRESTADO', 'Growler IPA', 'Venta de mostrador', 0, 'sofi'],
    ]);

    // Un reintento con la misma clave devuelve la misma venta, sin duplicarla (DV-12).
    const otra = await vender(sofi, [{ presentacionId: growlerIpa, cantidad: 3, prestados: 2 }], 'José Pérez', [e.m('Efectivo', 46000)], clave);
    expect(otra.status).toBe(200);
    expect(otra.json).toMatchObject({ cuentaId: ventaId, repetido: true, totalCentavos: pesos(46000), envasesPrestados: 2 });
    expect((await prestamos()).prestamos).toHaveLength(2);
  });

  it('suma a lo cobrado y se ve aparte, pero no cuenta como cuenta cerrada (RF-REP-01)', async () => {
    const p = (await panel()).resumen!;
    expect(p.ventasMostrador).toEqual({ cantidad: 1, totalCentavos: pesos(46000) });
    expect(p.cuentasCerradas).toBe(0);
    expect(p.cobradoPorMedio.find((m) => m.nombre === 'Efectivo')!.totalCentavos).toBe(pesos(46000));
    expect(p.cerradas.map((c) => [c.titulo, c.deMostrador])).toEqual([['Venta de mostrador', true]]);
  });

  it('solo admite growlers, pide el nombre si hay prestados, y los medios tienen que sumar el total (RN-28, RF-GRW-02)', async () => {
    const pinta = await vender(sofi, [{ presentacionId: e.pres['Pinta IPA']!, cantidad: 1, prestados: 0 }], null, [e.m('Efectivo', 5200)]);
    expect(pinta.json.codigo).toBe('SOLO_GROWLERS');
    const sinNombre = await vender(sofi, [{ presentacionId: growlerIpa, cantidad: 1, prestados: 1 }], '   ', [e.m('Efectivo', 12000)]);
    expect(sinNombre.json).toMatchObject({ codigo: 'CLIENTE_REQUERIDO', datos: { campo: 'cliente' } });
    const mas = await vender(sofi, [{ presentacionId: growlerIpa, cantidad: 1, prestados: 2 }], 'Ana', [e.m('Efectivo', 12000)]);
    expect(mas.json.codigo).toBe('ENVASE_INVALIDO');
    const noSuma = await vender(sofi, [{ presentacionId: growlerIpa, cantidad: 1, prestados: 0 }], null, [e.m('Efectivo', 10000)]);
    expect(noSuma.json.codigo).toBe('PAGOS_NO_SUMAN');
    // Nada de eso dejó cuentas ni préstamos.
    expect((await panel()).resumen!.ventasMostrador.cantidad).toBe(1);
    expect((await prestamos()).prestamos).toHaveLength(2);
  });

  it('el cocinero no vende en el mostrador', async () => {
    expect((await vender(cocina, [{ presentacionId: growlerIpa, cantidad: 1, prestados: 0 }], null, [e.m('Efectivo', 12000)])).status).toBe(403);
  });

  it('RN-28: el gerente la reabre con un nombre; queda como mesa con nombre de mostrador, que acepta solo growlers', async () => {
    const sin = await e.gerente.post(`/api/cuentas/${ventaId}/reabrir`, { motivo: 'Cobro mal cargado' });
    expect(sin.json).toMatchObject({ codigo: 'NOMBRE_REQUERIDO', datos: { sugerencia: 'Venta de mostrador (reabierta)' } });
    expect((await e.gerente.post(`/api/cuentas/${ventaId}/reabrir`, { motivo: 'Cobro mal cargado', nombre: 'José Pérez' })).status).toBe(200);
    const d = await e.cuenta(sofi, ventaId);
    expect(d.cuenta).toMatchObject({ estado: 'ABIERTA', tipo: 'NOMBRE', titulo: 'José Pérez', deMostrador: true });
    expect((await e.pedir(sofi, ventaId, [['Pinta IPA', 1]])).json.codigo).toBe('SOLO_GROWLERS');
    // Se cierra de nuevo, y sigue contando como venta de mostrador.
    expect((await e.cerrar(sofi, ventaId, { medios: [e.m('Efectivo', 46000)] })).status).toBe(200);
    expect((await panel()).resumen!.ventasMostrador).toEqual({ cantidad: 1, totalCentavos: pesos(46000) });
  });
});

describe('CU-10 5d: growlers en la cuenta de una mesa', () => {
  let cuentaId = 0;

  it('pide el envase de cada growler; con unidades de los dos tipos quedan dos ítems, y los prestados, sus préstamos', async () => {
    cuentaId = await e.abrirMesa(sofi, '4');
    const sinEnvase = await e.pedir(sofi, cuentaId, [['Growler IPA', 2]]);
    expect(sinEnvase.json.codigo).toBe('ENVASE_REQUERIDO');
    const conPinta = await sofi.post(`/api/cuentas/${cuentaId}/pedidos`, {
      clave: randomUUID(),
      yaEntregado: true,
      items: [
        { presentacionId: growlerIpa, cantidad: 3, observacion: null, prestados: 2 },
        { presentacionId: e.pres['Pinta IPA'], cantidad: 1, observacion: null },
      ],
      cliente: 'Lucía Gómez',
    });
    expect(conPinta.status, JSON.stringify(conPinta.json)).toBe(201);
    const d = await e.cuenta(sofi, cuentaId);
    expect(d.items.map((i) => [i.nombre, i.cantidad, i.envase, i.clienteEnvase])).toEqual([
      ['Growler IPA', 2, 'PRESTADO', 'Lucía Gómez'],
      ['Growler IPA', 1, 'PROPIO', null],
      ['Pinta IPA', 1, null, null],
    ]);
    // El listado de mesas lleva la cuenta de envases prestados (acceso "Growlers prestados · N").
    const salon = (await sofi.get('/api/salon')).json as { envasesPrestados: number };
    expect(salon.envasesPrestados).toBe((await prestamos('')).prestamos.length);
    expect((await prestamos('lucia gomez')).prestamos.map((p) => [p.cliente, p.cuenta])).toEqual([
      ['Lucía Gómez', 'Mesa 4'],
      ['Lucía Gómez', 'Mesa 4'],
    ]);
    // Una pinta no lleva envase.
    const pintaConEnvase = await sofi.post(`/api/cuentas/${cuentaId}/pedidos`, { clave: randomUUID(), yaEntregado: true, items: [{ presentacionId: e.pres['Pinta IPA'], cantidad: 1, observacion: null, prestados: 1 }], cliente: 'X' });
    expect(pintaConEnvase.json.codigo).toBe('ENVASE_INVALIDO');
  });

  it('CU-13 3b: al anular un growler prestado, se anulan los préstamos de los envases que no se llevó; los demás siguen Prestados', async () => {
    const it = (await e.cuenta(sofi, cuentaId)).items.find((i) => i.envase === 'PRESTADO')!;
    const sinRespuesta = await sofi.post(`/api/items/${it.id}/anular`, { cantidad: 1, motivo: 'Se arrepintió' });
    expect(sinRespuesta.json.codigo).toBe('ENVASE_PREGUNTA');
    // Se anula 1 de los 2 (el ítem se separa), y el cliente no se llevó ese envase.
    const r = await sofi.post(`/api/items/${it.id}/anular`, { cantidad: 1, motivo: 'Se arrepintió', envasesNoLlevados: 1 });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json.prestamosAnulados).toBe(1);
    const lucia = (await prestamos('Lucía')).prestamos;
    expect(lucia.map((p) => p.estado).sort()).toEqual(['ANULADO', 'PRESTADO']);
    expect(lucia.find((p) => p.estado === 'ANULADO')!.motivoAnulacion).toBe('Se arrepintió');
    // El que queda: se lo llevó, así que su préstamo sigue. La parte separada conserva el cliente.
    const resto = (await e.cuenta(sofi, cuentaId)).items.find((i) => i.envase === 'PRESTADO')!;
    expect(resto.clienteEnvase).toBe('Lucía Gómez');
    const r2 = await sofi.post(`/api/items/${resto.id}/anular`, { cantidad: 1, motivo: 'Error de carga', envasesNoLlevados: 0 });
    expect(r2.json.prestamosAnulados).toBe(0);
    expect((await prestamos('lucía')).prestamos.filter((p) => p.estado === 'PRESTADO')).toHaveLength(1);
  });

  it('la cuenta se cierra como cualquier otra y sí cuenta como cuenta cerrada', async () => {
    const saldo = (await e.cuenta(sofi, cuentaId)).dinero.saldoCentavos;
    expect((await e.cerrar(sofi, cuentaId, { medios: [e.m('Débito', saldo / 100)] })).status).toBe(200);
    expect((await panel()).resumen!.cuentasCerradas).toBe(1);
  });
});

describe('CU-26: devolución, pérdida y deshacer', () => {
  it('RF-GRW-07: la búsqueda no distingue mayúsculas ni acentos, y el historial trae todos los estados', async () => {
    expect(nombreDeBusqueda('  JOSÉ   Pérez ')).toBe('jose perez');
    expect((await prestamos('PEREZ')).prestamos.map((p) => p.cliente)).toEqual(['José Pérez', 'José Pérez']);
    expect((await prestamos('per%')).prestamos).toHaveLength(0);
    // Sin búsqueda: solo los sin devolver, del más antiguo al más nuevo.
    const sinDevolver = await prestamos();
    expect(sinDevolver.prestamos.map((p) => p.cliente)).toEqual(['José Pérez', 'José Pérez', 'Lucía Gómez']);
  });

  it('05 §7.2: dos usuarios registran a la vez la devolución y la pérdida del mismo envase; el segundo recibe PRESTAMO_CAMBIO', async () => {
    const id = (await prestamos('josé')).prestamos[0]!.id;
    const [a, b] = await Promise.all([sofi.post('/api/prestamos/devolucion', { ids: [id] }), martin.post('/api/prestamos/perdida', { ids: [id], observacion: 'Lo devolvió roto' })]);
    const estados = [a.status, b.status].sort();
    expect(estados).toEqual([204, 409]);
    const perdedor = a.status === 409 ? a : b;
    expect(perdedor.json.codigo).toBe('PRESTAMO_CAMBIO');
    expect(perdedor.json.mensaje).toMatch(/José Pérez (ya se devolvió|ya se registró como perdido) \((sofi|martin), a las \d\d:\d\d\)/);
  });

  it('se marcan solo los que devuelve; deshacer lo vuelve a Prestado una sola vez', async () => {
    const jose = (await prestamos('jose')).prestamos;
    const prestado = jose.find((p) => p.estado === 'PRESTADO')!;
    const cerrado = jose.find((p) => p.estado !== 'PRESTADO')!;
    expect((await sofi.post('/api/prestamos/devolucion', { ids: [prestado.id, cerrado.id] })).json.codigo).toBe('PRESTAMO_CAMBIO');
    // Nada cambió: el que seguía prestado sigue igual.
    expect((await prestamos('jose')).prestamos.find((p) => p.id === prestado.id)!.estado).toBe('PRESTADO');

    expect((await sofi.post(`/api/prestamos/${cerrado.id}/deshacer`, {})).status).toBe(204);
    expect((await sofi.post(`/api/prestamos/${cerrado.id}/deshacer`, {})).json.codigo).toBe('PRESTAMO_CAMBIO');
    const deshecho = (await prestamos('jose')).prestamos.find((p) => p.id === cerrado.id)!;
    expect(deshecho).toMatchObject({ estado: 'PRESTADO', devueltoEn: null, perdidoEn: null, observacionPerdida: null });
    const auditoria = await app.db.selectFrom('auditoria').select(['operacion', 'antes']).where('entidad', '=', 'prestamo_envase').where('entidad_id', '=', cerrado.id).orderBy('id').execute();
    expect(auditoria.map((x) => x.operacion)).toEqual([expect.stringMatching(/DEVOLUCION_ENVASE|PERDIDA_ENVASE/), 'DESHACER_PRESTAMO']);

    // Ahora sí: los dos de José, devueltos.
    expect((await martin.post('/api/prestamos/devolucion', { ids: [prestado.id, cerrado.id] })).status).toBe(204);
    expect((await prestamos('jose')).prestamos.map((p) => [p.estado, p.devueltoPor])).toEqual([
      ['DEVUELTO', 'martin'],
      ['DEVUELTO', 'martin'],
    ]);
  });

  it('se devuelve sin jornada abierta: en cualquier momento (P-26)', async () => {
    // Se simula con la jornada cerrada en la base y se vuelve a abrir.
    const lucia = (await prestamos('lucia')).prestamos.find((p) => p.estado === 'PRESTADO')!;
    await sql`UPDATE jornada SET estado = 'CERRADA' WHERE estado = 'ABIERTA'`.execute(app.db);
    try {
      expect((await sofi.post('/api/prestamos/perdida', { ids: [lucia.id], observacion: null })).status).toBe(204);
    } finally {
      await sql`UPDATE jornada SET estado = 'ABIERTA' ORDER BY id DESC LIMIT 1`.execute(app.db);
    }
  });
});

describe('CU-27: inventario de envases', () => {
  it('total = altas − bajas − perdidos; disponibles = total − prestados; se calcula, no se guarda', async () => {
    // 10 de alta, 1 perdido (Lucía), ninguno prestado.
    expect((await sofi.get('/api/envases')).json).toMatchObject({ total: 9, prestados: 0, disponibles: 9 });
    const venta = await vender(martin, [{ presentacionId: growlerGolden, cantidad: 2, prestados: 2 }], 'Ana Paz', [e.m('QR', 20000)]);
    expect(venta.json.envases).toEqual({ total: 9, prestados: 2, disponibles: 7 });
  });

  it('una baja que deja menos envases que los prestados se confirma; un movimiento se anula con motivo', async () => {
    const baja = await sofi.post('/api/envases/movimientos', { tipo: 'BAJA', cantidad: 8, motivo: 'Rotos en la cámara' });
    expect(baja.json).toMatchObject({ codigo: 'ENVASES_NEGATIVO', datos: { envases: { disponibles: 7 } } });
    const confirmada = await sofi.post('/api/envases/movimientos', { tipo: 'BAJA', cantidad: 8, motivo: 'Rotos en la cámara', confirmaNegativo: true });
    expect(confirmada.json).toEqual({ total: 1, prestados: 2, disponibles: -1 });
    const inv = (await sofi.get('/api/envases')).json;
    expect(inv.movimientos.map((m: { tipo: string; cantidad: number; usuario: string }) => [m.tipo, m.cantidad, m.usuario])).toEqual([
      ['BAJA', 8, 'sofi'],
      ['ALTA', 10, 'Gerente'],
    ]);
    const anulada = await sofi.post(`/api/envases/movimientos/${inv.movimientos[0].id}/anular`, { motivo: 'Eran 2' });
    expect(anulada.json).toEqual({ total: 9, prestados: 2, disponibles: 7 });
    expect((await sofi.post(`/api/envases/movimientos/${inv.movimientos[0].id}/anular`, { motivo: 'Eran 2' })).json.codigo).toBe('MOVIMIENTO_ANULADO');
    expect((await cocina.get('/api/envases')).status).toBe(403);
  });
});

describe('RF-REP-10: reporte de growlers', () => {
  it('por variedad, envase y lugar, de cuentas cerradas y ventas de mostrador; con el estado de los envases y los perdidos', async () => {
    const hoy = fechaLocal(new Date());
    const r: ReporteGrowlers = (await e.gerente.get(`/api/reportes/growlers?desde=${hoy}&hasta=${hoy}`)).json;
    expect(r.jornadas).toBe(1);
    expect(r.filas.map((f) => [f.variedad, f.envase, f.lugar, f.cantidad, f.importeCentavos, f.volumenMl])).toEqual(
      expect.arrayContaining([
        ['IPA', 'PRESTADO', 'MOSTRADOR', 2, pesos(24000), 4000],
        ['IPA', 'PROPIO', 'MOSTRADOR', 1, pesos(12000), 2000],
        ['Golden', 'PROPIO', 'MOSTRADOR', 1, pesos(10000), 2000],
        ['Golden', 'PRESTADO', 'MOSTRADOR', 2, pesos(20000), 4000],
        // En la mesa: los dos prestados se anularon; queda el propio.
        ['IPA', 'PROPIO', 'CUENTA', 1, pesos(12000), 2000],
      ]),
    );
    expect(r.filas).toHaveLength(5);
    expect(r.envases).toEqual({ total: 9, prestados: 2, disponibles: 7 });
    expect(r.perdidos.map((p) => [p.cliente, p.perdidoPor])).toEqual([['Lucía Gómez', 'sofi']]);
    expect(r.perdidos[0]!.prestadoEn <= r.perdidos[0]!.perdidoEn).toBe(true);
    expect((await sofi.get(`/api/reportes/growlers?desde=${hoy}&hasta=${hoy}`)).status).toBe(403);
  });
});

describe('0007: la base', () => {
  it('una cuenta sin mesa ni nombre solo puede ser una venta de mostrador (CHECK cuenta_mesa_o_nombre)', async () => {
    const j = await app.db.selectFrom('jornada').select('id').where('estado', '=', 'ABIERTA').executeTakeFirstOrThrow();
    const u = await app.db.selectFrom('usuario').select('id').limit(1).executeTakeFirstOrThrow();
    const cuenta = (deMostrador: number) =>
      sql`INSERT INTO cuenta (jornada_id, mesa_id, nombre_amistoso, estado, abierta_en, abierta_por, de_mostrador) VALUES (${j.id}, NULL, NULL, 'CERRADA', NOW(3), ${u.id}, ${deMostrador})`.execute(app.db);
    await expect(cuenta(0)).rejects.toThrow(/cuenta_mesa_o_nombre/);
    await expect(cuenta(1)).resolves.toBeDefined();
    await expect(sql`UPDATE item SET envase = 'OTRO' LIMIT 1`.execute(app.db)).rejects.toThrow(/item_envase/);
  });
});
