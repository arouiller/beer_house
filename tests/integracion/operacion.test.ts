import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Comandas, DetalleCuenta, ListadoBarra, ListadoMesas, PanelJornada } from '../../src/shared/api.js';
import { gerenteListo, levantarApp, Navegador, type AppPrueba } from '../ayudas/app.js';

let app: AppPrueba;
let gerente: Navegador;
let mozo: Navegador;
let barman: Navegador;
let cocinero: Navegador;
const pesos = (p: number) => p * 100;
const pres: Record<string, number> = {};

async function usuario(nombre: string, roles: string[]): Promise<Navegador> {
  await gerente.post('/api/usuarios', { nombre, nombreUsuario: nombre, roles, contrasenaTemporal: 'temporal-123' });
  const n = new Navegador(app.url);
  await n.ingresar(nombre, 'temporal-123');
  await n.post('/api/sesion/contrasena', { nueva: `${nombre}-propia` });
  return n;
}

async function productoSimple(categoriaId: number, nombre: string, sector: string, presentaciones: [string, number, number | null][], esTirada = false) {
  const r = await gerente.post('/api/carta/productos', {
    categoriaId,
    nombre,
    descripcion: null,
    sector,
    esTirada,
    activo: true,
    presentaciones: presentaciones.map(([n, p, ml]) => ({ nombre: n, precioCentavos: pesos(p), volumenMl: ml, activa: true })),
  });
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  const carta = (await gerente.get('/api/carta')).json;
  for (const x of carta.productos.find((p: { id: number }) => p.id === r.json.id).presentaciones) pres[`${nombre} ${x.nombre}`] = x.id;
  return r.json.id as number;
}

const mesas = async (n: Navegador = mozo): Promise<ListadoMesas> => (await n.get('/api/mesas')).json;
const cuenta = async (id: number, n: Navegador = mozo): Promise<DetalleCuenta> => (await n.get(`/api/cuentas/${id}`)).json;
const comandas = async (sector: 'barra' | 'cocina', n: Navegador): Promise<Comandas> => (await n.get(`/api/comandas/${sector}`)).json;
const idMesa = async (nombre: string) => (await mesas()).sectores.flatMap((s) => s.mesas).find((m) => m.nombre === nombre)!.id;
const pedir = (n: Navegador, cuentaId: number, items: { presentacionId: number; cantidad: number; observacion?: string | null }[], clave = randomUUID()) =>
  n.post(`/api/cuentas/${cuentaId}/pedidos`, { clave, items: items.map((i) => ({ observacion: null, ...i })) });

beforeAll(async () => {
  app = await levantarApp('desarrollo');
  gerente = await gerenteListo(app.url);
  mozo = await usuario('mozo', ['MOZO']);
  barman = await usuario('barman', ['BARMAN']);
  cocinero = await usuario('cocinero', ['COCINERO']);
  const cerv = (await gerente.post('/api/carta/categorias', { nombre: 'Cervezas', activa: true })).json.id;
  const comida = (await gerente.post('/api/carta/categorias', { nombre: 'Comida', activa: true })).json.id;
  await productoSimple(cerv, 'IPA', 'BARRA', [['Pinta', 5200, 473], ['Media pinta', 3400, 284]], true);
  await productoSimple(comida, 'Hamburguesa', 'COCINA', [['Unidad', 9500, null]]);
  await productoSimple(comida, 'Papas', 'COCINA', [['Porción', 6000, null]]);
});
afterAll(async () => {
  await app.cerrar();
});

