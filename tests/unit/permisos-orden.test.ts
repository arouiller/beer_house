import { describe, expect, it } from 'vitest';
import { ordenarProductos, ordenarProductosGerente } from '../../src/shared/orden.js';
import { PERMISOS, puede, ROLES } from '../../src/shared/permisos.js';
import { esPin, esquemaPin, normalizarNombreUsuario, esquemaNombreUsuario, pinObvio, sugerirPinTemporal } from '../../src/shared/usuarios.js';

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

  it('2.0.0: no hay Barman; el Mozo atiende mesas y barra, entrega desde la franja y anula en cualquier estado (P-19 a P-21)', () => {
    expect(ROLES).toEqual(['GERENTE', 'MOZO', 'COCINERO']);
    for (const op of ['ABRIR_CUENTA_MESA', 'ABRIR_CUENTA_NOMBRE', 'ENTREGAR_DESDE_FRANJA', 'ANULAR_ITEM', 'COBRAR', 'ANULAR_PAGO', 'CERRAR_SIN_CONSUMO', 'VENDER_MOSTRADOR', 'GESTIONAR_PRESTAMOS', 'GESTIONAR_ENVASES'] as const) {
      expect(ROLES.filter((r) => puede(r, op))).toEqual(['GERENTE', 'MOZO']);
    }
  });

  it('solo el Gerente anula y reabre cuentas (CU-17)', () => {
    expect(ROLES.filter((r) => puede(r, 'ANULAR_CUENTA'))).toEqual(['GERENTE']);
    expect(ROLES.filter((r) => puede(r, 'REABRIR_CUENTA'))).toEqual(['GERENTE']);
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

});

describe('PIN (pedido del dueño 5)', () => {
  it('solo números, al menos 4', () => {
    expect(esPin('4821')).toBe(true);
    expect(esPin('482193')).toBe(true);
    expect(esPin('482')).toBe(false);
    expect(esPin('48a1')).toBe(false);
    expect(esPin('lupulo-588560')).toBe(false);
    expect(esquemaPin.safeParse('12a4').error?.issues[0]?.message).toBe('Solo números.');
    expect(esquemaPin.safeParse('123').error?.issues[0]?.message).toBe('Tiene que tener al menos 4 números.');
  });

  it('el PIN temporal sugerido tiene 4 números y no es obvio', () => {
    expect(pinObvio('0000')).toBe(true);
    expect(pinObvio('1234')).toBe(true);
    expect(pinObvio('9876')).toBe(true);
    expect(pinObvio('4821')).toBe(false);
    for (let i = 0; i < 200; i++) {
      const pin = sugerirPinTemporal();
      expect(esPin(pin) && pin.length === 4 && !pinObvio(pin), pin).toBe(true);
    }
    // Aunque el azar dé uno obvio, busca otro.
    const valores = [0.1234, 0.4821];
    expect(sugerirPinTemporal(() => valores.shift()!)).toBe('4821');
  });
});
