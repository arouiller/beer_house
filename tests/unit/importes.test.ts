import { describe, expect, it } from 'vitest';
import { formatearImporte, formatearPorcentaje, importeParaEditar, leerImporte, leerPorcentaje } from '../../src/shared/importes.js';

describe('formatearImporte (RNF-13, QA-08)', () => {
  it.each([
    [0, '$ 0'],
    [450000, '$ 4.500'],
    [2751750, '$ 27.517,50'],
    [123456789, '$ 1.234.567,89'],
    [5, '$ 0,05'],
    [-50000, '−$ 500'],
  ])('%i → %s', (c, texto) => {
    expect(formatearImporte(c)).toBe(texto);
  });

  it('con siempreCentavos', () => {
    expect(formatearImporte(450000, { siempreCentavos: true })).toBe('$ 4.500,00');
  });
});

describe('leerImporte: precios que escribe el gerente', () => {
  it.each([
    ['4500', 450000],
    ['4.500', 450000],
    ['4500,50', 450050],
    ['4500,5', 450050],
    ['$ 1.234,56', 123456],
    ['0', 0],
  ])('"%s" → %i', (t, c) => {
    expect(leerImporte(t)).toBe(c);
  });

  it.each(['', 'abc', '45,505', '-100', '4.50', '12,3,4', '4500.50'])('"%s" no es válido', (t) => {
    expect(leerImporte(t)).toBeNull();
  });

  it('importeParaEditar es la inversa', () => {
    expect(importeParaEditar(450000)).toBe('4500');
    expect(importeParaEditar(450050)).toBe('4500,50');
    expect(leerImporte(importeParaEditar(123405))).toBe(123405);
  });
});

describe('porcentajes en centésimos de punto', () => {
  it('formatea y lee', () => {
    expect(formatearPorcentaje(1000)).toBe('10 %');
    expect(formatearPorcentaje(1250)).toBe('12,5 %');
    expect(leerPorcentaje('12,5')).toBe(1250);
    expect(leerPorcentaje('100')).toBe(10000);
    expect(leerPorcentaje('101')).toBeNull();
    expect(leerPorcentaje('x')).toBeNull();
  });
});
