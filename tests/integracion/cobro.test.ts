import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DatosArqueo, DetalleCuenta, ListadoMesas, MedioPago, PanelJornada, PedidoCobro } from '../../src/shared/api.js';
import { gerenteListo, levantarApp, Navegador, type AppPrueba } from '../ayudas/app.js';

/**
 * Etapa 4: CU-16 Cobrar cuenta, CU-20 Movimiento de caja y CU-18 Cerrar
 * jornada con arqueo, contra MariaDB. Con el ejemplo del prototipo de cobro:
 * $ 38.000 − $ 6.000 = $ 32.000; − 10 % = $ 28.800 (pedido §4.2).
 */
let app: AppPrueba;
let gerente: Navegador;
let mozo: Navegador;
let barman: Navegador;
let cocinero: Navegador;
const pesos = (p: number) => p * 100;
const pres: Record<string, number> = {};
let medios: MedioPago[];
const medio = (nombre: string) => medios.find((m) => m.nombre === nombre)!.id;

async function usuario(nombre: string, roles: string[]): Promise<Navegador> {
  await gerente.post('/api/usuarios', { nombre, nombreUsuario: nombre, roles, contrasenaTemporal: 'temporal-123' });
  const n = new Navegador(app.url);
  await n.ingresar(nombre, 'temporal-123');
  await n.post('/api/sesion/contrasena', { nueva: `${nombre}-propia` });
  return n;
}

async function producto(categoriaId: number, nombre: string, sector: string, precio: number) {
  const r = await gerente.post('/api/carta/productos', {
    categoriaId,
    nombre,
    descripcion: null,
    sector,
    esTirada: false,
    activo: true,
    presentaciones: [{ nombre: 'Unidad', precioCentavos: pesos(precio), volumenMl: null, activa: true }],
  });
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  const carta = (await gerente.get('/api/carta')).json;
  pres[nombre] = carta.productos.find((p: { id: number }) => p.id === r.json.id).presentaciones[0].id;
}

const idMesa = async (nombre: string) => ((await mozo.get('/api/mesas')).json as ListadoMesas).sectores.flatMap((s) => s.mesas).find((m) => m.nombre === nombre)!.id;
const cuenta = async (id: number): Promise<DetalleCuenta> => (await mozo.get(`/api/cuentas/${id}`)).json;
const items = (d: DetalleCuenta) => d.pedidos.flatMap((p) => p.items);
const panel = async (): Promise<PanelJornada> => (await gerente.get('/api/jornada')).json;

async function abrirMesa(nombre: string, pedido: [string, number][]): Promise<number> {
  const r = await mozo.post('/api/cuentas', { tipo: 'MESA', mesaId: await idMesa(nombre) });
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  const p = await mozo.post(`/api/cuentas/${r.json.id}/pedidos`, {
    clave: randomUUID(),
    items: pedido.map(([n, cantidad]) => ({ presentacionId: pres[n], cantidad, observacion: null })),
  });
  expect(p.status).toBe(201);
  return r.json.id;
}

async function entregarTodo(cuentaId: number) {
  const ids = items(await cuenta(cuentaId)).map((i) => i.id);
  // El gerente puede marcar entregado directo (decisión 13).
  expect((await gerente.post('/api/items/entregar', { ids })).status).toBe(200);
}

function cobro(d: DetalleCuenta, p: Partial<PedidoCobro>): PedidoCobro {
  return { version: d.cuenta.version, confirmaSinEntregar: false, descuentosItem: [], descuentoCuenta: null, pagos: [], ...p };
}

beforeAll(async () => {
  app = await levantarApp('desarrollo');
  gerente = await gerenteListo(app.url);
  mozo = await usuario('mozo', ['MOZO']);
  barman = await usuario('barman', ['BARMAN']);
  cocinero = await usuario('cocinero', ['COCINERO']);
  const cat = (await gerente.post('/api/carta/categorias', { nombre: 'Todo', activa: true })).json.id;
  await producto(cat, 'Hamburguesa', 'COCINA', 9500);
  await producto(cat, 'Gaseosa', 'BARRA', 2500);
  await producto(cat, 'Pinta', 'BARRA', 5000);
  expect((await gerente.post('/api/jornada', { efectivoInicialCentavos: pesos(20000) })).status).toBe(201);
  medios = (await mozo.get('/api/medios-pago')).json;
});
afterAll(async () => {
  await app.cerrar();
});

