import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { gerenteListo, levantarApp, type AppPrueba, type Navegador } from '../ayudas/app.js';
import { Escenario, pesos } from '../ayudas/operacion.js';

/**
 * Etapa B de la 2.0.0, contra MariaDB: anular un ítem pagado (QA-36, QA-37),
 * anular un pago (QA-38) y corregir su medio (CU-24), anular y reabrir una
 * cuenta (CU-17, RN-18, DV-12), moverla de mesa (CU-14) y "Pidió la cuenta",
 * con los casos de concurrencia de 05 §7.2.
 */
let app: AppPrueba;
let e: Escenario;
let sofi: Navegador;
let martin: Navegador;

beforeAll(async () => {
  app = await levantarApp('desarrollo');
  e = new Escenario(app, await gerenteListo(app.url));
  sofi = await e.usuario('sofi', ['MOZO']);
  martin = await e.usuario('martin', ['MOZO']);
  const cat = (await e.gerente.post('/api/carta/categorias', { nombre: 'Todo', activa: true })).json.id;
  await e.producto(cat, 'Pinta', 'BARRA', [['Unidad', 5000]]);
  await e.producto(cat, 'Empanada', 'COCINA', [['Unidad', 1000]]);
  await e.producto(cat, 'Hamburguesa', 'COCINA', [['Unidad', 9500]]);
  await e.cargarMedios(sofi);
  await e.gerente.post('/api/jornada', { efectivoInicialCentavos: pesos(10000) });
});
afterAll(async () => {
  await app.cerrar();
});

const anular = (n: Navegador, itemId: number, datos: { cantidad: number; motivo?: string; destino?: 'DEVOLUCION' | 'CREDITO' | null }) =>
  n.post(`/api/items/${itemId}/anular`, { motivo: 'Mal tirada', destino: null, ...datos });

describe('CU-13 3a: anular un ítem pagado (RF-COB-13)', () => {
  it('QA-36: una pinta de $ 5.000 pagada con 20 % a cuenta, anulada: se devuelven $ 4.000 y el cliente recupera sus $ 5.000', async () => {
    const id = await e.abrirMesa(sofi, '1');
    await e.pedir(sofi, id, [['Pinta', 1]]);
    await e.pagar(sofi, id, [['Pinta']], [e.m('QR', 5000)]);
    const pinta = await e.item(sofi, id, 'Pinta');
    await sofi.post(`/api/items/${pinta.id}/descuento`, { tipo: 'PORCENTAJE', valor: 2000, motivo: 'Demora' });
    // Sin elegir destino, no se anula.
    expect((await anular(sofi, pinta.id, { cantidad: 1 })).json.codigo).toBe('ITEM_PAGADO');
    const r = await anular(sofi, pinta.id, { cantidad: 1, destino: 'DEVOLUCION' });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json).toEqual({ devueltoCentavos: pesos(4000), acreditadoCentavos: 0, prestamosAnulados: 0 });
    const d = await e.cuenta(sofi, id);
    expect(d.dinero).toMatchObject({ consumidoCentavos: 0, creditoCentavos: pesos(1000), dineroSinDevolverCentavos: pesos(1000) });
    expect(d.devoluciones).toEqual([expect.objectContaining({ origen: 'ANULACION_ITEM', importeCentavos: pesos(4000) })]);
    // Al cerrar, se devuelve el crédito: en total, $ 5.000.
    expect((await e.cerrar(sofi, id)).json.devueltoCentavos).toBe(pesos(1000));
  });

  it('"Dejar a cuenta" suma al crédito, que se usa en un pago posterior (pasos 8 y 9)', async () => {
    const id = await e.abrirMesa(sofi, '2');
    await e.pedir(sofi, id, [['Pinta', 2], ['Hamburguesa', 1]]);
    await e.pagar(sofi, id, [['Pinta']], [e.m('Efectivo', 10000)]);
    const pintas = await e.item(sofi, id, 'Pinta', { pagado: true });
    // Una de las dos pintas pagadas, a cuenta: se separa el ítem y lo pagado.
    const r = await anular(sofi, pintas.id, { cantidad: 1, destino: 'CREDITO' });
    expect(r.json).toEqual({ devueltoCentavos: 0, acreditadoCentavos: pesos(5000), prestamosAnulados: 0 });
    let d = await e.cuenta(sofi, id);
    expect(d.dinero.creditoCentavos).toBe(pesos(5000));
    expect(d.items.find((i) => i.nombre === 'Pinta')!.cantidad).toBe(1);
    expect(d.anulados).toEqual([expect.objectContaining({ cantidad: 1, nombre: 'Pinta' })]);
    // Paso 9: un pago con el crédito y otro medio.
    expect((await e.pagar(sofi, id, [['Hamburguesa']], [e.credito(5000), e.m('Débito', 4500)])).status).toBe(201);
    d = await e.cuenta(sofi, id);
    expect(d.dinero).toMatchObject({ creditoCentavos: 0, saldoCentavos: 0 });
  });

  it('QA-37: anular parte de un ítem pagado con descuento reparte el descuento y lo pagado', async () => {
    const id = await e.abrirMesa(sofi, '3');
    await e.pedir(sofi, id, [['Empanada', 3]]);
    const emp = await e.item(sofi, id, 'Empanada');
    await sofi.post(`/api/items/${emp.id}/descuento`, { tipo: 'IMPORTE', valor: pesos(1000), motivo: 'Demora' });
    await e.pagar(sofi, id, [['Empanada']], [e.m('Efectivo', 2000)]);
    // Se anula 1 de 3: lleva $ 333,33 de descuento y se pagó $ 666,67 por ella.
    const r = await anular(sofi, emp.id, { cantidad: 1, destino: 'DEVOLUCION' });
    expect(r.json.devueltoCentavos).toBe(66667);
    const d = await e.cuenta(sofi, id);
    expect(d.dinero).toMatchObject({ consumidoCentavos: 133333, pagadoCentavos: pesos(2000), dineroSinDevolverCentavos: 133333 });
  });
});

