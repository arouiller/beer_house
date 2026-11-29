import { describe, expect, it } from 'vitest';
import { dividirEnPartesIguales } from '../../src/shared/cobro.js';
import { calcularCierre, calcularDinero, importeADevolver, repartirDescuento, type FilasCuenta, type ItemDinero } from '../../src/shared/saldo.js';

const pesos = (p: number) => Math.round(p * 100);
const item = (id: number, cantidad: number, precio: number, extra: Partial<ItemDinero> = {}): ItemDinero => ({
  id,
  cantidad,
  precioUnitarioCentavos: pesos(precio),
  anulado: false,
  destinoAnulacion: null,
  ...extra,
});
const vacia = (p: Partial<FilasCuenta>): FilasCuenta => ({ items: [], descuentos: [], pagos: [], devoluciones: [], ...p });

describe('dinero de una cuenta (04 §3, DA-24)', () => {
  it('la Mesa 4 de prototipos 3: $ 36.300 consumidos, $ 13.400 pagados, $ 3.000 de crédito y $ 25.900 de saldo', () => {
    const d = calcularDinero(
      vacia({
        items: [item(1, 2, 5200), item(2, 1, 3000), item(3, 1, 9500), item(4, 3, 1800), item(5, 2, 3000), item(6, 1, 6000)],
        descuentos: [
          { itemId: 2, importeCentavos: pesos(3000), aCuenta: true },
          { itemId: 4, importeCentavos: pesos(1000), aCuenta: false },
        ],
        pagos: [
          { id: 1, tipo: 'A_CUENTA', importeCentavos: pesos(10400), items: [{ itemId: 1, importeCentavos: pesos(10400) }], medios: [{ tipo: 'MEDIO', medioPagoId: 3, importeCentavos: pesos(10400) }] },
          { id: 2, tipo: 'A_CUENTA', importeCentavos: pesos(3000), items: [{ itemId: 2, importeCentavos: pesos(3000) }], medios: [{ tipo: 'MEDIO', medioPagoId: 1, importeCentavos: pesos(3000) }] },
        ],
      }),
    );
    expect(d.consumidoCentavos).toBe(pesos(36300));
    expect(d.pagadoCentavos).toBe(pesos(13400));
    expect(d.creditoCentavos).toBe(pesos(3000));
    expect(d.sinPagarCentavos).toBe(pesos(25900));
    expect(d.saldoCentavos).toBe(pesos(25900));
    expect(d.items.get(4)?.aPagarCentavos).toBe(pesos(4400));
    expect(d.items.get(1)?.pagoId).toBe(1);
    expect(d.dineroSinDevolverCentavos).toBe(pesos(13400));
  });

  it('CU-22 2b: $ 30.000 consumidos, $ 25.000 pagados y 10 % sobre la cuenta: se cobran $ 2.000', () => {
    const d = calcularDinero(
      vacia({
        items: [item(1, 1, 25000), item(2, 1, 5000)],
        pagos: [{ id: 1, tipo: 'A_CUENTA', importeCentavos: pesos(25000), items: [{ itemId: 1, importeCentavos: pesos(25000) }], medios: [{ tipo: 'MEDIO', medioPagoId: 1, importeCentavos: pesos(25000) }] }],
      }),
    );
    const c = calcularCierre(d, { tipo: 'PORCENTAJE', valor: 1000 }, 0);
    expect(c).toMatchObject({ descuentoCuentaCentavos: pesos(3000), saldoCentavos: pesos(2000), devolverCentavos: 0 });
  });

  it('CU-22 2b: si ya estaba todo pagado, se devuelven $ 3.000', () => {
    const d = calcularDinero(
      vacia({
        items: [item(1, 1, 30000)],
        pagos: [{ id: 1, tipo: 'A_CUENTA', importeCentavos: pesos(30000), items: [{ itemId: 1, importeCentavos: pesos(30000) }], medios: [{ tipo: 'MEDIO', medioPagoId: 1, importeCentavos: pesos(30000) }] }],
      }),
    );
    const c = calcularCierre(d, { tipo: 'PORCENTAJE', valor: 1000 }, 0);
    expect(c).toMatchObject({ saldoCentavos: 0, excesoDescuentoCentavos: pesos(3000), creditoSinUsarCentavos: 0, devolverCentavos: pesos(3000) });
  });

  it('QA-36: una pinta de $ 5.000 pagada con 20 % a cuenta, anulada a cuenta: el cliente recupera exactamente sus $ 5.000', () => {
    expect(importeADevolver(pesos(5000), pesos(1000))).toBe(pesos(4000));
    const pago = { id: 1, tipo: 'A_CUENTA' as const, importeCentavos: pesos(5000), items: [{ itemId: 1, importeCentavos: pesos(5000) }], medios: [{ tipo: 'MEDIO' as const, medioPagoId: 1, importeCentavos: pesos(5000) }] };
    const descuentos = [{ itemId: 1, importeCentavos: pesos(1000), aCuenta: true }];
    const aCuenta = calcularDinero(vacia({ items: [item(1, 1, 5000, { anulado: true, destinoAnulacion: 'CREDITO' })], descuentos, pagos: [pago] }));
    expect(aCuenta.creditoCentavos).toBe(pesos(5000));
    expect(aCuenta.consumidoCentavos).toBe(0);
    // Con devolución en efectivo: $ 4.000 salen de la caja y quedan $ 1.000 de crédito.
    const enEfectivo = calcularDinero(
      vacia({
        items: [item(1, 1, 5000, { anulado: true, destinoAnulacion: 'DEVOLUCION' })],
        descuentos,
        pagos: [pago],
        devoluciones: [{ origen: 'ANULACION_ITEM', importeCentavos: pesos(4000), itemId: 1 }],
      }),
    );
    expect(enEfectivo.creditoCentavos).toBe(pesos(1000));
    expect(enEfectivo.dineroSinDevolverCentavos).toBe(pesos(1000));
    // Al cerrar, el crédito se devuelve: el cliente recuperó $ 4.000 + $ 1.000.
    expect(calcularCierre(enEfectivo, null, 0).devolverCentavos).toBe(pesos(1000));
  });

  it('el crédito usado en un pago y el devuelto al cerrar se restan; ninguna cuenta cerrada queda con crédito (RN-21)', () => {
    const filas = vacia({
      items: [item(1, 1, 5000, { anulado: true, destinoAnulacion: 'CREDITO' }), item(2, 1, 3000)],
      pagos: [
        { id: 1, tipo: 'A_CUENTA', importeCentavos: pesos(5000), items: [{ itemId: 1, importeCentavos: pesos(5000) }], medios: [{ tipo: 'MEDIO', medioPagoId: 1, importeCentavos: pesos(5000) }] },
        { id: 2, tipo: 'A_CUENTA', importeCentavos: pesos(3000), items: [{ itemId: 2, importeCentavos: pesos(3000) }], medios: [{ tipo: 'CREDITO', medioPagoId: null, importeCentavos: pesos(3000) }] },
      ],
    });
    const abierta = calcularDinero(filas);
    expect(abierta.creditoCentavos).toBe(pesos(2000));
    expect(abierta.sinPagarCentavos).toBe(0);
    const c = calcularCierre(abierta, null, 0);
    expect(c.devolverCentavos).toBe(pesos(2000));
    const cerrada = calcularDinero({ ...filas, devoluciones: [{ origen: 'CREDITO_CIERRE', importeCentavos: c.creditoSinUsarCentavos, itemId: null }] });
    expect(cerrada.creditoCentavos).toBe(0);
    // Ventas = Σ medios de caja − Σ devoluciones = consumido.
    expect(cerrada.dineroSinDevolverCentavos).toBe(cerrada.consumidoCentavos);
  });

  it('el descuento sobre la cuenta se calcula sobre todo lo consumido, después de los descuentos por ítem', () => {
    const d = calcularDinero(vacia({ items: [item(1, 1, 20000)], descuentos: [{ itemId: 1, importeCentavos: pesos(5000), aCuenta: false }] }));
    expect(d.subtotalCentavos).toBe(pesos(15000));
    expect(calcularCierre(d, { tipo: 'PORCENTAJE', valor: 1000 }, 0).saldoCentavos).toBe(pesos(13500));
    // Un importe fijo mayor que lo consumido no se puede aplicar (RN-16).
    expect(calcularCierre(d, { tipo: 'IMPORTE', valor: pesos(16000) }, 0).descuentoSuperaBase).toBe(true);
  });

  it('un ítem invitado al 100 % no suma al saldo', () => {
    const d = calcularDinero(vacia({ items: [item(1, 1, 5000)], descuentos: [{ itemId: 1, importeCentavos: pesos(5000), aCuenta: false }] }));
    expect(d.sinPagarCentavos).toBe(0);
    expect(d.consumidoCentavos).toBe(0);
  });

  it('la división en partes iguales es sobre el saldo: $ 10.000 entre 3', () => {
    expect(dividirEnPartesIguales(pesos(10000), 3)).toEqual([pesos(3334), pesos(3333), pesos(3333)]);
  });
});

