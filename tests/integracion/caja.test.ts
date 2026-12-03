import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DatosArqueo, PanelJornada } from '../../src/shared/api.js';
import { gerenteListo, levantarApp, type AppPrueba, type Navegador } from '../ayudas/app.js';
import { Escenario, pesos } from '../ayudas/operacion.js';

/**
 * Caja de la jornada 2.0.0 (05 §7.6, 04 §3): lo cobrado por medio sale de los
 * pagos, a cuenta y de cierre; el crédito no es un medio de caja; las
 * devoluciones y los retiros restan del efectivo esperado (paso 20 del dueño).
 */
let app: AppPrueba;
let e: Escenario;
let mozo: Navegador;
const panel = async (): Promise<PanelJornada> => (await e.gerente.get('/api/jornada')).json;
const arqueo = async (): Promise<DatosArqueo> => (await e.gerente.get('/api/jornada/arqueo')).json.arqueo;

beforeAll(async () => {
  app = await levantarApp('desarrollo');
  e = new Escenario(app, await gerenteListo(app.url));
  mozo = await e.usuario('mozo', ['MOZO']);
  const cat = (await e.gerente.post('/api/carta/categorias', { nombre: 'Todo', activa: true })).json.id;
  await e.producto(cat, 'Pinta', 'BARRA', [['Unidad', 5000]]);
  await e.producto(cat, 'Hamburguesa', 'COCINA', [['Unidad', 9500]]);
  await e.cargarMedios(mozo);
  await e.gerente.post('/api/jornada', { efectivoInicialCentavos: pesos(10000) });
});
afterAll(async () => {
  await app.cerrar();
});

describe('caja de la jornada', () => {
  let mesa: number;

  it('los pagos a cuenta suman a la caja en el momento, aunque la cuenta siga abierta', async () => {
    mesa = await e.abrirMesa(mozo, '1');
    await e.pedir(mozo, mesa, [['Pinta', 1], ['Hamburguesa', 1]]);
    await e.pagar(mozo, mesa, [['Pinta']], [e.m('Efectivo', 5000)]);
    await e.pagar(mozo, mesa, [['Hamburguesa']], [e.m('QR', 9500)]);
    const p = await panel();
    expect(p.resumen?.cobradoPorMedio.filter((m) => m.totalCentavos > 0).map((m) => [m.nombre, m.totalCentavos])).toEqual([
      ['Efectivo', pesos(5000)],
      ['QR', pesos(9500)],
    ]);
    expect(p.resumen?.efectivoEsperadoCentavos).toBe(pesos(15000));
    expect(p.resumen?.cuentasAbiertas).toEqual([expect.objectContaining({ titulo: 'Mesa 1', consumidoCentavos: pesos(14500), saldoCentavos: 0 })]);
  });

  it('un retiro y una devolución al cerrar restan del efectivo esperado; el crédito no aparece', async () => {
    const pinta = await e.item(mozo, mesa, 'Pinta');
    await mozo.post(`/api/items/${pinta.id}/descuento`, { tipo: 'PORCENTAJE', valor: 2000, motivo: 'Demora' });
    expect((await e.cerrar(mozo, mesa)).json.devueltoCentavos).toBe(pesos(1000));
    await e.gerente.post('/api/jornada/movimientos', { tipo: 'RETIRO', importeCentavos: pesos(2000), motivo: 'Retiro para resguardo' });
    const p = await panel();
    // 10.000 + 5.000 − 1.000 devueltos − 2.000 retirados
    expect(p.resumen).toMatchObject({ efectivoEsperadoCentavos: pesos(12000), devueltoCentavos: pesos(1000), cuentasCerradas: 1 });
    const a = await arqueo();
    expect(a.efectivo).toEqual({ inicialCentavos: pesos(10000), cobradoCentavos: pesos(5000), devolucionesCentavos: pesos(1000), movimientosCentavos: pesos(2000) });
    expect(a.medios.filter((m) => m.esperadoCentavos > 0).map((m) => [m.nombre, m.esperadoCentavos])).toEqual([
      ['Efectivo', pesos(12000)],
      ['QR', pesos(9500)],
    ]);
  });

  it('con cuentas abiertas no se cierra la jornada; sin ellas, se cierra con las diferencias', async () => {
    const otra = (await mozo.post('/api/cuentas', { tipo: 'NOMBRE', nombre: 'Lucas' })).json.id;
    let a = await arqueo();
    const contado = a.medios.map((m) => ({ medioPagoId: m.medioPagoId, esperadoCentavos: m.esperadoCentavos, contadoCentavos: m.esperadoCentavos }));
    expect((await e.gerente.post('/api/jornada/cierre', { jornadaId: a.jornada.id, medios: contado, observacion: null })).json.codigo).toBe('HAY_CUENTAS_ABIERTAS');
    await mozo.post(`/api/cuentas/${otra}/cerrar-sin-consumo`, {});
    a = await arqueo();
    const r = await e.gerente.post('/api/jornada/cierre', {
      jornadaId: a.jornada.id,
      medios: a.medios.map((m) => ({ medioPagoId: m.medioPagoId, esperadoCentavos: m.esperadoCentavos, contadoCentavos: m.esperadoCentavos - (m.esEfectivo ? pesos(500) : 0) })),
      observacion: 'Faltan $ 500',
    });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json.diferenciaTotalCentavos).toBe(-pesos(500));
    expect((await panel()).jornada).toBeNull();
  });
});