describe('CU-23 y CU-24: anular un pago y corregir su medio', () => {
  let mesa: number;
  let pagoId: number;

  it('anula un pago cuyos ítems no cambiaron: vuelven a sin pagar (paso 11)', async () => {
    mesa = await e.abrirMesa(sofi, '4');
    await e.pedir(sofi, mesa, [['Pinta', 1], ['Hamburguesa', 1]]);
    pagoId = (await e.pagar(sofi, mesa, [['Pinta']], [e.m('QR', 5000)])).json.pagoId;
    // Dos personas lo anulan a la vez: la segunda recibe un aviso.
    const [a, b] = await Promise.all([sofi.post(`/api/pagos/${pagoId}/anular`, { motivo: 'Error de carga' }), martin.post(`/api/pagos/${pagoId}/anular`, { motivo: 'Error de carga' })]);
    expect([a.status, b.status].sort()).toEqual([204, 409]);
    expect([a, b].find((x) => x.status === 409)!.json.codigo).toBe('PAGO_YA_ANULADO');
    const d = await e.cuenta(sofi, mesa);
    expect(d.dinero).toMatchObject({ pagadoCentavos: 0, saldoCentavos: pesos(14500) });
    expect(d.pagos).toEqual([]);
  });

  it('corrige el medio de un pago: de QR a efectivo, sin tocar sus ítems (paso 10)', async () => {
    const pago = (await e.pagar(sofi, mesa, [['Pinta']], [e.m('QR', 5000)])).json.pagoId;
    const d = await e.cuenta(sofi, mesa);
    const vistos = d.pagos.find((p) => p.id === pago)!.medios.map((m) => m.id);
    // Iguales a los registrados: no hay nada que corregir.
    expect((await sofi.post(`/api/pagos/${pago}/corregir`, { mediosVistos: vistos, medios: [e.m('QR', 5000)], motivo: 'x' })).json.codigo).toBe('MEDIOS_IGUALES');
    expect((await sofi.post(`/api/pagos/${pago}/corregir`, { mediosVistos: vistos, medios: [e.m('Efectivo', 4000)], motivo: 'x' })).json.codigo).toBe('PAGOS_NO_SUMAN');
    expect((await sofi.post(`/api/pagos/${pago}/corregir`, { mediosVistos: vistos, medios: [e.m('Efectivo', 5000)], motivo: 'Se registró otro medio' })).status).toBe(204);
    // 5a: otro corrige con los medios viejos que vio.
    expect((await martin.post(`/api/pagos/${pago}/corregir`, { mediosVistos: vistos, medios: [e.m('Débito', 5000)], motivo: 'x' })).json.codigo).toBe('PAGO_CAMBIO');
    const despues = await e.cuenta(sofi, mesa);
    expect(despues.pagos.find((p) => p.id === pago)!.medios.map((m) => [m.nombre, m.importeCentavos])).toEqual([['Efectivo', pesos(5000)]]);
    expect(despues.items.find((i) => i.nombre === 'Pinta')!.pago?.id).toBe(pago);
    // La caja cuenta el pago en el medio nuevo.
    const panel = (await e.gerente.get('/api/jornada')).json;
    expect(panel.resumen.cobradoPorMedio.find((m: { nombre: string }) => m.nombre === 'QR').totalCentavos).toBe(pesos(5000)); // el de la mesa 1
  });

  it('QA-38: un pago con un ítem anulado después o con descuento a cuenta no se anula; se corrige el medio', async () => {
    const d = await e.cuenta(sofi, mesa);
    const pago = d.pagos[0]!;
    const pinta = d.items.find((i) => i.nombre === 'Pinta')!;
    await sofi.post(`/api/items/${pinta.id}/descuento`, { tipo: 'PORCENTAJE', valor: 1000, motivo: 'Demora' });
    const r = await sofi.post(`/api/pagos/${pago.id}/anular`, { motivo: 'x' });
    expect(r.json.codigo).toBe('PAGO_CON_MOVIMIENTOS');
    expect(r.json.mensaje).toMatch(/Pinta tiene un descuento a cuenta/);
    expect((await sofi.post(`/api/pagos/${pago.id}/corregir`, { mediosVistos: pago.medios.map((m) => m.id), medios: [e.m('Débito', 5000)], motivo: 'Error de carga' })).status).toBe(204);
  });
});

