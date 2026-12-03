import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ComandaCocina } from '../../src/shared/api.js';
import { gerenteListo, levantarApp, type AppPrueba, type Navegador } from '../ayudas/app.js';
import { Escenario, pesos } from '../ayudas/operacion.js';

/**
 * Operación de la noche, versión 2.0.0, etapa A, contra MariaDB: pedidos con
 * "Ya entregado", la franja "Para preparar en barra", la comanda de cocina
 * con ítems separados, descuentos por ítem, pagos a cuenta, anulación de
 * ítems sin pagar, cierre de cuenta y cuenta sin consumo (05 §7.2, §7.6, §12).
 */
let app: AppPrueba;
let e: Escenario;
let sofi: Navegador;
let martin: Navegador;
let cocinero: Navegador;

beforeAll(async () => {
  app = await levantarApp('desarrollo');
  e = new Escenario(app, await gerenteListo(app.url));
  sofi = await e.usuario('sofi', ['MOZO']);
  martin = await e.usuario('martin', ['MOZO']);
  cocinero = await e.usuario('cocinero', ['COCINERO']);
  const bebidas = (await e.gerente.post('/api/carta/categorias', { nombre: 'Bebidas', activa: true })).json.id;
  const comida = (await e.gerente.post('/api/carta/categorias', { nombre: 'Comida', activa: true })).json.id;
  await e.producto(bebidas, 'IPA', 'BARRA', [
    ['Pinta', 5000],
    ['Media pinta', 3400],
  ]);
  await e.producto(bebidas, 'Gaseosa', 'BARRA', [['Unidad', 2500]]);
  await e.producto(comida, 'Hamburguesa', 'COCINA', [['Unidad', 9500]]);
  await e.producto(comida, 'Empanada', 'COCINA', [['Unidad', 1000]]);
  await e.producto(comida, 'Picada', 'COCINA', [['Unidad', 25000]]);
  await e.producto(comida, 'Postre', 'COCINA', [['Unidad', 5000]]);
  await e.cargarMedios(sofi);
});
afterAll(async () => {
  await app.cerrar();
});

const comanda = async (): Promise<ComandaCocina> => (await cocinero.get('/api/comandas/cocina')).json;

describe('jornada y roles', () => {
  it('sin jornada no se abren cuentas (RN-01)', async () => {
    expect((await e.salon(sofi)).jornada).toBeNull();
    const r = await sofi.post('/api/cuentas', { tipo: 'MESA', mesaId: await e.idMesa(sofi, '1') });
    expect(r.json.codigo).toBe('SIN_JORNADA');
    expect((await e.gerente.post('/api/jornada', { efectivoInicialCentavos: pesos(20000) })).status).toBe(201);
  });

  it('el Mozo abre mesas numeradas y mesas con nombre; el Cocinero no ve las cuentas ni cobra (P-19, RN-17)', async () => {
    const barra = await sofi.post('/api/cuentas', { tipo: 'NOMBRE', nombre: 'Lucas' });
    expect(barra.status).toBe(201);
    expect((await cocinero.get('/api/salon')).status).toBe(403);
    expect((await cocinero.get(`/api/cuentas/${barra.json.id}`)).status).toBe(403);
    expect((await cocinero.post(`/api/cuentas/${barra.json.id}/cierre`, {})).status).toBe(403);
    expect((await sofi.get('/api/comandas/cocina')).status).toBe(403);
  });
});

