import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CartaGerente } from '../../src/shared/api.js';
import { gerenteListo, levantarApp, Navegador, type AppPrueba } from '../ayudas/app.js';

let app: AppPrueba;
let gerente: Navegador;

beforeAll(async () => {
  app = await levantarApp('desarrollo');
  gerente = await gerenteListo(app.url);
});
afterAll(async () => {
  await app.cerrar();
});

const pesos = (p: number) => p * 100;

async function carta(): Promise<CartaGerente> {
  return (await gerente.get('/api/carta')).json;
}

async function categoria(nombre: string, activa = true): Promise<number> {
  const r = await gerente.post('/api/carta/categorias', { nombre, activa });
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  return r.json.id;
}

type Pres = { id?: number; nombre: string; precioCentavos: number; volumenMl: number | null; activa: boolean };
function producto(categoriaId: number, nombre: string, extra: Partial<{ sector: string; esTirada: boolean; activo: boolean; descripcion: string | null; presentaciones: Pres[] }> = {}) {
  return {
    categoriaId,
    nombre,
    descripcion: 'Rica y casera.',
    sector: 'COCINA',
    esTirada: false,
    activo: true,
    presentaciones: [{ nombre: 'Unidad', precioCentavos: pesos(1000), volumenMl: null, activa: true }],
    ...extra,
  };
}

async function crearProducto(datos: ReturnType<typeof producto>): Promise<number> {
  const r = await gerente.post('/api/carta/productos', datos);
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  return r.json.id;
}

async function versionCarta(): Promise<number> {
  return (await app.db.selectFrom('carta_version').select('version').executeTakeFirstOrThrow()).version;
}

let cervezas: number;
let comidas: number;
let ipa: number;

describe('CU-04: categorías', () => {
  it('se agregan al final y se reordenan con las flechas', async () => {
    cervezas = await categoria('Cervezas tiradas');
    comidas = await categoria('Para comer');
    const postres = await categoria('Postres', false);
    expect((await carta()).categorias.map((c) => c.nombre)).toEqual(['Cervezas tiradas', 'Para comer', 'Postres']);

    expect((await gerente.post(`/api/carta/categorias/${postres}/mover`, { direccion: 'subir' })).status).toBe(204);
    expect((await carta()).categorias.map((c) => c.nombre)).toEqual(['Cervezas tiradas', 'Postres', 'Para comer']);
    await gerente.post(`/api/carta/categorias/${postres}/mover`, { direccion: 'bajar' });
    // La primera no sube: no pasa nada.
    expect((await gerente.post(`/api/carta/categorias/${cervezas}/mover`, { direccion: 'subir' })).status).toBe(204);
    expect((await carta()).categorias.map((c) => c.nombre)).toEqual(['Cervezas tiradas', 'Para comer', 'Postres']);
  });

  it('rechaza un nombre repetido sin distinguir mayúsculas', async () => {
    const r = await gerente.post('/api/carta/categorias', { nombre: 'cervezas TIRADAS', activa: true });
    expect(r.status).toBe(409);
    expect(r.json.codigo).toBe('CATEGORIA_EXISTENTE');
  });

  it('solo el gerente gestiona la carta', async () => {
    await gerente.post('/api/usuarios', { nombre: 'Barman', nombreUsuario: 'joaco', roles: ['BARMAN'], contrasenaTemporal: 'temporal-123' });
    const b = new Navegador(app.url);
    await b.ingresar('joaco', 'temporal-123');
    await b.post('/api/sesion/contrasena', { nueva: 'joaco-propia' });
    expect((await b.get('/api/carta')).json.codigo).toBe('SIN_PERMISO');
    expect((await b.post('/api/carta/categorias', { nombre: 'X', activa: true })).status).toBe(403);
  });
});