describe('CU-16: cobrar cuenta', () => {
  let mesa4: number;

  it('el ejemplo del prototipo: $ 38.000 − $ 6.000 = $ 32.000; − 10 % = $ 28.800, con dos medios y vuelto', async () => {
    mesa4 = await abrirMesa('4', [['Hamburguesa', 4]]);
    await entregarTodo(mesa4);
    const d = await cuenta(mesa4);
    const r = await mozo.post(
      `/api/cuentas/${mesa4}/cobro`,
      cobro(d, {
        descuentosItem: [{ itemId: items(d)[0]!.id, tipo: 'IMPORTE', valor: pesos(6000), motivo: 'Demora' }],
        descuentoCuenta: { tipo: 'PORCENTAJE', valor: 1000, motivo: 'Invitación de la casa' },
        pagos: [
          { medioPagoId: medio('Efectivo'), importeCentavos: pesos(20000), recibidoCentavos: pesos(25000) },
          { medioPagoId: medio('Débito'), importeCentavos: pesos(8800), recibidoCentavos: null },
        ],
      }),
    );
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json).toMatchObject({ titulo: 'Mesa 4', totalBrutoCentavos: pesos(38000), descuentosCentavos: pesos(9200), totalCentavos: pesos(28800), vueltoCentavos: pesos(5000) });

    // Cobrada: la mesa queda libre y la cuenta muestra lo cobrado (RF-COB-05).
    const m: ListadoMesas = (await mozo.get('/api/mesas')).json;
    expect(m.sectores.flatMap((s) => s.mesas).find((x) => x.nombre === '4')!.cuenta).toBeNull();
    const despues = await cuenta(mesa4);
    expect(despues.cuenta.estado).toBe('COBRADA');
    expect(despues.cobro?.pagos).toEqual([
      { medio: 'Efectivo', importeCentavos: pesos(20000) },
      { medio: 'Débito', importeCentavos: pesos(8800) },
    ]);

    const p = await panel();
    expect(p.resumen?.cuentasCobradas).toBe(1);
    expect(p.resumen?.cobradoPorMedio.find((x) => x.nombre === 'Efectivo')?.totalCentavos).toBe(pesos(20000));
    expect(p.resumen?.efectivoEsperadoCentavos).toBe(pesos(40000));
  });

  it('5a: una cuenta cobrada no se vuelve a cobrar ni admite pedidos (RN-10)', async () => {
    const d = await cuenta(mesa4);
    const r = await mozo.post(`/api/cuentas/${mesa4}/cobro`, cobro(d, { pagos: [{ medioPagoId: medio('QR'), importeCentavos: 100, recibidoCentavos: null }] }));
    expect(r.status).toBe(409);
    expect(r.json.codigo).toBe('CUENTA_YA_COBRADA');
    expect(r.json.mensaje).toMatch(/la cobró a las \d\d:\d\d/);
    const p = await mozo.post(`/api/cuentas/${mesa4}/pedidos`, { clave: randomUUID(), items: [{ presentacionId: pres.Gaseosa, cantidad: 1, observacion: null }] });
    expect(p.json.codigo).toBe('CUENTA_YA_COBRADA');
  });

  it('dos cobros a la vez de la misma cuenta: uno solo se registra', async () => {
    const id = await abrirMesa('5', [['Gaseosa', 2]]);
    await entregarTodo(id);
    const d = await cuenta(id);
    const pedido = cobro(d, { pagos: [{ medioPagoId: medio('QR'), importeCentavos: pesos(5000), recibidoCentavos: null }] });
    const [a, b] = await Promise.all([mozo.post(`/api/cuentas/${id}/cobro`, pedido), gerente.post(`/api/cuentas/${id}/cobro`, pedido)]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect([a, b].find((r) => r.status === 409)!.json.codigo).toBe('CUENTA_YA_COBRADA');
    expect((await panel()).resumen?.cobradoPorMedio.find((x) => x.nombre === 'QR')?.totalCentavos).toBe(pesos(5000));
  });

  it('2a, RN-09: con ítems sin entregar pide confirmación; confirmado, siguen en la comanda como cobrados (DV-01)', async () => {
    const id = await abrirMesa('6', [['Hamburguesa', 1]]);
    const d = await cuenta(id);
    const pagos = [{ medioPagoId: medio('Efectivo'), importeCentavos: pesos(9500), recibidoCentavos: null }];
    const r = await mozo.post(`/api/cuentas/${id}/cobro`, cobro(d, { pagos }));
    expect(r.json.codigo).toBe('HAY_SIN_ENTREGAR');
    expect((await mozo.post(`/api/cuentas/${id}/cobro`, cobro(d, { pagos, confirmaSinEntregar: true }))).status).toBe(200);
    const com = (await cocinero.get('/api/comandas/cocina')).json;
    expect(com.pedidos.find((p: { destino: string }) => p.destino === 'Mesa 6').cobrada).toBe(true);
  });

  it('5b: si la cuenta cambió después de abrir el cobro, se rechaza con el total nuevo', async () => {
    const id = await abrirMesa('7', [['Pinta', 1]]);
    await entregarTodo(id);
    const vieja = await cuenta(id);
    await mozo.post(`/api/cuentas/${id}/pedidos`, { clave: randomUUID(), items: [{ presentacionId: pres.Gaseosa, cantidad: 1, observacion: null }] });
    const r = await mozo.post(`/api/cuentas/${id}/cobro`, cobro(vieja, { confirmaSinEntregar: true, pagos: [{ medioPagoId: medio('QR'), importeCentavos: pesos(5000), recibidoCentavos: null }] }));
    expect(r.status).toBe(409);
    expect(r.json.codigo).toBe('CUENTA_CAMBIO');
    expect(r.json.datos.totalCentavos).toBe(pesos(7500));
    expect(r.json.mensaje).toContain('$ 7.500');

    const nueva = await cuenta(id);
    expect(
      (await mozo.post(`/api/cuentas/${id}/cobro`, cobro(nueva, { confirmaSinEntregar: true, pagos: [{ medioPagoId: medio('Transferencia'), importeCentavos: pesos(7500), recibidoCentavos: null }] }))).status,
    ).toBe(200);
  });

  it('los pagos tienen que sumar el total; lo recibido en efectivo no puede ser menos; un descuento no supera su base', async () => {
    const id = await abrirMesa('8', [['Gaseosa', 1]]);
    await entregarTodo(id);
    const d = await cuenta(id);
    const ef = medio('Efectivo');
    let r = await mozo.post(`/api/cuentas/${id}/cobro`, cobro(d, { pagos: [{ medioPagoId: ef, importeCentavos: pesos(2000), recibidoCentavos: null }] }));
    expect(r.json.codigo).toBe('PAGOS_NO_SUMAN');
    r = await mozo.post(`/api/cuentas/${id}/cobro`, cobro(d, { pagos: [{ medioPagoId: ef, importeCentavos: pesos(2500), recibidoCentavos: pesos(2000) }] }));
    expect(r.json.codigo).toBe('RECIBIDO_INSUFICIENTE');
    r = await mozo.post(`/api/cuentas/${id}/cobro`, cobro(d, { pagos: [{ medioPagoId: medio('QR'), importeCentavos: pesos(2500), recibidoCentavos: pesos(3000) }] }));
    expect(r.json.codigo).toBe('RECIBIDO_INVALIDO');
    r = await mozo.post(
      `/api/cuentas/${id}/cobro`,
      cobro(d, { descuentosItem: [{ itemId: items(d)[0]!.id, tipo: 'IMPORTE', valor: pesos(3000), motivo: 'Demora' }], pagos: [] }),
    );
    expect(r.json.codigo).toBe('DESCUENTO_SUPERA_BASE');
    r = await mozo.post(`/api/cuentas/${id}/cobro`, cobro(d, { descuentoCuenta: { tipo: 'PORCENTAJE', valor: 1000, motivo: '' }, pagos: [] }));
    expect(r.status).toBe(400);
    expect(r.json.datos.campos['descuentoCuenta.motivo']).toBe('El motivo es obligatorio.');
    // El cocinero no cobra (RN-17).
    expect((await cocinero.post(`/api/cuentas/${id}/cobro`, cobro(d, {}))).status).toBe(403);
  });

  it('todo invitado (100 %): total $ 0, se cobra sin pagos', async () => {
    const id = (await barman.post('/api/cuentas', { tipo: 'BARRA', nombre: 'Lucas' })).json.id;
    await barman.post(`/api/cuentas/${id}/pedidos`, { clave: randomUUID(), items: [{ presentacionId: pres.Pinta, cantidad: 1, observacion: null }] });
    await entregarTodo(id);
    const d = (await barman.get(`/api/cuentas/${id}`)).json as DetalleCuenta;
    const r = await barman.post(`/api/cuentas/${id}/cobro`, cobro(d, { descuentosItem: [{ itemId: items(d)[0]!.id, tipo: 'PORCENTAJE', valor: 10000, motivo: 'Invitación de la casa' }] }));
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json.totalCentavos).toBe(0);
  });

  it('1a: una cuenta sin ítems no se cobra: se cierra sin consumo y libera la mesa', async () => {
    const id = (await mozo.post('/api/cuentas', { tipo: 'MESA', mesaId: await idMesa('9') })).json.id;
    const d = await cuenta(id);
    expect((await mozo.post(`/api/cuentas/${id}/cobro`, cobro(d, {}))).json.codigo).toBe('CUENTA_VACIA');
    expect((await mozo.post(`/api/cuentas/${id}/cerrar-sin-consumo`, {})).status).toBe(204);
    expect((await cuenta(id)).cuenta.estado).toBe('ANULADA');
    expect((await mozo.post('/api/cuentas', { tipo: 'MESA', mesaId: await idMesa('9') })).status).toBe(201);
  });

  it('una cuenta con ítems no se cierra sin consumo', async () => {
    const id = await abrirMesa('10', [['Gaseosa', 1]]);
    expect((await mozo.post(`/api/cuentas/${id}/cerrar-sin-consumo`, {})).json.codigo).toBe('CUENTA_CON_ITEMS');
  });
});