describe('separar un ítem con descuento (QA-37)', () => {
  it('importe fijo: $ 1.000 entre 3 empanadas, se separa 1: $ 333,33 y $ 666,67', () => {
    expect(repartirDescuento({ tipo: 'IMPORTE', valor: pesos(1000), importeCentavos: pesos(1000) }, pesos(1000), 3, 1)).toEqual({
      separadaCentavos: 33333,
      restoCentavos: 66667,
    });
  });

  it('porcentaje: queda igual en las dos partes, y la suma es la del original', () => {
    // 15 % de 3 × $ 333,33 = $ 149,9985 → $ 150,00; se separa 1: 15 % de $ 333,33 = $ 50,00 (49,9995 redondeado).
    const r = repartirDescuento({ tipo: 'PORCENTAJE', valor: 1500, importeCentavos: 15000 }, 33333, 3, 1);
    expect(r.separadaCentavos).toBe(5000);
    expect(r.separadaCentavos + r.restoCentavos).toBe(15000);
  });

  it('no separa todo ni nada', () => {
    expect(() => repartirDescuento({ tipo: 'IMPORTE', valor: 100, importeCentavos: 100 }, 100, 2, 2)).toThrow();
    expect(() => repartirDescuento({ tipo: 'IMPORTE', valor: 100, importeCentavos: 100 }, 100, 2, 0)).toThrow();
  });
});
