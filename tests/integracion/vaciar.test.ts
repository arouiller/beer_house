import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { vaciarDatosPrueba } from '../../src/server/modules/adm/vaciar.js';
import { gerenteListo, levantarApp, type AppPrueba, type Navegador } from '../ayudas/app.js';
import { Escenario, pesos } from '../ayudas/operacion.js';

/**
 * Vaciar los datos de prueba (decisión 33): borra la carta y la operación,
 * conserva usuarios, mesas, medios de pago y configuración, y nunca corre en
 * producción.
 */
let app: AppPrueba;
let e: Escenario;
let mozo: Navegador;

beforeAll(async () => {
  app = await levantarApp('desarrollo');
  e = new Escenario(app, await gerenteListo(app.url));
  mozo = await e.usuario('mozo', ['MOZO']);
  const cat = (await e.gerente.post('/api/carta/categorias', { nombre: 'Cervezas', activa: true })).json.id;
  await e.producto(cat, 'IPA', 'BARRA', [['Pinta', 5000]]);
  await e.cargarMedios(mozo);
  await e.gerente.post('/api/jornada', { efectivoInicialCentavos: pesos(1000) });
  const mesa = await e.abrirMesa(mozo, '1');
  await e.pedir(mozo, mesa, [['IPA', 2]]);
  // Pagar una de dos separa el ítem: la parte pagada apunta a su origen.
  await e.pagar(mozo, mesa, [['IPA', 1]], [e.m('Efectivo', 5000)]);
  await e.gerente.post('/api/jornada/movimientos', { tipo: 'RETIRO', importeCentavos: pesos(100), motivo: 'x' });
});
afterAll(async () => {
  await app.cerrar();
});

const contar = async (t: 'categoria' | 'producto' | 'presentacion' | 'jornada' | 'cuenta' | 'pago' | 'pago_medio' | 'movimiento_caja' | 'usuario' | 'mesa' | 'medio_pago') =>
  Number((await app.db.selectFrom(t).select((eb) => eb.fn.countAll().as('n')).executeTakeFirstOrThrow()).n);

describe('vaciar los datos de prueba', () => {
  it('solo el gerente, y escribiendo VACIAR', async () => {
    expect((await mozo.post('/api/admin/vaciar-datos-prueba', { confirmacion: 'VACIAR' })).status).toBe(403);
    const r = await e.gerente.post('/api/admin/vaciar-datos-prueba', { confirmacion: 'vaciar' });
    expect(r.status).toBe(400);
    expect(r.json.mensaje).toBe('Escribí VACIAR para confirmar.');
    expect(await contar('producto')).toBe(1);
  });

  it('borra la carta y la operación; conserva usuarios, mesas y medios de pago', async () => {
    const r = await e.gerente.post('/api/admin/vaciar-datos-prueba', { confirmacion: 'VACIAR' });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json).toMatchObject({ categorias: 1, productos: 1, presentaciones: 1, jornadas: 1, cuentas: 1, pagos: 1, movimientos: 1 });
    for (const t of ['categoria', 'producto', 'presentacion', 'jornada', 'cuenta', 'pago', 'pago_medio', 'movimiento_caja'] as const) expect(await contar(t), t).toBe(0);
    expect(await contar('usuario')).toBe(2);
    expect(await contar('mesa')).toBe(12);
    expect(await contar('medio_pago')).toBe(5);
    // Queda auditado, y la auditoría de lo borrado se va con los datos.
    const a = await app.db.selectFrom('auditoria').select(['operacion', 'entidad']).execute();
    expect(a.map((x) => x.operacion)).toContain('VACIADO_DATOS_PRUEBA');
    expect(a.filter((x) => ['producto', 'cuenta', 'pago', 'jornada'].includes(x.entidad))).toEqual([]);
    // Se puede seguir usando: abrir jornada y cargar la carta de nuevo.
    expect((await e.gerente.post('/api/jornada', { efectivoInicialCentavos: 0 })).status).toBe(201);
    expect((await e.gerente.post('/api/carta/categorias', { nombre: 'Cervezas', activa: true })).status).toBe(201);
  });

  it('en producción no se borra nada', async () => {
    await expect(vaciarDatosPrueba(app.db, 'produccion', { usuarioId: null, rolActivo: null })).rejects.toThrow(/solo para el sitio de testing/);
    expect(await contar('categoria')).toBe(1);
  });
});