describe('CU-04: productos y presentaciones', () => {
  it('cerveza tirada con dos presentaciones y volumen (RF-CAR-04)', async () => {
    ipa = await crearProducto(
      producto(cervezas, 'IPA', {
        sector: 'BARRA',
        esTirada: true,
        descripcion: 'Amarga y aromática.',
        presentaciones: [
          { nombre: 'Pinta', precioCentavos: pesos(5200), volumenMl: 473, activa: true },
          { nombre: 'Media pinta', precioCentavos: pesos(3400), volumenMl: 284, activa: true },
        ],
      }),
    );
    const p = (await carta()).productos.find((x) => x.id === ipa)!;
    expect(p).toMatchObject({ nombre: 'IPA', sector: 'BARRA', esTirada: true, activo: true, disponible: true });
    expect(p.presentaciones.map((x) => [x.nombre, x.precioCentavos, x.volumenMl])).toEqual([
      ['Pinta', pesos(5200), 473],
      ['Media pinta', pesos(3400), 284],
    ]);
  });

  it('rechaza una tirada sin volumen (4a), un producto activo sin presentaciones (3a) y nombres repetidos', async () => {
    const sinVolumen = await gerente.post(
      '/api/carta/productos',
      producto(cervezas, 'Honey', { sector: 'BARRA', esTirada: true, presentaciones: [{ nombre: 'Pinta', precioCentavos: 100, volumenMl: null, activa: true }] }),
    );
    expect(sinVolumen.json.datos.campos['presentaciones.0.volumenMl']).toMatch(/volumen/);

    const sinPres = await gerente.post('/api/carta/productos', producto(comidas, 'Nada', { presentaciones: [] }));
    expect(sinPres.json.datos.campos.activo).toMatch(/al menos una presentación/);

    const repetidas = await gerente.post(
      '/api/carta/productos',
      producto(comidas, 'Empanadas', {
        presentaciones: [
          { nombre: 'Unidad', precioCentavos: 100, volumenMl: null, activa: true },
          { nombre: 'unidad', precioCentavos: 200, volumenMl: null, activa: true },
        ],
      }),
    );
    expect(repetidas.json.datos.campos['presentaciones.1.nombre']).toMatch(/Ya hay otra/);

    const precioCero = await gerente.post('/api/carta/productos', producto(comidas, 'Gratis', { presentaciones: [{ nombre: 'Unidad', precioCentavos: 0, volumenMl: null, activa: true }] }));
    expect(precioCero.status).toBe(400);
  });

  it('un cambio de precio queda auditado con el valor anterior y el nuevo (4b, RN-06)', async () => {
    const p = (await carta()).productos.find((x) => x.id === ipa)!;
    const pres = p.presentaciones.map((x) => ({ ...x, precioCentavos: x.nombre === 'Pinta' ? pesos(5500) : x.precioCentavos }));
    const r = await gerente.put(`/api/carta/productos/${ipa}`, { ...producto(cervezas, 'IPA', { sector: 'BARRA', esTirada: true, descripcion: 'Amarga y aromática.' }), presentaciones: pres });
    expect(r.status, JSON.stringify(r.json)).toBe(204);

    const a = await app.db.selectFrom('auditoria').selectAll().where('operacion', '=', 'CAMBIO_PRECIO').orderBy('id', 'desc').executeTakeFirstOrThrow();
    expect(a.entidad_id).toBe(ipa);
    const cambio = (a.despues as { presentaciones: { antes: { precio_centavos: number }; despues: { precio_centavos: number } }[] }).presentaciones[0]!;
    expect(cambio.antes.precio_centavos).toBe(pesos(5200));
    expect(cambio.despues.precio_centavos).toBe(pesos(5500));
  });

  it('una presentación guardada se da de baja y se reactiva, no se borra (4c, D-5)', async () => {
    const p = (await carta()).productos.find((x) => x.id === ipa)!;
    const media = p.presentaciones.find((x) => x.nombre === 'Media pinta')!;
    const baja = p.presentaciones.map((x) => ({ ...x, activa: x.id !== media.id }));
    await gerente.put(`/api/carta/productos/${ipa}`, { ...producto(cervezas, 'IPA', { sector: 'BARRA', esTirada: true }), presentaciones: baja });
    let ahora = (await carta()).productos.find((x) => x.id === ipa)!;
    expect(ahora.presentaciones.find((x) => x.id === media.id)?.activa).toBe(false);

    await gerente.put(`/api/carta/productos/${ipa}`, { ...producto(cervezas, 'IPA', { sector: 'BARRA', esTirada: true }), presentaciones: ahora.presentaciones.map((x) => ({ ...x, activa: true })) });
    ahora = (await carta()).productos.find((x) => x.id === ipa)!;
    expect(ahora.presentaciones).toHaveLength(2);
    expect(ahora.presentaciones.every((x) => x.activa)).toBe(true);
  });

  it('no deja dar de baja la última presentación de un producto activo', async () => {
    const p = (await carta()).productos.find((x) => x.id === ipa)!;
    const r = await gerente.put(`/api/carta/productos/${ipa}`, { ...producto(cervezas, 'IPA', { sector: 'BARRA', esTirada: true }), presentaciones: p.presentaciones.map((x) => ({ ...x, activa: false })) });
    expect(r.status).toBe(400);
  });

  it('los productos van en orden alfabético y los inactivos al final (RF-CAR-01)', async () => {
    await crearProducto(producto(comidas, 'Papas fritas'));
    await crearProducto(producto(comidas, 'Hamburguesa clásica'));
    await crearProducto(producto(comidas, 'Árabe', { activo: false }));
    await crearProducto(producto(comidas, 'empanada de carne'));
    const nombres = (await carta()).productos.filter((x) => x.categoriaId === comidas).map((x) => x.nombre);
    expect(nombres).toEqual(['empanada de carne', 'Hamburguesa clásica', 'Papas fritas', 'Árabe']);
  });

  it('cada cambio de la carta aumenta su versión (ETag de la carta QR)', async () => {
    const antes = await versionCarta();
    await categoria('Otras bebidas');
    expect(await versionCarta()).toBe(antes + 1);
  });
});