describe('CU-17: anular y reabrir una cuenta (gerente)', () => {
  it('solo el gerente; con dinero cobrado sin devolver no se anula (RN-24)', async () => {
    const id = await e.abrirMesa(sofi, '5');
    await e.pedir(sofi, id, [['Pinta', 1], ['Hamburguesa', 1]]);
    expect((await sofi.post(`/api/cuentas/${id}/anular`, { motivo: 'x' })).status).toBe(403);
    await e.pagar(sofi, id, [['Pinta']], [e.m('Efectivo', 5000)]);
    expect((await e.gerente.post(`/api/cuentas/${id}/anular`, { motivo: 'Abierta por error' })).json.codigo).toBe('CUENTA_CON_DINERO');
    const pago = (await e.cuenta(sofi, id)).pagos[0]!.id;
    await sofi.post(`/api/pagos/${pago}/anular`, { motivo: 'Error de carga' });
    expect((await e.gerente.post(`/api/cuentas/${id}/anular`, { motivo: 'Abierta por error' })).status).toBe(204);
    const d = await e.cuenta(sofi, id);
    expect(d.cuenta.estado).toBe('ANULADA');
    expect(d.items).toEqual([]);
    expect(d.anulados).toHaveLength(2);
  });

  it('reabrir anula solo lo del cierre: vuelven los pagos a cuenta y el crédito; se cierra de nuevo (paso 15, RN-18)', async () => {
    const id = await e.abrirMesa(sofi, '6');
    await e.pedir(sofi, id, [['Pinta', 1], ['Hamburguesa', 1]]);
    await e.pagar(sofi, id, [['Pinta']], [e.m('Efectivo', 5000)]);
    const pinta = await e.item(sofi, id, 'Pinta');
    await sofi.post(`/api/items/${pinta.id}/descuento`, { tipo: 'PORCENTAJE', valor: 2000, motivo: 'Demora' });
    // Cierre con 10 % sobre lo consumido ($ 13.500): se cobran $ 9.500 − $ 1.350 y se devuelve el crédito.
    const clave = randomUUID();
    const v = (await e.cuenta(sofi, id)).cuenta.version;
    const cierre = { clave, version: v, confirmaSinEntregar: true, descuentoCuenta: { tipo: 'PORCENTAJE', valor: 1000, motivo: 'Invitación de la casa' }, medios: [e.m('QR', 8150)] };
    const r = await sofi.post(`/api/cuentas/${id}/cierre`, cierre);
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json).toMatchObject({ cobradoCentavos: pesos(8150), devueltoCentavos: pesos(1000), repetido: false });
    // DV-12: el reintento con la misma clave responde el cierre ya registrado.
    const otra = await sofi.post(`/api/cuentas/${id}/cierre`, cierre);
    expect(otra.status).toBe(200);
    expect(otra.json).toMatchObject({ cobradoCentavos: pesos(8150), repetido: true });

    expect((await sofi.post(`/api/cuentas/${id}/reabrir`, { motivo: 'x' })).status).toBe(403);
    expect((await e.gerente.post(`/api/cuentas/${id}/reabrir`, { motivo: 'Se cobró mal' })).status).toBe(200);
    let d = await e.cuenta(sofi, id);
    expect(d.cuenta.estado).toBe('ABIERTA');
    // Quedan el pago a cuenta y el descuento por ítem; vuelven el crédito y el saldo.
    expect(d.pagos.map((p) => p.tipo)).toEqual(['A_CUENTA']);
    expect(d.devoluciones).toEqual([]);
    expect(d.dinero).toMatchObject({ creditoCentavos: pesos(1000), saldoCentavos: pesos(9500), descuentoCuentaCentavos: 0 });
    // La mesa vuelve a estar ocupada por la cuenta reabierta.
    expect((await e.salon(sofi)).sectores[0]!.mesas.find((m) => m.nombre === '6')!.cuenta?.id).toBe(id);
    // Se cierra de nuevo, con un cierre nuevo.
    const v2 = (await e.cuenta(sofi, id)).cuenta.version;
    const r2 = await sofi.post(`/api/cuentas/${id}/cierre`, { clave: randomUUID(), version: v2, confirmaSinEntregar: true, descuentoCuenta: null, medios: [e.m('Efectivo', 8500), e.credito(1000)] });
    expect(r2.status, JSON.stringify(r2.json)).toBe(200);
    d = await e.cuenta(sofi, id);
    expect(d.cuenta.estado).toBe('CERRADA');
    expect(d.dinero.creditoCentavos).toBe(0);
  });

  it('QA-40: si la mesa ya tiene otra cuenta, la reabierta queda como mesa con nombre, y se pide el nombre con una sugerencia', async () => {
    const id = await e.abrirMesa(sofi, '7');
    await e.pedir(sofi, id, [['Pinta', 1]]);
    await e.cerrar(sofi, id, { medios: [e.m('Efectivo', 5000)] });
    const nueva = await e.abrirMesa(martin, '7');
    const sinNombre = await e.gerente.post(`/api/cuentas/${id}/reabrir`, { motivo: 'Se cobró mal' });
    expect(sinNombre.status).toBe(409);
    expect(sinNombre.json).toMatchObject({ codigo: 'NOMBRE_REQUERIDO', datos: { sugerencia: 'Mesa 7 (reabierta)' } });
    const r = await e.gerente.post(`/api/cuentas/${id}/reabrir`, { motivo: 'Se cobró mal', nombre: sinNombre.json.datos.sugerencia });
    expect(r.json).toEqual({ sinMesa: true });
    const s = await e.salon(sofi);
    expect(s.sectores[1]!.mesas.find((m) => m.nombre === '7')!.cuenta?.id).toBe(nueva);
    expect(s.conNombre.map((c) => [c.id, c.titulo])).toEqual([[id, 'Mesa 7 (reabierta)']]);
  });
});

