import { sql } from 'kysely';
import { Migrator } from 'kysely/migration';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prepararBase } from '../../src/server/db/arranque.js';
import { ProveedorMigraciones } from '../../src/server/db/migraciones/index.js';
import { gerenteListo, levantarApp, type AppPrueba, type Navegador } from '../ayudas/app.js';
import { baseVacia } from '../ayudas/db.js';
import { Escenario, pesos } from '../ayudas/operacion.js';

/**
 * Mesas con nombre (P-25): la cuenta de barra pasa a ser la mesa con nombre,
 * que se puede asignar a una mesa numerada libre; alias de las mesas
 * numeradas (RF-ATE-08, RF-ATE-11, RN-26). Con la migración 0006 y los casos
 * de concurrencia de 05 §7.2.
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
  await e.producto(cat, 'Papas', 'COCINA', [['Unidad', 4000]]);
  await e.cargarMedios(sofi);
  await e.gerente.post('/api/jornada', { efectivoInicialCentavos: pesos(10000) });
});
afterAll(async () => {
  await app.cerrar();
});

const conNombre = (n: Navegador, nombre: string) => n.post('/api/cuentas', { tipo: 'NOMBRE', nombre });
const nombrar = (n: Navegador, id: number, nombre: string | null) => n.pedir('PUT', `/api/cuentas/${id}/nombre`, { nombre });
const mesaDe = async (nombre: string) => (await e.salon(sofi)).sectores.flatMap((s) => s.mesas).find((m) => m.nombre === nombre)!;

describe('CU-09: abrir una mesa con nombre', () => {
  it('se abre con un nombre recortado; aparece en "Con nombre" y su detalle no tiene mesa', async () => {
    const r = await conNombre(sofi, '  Gorra roja ');
    expect(r.status).toBe(201);
    const s = await e.salon(sofi);
    expect(s.conNombre.map((c) => [c.titulo, c.nombre])).toEqual([['Gorra roja', 'Gorra roja']]);
    const d = await e.cuenta(sofi, r.json.id);
    expect(d.cuenta).toMatchObject({ tipo: 'NOMBRE', mesa: null, titulo: 'Gorra roja', sector: null });
  });

  it('RN-26: el nombre no se repite entre las cuentas abiertas, sin distinguir mayúsculas; sugiere otro', async () => {
    const r = await conNombre(martin, 'GORRA ROJA');
    expect(r.status).toBe(409);
    expect(r.json).toMatchObject({ codigo: 'NOMBRE_EN_USO', datos: { sugerencia: 'GORRA ROJA (2)' } });
    expect((await conNombre(martin, '   ')).status).toBe(400);
  });

  it('cambiar el nombre; una mesa con nombre no se queda sin nombre', async () => {
    const id = (await conNombre(sofi, 'Lucas')).json.id;
    expect((await nombrar(sofi, id, 'Lucas y Pato')).status).toBe(204);
    expect((await e.cuenta(sofi, id)).cuenta.titulo).toBe('Lucas y Pato');
    expect((await nombrar(sofi, id, '  ')).json.codigo).toBe('NOMBRE_REQUERIDO');
    expect((await nombrar(sofi, id, 'gorra Roja')).json.codigo).toBe('NOMBRE_EN_USO');
  });
});

describe('RF-ATE-11: alias de una mesa numerada', () => {
  it('se pone, se ve junto al número, choca con los nombres y se quita', async () => {
    const id = await e.abrirMesa(sofi, '7');
    expect((await nombrar(sofi, id, 'Gorra roja')).json.codigo).toBe('NOMBRE_EN_USO');
    expect((await nombrar(sofi, id, 'Grupo de Ana')).status).toBe(204);
    const m = await mesaDe('7');
    expect(m.cuenta).toMatchObject({ titulo: 'Mesa 7 · Grupo de Ana', nombre: 'Grupo de Ana' });
    // El alias tampoco se repite con un nombre nuevo.
    expect((await conNombre(martin, 'grupo de ana')).json.codigo).toBe('NOMBRE_EN_USO');
    expect((await nombrar(sofi, id, null)).status).toBe(204);
    expect((await mesaDe('7')).cuenta?.titulo).toBe('Mesa 7');
  });
});

describe('RF-ATE-08: asignar una mesa con nombre a una mesa numerada', () => {
  it('pasa a la mesa con su nombre como alias, se lleva sus pagos, y deja de estar en "Con nombre"', async () => {
    const id = (await conNombre(sofi, 'Cumple Sofi')).json.id;
    await e.pedir(sofi, id, [['Pinta', 1], ['Papas', 1]]);
    await e.pagar(sofi, id, [['Pinta']], [e.m('Efectivo', 5000)]);
    expect((await sofi.pedir('PUT', `/api/cuentas/${id}/mesa`, { mesaId: (await mesaDe('9')).id })).status).toBe(204);
    const d = await e.cuenta(sofi, id);
    expect(d.cuenta).toMatchObject({ tipo: 'MESA', mesa: '9', titulo: 'Mesa 9 · Cumple Sofi' });
    expect(d.dinero.pagadoCentavos).toBe(pesos(5000));
    expect((await e.salon(sofi)).conNombre.map((c) => c.id)).not.toContain(id);
    // Se mueve a otra mesa con su alias.
    expect((await sofi.pedir('PUT', `/api/cuentas/${id}/mesa`, { mesaId: (await mesaDe('10')).id })).status).toBe(204);
    expect((await mesaDe('10')).cuenta?.titulo).toBe('Mesa 10 · Cumple Sofi');
    // Al cerrar, la mesa queda libre y sin alias (RN-26); la cocina la sigue identificando por su nombre.
    await e.cerrar(sofi, id, { medios: [e.m('Efectivo', 4000)] });
    expect((await mesaDe('10')).cuenta).toBeNull();
    expect((await e.cuenta(sofi, id)).cuenta.nombreAmistoso).toBe('Cumple Sofi');
    const comanda = (await e.gerente.get('/api/comandas/cocina')).json;
    expect(JSON.stringify(comanda)).toContain('Mesa 10 · Cumple Sofi');
  });

  it('dos mozos asignan dos mesas con nombre a la misma mesa a la vez: el segundo recibe MESA_OCUPADA', async () => {
    const a = (await conNombre(sofi, 'Barra 1')).json.id;
    const b = (await conNombre(martin, 'Barra 2')).json.id;
    const mesa = (await mesaDe('11')).id;
    const [x, y] = await Promise.all([sofi.pedir('PUT', `/api/cuentas/${a}/mesa`, { mesaId: mesa }), martin.pedir('PUT', `/api/cuentas/${b}/mesa`, { mesaId: mesa })]);
    expect([x.status, y.status].sort()).toEqual([204, 409]);
    expect([x, y].find((r) => r.status === 409)!.json.codigo).toBe('MESA_OCUPADA');
    // La que no entró sigue siendo mesa con nombre.
    const perdio = x.status === 409 ? a : b;
    expect((await e.salon(sofi)).conNombre.map((c) => c.id)).toContain(perdio);
  });

  it('dos cuentas que toman el mismo nombre a la vez: una recibe NOMBRE_EN_USO', async () => {
    const [x, y] = await Promise.all([conNombre(sofi, 'Los del fondo'), conNombre(martin, 'los del fondo')]);
    expect([x.status, y.status].sort()).toEqual([201, 409]);
    expect([x, y].find((r) => r.status === 409)!.json.codigo).toBe('NOMBRE_EN_USO');
  });

  it('QA-40: al reabrir, si el nombre lo tomó otra cuenta, se pide otro con una sugerencia', async () => {
    const id = (await conNombre(sofi, 'Pato')).json.id;
    await e.pedir(sofi, id, [['Pinta', 1]]);
    await e.cerrar(sofi, id, { medios: [e.m('Efectivo', 5000)] });
    await conNombre(martin, 'Pato');
    const r = await e.gerente.post(`/api/cuentas/${id}/reabrir`, { motivo: 'Se cobró mal' });
    expect(r.json).toMatchObject({ codigo: 'NOMBRE_EN_USO', datos: { sugerencia: 'Pato (2)' } });
    expect((await e.gerente.post(`/api/cuentas/${id}/reabrir`, { motivo: 'Se cobró mal', nombre: 'Pato (2)' })).status).toBe(200);
    expect((await e.cuenta(sofi, id)).cuenta.titulo).toBe('Pato (2)');
  });
});

describe('migración 0006', () => {
  it('pasa las cuentas de barra a mesas con nombre, nombra las que no tienen mesa ni nombre y quita el tipo', async () => {
    const db = await baseVacia();
    try {
      const m = new Migrator({ db, provider: new ProveedorMigraciones('testing') });
      const r = await m.migrateTo('0005_clave_cierre');
      if (r.error) throw r.error;
      const q = (s: string) => sql.raw(s).execute(db);
      await q(`INSERT INTO usuario (id, nombre, nombre_usuario, contrasena_hash, contrasena_temporal, activo, creado_en) VALUES (1, 'Ana', 'ana', 'x', 0, 1, NOW())`);
      await q(`INSERT INTO jornada (id, fecha, estado, efectivo_inicial_centavos, abierta_en, abierta_por) VALUES (1, '2026-12-03', 'ABIERTA', 0, NOW(), 1)`);
      await q(`INSERT INTO sector_salon (id, nombre, orden) VALUES (1, 'Interior', 1)`);
      await q(`INSERT INTO mesa (id, sector_id, nombre, orden) VALUES (1, 1, '1', 1)`);
      await q(`INSERT INTO cuenta (id, jornada_id, tipo, mesa_id, nombre_amistoso, estado, abierta_en, abierta_por) VALUES
        (1, 1, 'BARRA', NULL, ' Lucas ', 'ABIERTA', NOW(), 1),
        (2, 1, 'MESA', NULL, NULL, 'ABIERTA', NOW(), 1),
        (3, 1, 'MESA', 1, '', 'ABIERTA', NOW(), 1)`);
      await prepararBase(db, 'testing');
      const filas = (await sql<{ id: number; mesa_id: number | null; nombre_amistoso: string | null }>`SELECT id, mesa_id, nombre_amistoso FROM cuenta ORDER BY id`.execute(db)).rows;
      expect(filas.find((f) => f.id === 1)!.nombre_amistoso).toBe('Lucas');
      expect(filas.find((f) => f.id === 2)!.nombre_amistoso).toBe('Cuenta 2');
      expect(filas.find((f) => f.id === 3)!.nombre_amistoso).toBeNull();
      const cols = (await sql<{ c: string }>`SELECT column_name AS c FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'cuenta'`.execute(db)).rows.map((x) => x.c.toLowerCase());
      expect(cols).not.toContain('tipo');
      expect(cols).not.toContain('nombre_barra_abierto');
      expect(cols).toContain('nombre_abierto');
      // Sin mesa y sin nombre ya no se puede.
      await expect(q(`INSERT INTO cuenta (jornada_id, mesa_id, nombre_amistoso, estado, abierta_en, abierta_por) VALUES (1, NULL, NULL, 'ABIERTA', NOW(), 1)`)).rejects.toThrow();
      // Nombre único sin distinguir mayúsculas.
      await expect(q(`INSERT INTO cuenta (jornada_id, mesa_id, nombre_amistoso, estado, abierta_en, abierta_por) VALUES (1, NULL, 'LUCAS', 'ABIERTA', NOW(), 1)`)).rejects.toThrow(/cuenta_nombre_abierto/);
    } finally {
      await db.destroy();
    }
  });

  it('con dos cuentas abiertas con el mismo nombre, no migra y lo dice', async () => {
    const db = await baseVacia();
    try {
      const m = new Migrator({ db, provider: new ProveedorMigraciones('testing') });
      const r = await m.migrateTo('0005_clave_cierre');
      if (r.error) throw r.error;
      const q = (s: string) => sql.raw(s).execute(db);
      await q(`INSERT INTO usuario (id, nombre, nombre_usuario, contrasena_hash, contrasena_temporal, activo, creado_en) VALUES (1, 'Ana', 'ana', 'x', 0, 1, NOW())`);
      await q(`INSERT INTO jornada (id, fecha, estado, efectivo_inicial_centavos, abierta_en, abierta_por) VALUES (1, '2026-12-03', 'ABIERTA', 0, NOW(), 1)`);
      await q(`INSERT INTO sector_salon (id, nombre, orden) VALUES (1, 'Interior', 1)`);
      await q(`INSERT INTO mesa (id, sector_id, nombre, orden) VALUES (1, 1, '1', 1)`);
      const mesa = 1;
      // Hasta la 0005, una mesa podía tener el mismo "nombre" que una cuenta de barra (no se validaba).
      await q(`INSERT INTO cuenta (jornada_id, tipo, mesa_id, nombre_amistoso, estado, abierta_en, abierta_por) VALUES
        (1, 'BARRA', NULL, 'Ana', 'ABIERTA', NOW(), 1), (1, 'MESA', ${mesa}, 'ana', 'ABIERTA', NOW(), 1)`);
      await expect(new Migrator({ db, provider: new ProveedorMigraciones('testing') }).migrateToLatest().then((x) => {
        if (x.error) throw x.error;
      })).rejects.toThrow(/mismo nombre: ana/);
    } finally {
      await db.destroy();
    }
  });
});
