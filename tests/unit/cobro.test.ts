import { describe, expect, it } from 'vitest';
import { calcularTotales, dividirEnPartesIguales, importeDescuento, repartirEntreMedios, type ItemCobro } from '../../src/shared/cobro.js';

const pesos = (p: number) => p * 100;

describe('importeDescuento (RN-16, QA-08)', () => {
  it.each([
    // base, porcentaje en centésimos de punto, esperado
    [pesos(20000), 1000, pesos(2000)],
    [pesos(15000), 1000, pesos(1500)],
    [pesos(12345), 1500, 185175], // 15 % de $ 12.345 = $ 1.851,75
    [333, 5000, 167], // 50 % de $ 3,33 = 1,665 → 1,67 (medio centavo hacia arriba)
    [1, 5000, 1], // 0,5 centavo → 1 centavo, sin superar la base
    [999, 3333, 333], // 33,33 % de 9,99 = 3,3297 → 3,33
    [pesos(5000), 10000, pesos(5000)], // 100 %: invitado
    [pesos(5000), 0, 0],
  ])('porcentaje: base %i, %i → %i', (base, valor, esperado) => {
    expect(importeDescuento(base, { tipo: 'PORCENTAJE', valor })).toEqual({ importeCentavos: esperado, superaBase: false });
  });

  it('importe fijo dentro de la base', () => {
    expect(importeDescuento(pesos(1000), { tipo: 'IMPORTE', valor: pesos(300) })).toEqual({ importeCentavos: pesos(300), superaBase: false });
  });

  it('importe fijo mayor que la base: queda en la base y se informa (no se puede cobrar)', () => {
    expect(importeDescuento(pesos(1000), { tipo: 'IMPORTE', valor: pesos(1500) })).toEqual({ importeCentavos: pesos(1000), superaBase: true });
  });

  it('rechaza porcentajes fuera de 0 a 100 %', () => {
    expect(() => importeDescuento(1000, { tipo: 'PORCENTAJE', valor: 10001 })).toThrow();
    expect(() => importeDescuento(1000, { tipo: 'PORCENTAJE', valor: -1 })).toThrow();
  });
});

describe('calcularTotales: cascada de 05 §7.6', () => {
  it('ejemplo de QA-07: $ 20.000 con una ronda de $ 5.000 invitada y 10 % sobre la cuenta → $ 13.500', () => {
    const items: ItemCobro[] = [
      { id: 1, cantidad: 1, precioUnitarioCentavos: pesos(15000) },
      { id: 2, cantidad: 2, precioUnitarioCentavos: pesos(2500) },
    ];
    const t = calcularTotales(items, { 2: { tipo: 'PORCENTAJE', valor: 10000 } }, { tipo: 'PORCENTAJE', valor: 1000 });
    expect(t.totalBrutoCentavos).toBe(pesos(20000));
    expect(t.totalDescuentosItemCentavos).toBe(pesos(5000));
    expect(t.subtotalCentavos).toBe(pesos(15000));
    expect(t.descuentoCuenta?.importeCentavos).toBe(pesos(1500)); // no $ 2.000
    expect(t.totalACobrarCentavos).toBe(pesos(13500));
  });

  it('ejemplo del prototipo de cobro: $ 38.000 − $ 6.000 = $ 32.000; − 10 % = $ 28.800', () => {
    const items: ItemCobro[] = [
      { id: 1, cantidad: 4, precioUnitarioCentavos: pesos(5000) },
      { id: 2, cantidad: 1, precioUnitarioCentavos: pesos(6000) },
      { id: 3, cantidad: 2, precioUnitarioCentavos: pesos(6000) },
    ];
    const t = calcularTotales(items, { 2: { tipo: 'PORCENTAJE', valor: 10000 } }, { tipo: 'PORCENTAJE', valor: 1000 });
    expect(t.totalBrutoCentavos).toBe(pesos(38000));
    expect(t.subtotalCentavos).toBe(pesos(32000));
    expect(t.totalACobrarCentavos).toBe(pesos(28800));
  });

  it('los ítems anulados no suman', () => {
    const t = calcularTotales(
      [
        { id: 1, cantidad: 1, precioUnitarioCentavos: pesos(1000) },
        { id: 2, cantidad: 3, precioUnitarioCentavos: pesos(1000), anulado: true },
      ],
      {},
      null,
    );
    expect(t.totalACobrarCentavos).toBe(pesos(1000));
  });

  it('descuento de cuenta en importe fijo que queda mayor que el subtotal: no se puede cobrar', () => {
    const t = calcularTotales(
      [{ id: 1, cantidad: 1, precioUnitarioCentavos: pesos(1000) }],
      { 1: { tipo: 'IMPORTE', valor: pesos(800) } },
      { tipo: 'IMPORTE', valor: pesos(500) },
    );
    expect(t.subtotalCentavos).toBe(pesos(200));
    expect(t.hayDescuentoInvalido).toBe(true);
    expect(t.totalACobrarCentavos).toBe(0);
  });

  it('un descuento de un ítem que no está en la cuenta es un error', () => {
    expect(() => calcularTotales([{ id: 1, cantidad: 1, precioUnitarioCentavos: 100 }], { 9: { tipo: 'IMPORTE', valor: 1 } }, null)).toThrow();
  });

  it('los importes resultantes son siempre enteros', () => {
    const t = calcularTotales([{ id: 1, cantidad: 3, precioUnitarioCentavos: 3333 }], { 1: { tipo: 'PORCENTAJE', valor: 1250 } }, { tipo: 'PORCENTAJE', valor: 777 });
    for (const v of [t.totalBrutoCentavos, t.subtotalCentavos, t.totalACobrarCentavos, t.descuentoCuenta?.importeCentavos ?? 0]) {
      expect(Number.isInteger(v)).toBe(true);
    }
  });
});

describe('dividirEnPartesIguales (RF-ATE-09, QA-06)', () => {
  it('$ 10.000 entre 3: el total no tiene centavos, se reparte en pesos', () => {
    // QA-06: "si el total no tiene centavos, se reparte en pesos con el mismo criterio".
    expect(dividirEnPartesIguales(pesos(10000), 3)).toEqual([pesos(3334), pesos(3333), pesos(3333)]);
  });

  it('con centavos: $ 100,01 entre 3 → 33,34 + 33,34 + 33,33', () => {
    expect(dividirEnPartesIguales(10001, 3)).toEqual([3334, 3334, 3333]);
  });

  it('la suma da siempre el total', () => {
    for (const [total, n] of [[123457, 7], [pesos(28800), 5], [1, 4], [0, 3]] as const) {
      expect(dividirEnPartesIguales(total, n).reduce((a, b) => a + b, 0)).toBe(total);
    }
  });
});

describe('repartirEntreMedios (prototipo de cobro)', () => {
  it('dos medios: mitades, y el último completa', () => {
    expect(repartirEntreMedios(pesos(28800), 2)).toEqual([pesos(14400), pesos(14400)]);
    expect(repartirEntreMedios(101, 2)).toEqual([50, 51]);
  });
});