describe('CU-14 y RF-ATE-10: mover de mesa y "Pidió la cuenta"', () => {
  it('mueve la cuenta a una mesa libre, con sus pagos y su crédito; dos mozos sobre la misma mesa: MESA_OCUPADA', async () => {
    const a = await e.abrirMesa(sofi, '8');
    const b = await e.abrirMesa(martin, '9');
    await e.pedir(sofi, a, [['Pinta', 1]]);
    await e.pagar(sofi, a, [['Pinta']], [e.m('Efectivo', 5000)]);
    const destino = await e.idMesa(sofi, '10');
    const [x, y] = await Promise.all([sofi.pedir('PUT', `/api/cuentas/${a}/mesa`, { mesaId: destino }), martin.pedir('PUT', `/api/cuentas/${b}/mesa`, { mesaId: destino })]);
    expect([x.status, y.status].sort()).toEqual([204, 409]);
    expect([x, y].find((r) => r.status === 409)!.json.codigo).toBe('MESA_OCUPADA');
    const ganador = x.status === 204 ? a : b;
    expect((await e.salon(sofi)).sectores[1]!.mesas.find((m) => m.nombre === '10')!.cuenta?.id).toBe(ganador);
    if (ganador === a) expect((await e.cuenta(sofi, a)).dinero.pagadoCentavos).toBe(pesos(5000));
  });

  it('marca "Pidió la cuenta", se ve en el listado, y un pedido nuevo la apaga', async () => {
    const id = await e.abrirMesa(sofi, '11');
    await e.pedir(sofi, id, [['Pinta', 1]]);
    expect((await sofi.pedir('PUT', `/api/cuentas/${id}/pidio-la-cuenta`, { valor: true })).status).toBe(204);
    expect((await e.salon(sofi)).sectores[1]!.mesas.find((m) => m.nombre === '11')!.cuenta?.pidioCuenta).toBe(true);
    await e.pedir(sofi, id, [['Pinta', 1]]);
    expect((await e.cuenta(sofi, id)).cuenta.pidioCuenta).toBe(false);
  });
});