describe('CU-20: movimientos de caja', () => {
  it('solo el gerente; el importe tiene que ser mayor que cero y el motivo es obligatorio', async () => {
    expect((await mozo.post('/api/jornada/movimientos', { tipo: 'RETIRO', importeCentavos: 100, motivo: 'x' })).status).toBe(403);
    const r = await gerente.post('/api/jornada/movimientos', { tipo: 'RETIRO', importeCentavos: 0, motivo: '' });
    expect(r.status).toBe(400);
    expect(Object.keys(r.json.datos.campos).sort()).toEqual(['importeCentavos', 'motivo']);
  });

  it('un retiro baja el efectivo esperado; si supera lo esperado, pide confirmación (2b); se puede anular (3a)', async () => {
    const antes = (await panel()).resumen!.efectivoEsperadoCentavos;
    expect((await gerente.post('/api/jornada/movimientos', { tipo: 'RETIRO', importeCentavos: pesos(10000), motivo: 'Retiro para resguardo' })).status).toBe(201);
    expect((await panel()).resumen!.efectivoEsperadoCentavos).toBe(antes - pesos(10000));

    const grande = { tipo: 'GASTO', importeCentavos: antes, motivo: 'Compra de hielo' };
    const r = await gerente.post('/api/jornada/movimientos', grande);
    expect(r.json.codigo).toBe('SUPERA_EFECTIVO');
    const ok = await gerente.post('/api/jornada/movimientos', { ...grande, confirmaSupera: true });
    expect(ok.status).toBe(201);
    expect((await gerente.post(`/api/movimientos/${ok.json.id}/anular`, { motivo: 'Cargado por error' })).status).toBe(204);
    expect((await gerente.post(`/api/movimientos/${ok.json.id}/anular`, { motivo: 'Otra vez' })).json.codigo).toBe('MOVIMIENTO_ANULADO');

    const p = await panel();
    expect(p.resumen!.efectivoEsperadoCentavos).toBe(antes - pesos(10000));
    expect(p.resumen!.movimientos.map((m) => [m.tipo, m.anulado])).toEqual([
      ['RETIRO', false],
      ['GASTO', true],
    ]);
  });
});