describe('CU-08: jornada', () => {
  it('sin jornada no se abren cuentas (RN-01) y los listados lo dicen', async () => {
    expect((await mesas()).jornada).toBeNull();
    const r = await mozo.post('/api/cuentas', { tipo: 'MESA', mesaId: await idMesa('1') });
    expect(r.status).toBe(409);
    expect(r.json.codigo).toBe('SIN_JORNADA');
  });

  it('solo el gerente la abre, una sola vez', async () => {
    expect((await mozo.post('/api/jornada', { efectivoInicialCentavos: 100 })).status).toBe(403);
    const r = await gerente.post('/api/jornada', { efectivoInicialCentavos: pesos(30000) });
    expect(r.status).toBe(201);
    expect((await gerente.post('/api/jornada', { efectivoInicialCentavos: 0 })).json.codigo).toBe('JORNADA_YA_ABIERTA');
    const panel: PanelJornada = (await gerente.get('/api/jornada')).json;
    expect(panel.resumen?.efectivoInicialCentavos).toBe(pesos(30000));
    expect(panel.resumen?.efectivoEsperadoCentavos).toBe(pesos(30000));
    expect(panel.jornada?.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

let mesa4: number;
let barraLucas: number;

describe('CU-09: abrir cuenta', () => {
  it('12 mesas, 1 a 6 en Interior y 7 a 12 en Exterior', async () => {
    const m = await mesas();
    expect(m.sectores.map((s) => [s.nombre, s.mesas.map((x) => x.nombre).join(',')])).toEqual([
      ['Interior', '1,2,3,4,5,6'],
      ['Exterior', '7,8,9,10,11,12'],
    ]);
  });

  it('dos personas abren la misma mesa a la vez: la segunda recibe un aviso claro con la cuenta existente (1a)', async () => {
    const id = await idMesa('4');
    const [a, b] = await Promise.all([mozo.post('/api/cuentas', { tipo: 'MESA', mesaId: id }), gerente.post('/api/cuentas', { tipo: 'MESA', mesaId: id })]);
    const ok = [a, b].find((r) => r.status === 201)!;
    const rechazo = [a, b].find((r) => r.status === 409)!;
    expect(ok).toBeDefined();
    expect(rechazo.json.codigo).toBe('MESA_OCUPADA');
    expect(rechazo.json.datos.cuentaId).toBe(ok.json.id);
    expect(rechazo.json.mensaje).toMatch(/La mesa 4 ya está ocupada/);
    mesa4 = ok.json.id;
  });

  it('el barman no abre mesas y el mozo no abre cuentas de barra', async () => {
    expect((await barman.post('/api/cuentas', { tipo: 'MESA', mesaId: await idMesa('5') })).status).toBe(403);
    expect((await mozo.post('/api/cuentas', { tipo: 'BARRA', nombre: 'X' })).status).toBe(403);
  });

  it('cuenta de barra con nombre amistoso único entre las abiertas, y cambio de nombre (2a, 3a)', async () => {
    const r = await barman.post('/api/cuentas', { tipo: 'BARRA', nombre: 'Lucas' });
    expect(r.status).toBe(201);
    barraLucas = r.json.id;
    expect((await barman.post('/api/cuentas', { tipo: 'BARRA', nombre: ' lucas ' })).json.codigo).toBe('NOMBRE_REPETIDO');
    const otra = (await barman.post('/api/cuentas', { tipo: 'BARRA', nombre: 'Gorra roja' })).json.id;
    expect((await barman.put(`/api/cuentas/${otra}/nombre`, { nombre: 'LUCAS' })).json.codigo).toBe('NOMBRE_REPETIDO');
    expect((await barman.put(`/api/cuentas/${otra}/nombre`, { nombre: 'Banqueta 3' })).status).toBe(204);
    const l: ListadoBarra = (await barman.get('/api/cuentas-barra')).json;
    expect(l.cuentas.map((c) => c.nombre)).toEqual(['Lucas', 'Banqueta 3']);
  });
});

describe('CU-10: cargar pedido', () => {
  it('congela precio, volumen y nombres, y va a la comanda de cada sector', async () => {
    const r = await pedir(mozo, mesa4, [
      { presentacionId: pres['IPA Pinta']!, cantidad: 2 },
      { presentacionId: pres['Hamburguesa Unidad']!, cantidad: 1, observacion: 'sin cebolla' },
    ]);
    expect(r.status).toBe(201);
    // Cambia el precio después: el ítem conserva el suyo (RN-06).
    const carta = (await gerente.get('/api/carta')).json;
    const ipa = carta.productos.find((p: { nombre: string }) => p.nombre === 'IPA');
    await gerente.put(`/api/carta/productos/${ipa.id}`, { ...ipa, presentaciones: ipa.presentaciones.map((x: { precioCentavos: number }) => ({ ...x, precioCentavos: x.precioCentavos + 100000 })) });

    const c = await cuenta(mesa4);
    expect(c.cuenta.totalCentavos).toBe(pesos(2 * 5200 + 9500));
    const items = c.pedidos[0]!.items;
    expect(items.map((i) => [i.nombreProducto, i.nombrePresentacion, i.precioUnitarioCentavos])).toEqual([
      ['IPA', 'Pinta', pesos(5200)],
      ['Hamburguesa', 'Unidad', pesos(9500)],
    ]);
    const vol = await app.db.selectFrom('item').select('volumen_ml').where('nombre_producto', '=', 'IPA').executeTakeFirstOrThrow();
    expect(vol.volumen_ml).toBe(473);

    const barra = await comandas('barra', barman);
    expect(barra.pedidos).toHaveLength(1);
    expect(barra.pedidos[0]).toMatchObject({ destino: 'Mesa 4', numero: 1, cobrada: false });
    expect(barra.pedidos[0]!.items.map((i) => [i.cantidad, i.nombre, i.estado])).toEqual([[2, 'IPA · Pinta', 'PENDIENTE']]);
    const cocina = await comandas('cocina', cocinero);
    expect(cocina.pedidos[0]!.items.map((i) => [i.nombre, i.observacion])).toEqual([['Hamburguesa', 'sin cebolla']]);
  });

  it('la confirmación es idempotente: el reintento con la misma clave no duplica (05 §7.3)', async () => {
    const clave = randomUUID();
    const items = [{ presentacionId: pres['Papas Porción']!, cantidad: 1 }];
    const [a, b] = await Promise.all([pedir(mozo, mesa4, items, clave), pedir(mozo, mesa4, items, clave)]);
    expect(a.json.pedidoId).toBe(b.json.pedidoId);
    const c = await pedir(mozo, mesa4, items, clave);
    expect(c.status).toBe(200);
    expect(c.json.pedidoId).toBe(a.json.pedidoId);
    expect((await cuenta(mesa4)).pedidos).toHaveLength(2);
  });

  it('un producto que se agotó mientras se armaba el borrador rechaza el pedido con la lista (5a)', async () => {
    await barman.put(`/api/disponibilidad/presentaciones/${pres['IPA Media pinta']}`, { disponible: false });
    const r = await pedir(mozo, mesa4, [
      { presentacionId: pres['IPA Media pinta']!, cantidad: 1 },
      { presentacionId: pres['Papas Porción']!, cantidad: 1 },
    ]);
    expect(r.status).toBe(409);
    expect(r.json.codigo).toBe('PRODUCTO_NO_DISPONIBLE');
    expect(r.json.datos.presentaciones).toEqual([pres['IPA Media pinta']]);
    expect((await cuenta(mesa4)).pedidos).toHaveLength(2);
    const carta = (await mozo.get('/api/carta/pedido')).json;
    const ipa = carta.categorias[0].productos[0];
    expect(ipa.presentaciones.find((x: { nombre: string }) => x.nombre === 'Media pinta').pedible).toBe(false);
    expect(ipa.pedible).toBe(true);
    await barman.put(`/api/disponibilidad/presentaciones/${pres['IPA Media pinta']}`, { disponible: true });
  });

  it('el cocinero no carga pedidos', async () => {
    expect((await pedir(cocinero, mesa4, [{ presentacionId: pres['Papas Porción']!, cantidad: 1 }])).status).toBe(403);
  });
});

describe('CU-11: comandas', () => {
  it('cada uno cambia solo su sector, y no se prepara un ítem anulado (2a)', async () => {
    const barra = await comandas('barra', barman);
    const pinta = barra.pedidos[0]!.items[0]!;
    expect((await cocinero.put(`/api/items/${pinta.id}/estado`, { estado: 'EN_PREPARACION' })).json.codigo).toBe('SECTOR_AJENO');
    expect((await cocinero.get('/api/comandas/barra')).status).toBe(403);
    expect((await barman.put(`/api/items/${pinta.id}/estado`, { estado: 'EN_PREPARACION' })).status).toBe(204);
    expect((await barman.put(`/api/items/${pinta.id}/estado`, { estado: 'LISTO' })).status).toBe(204);
    // Marcó listo por error: vuelve a en preparación (3a), y otra vez listo.
    expect((await barman.put(`/api/items/${pinta.id}/estado`, { estado: 'EN_PREPARACION' })).status).toBe(204);
    expect((await barman.put(`/api/items/${pinta.id}/estado`, { estado: 'LISTO' })).status).toBe(204);
  });

  it('"Todo listo" de un pedido en el sector', async () => {
    const cocina = await comandas('cocina', cocinero);
    const p = cocina.pedidos[0]!;
    expect((await cocinero.put(`/api/comandas/cocina/pedidos/${p.id}/estado`, { estado: 'LISTO' })).json.cambiados).toBe(1);
    expect((await comandas('cocina', cocinero)).pedidos[0]!.items.every((i) => i.estado === 'LISTO')).toBe(true);
  });

  it('cambiar estados no cambia la versión de la cuenta (no cambia el total)', async () => {
    const v1 = (await cuenta(mesa4)).cuenta.version;
    const papas = (await comandas('cocina', cocinero)).pedidos[1]!.items[0]!;
    await cocinero.put(`/api/items/${papas.id}/estado`, { estado: 'EN_PREPARACION' });
    expect((await cuenta(mesa4)).cuenta.version).toBe(v1);
  });
});

describe('CU-13: anular ítem', () => {
  it('anula una parte de la cantidad: no suma al total, desaparece de la comanda y queda el aviso (1b, RF-COM-07)', async () => {
    const r = await pedir(mozo, mesa4, [{ presentacionId: pres['Hamburguesa Unidad']!, cantidad: 3 }]);
    const pedidoId = r.json.pedidoId;
    const c1 = await cuenta(mesa4);
    const item = c1.pedidos.find((p) => p.id === pedidoId)!.items[0]!;
    const v1 = c1.cuenta.version;

    expect((await mozo.post(`/api/items/${item.id}/anular`, { cantidad: 1, motivo: '' })).status).toBe(400);
    expect((await mozo.post(`/api/items/${item.id}/anular`, { cantidad: 4, motivo: 'error' })).json.codigo).toBe('CANTIDAD_INVALIDA');
    expect((await mozo.post(`/api/items/${item.id}/anular`, { cantidad: 1, motivo: 'Error de carga' })).status).toBe(204);

    const c2 = await cuenta(mesa4);
    expect(c2.cuenta.totalCentavos).toBe(c1.cuenta.totalCentavos - pesos(9500));
    expect(c2.cuenta.version).toBe(v1 + 1);
    expect(c2.pedidos.find((p) => p.id === pedidoId)!.items.map((i) => i.cantidad)).toEqual([2]);

    const cocina = await comandas('cocina', cocinero);
    expect(cocina.pedidos.find((p) => p.id === pedidoId)!.items.map((i) => i.cantidad)).toEqual([2]);
    expect(cocina.avisos).toHaveLength(1);
    expect(cocina.avisos[0]!.texto).toMatch(/^1 × Hamburguesa de Mesa 4 · Error de carga \(mozo, \d\d:\d\d\)$/);

    expect((await cocinero.post(`/api/items/${cocina.avisos[0]!.id}/descartar-aviso`)).status).toBe(204);
    expect((await comandas('cocina', cocinero)).avisos).toHaveLength(0);
    const a = await app.db.selectFrom('auditoria').selectAll().where('operacion', '=', 'ANULACION_ITEM').executeTakeFirstOrThrow();
    expect(a.motivo).toBe('Error de carga');
  });

  it('preparar un ítem que otro acaba de anular se rechaza explicando qué pasó (CU-11 2a)', async () => {
    const r = await pedir(mozo, mesa4, [{ presentacionId: pres['Papas Porción']!, cantidad: 1 }]);
    const item = (await cuenta(mesa4)).pedidos.find((p) => p.id === r.json.pedidoId)!.items[0]!;
    // Las dos cosas a la vez: una gana y la otra se entera.
    const [anular, preparar] = await Promise.all([
      mozo.post(`/api/items/${item.id}/anular`, { cantidad: 1, motivo: 'Cambió de idea' }),
      cocinero.put(`/api/items/${item.id}/estado`, { estado: 'EN_PREPARACION' }),
    ]);
    if (anular.status === 204) {
      expect(preparar.status).toBe(409);
      expect(preparar.json.codigo).toBe('ITEM_ANULADO');
    } else {
      expect(preparar.status).toBe(204);
    }
    // Después de anulado, siempre se rechaza.
    if (anular.status === 204) expect((await cocinero.put(`/api/items/${item.id}/estado`, { estado: 'LISTO' })).json.codigo).toBe('ITEM_ANULADO');
  });

  it('un ítem listo no lo anula el mozo (RN-08)', async () => {
    const pinta = (await cuenta(mesa4)).pedidos[0]!.items.find((i) => i.nombreProducto === 'IPA')!;
    expect(pinta.estado).toBe('LISTO');
    const r = await mozo.post(`/api/items/${pinta.id}/anular`, { cantidad: 1, motivo: 'x' });
    expect(r.json.codigo).toBe('ITEM_YA_PREPARADO');
  });
});

describe('CU-12: entregar', () => {
  it('el listado de mesas muestra los ítems listos, y el mozo los entrega', async () => {
    const m = (await mesas()).sectores[0]!.mesas.find((x) => x.nombre === '4')!;
    expect(m.cuenta?.itemsListos).toBe(2);
    const r = await mozo.post(`/api/cuentas/${mesa4}/entregar-listos`);
    expect(r.json.entregados).toBe(2);
    expect((await mesas()).sectores[0]!.mesas.find((x) => x.nombre === '4')!.cuenta?.itemsListos).toBe(0);
    // Lo entregado sale de la comanda.
    expect((await comandas('barra', barman)).pedidos).toHaveLength(0);
  });

  it('el mozo no entrega algo que la cocina todavía no terminó; el barman sí puede servir directo lo de barra', async () => {
    const r = await pedir(mozo, mesa4, [{ presentacionId: pres['Hamburguesa Unidad']!, cantidad: 1 }]);
    const ham = (await cuenta(mesa4)).pedidos.find((p) => p.id === r.json.pedidoId)!.items[0]!;
    expect((await mozo.post('/api/items/entregar', { ids: [ham.id] })).json.codigo).toBe('ITEM_NO_LISTO');

    await pedir(barman, barraLucas, [{ presentacionId: pres['IPA Pinta']!, cantidad: 1 }]);
    const pinta = (await cuenta(barraLucas, barman)).pedidos[0]!.items[0]!;
    expect((await barman.post('/api/items/entregar', { ids: [pinta.id] })).json.entregados).toBe(1);
    expect((await cuenta(barraLucas, barman)).pedidos[0]!.items[0]!.estado).toBe('ENTREGADO');
  });
});

describe('DV-01: ítems sin entregar de una cuenta ya cobrada', () => {
  it('se siguen preparando y entregando, aparecen en "Para entregar", y la mesa queda libre', async () => {
    // El cobro llega en la etapa 4: acá se simula su efecto sobre la cuenta.
    await app.db.updateTable('cuenta').set({ estado: 'COBRADA', cobrada_en: new Date(), cobrada_por: 1 }).where('id', '=', mesa4).execute();

    const cocina = await comandas('cocina', cocinero);
    const pendiente = cocina.pedidos.find((p) => p.destino === 'Mesa 4' && p.items.some((i) => i.estado !== 'LISTO'))!;
    expect(pendiente.cobrada).toBe(true);
    const item = pendiente.items.find((i) => i.estado !== 'LISTO')!;
    expect((await cocinero.put(`/api/items/${item.id}/estado`, { estado: 'LISTO' })).status).toBe(204);

    const m = await mesas();
    expect(m.sectores[0]!.mesas.find((x) => x.nombre === '4')!.cuenta).toBeNull();
    const franja = m.paraEntregar.find((c) => c.cuentaId === mesa4)!;
    expect(franja.titulo).toBe('Mesa 4');
    expect(franja.items.map((i) => i.id)).toContain(item.id);

    // La mesa libre admite una cuenta nueva, sin mezclarse con la cobrada.
    expect((await mozo.post('/api/cuentas', { tipo: 'MESA', mesaId: await idMesa('4') })).status).toBe(201);
    expect((await mozo.post('/api/items/entregar', { ids: [item.id] })).json.entregados).toBe(1);
    expect((await mesas()).paraEntregar.find((c) => c.cuentaId === mesa4)?.items.some((i) => i.id === item.id) ?? false).toBe(false);
  });

  it('en una cuenta cobrada no se cargan pedidos ni se anula', async () => {
    const r = await pedir(mozo, mesa4, [{ presentacionId: pres['Papas Porción']!, cantidad: 1 }]);
    expect(r.json.codigo).toBe('CUENTA_YA_COBRADA');
  });
});

describe('panel de la jornada (RF-CAJ-03)', () => {
  it('lista las cuentas abiertas con su total, y solo lo ve el gerente', async () => {
    const p: PanelJornada = (await gerente.get('/api/jornada')).json;
    const titulos = p.resumen!.cuentasAbiertas.map((c) => c.titulo);
    expect(titulos).toContain('Lucas (barra)');
    expect(titulos).toContain('Mesa 4');
    // La pinta de Lucas se pidió después del aumento de $ 1.000 del primer pedido: $ 6.200 congelados.
    expect(p.resumen!.cuentasAbiertas.find((c) => c.titulo === 'Lucas (barra)')!.totalCentavos).toBe(pesos(6200));
    expect((await mozo.get('/api/jornada')).status).toBe(403);
  });
});