describe('CU-05: disponibilidad con dos marcas (DV-02)', () => {
  it('el barman ve y cambia solo lo de la barra (2a)', async () => {
    const b = new Navegador(app.url);
    await b.ingresar('joaco', 'joaco-propia');
    const d = (await b.get('/api/disponibilidad')).json;
    expect(d.sector).toBe('BARRA');
    expect(d.productos.map((p: { nombre: string }) => p.nombre)).toEqual(['IPA']);

    const papas = (await carta()).productos.find((x) => x.nombre === 'Papas fritas')!;
    const ajeno = await b.put(`/api/disponibilidad/productos/${papas.id}`, { disponible: false });
    expect(ajeno.status).toBe(403);
    expect(ajeno.json.codigo).toBe('SECTOR_AJENO');

    expect((await b.put(`/api/disponibilidad/productos/${ipa}`, { disponible: false })).status).toBe(204);
    const a = await app.db.selectFrom('auditoria').selectAll().where('operacion', '=', 'CAMBIO_DISPONIBILIDAD').orderBy('id', 'desc').executeTakeFirstOrThrow();
    expect(a.rol_activo).toBe('BARMAN');
    // "Deshacer" es la operación inversa, también auditada.
    expect((await b.put(`/api/disponibilidad/productos/${ipa}`, { disponible: true })).status).toBe(204);
    expect(await app.db.selectFrom('auditoria').select('id').where('operacion', '=', 'CAMBIO_DISPONIBILIDAD').execute()).toHaveLength(2);
  });

  it('agotar todas las presentaciones no toca la marca del producto: al habilitar una, vuelve solo', async () => {
    const p = (await carta()).productos.find((x) => x.id === ipa)!;
    for (const x of p.presentaciones) await gerente.put(`/api/disponibilidad/presentaciones/${x.id}`, { disponible: false });
    let ahora = (await carta()).productos.find((x) => x.id === ipa)!;
    expect(ahora.disponible).toBe(true);
    expect(ahora.presentaciones.every((x) => !x.disponible)).toBe(true);
    expect(await (await fetch(`${app.url}/carta`)).text()).toMatch(/IPA<\/h3><span class="etiqueta">Agotado por hoy/);

    await gerente.put(`/api/disponibilidad/presentaciones/${p.presentaciones[0]!.id}`, { disponible: true });
    ahora = (await carta()).productos.find((x) => x.id === ipa)!;
    const html = await (await fetch(`${app.url}/carta`)).text();
    expect(html).not.toMatch(/IPA<\/h3><span class="etiqueta">/);
    expect(html).toMatch(/Media pinta · 284 ml<\/span><b>agotada<\/b>/);
  });

  it('marcar el mismo valor dos veces no duplica la auditoría (dos toques a la vez)', async () => {
    const antes = (await app.db.selectFrom('auditoria').select('id').where('operacion', '=', 'CAMBIO_DISPONIBILIDAD').execute()).length;
    await Promise.all([gerente.put(`/api/disponibilidad/productos/${ipa}`, { disponible: false }), gerente.put(`/api/disponibilidad/productos/${ipa}`, { disponible: false })]);
    expect((await app.db.selectFrom('auditoria').select('id').where('operacion', '=', 'CAMBIO_DISPONIBILIDAD').execute()).length).toBe(antes + 1);
    await gerente.put(`/api/disponibilidad/productos/${ipa}`, { disponible: true });
  });
});

describe('CU-06: carta QR (05 §7.4)', () => {
  it('muestra lo activo en el orden de la carta, y no lo inactivo', async () => {
    const html = await (await fetch(`${app.url}/carta`)).text();
    expect(html).toContain('Cervezas tiradas');
    expect(html).toContain('Para comer');
    expect(html).not.toContain('Postres'); // categoría inactiva
    expect(html).not.toContain('Árabe'); // producto inactivo
    expect(html.indexOf('Cervezas tiradas')).toBeLessThan(html.indexOf('Para comer'));
    expect(html.indexOf('empanada de carne')).toBeLessThan(html.indexOf('Papas fritas'));
    expect(html).toContain('Rica y casera.');
    expect(html).toContain('$ 5.500');
  });

  it('un producto agotado se queda en su lugar, marcado con texto', async () => {
    await gerente.put(`/api/disponibilidad/productos/${ipa}`, { disponible: false });
    const html = await (await fetch(`${app.url}/carta`)).text();
    expect(html).toMatch(/<article class="agotado">\s*<div class="cab"><h3>IPA<\/h3><span class="etiqueta">Agotado por hoy<\/span>/);
    await gerente.put(`/api/disponibilidad/productos/${ipa}`, { disponible: true });
  });

  it('escapa lo que carga el gerente', async () => {
    await crearProducto(producto(comidas, '<script>alert(1)</script>'));
    const html = await (await fetch(`${app.url}/carta`)).text();
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('el ETag cambia con la disponibilidad', async () => {
    const e1 = (await fetch(`${app.url}/carta`)).headers.get('etag');
    await gerente.put(`/api/disponibilidad/productos/${ipa}`, { disponible: false });
    const e2 = (await fetch(`${app.url}/carta`)).headers.get('etag');
    expect(e2).not.toBe(e1);
    expect((await fetch(`${app.url}/carta`, { headers: { 'If-None-Match': e1! } })).status).toBe(200);
    expect((await fetch(`${app.url}/carta`, { headers: { 'If-None-Match': e2! } })).status).toBe(304);
  });
});