describe('RF-REP-05: reporte de anulaciones, devoluciones y descuentos', () => {
  it('reúne lo anulado, devuelto, descontado y corregido de la jornada, solo para el gerente', async () => {
    expect((await sofi.get('/api/reportes/anulaciones')).status).toBe(403);
    const r = await e.gerente.get('/api/reportes/anulaciones');
    expect(r.status).toBe(200);
    expect(r.json.jornadas[0]).toMatchObject({ abierta: true });
    const regs = r.json.registros as { tipo: string; cuenta: string; detalle: string; destino: string | null; importeCentavos: number; estadoAlAnular: string | null; pagado: boolean | null; usuario: string; rol: string | null }[];
    const de = (tipo: string, cuenta: string) => regs.filter((x) => x.tipo === tipo && x.cuenta === cuenta);
    // Mesa 1: la pinta pagada (la de barra sale entregada), anulada con devolución de $ 4.000 (QA-36), y su descuento a cuenta.
    expect(de('ITEM', 'Mesa 1')).toEqual([expect.objectContaining({ detalle: '1 × Pinta', pagado: true, destino: 'EFECTIVO', importeCentavos: pesos(4000), estadoAlAnular: 'ENTREGADO', rol: 'MOZO' })]);
    expect(de('DESCUENTO', 'Mesa 1')).toEqual([expect.objectContaining({ destino: 'CREDITO', importeCentavos: pesos(1000) })]);
    expect(de('DEVOLUCION', 'Mesa 1')).toEqual([expect.objectContaining({ destino: 'EFECTIVO', importeCentavos: pesos(1000) })]);
    // Mesa 2: a cuenta.
    expect(de('ITEM', 'Mesa 2')[0]).toMatchObject({ destino: 'CREDITO', importeCentavos: pesos(5000) });
    // Mesa 4: el pago anulado y la corrección de medio, con el antes y el después.
    expect(de('PAGO', 'Mesa 4')).toEqual([expect.objectContaining({ importeCentavos: pesos(5000) })]);
    expect(de('MEDIO', 'Mesa 4').map((x) => x.detalle)).toEqual(['Pago 2: QR $ 5.000 → Efectivo $ 5.000', 'Pago 2: Efectivo $ 5.000 → Débito $ 5.000']);
    // Mesa 5: anulada por el gerente con sus dos ítems, en una sola fila.
    expect(de('CUENTA', 'Mesa 5')).toEqual([expect.objectContaining({ rol: 'GERENTE', importeCentavos: pesos(14500) })]);
    expect(de('ITEM', 'Mesa 5')).toEqual([]);
    // Mesa 6: la reapertura.
    expect(de('REAPERTURA', 'Mesa 6')).toEqual([expect.objectContaining({ importeCentavos: pesos(8150), rol: 'GERENTE' })]);
  });

  it('el panel de la jornada lista las cuentas cerradas para reabrirlas', async () => {
    const panel = (await e.gerente.get('/api/jornada')).json;
    expect(panel.resumen.cerradas.map((c: { titulo: string }) => c.titulo)).toEqual(['Mesa 6', 'Mesa 1']);
    expect(panel.resumen.cuentasCerradas).toBe(panel.resumen.cerradas.length);
  });
});
