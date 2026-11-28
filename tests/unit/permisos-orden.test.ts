import { describe, expect, it } from 'vitest';
import { ordenarProductos, ordenarProductosGerente } from '../../src/shared/orden.js';
import { PERMISOS, puede, ROLES } from '../../src/shared/permisos.js';
import { normalizarNombreUsuario, esquemaNombreUsuario, sugerirContrasenaTemporal } from '../../src/shared/usuarios.js';

describe('matriz de permisos (01 §4.3)', () => {
  it('el Cocinero no cobra ni aplica descuentos (D-1, RN-17)', () => {
    expect(puede('COCINERO', 'COBRAR')).toBe(false);
    expect(puede('COCINERO', 'APLICAR_DESCUENTO')).toBe(false);
  });

  it('solo el Gerente gestiona usuarios, carta y caja', () => {
    for (const op of ['GESTIONAR_USUARIOS', 'GESTIONAR_CARTA', 'ABRIR_CERRAR_JORNADA', 'MOVIMIENTO_CAJA'] as const) {
      expect(ROLES.filter((r) => puede(r, op))).toEqual(['GERENTE']);
    }
  });

  it('el Mozo no abre cuentas de barra y el Barman no abre cuentas de mesa', () => {
    expect(puede('MOZO', 'ABRIR_CUENTA_BARRA')).toBe(false);
    expect(puede('BARMAN', 'ABRIR_CUENTA_MESA')).toBe(false);
  });

  it('solo el Gerente anula ítems ya preparados (RN-08)', () => {
    expect(ROLES.filter((r) => puede(r, 'ANULAR_ITEM_PREPARADO'))).toEqual(['GERENTE']);
  });

  it('sin rol activo no se puede nada', () => {
    for (const op of Object.keys(PERMISOS) as (keyof typeof PERMISOS)[]) expect(puede(null, op)).toBe(false);
  });
});

describe('orden de los productos (RF-CAR-01, DV-05)', () => {
  it('alfabético sin distinguir mayúsculas ni acentos', () => {
    const r = ordenarProductos([{ nombre: 'stout' }, { nombre: 'Ámbar' }, { nombre: 'IPA' }, { nombre: 'apa' }, { nombre: 'Éxito' }]);
    expect(r.map((p) => p.nombre)).toEqual(['Ámbar', 'apa', 'Éxito', 'IPA', 'stout']);
  });

  it('en la pantalla del gerente los inactivos van al final', () => {
    const r = ordenarProductosGerente([
      { nombre: 'B', activo: false },
      { nombre: 'C', activo: true },
      { nombre: 'A', activo: true },
    ]);
    expect(r.map((p) => p.nombre)).toEqual(['A', 'C', 'B']);
  });
});

describe('nombre de usuario (D-7)', () => {
  it('se guarda en minúsculas', () => {
    expect(normalizarNombreUsuario('  Martin ')).toBe('martin');
    expect(esquemaNombreUsuario.parse('JuanP')).toBe('juanp');
  });

  it('rechaza espacios internos', () => {
    expect(esquemaNombreUsuario.safeParse('juan perez').success).toBe(false);
  });

  it('la contraseña sugerida tiene al menos 8 caracteres', () => {
    for (let i = 0; i < 50; i++) expect(sugerirContrasenaTemporal().length).toBeGreaterThanOrEqual(8);
  });
});