describe('CU-18: cerrar jornada con arqueo', () => {
  const arqueo = async (): Promise<DatosArqueo> => (await gerente.get('/api/jornada/arqueo')).json.arqueo;

  it('con cuentas abiertas no se cierra (RN-04)', async () => {
    const a = await arqueo();
    expect(a.cuentasAbiertas.map((c) => c.titulo)).toEqual(['Mesa 8', 'Mesa 9', 'Mesa 10']);
    const r = await gerente.post('/api/jornada/cierre', {
      jornadaId: a.jornada.id,
      medios: a.medios.map((m) => ({ medioPagoId: m.medioPagoId, esperadoCentavos: m.esperadoCentavos, contadoCentavos: m.esperadoCentavos })),
      observacion: null,
    });
    expect(r.json.codigo).toBe('HAY_CUENTAS_ABIERTAS');
  });

  it('esperado en efectivo = inicial + cobrado en efectivo − retiros; registra las diferencias y cierra', async () => {
    const [id8, id9, id10] = (await arqueo()).cuentasAbiertas.map((c) => c.id) as [number, number, number];
    expect((await mozo.post(`/api/cuentas/${id9}/cerrar-sin-consumo`, {})).status).toBe(204);
    await mozo.post(`/api/cuentas/${id8}/cobro`, cobro(await cuenta(id8), { pagos: [{ medioPagoId: medio('Débito'), importeCentavos: pesos(2500), recibidoCentavos: null }] }));
    await entregarTodo(id10);
    await mozo.post(`/api/cuentas/${id10}/cobro`, cobro(await cuenta(id10), { pagos: [{ medioPagoId: medio('Efectivo'), importeCentavos: pesos(2500), recibidoCentavos: null }] }));

    const a = await arqueo();
    expect(a.cuentasAbiertas).toEqual([]);
    // 20.000 inicial + 20.000 + 9.500 + 2.500 en efectivo − 10.000 de retiro
    expect(a.efectivo).toEqual({ inicialCentavos: pesos(20000), cobradoCentavos: pesos(32000), movimientosCentavos: pesos(10000) });
    const esperado = (n: string) => a.medios.find((m) => m.nombre === n)!.esperadoCentavos;
    expect(esperado('Efectivo')).toBe(pesos(42000));
    expect(esperado('QR')).toBe(pesos(5000));
    expect(esperado('Débito')).toBe(pesos(8800 + 2500));

    const contado = a.medios.map((m) => ({ medioPagoId: m.medioPagoId, esperadoCentavos: m.esperadoCentavos, contadoCentavos: m.esperadoCentavos - (m.nombre === 'Efectivo' ? pesos(300) : 0) }));
    // Lo esperado cambió desde que se abrió la pantalla (un retiro desde otro dispositivo).
    await gerente.post('/api/jornada/movimientos', { tipo: 'GASTO', importeCentavos: pesos(1000), motivo: 'Hielo' });
    expect((await gerente.post('/api/jornada/cierre', { jornadaId: a.jornada.id, medios: contado, observacion: null })).json.codigo).toBe('ARQUEO_CAMBIO');

    const b = await arqueo();
    const contado2 = b.medios.map((m) => ({ medioPagoId: m.medioPagoId, esperadoCentavos: m.esperadoCentavos, contadoCentavos: m.esperadoCentavos - (m.nombre === 'Efectivo' ? pesos(300) : 0) }));
    expect((await mozo.post('/api/jornada/cierre', { jornadaId: b.jornada.id, medios: contado2, observacion: null })).status).toBe(403);
    const r = await gerente.post('/api/jornada/cierre', { jornadaId: b.jornada.id, medios: contado2, observacion: 'Faltan $ 300 de cambio' });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json.diferenciaTotalCentavos).toBe(-pesos(300));
    expect(r.json.detalle.find((d: { medio: string }) => d.medio === 'Efectivo')).toEqual({ medio: 'Efectivo', esperadoCentavos: pesos(41000), contadoCentavos: pesos(40700), diferenciaCentavos: -pesos(300) });
  });

  it('cerrada, no admite cambios (RF-CAJ-06): sin jornada no se opera', async () => {
    expect((await panel()).jornada).toBeNull();
    expect((await gerente.get('/api/jornada/arqueo')).json.arqueo).toBeNull();
    expect((await gerente.post('/api/jornada/movimientos', { tipo: 'RETIRO', importeCentavos: 100, motivo: 'x' })).json.codigo).toBe('SIN_JORNADA');
    expect((await mozo.post('/api/cuentas', { tipo: 'MESA', mesaId: await idMesa('1') })).json.codigo).toBe('SIN_JORNADA');
  });
});