describe('CU-10: pedido con "Ya entregado" y la franja "Para preparar en barra" (P-20)', () => {
  let mesa1: number;

  it('con "Ya entregado", las bebidas nacen Entregadas y la comida va a la cocina', async () => {
    mesa1 = await e.abrirMesa(sofi, '1');
    const r = await e.pedir(sofi, mesa1, [['Pinta IPA', 2], ['Hamburguesa', 1, 'sin cebolla']]);
    expect(r.status).toBe(201);
    const d = await e.cuenta(sofi, mesa1);
    expect(d.items.map((i) => [i.nombre, i.estado])).toEqual([
      ['Pinta IPA', 'ENTREGADO'],
      ['Hamburguesa', 'PENDIENTE'],
    ]);
    const item = await app.db.selectFrom('item').select('entregado_por').where('id', '=', d.items[0]!.id).executeTakeFirstOrThrow();
    expect(item.entregado_por).not.toBeNull();
    expect(d.dinero).toMatchObject({ consumidoCentavos: pesos(19500), saldoCentavos: pesos(19500), creditoCentavos: 0 });
    const c = await comanda();
    expect(c.pedidos.flatMap((p) => p.lineas.map((l) => l.nombre))).toEqual(['Hamburguesa']);
    expect((await e.salon(sofi)).paraPrepararBarra).toEqual([]);
  });

  it('sin "Ya entregado", la bebida va a la franja; dos mozos la entregan a la vez y el segundo recibe un aviso claro (CU-12 3b)', async () => {
    await e.pedir(martin, mesa1, [['Gaseosa', 1, 'sin hielo']], false);
    const franja = (await e.salon(sofi)).paraPrepararBarra;
    expect(franja).toHaveLength(1);
    expect(franja[0]).toMatchObject({ titulo: 'Mesa 1', cantidad: 1, nombre: 'Gaseosa', observacion: 'sin hielo', pidio: 'martin', cerrada: false });
    // El pedido de barra no aparece en la comanda de cocina.
    expect((await comanda()).pedidos.flatMap((p) => p.lineas.map((l) => l.nombre))).toEqual(['Hamburguesa']);

    const id = franja[0]!.id;
    const [a, b] = await Promise.all([sofi.post('/api/items/entregar', { ids: [id] }), martin.post('/api/items/entregar', { ids: [id] })]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const segundo = [a, b].find((r) => r.status === 409)!;
    expect(segundo.json.codigo).toBe('ITEM_YA_ENTREGADO');
    expect(segundo.json.mensaje).toMatch(/^(sofi|martin) ya la entregó a las \d\d:\d\d\. No hace falta prepararla\.$/);
    expect((await e.salon(sofi)).paraPrepararBarra).toEqual([]);
  });

  it('una bebida no pasa por preparación: la cocina no la puede cambiar (CHECK de 05 §6.2)', async () => {
    const pinta = await e.item(sofi, mesa1, 'Pinta IPA');
    expect((await cocinero.put('/api/comandas/items/estado', { ids: [pinta.id], estado: 'EN_PREPARACION' })).json.codigo).toBe('NO_ES_COCINA');
    await expect(app.db.updateTable('item').set({ estado: 'LISTO' }).where('id', '=', pinta.id).execute()).rejects.toThrow(/item_bebida_sin_preparacion/);
  });
});

describe('CU-11: comanda de cocina con ítems separados (QA-39)', () => {
  let mesa2: number;

  it('las partes de un ítem en el mismo estado son una sola línea; si cambian por separado, se separan, y vuelven a juntarse', async () => {
    mesa2 = await e.abrirMesa(sofi, '2');
    await e.pedir(sofi, mesa2, [['Empanada', 3]]);
    // Se paga 1 de 3: el ítem se separa en la cuenta, pero la cocina ve una sola línea.
    expect((await e.pagar(sofi, mesa2, [['Empanada', 1]], [e.m('Efectivo', 1000)])).status).toBe(201);
    let linea = (await comanda()).pedidos.find((p) => p.destino === 'Mesa 2')!.lineas;
    expect(linea).toHaveLength(1);
    expect(linea[0]).toMatchObject({ cantidad: 3, nombre: 'Empanada', estado: 'PENDIENTE' });
    expect(linea[0]!.ids).toHaveLength(2);

    // El botón cambia todas las partes juntas.
    expect((await cocinero.put('/api/comandas/items/estado', { ids: linea[0]!.ids, estado: 'EN_PREPARACION' })).json.cambiados).toBe(2);
    // Una parte sola pasa a Listo: dos líneas.
    expect((await cocinero.put('/api/comandas/items/estado', { ids: [linea[0]!.ids[1]], estado: 'LISTO' })).status).toBe(200);
    linea = (await comanda()).pedidos.find((p) => p.destino === 'Mesa 2')!.lineas;
    expect(linea.map((l) => [l.cantidad, l.estado]).sort()).toEqual([
      [1, 'LISTO'],
      [2, 'EN_PREPARACION'],
    ]);
    // La otra también: se juntan solas.
    const enPrep = linea.find((l) => l.estado === 'EN_PREPARACION')!;
    await cocinero.put('/api/comandas/items/estado', { ids: enPrep.ids, estado: 'LISTO' });
    linea = (await comanda()).pedidos.find((p) => p.destino === 'Mesa 2')!.lineas;
    expect(linea).toEqual([expect.objectContaining({ cantidad: 3, estado: 'LISTO' })]);
  });

  it('si una parte ya cambió, el botón rechaza todo con el estado vigente (05 §6.3)', async () => {
    const linea = (await comanda()).pedidos.find((p) => p.destino === 'Mesa 2')!.lineas[0]!;
    await sofi.post('/api/items/entregar', { ids: [linea.ids[0]] });
    const r = await cocinero.put('/api/comandas/items/estado', { ids: linea.ids, estado: 'EN_PREPARACION' });
    expect(r.json.codigo).toBe('ITEM_CAMBIO');
  });

  it('el mozo entrega lo listo; uno de cocina que no está listo, solo el gerente (decisión 13)', async () => {
    const hamb = await e.item(sofi, (await e.salon(sofi)).sectores[0]!.mesas[0]!.cuenta!.id, 'Hamburguesa');
    expect((await sofi.post('/api/items/entregar', { ids: [hamb.id] })).json.codigo).toBe('ITEM_NO_LISTO');
    expect((await e.gerente.post('/api/items/entregar', { ids: [hamb.id] })).status).toBe(200);
  });
});

describe('CU-13: anular un ítem sin pagar, en cualquier estado (P-21)', () => {
  let mesa3: number;

  it('lo anula cualquier mozo, también Listo; la cocina recibe el aviso con el estado en que estaba', async () => {
    mesa3 = await e.abrirMesa(sofi, '3');
    await e.pedir(sofi, mesa3, [['Hamburguesa', 2], ['Postre', 1]]);
    const hamb = await e.item(sofi, mesa3, 'Hamburguesa');
    await cocinero.put('/api/comandas/items/estado', { ids: [hamb.id], estado: 'LISTO' });
    // Anula 1 de 2: se separa y se anula la parte.
    expect((await martin.post(`/api/items/${hamb.id}/anular`, { cantidad: 1, motivo: 'Cambió de idea' })).status).toBe(200);
    const c = await comanda();
    const aviso = c.avisos.find((a) => a.destino === 'Mesa 3')!;
    expect(aviso).toMatchObject({ cantidad: 1, nombre: 'Hamburguesa', motivo: 'Cambió de idea', usuario: 'martin', estadoPrevio: 'LISTO' });
    expect(c.pedidos.find((p) => p.destino === 'Mesa 3')!.lineas.find((l) => l.nombre === 'Hamburguesa')).toMatchObject({ cantidad: 1, estado: 'LISTO' });
    const d = await e.cuenta(sofi, mesa3);
    expect(d.dinero.consumidoCentavos).toBe(pesos(9500 + 5000));
    expect(d.anulados).toEqual([expect.objectContaining({ cantidad: 1, nombre: 'Hamburguesa', estadoAlAnular: 'LISTO' })]);
  });

  it('un ítem ya Entregado se anula sin aviso a la cocina (QA-39)', async () => {
    const postre = await e.item(sofi, mesa3, 'Postre');
    await e.gerente.post('/api/items/entregar', { ids: [postre.id] });
    await sofi.post(`/api/items/${postre.id}/anular`, { cantidad: 1, motivo: 'Error de carga' });
    expect((await comanda()).avisos.filter((a) => a.destino === 'Mesa 3').map((a) => a.nombre)).toEqual(['Hamburguesa']);
  });

  it('un ítem pagado todavía no se anula en la etapa A', async () => {
    const mesa2 = (await e.salon(sofi)).sectores[0]!.mesas[1]!.cuenta!.id;
    const pagada = await e.item(sofi, mesa2, 'Empanada', { pagado: true });
    expect((await sofi.post(`/api/items/${pagada.id}/anular`, { cantidad: 1, motivo: 'x' })).json.codigo).toBe('ITEM_PAGADO');
  });
});

describe('RF-COB-10 a: descuento por ítem', () => {
  let mesa4: number;

  it('sobre un ítem sin pagar baja el saldo y se puede quitar; uno solo por ítem; no supera su base', async () => {
    mesa4 = await e.abrirMesa(sofi, '4');
    await e.pedir(sofi, mesa4, [['Pinta IPA', 1], ['Hamburguesa', 1]]);
    const pinta = await e.item(sofi, mesa4, 'Pinta IPA');
    expect((await sofi.post(`/api/items/${pinta.id}/descuento`, { tipo: 'IMPORTE', valor: pesos(6000), motivo: 'Demora' })).json.codigo).toBe('DESCUENTO_SUPERA_BASE');
    expect((await sofi.post(`/api/items/${pinta.id}/descuento`, { tipo: 'PORCENTAJE', valor: 2000, motivo: 'Demora' })).status).toBe(204);
    expect((await sofi.post(`/api/items/${pinta.id}/descuento`, { tipo: 'PORCENTAJE', valor: 1000, motivo: 'Demora' })).json.codigo).toBe('DESCUENTO_EXISTENTE');
    let d = await e.cuenta(sofi, mesa4);
    expect(d.dinero.saldoCentavos).toBe(pesos(4000 + 9500));
    expect((await sofi.pedir('DELETE', `/api/items/${pinta.id}/descuento`)).status).toBe(204);
    d = await e.cuenta(sofi, mesa4);
    expect(d.dinero.saldoCentavos).toBe(pesos(14500));
  });

  it('sobre un ítem ya pagado queda a cuenta, como crédito, y ya no se quita', async () => {
    expect((await e.pagar(sofi, mesa4, [['Pinta IPA']], [e.m('QR', 5000)])).status).toBe(201);
    const pinta = await e.item(sofi, mesa4, 'Pinta IPA');
    expect((await sofi.post(`/api/items/${pinta.id}/descuento`, { tipo: 'PORCENTAJE', valor: 2000, motivo: 'Invitación de la casa' })).status).toBe(204);
    const d = await e.cuenta(sofi, mesa4);
    expect(d.items.find((i) => i.id === pinta.id)!.descuento).toMatchObject({ aCuenta: true, importeCentavos: pesos(1000) });
    expect(d.dinero).toMatchObject({ creditoCentavos: pesos(1000), saldoCentavos: pesos(9500), pagadoCentavos: pesos(5000) });
    expect((await sofi.pedir('DELETE', `/api/items/${pinta.id}/descuento`)).json.codigo).toBe('DESCUENTO_PAGADO');
    // El listado muestra el crédito.
    const mesa = (await e.salon(sofi)).sectores[0]!.mesas.find((m) => m.nombre === '4')!;
    expect(mesa.cuenta).toMatchObject({ saldoCentavos: pesos(9500), creditoCentavos: pesos(1000) });
  });
});

describe('CU-16: pago a cuenta', () => {
  let mesa5: number;

  it('paga ítems elegidos con dos medios y vuelto; la cuenta sigue abierta', async () => {
    mesa5 = await e.abrirMesa(sofi, '5');
    await e.pedir(sofi, mesa5, [['Pinta IPA', 2], ['Hamburguesa', 1]]);
    const r = await e.pagar(sofi, mesa5, [['Pinta IPA', 1]], [e.m('Efectivo', 3000, 5000), e.m('Débito', 2000)]);
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    expect(r.json).toMatchObject({ numero: 1, importeCentavos: pesos(5000), vueltoCentavos: pesos(2000), repetido: false });
    const d = await e.cuenta(sofi, mesa5);
    expect(d.cuenta.estado).toBe('ABIERTA');
    expect(d.items.map((i) => [i.nombre, i.cantidad, i.pago?.numero ?? null])).toEqual([
      ['Pinta IPA', 1, null],
      ['Hamburguesa', 1, null],
      ['Pinta IPA', 1, 1],
    ]);
    expect(d.dinero).toMatchObject({ pagadoCentavos: pesos(5000), saldoCentavos: pesos(14500) });
    expect(d.pagos[0]!.medios.map((m) => [m.nombre, m.importeCentavos, m.recibidoCentavos])).toEqual([
      ['Efectivo', pesos(3000), pesos(5000)],
      ['Débito', pesos(2000), null],
    ]);
  });

  it('si se corta la conexión, el reintento con la misma clave no duplica el pago (DV-12)', async () => {
    const clave = randomUUID();
    const a = await e.pagar(sofi, mesa5, [['Hamburguesa']], [e.m('QR', 9500)], clave);
    expect(a.status).toBe(201);
    const b = await sofi.post(`/api/cuentas/${mesa5}/pagos`, { clave, items: [{ itemId: a.json.pagoId, cantidad: 1, aPagarVistoCentavos: 0 }], medios: [] });
    expect(b.status).toBe(200);
    expect(b.json).toMatchObject({ pagoId: a.json.pagoId, repetido: true });
    expect((await e.cuenta(sofi, mesa5)).pagos).toHaveLength(2);
  });

  it('dos mozos pagan el mismo ítem a la vez: uno solo se registra, y el otro sabe quién lo cobró (7a)', async () => {
    const pinta = await e.item(sofi, mesa5, 'Pinta IPA', { pagado: false });
    const cuerpo = (clave: string) => ({ clave, items: [{ itemId: pinta.id, cantidad: 1, aPagarVistoCentavos: pinta.aPagarCentavos }], medios: [e.m('QR', 5000)] });
    const [a, b] = await Promise.all([sofi.post(`/api/cuentas/${mesa5}/pagos`, cuerpo(randomUUID())), martin.post(`/api/cuentas/${mesa5}/pagos`, cuerpo(randomUUID()))]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
    const rechazo = [a, b].find((r) => r.status === 409)!;
    expect(rechazo.json.codigo).toBe('PAGO_CAMBIO');
    expect((await e.cuenta(sofi, mesa5)).dinero.saldoCentavos).toBe(0);
  });

  it('si el importe cambió desde que se abrió el cobro, se rechaza (PAGO_CAMBIO)', async () => {
    const mesa6 = await e.abrirMesa(sofi, '6');
    await e.pedir(sofi, mesa6, [['Gaseosa', 1]]);
    const g = await e.item(sofi, mesa6, 'Gaseosa');
    await martin.post(`/api/items/${g.id}/descuento`, { tipo: 'PORCENTAJE', valor: 5000, motivo: 'Demora' });
    const r = await sofi.post(`/api/cuentas/${mesa6}/pagos`, { clave: randomUUID(), items: [{ itemId: g.id, cantidad: 1, aPagarVistoCentavos: g.aPagarCentavos }], medios: [e.m('QR', 2500)] });
    expect(r.json.codigo).toBe('PAGO_CAMBIO');
    expect(r.json.mensaje).toContain('ahora debe $ 1.250');
  });

  it('QA-37: de 3 empanadas por $ 3.000 con $ 1.000 de descuento, la que se paga cobra $ 666,67', async () => {
    const mesa7 = await e.abrirMesa(sofi, '7');
    await e.pedir(sofi, mesa7, [['Empanada', 3]]);
    const emp = await e.item(sofi, mesa7, 'Empanada');
    await sofi.post(`/api/items/${emp.id}/descuento`, { tipo: 'IMPORTE', valor: pesos(1000), motivo: 'Demora' });
    const r = await e.pagar(sofi, mesa7, [['Empanada', 1]], [{ tipo: 'MEDIO', medioPagoId: e.medio('Efectivo'), importeCentavos: 66667, recibidoCentavos: null }]);
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    const d = await e.cuenta(sofi, mesa7);
    const pagada = d.items.find((i) => i.pago)!;
    const resto = d.items.find((i) => !i.pago)!;
    expect([pagada.cantidad, pagada.descuento?.importeCentavos, pagada.aPagarCentavos]).toEqual([1, 33333, 66667]);
    expect([resto.cantidad, resto.descuento?.importeCentavos, resto.aPagarCentavos]).toEqual([2, 66667, 133333]);
  });

  it('el crédito se usa solo si se elige, y no más que el disponible (RF-COB-02, 5b)', async () => {
    const mesa4 = (await e.salon(sofi)).sectores[0]!.mesas.find((m) => m.nombre === '4')!.cuenta!.id;
    let r = await e.pagar(sofi, mesa4, [['Hamburguesa']], [e.credito(2000), e.m('Efectivo', 7500)]);
    expect(r.json.codigo).toBe('CREDITO_INSUFICIENTE');
    r = await e.pagar(sofi, mesa4, [['Hamburguesa']], [e.credito(1000), e.m('Efectivo', 8500)]);
    expect(r.status).toBe(201);
    const d = await e.cuenta(sofi, mesa4);
    expect(d.dinero).toMatchObject({ creditoCentavos: 0, saldoCentavos: 0 });
    // El crédito no es un medio de caja.
    const panel = (await e.gerente.get('/api/jornada')).json;
    expect(panel.resumen.cobradoPorMedio.map((m: { nombre: string }) => m.nombre)).not.toContain('Crédito de la cuenta');
  });

  it('los medios tienen que sumar el pago; lo invitado al 100 % no se paga a cuenta (DV-08)', async () => {
    const mesa8 = await e.abrirMesa(sofi, '8');
    await e.pedir(sofi, mesa8, [['Gaseosa', 1], ['Postre', 1]]);
    expect((await e.pagar(sofi, mesa8, [['Gaseosa']], [e.m('QR', 2000)])).json.codigo).toBe('PAGOS_NO_SUMAN');
    const g = await e.item(sofi, mesa8, 'Gaseosa');
    await sofi.post(`/api/items/${g.id}/descuento`, { tipo: 'PORCENTAJE', valor: 10000, motivo: 'Invitación de la casa' });
    expect((await e.pagar(sofi, mesa8, [['Gaseosa']], [])).json.codigo).toBe('PAGO_SIN_IMPORTE');
    // Junto con otro ítem, sí: queda pagado por $ 0.
    expect((await e.pagar(sofi, mesa8, [['Gaseosa'], ['Postre']], [e.m('QR', 5000)])).status).toBe(201);
  });
});

describe('CU-22: cerrar cuenta', () => {
  it('2b: $ 30.000 consumidos, $ 25.000 pagados y 10 % sobre la cuenta: se cobran $ 2.000', async () => {
    const id = await e.abrirMesa(sofi, '9');
    await e.pedir(sofi, id, [['Picada', 1], ['Postre', 1]]);
    await e.pagar(sofi, id, [['Picada']], [e.m('Efectivo', 25000)]);
    const r = await e.cerrar(sofi, id, { descuento: { tipo: 'PORCENTAJE', valor: 1000, motivo: 'Invitación de la casa' }, medios: [e.m('Efectivo', 2000, 5000)] });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json).toMatchObject({ titulo: 'Mesa 9', consumidoCentavos: pesos(27000), cobradoCentavos: pesos(2000), vueltoCentavos: pesos(3000), devueltoCentavos: 0, sinEntregar: 2 });
    const d = await e.cuenta(sofi, id);
    expect(d.cuenta.estado).toBe('CERRADA');
    expect(d.dinero).toMatchObject({ creditoCentavos: 0, sinPagarCentavos: 0, saldoCentavos: 0 });
    // La mesa queda libre, y lo que sigue en la cocina lleva la marca "cerrada" (DV-01).
    expect((await e.salon(sofi)).sectores[1]!.mesas.find((m) => m.nombre === '9')!.cuenta).toBeNull();
    expect((await comanda()).pedidos.find((p) => p.destino === 'Mesa 9')!.cerrada).toBe(true);
    // Cerrada, no admite pedidos ni pagos.
    expect((await e.pedir(sofi, id, [['Gaseosa', 1]])).json.codigo).toBe('CUENTA_CERRADA');
  });

  it('2b: con todo pagado, el 10 % se devuelve en efectivo ($ 3.000)', async () => {
    const id = await e.abrirMesa(sofi, '10');
    await e.pedir(sofi, id, [['Picada', 1], ['Postre', 1]]);
    await e.pagar(sofi, id, [['Picada'], ['Postre']], [e.m('Débito', 30000)]);
    const r = await e.cerrar(sofi, id, { descuento: { tipo: 'PORCENTAJE', valor: 1000, motivo: 'Demora' } });
    expect(r.json).toMatchObject({ cobradoCentavos: 0, devueltoCentavos: pesos(3000) });
    const d = await e.cuenta(sofi, id);
    expect(d.devoluciones).toEqual([expect.objectContaining({ origen: 'EXCESO_DESCUENTO', importeCentavos: pesos(3000) })]);
  });

  it('el crédito sin usar se devuelve al cerrar, y ninguna cuenta queda con crédito (RN-21)', async () => {
    const id = await e.abrirMesa(sofi, '11');
    await e.pedir(sofi, id, [['Pinta IPA', 1], ['Gaseosa', 1]]);
    await e.pagar(sofi, id, [['Pinta IPA']], [e.m('QR', 5000)]);
    const pinta = await e.item(sofi, id, 'Pinta IPA');
    await sofi.post(`/api/items/${pinta.id}/descuento`, { tipo: 'PORCENTAJE', valor: 4000, motivo: 'Error del local' });
    // $ 2.000 de crédito; el saldo de $ 2.500 se cobra en efectivo sin usarlo.
    const r = await e.cerrar(sofi, id, { medios: [e.m('Efectivo', 2500)] });
    expect(r.json).toMatchObject({ cobradoCentavos: pesos(2500), devueltoCentavos: pesos(2000) });
    expect((await e.cuenta(sofi, id)).dinero.creditoCentavos).toBe(0);
  });

  it('6b: si la cuenta cambió desde que se abrió el cierre, se rechaza con el saldo nuevo', async () => {
    const id = await e.abrirMesa(sofi, '12');
    await e.pedir(sofi, id, [['Gaseosa', 1]]);
    const vieja = (await e.cuenta(sofi, id)).cuenta.version;
    await e.pedir(martin, id, [['Gaseosa', 1]]);
    const r = await e.cerrar(sofi, id, { version: vieja, medios: [e.m('QR', 2500)] });
    expect(r.json.codigo).toBe('CUENTA_CAMBIO');
    expect(r.json.datos.saldoCentavos).toBe(pesos(5000));
  });

  it('6a: dos personas cierran la misma cuenta a la vez; la segunda recibe un aviso claro', async () => {
    const id = (await e.salon(sofi)).sectores[1]!.mesas.find((m) => m.nombre === '12')!.cuenta!.id;
    const d = await e.cuenta(sofi, id);
    const cuerpo = () => ({ clave: randomUUID(), version: d.cuenta.version, confirmaSinEntregar: true, descuentoCuenta: null, medios: [e.m('QR', 5000)] });
    const [a, b] = await Promise.all([sofi.post(`/api/cuentas/${id}/cierre`, cuerpo()), martin.post(`/api/cuentas/${id}/cierre`, cuerpo())]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const segundo = [a, b].find((r) => r.status === 409)!;
    expect(segundo.json.codigo).toBe('CUENTA_CERRADA');
    expect(segundo.json.mensaje).toMatch(/cerró esta cuenta/);
    // Un solo cobro.
    expect((await e.cuenta(sofi, id)).pagos).toHaveLength(1);
  });

  it('2a: con ítems sin entregar pide confirmación (RN-09)', async () => {
    const id = (await sofi.post('/api/cuentas', { tipo: 'NOMBRE', nombre: 'Gorra roja' })).json.id;
    await e.pedir(sofi, id, [['Hamburguesa', 1]]);
    expect((await e.cerrar(sofi, id, { confirma: false, medios: [e.m('QR', 9500)] })).json.codigo).toBe('HAY_SIN_ENTREGAR');
    expect((await e.cerrar(sofi, id, { confirma: true, medios: [e.m('QR', 9500)] })).status).toBe(200);
  });
});

describe('CU-22 1a: cerrar cuenta sin consumo (DV-07)', () => {
  it('una cuenta vacía o con todo anulado se cierra sin consumo; con ítems, no', async () => {
    const vacia = (await sofi.post('/api/cuentas', { tipo: 'NOMBRE', nombre: 'Error' })).json.id;
    expect((await e.cerrar(sofi, vacia)).json.codigo).toBe('CUENTA_VACIA');
    expect((await sofi.post(`/api/cuentas/${vacia}/cerrar-sin-consumo`, {})).status).toBe(204);
    expect((await e.cuenta(sofi, vacia)).cuenta.estado).toBe('ANULADA');

    const otra = (await sofi.post('/api/cuentas', { tipo: 'NOMBRE', nombre: 'Otra' })).json.id;
    await e.pedir(sofi, otra, [['Gaseosa', 1]]);
    expect((await sofi.post(`/api/cuentas/${otra}/cerrar-sin-consumo`, {})).json.codigo).toBe('CUENTA_CON_ITEMS');
    const g = await e.item(sofi, otra, 'Gaseosa');
    await sofi.post(`/api/items/${g.id}/anular`, { cantidad: 1, motivo: 'Error de carga' });
    expect((await sofi.post(`/api/cuentas/${otra}/cerrar-sin-consumo`, {})).status).toBe(204);
  });
});
