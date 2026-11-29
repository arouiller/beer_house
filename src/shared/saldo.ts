import { importeDescuento, type Descuento } from './cobro.js';
import type { Centavos } from './importes.js';

/**
 * Dinero de una cuenta (04 §3, 05 DA-24): consumido, pagado, crédito, sin
 * pagar y saldo. Se calculan siempre a partir de las filas de la cuenta y
 * nunca se guardan. Los usan el servidor, dentro de la transacción con la
 * cuenta bloqueada, y la pantalla, así los dos dan el mismo número.
 *
 * Todas las listas que recibe son de filas VIGENTES (sin anular), salvo los
 * ítems, que vienen todos con su marca de anulado.
 */

export type ItemDinero = {
  id: number;
  cantidad: number;
  precioUnitarioCentavos: Centavos;
  anulado: boolean;
  /** Solo si se anuló estando pagado (RF-COB-13). */
  destinoAnulacion: 'DEVOLUCION' | 'CREDITO' | null;
};

/** Descuento vigente. `itemId` null = sobre la cuenta (solo existe en una cuenta cerrada). */
export type DescuentoDinero = { itemId: number | null; importeCentavos: Centavos; aCuenta: boolean };

/** Pago vigente, con sus ítems y sus medios vigentes. */
export type PagoDinero = {
  id: number;
  tipo: 'A_CUENTA' | 'CIERRE';
  importeCentavos: Centavos;
  items: { itemId: number; importeCentavos: Centavos }[];
  medios: { tipo: 'MEDIO' | 'CREDITO'; medioPagoId: number | null; importeCentavos: Centavos }[];
};

export type DevolucionDinero = { origen: 'ANULACION_ITEM' | 'CREDITO_CIERRE' | 'EXCESO_DESCUENTO'; importeCentavos: Centavos; itemId: number | null };

export type FilasCuenta = { items: ItemDinero[]; descuentos: DescuentoDinero[]; pagos: PagoDinero[]; devoluciones: DevolucionDinero[] };

export type DineroItem = {
  /** Cantidad × precio congelado. */
  importeCentavos: Centavos;
  /** Descuento por ítem que reduce lo que se paga (no a cuenta). */
  descuentoCentavos: Centavos;
  /** Descuento hecho después de pagarlo: suma al crédito (RF-COB-10 a). */
  descuentoACuentaCentavos: Centavos;
  /** Importe − descuento (no a cuenta). */
  aPagarCentavos: Centavos;
  /** Pago vigente que lo cubre, o null si está sin pagar. */
  pagoId: number | null;
  /** Lo que se pagó por él (pago_item), si está pagado. */
  pagadoCentavos: Centavos | null;
};

export type DineroCuenta = {
  /** Σ importes de los ítems no anulados. */
  totalBrutoCentavos: Centavos;
  /** Total bruto − todos los descuentos por ítem, también los a cuenta: la base del descuento sobre la cuenta. */
  subtotalCentavos: Centavos;
  descuentoCuentaCentavos: Centavos;
  /** Subtotal − descuento sobre la cuenta. */
  consumidoCentavos: Centavos;
  /** Σ importe de los pagos vigentes. */
  pagadoCentavos: Centavos;
  /** Dinero ya cobrado a favor del cliente (RF-COB-14). Nunca negativo en una cuenta sana. */
  creditoCentavos: Centavos;
  /** Σ a pagar de los ítems no anulados que no cubre ningún pago. */
  sinPagarCentavos: Centavos;
  /** Sin pagar − descuento sobre la cuenta, sin bajar de cero (RN-14). Con la cuenta abierta, igual a sin pagar. */
  saldoCentavos: Centavos;
  /** Σ medios de caja de los pagos − Σ devoluciones (RN-24). */
  dineroSinDevolverCentavos: Centavos;
  items: Map<number, DineroItem>;
};

/** QA-36: lo que se devuelve o acredita al anular un ítem pagado: lo pagado por él − su descuento a cuenta. */
export function importeADevolver(pagadoCentavos: Centavos, descuentoACuentaCentavos: Centavos): Centavos {
  return Math.max(0, pagadoCentavos - descuentoACuentaCentavos);
}

export function calcularDinero(f: FilasCuenta): DineroCuenta {
  const pagoDeItem = new Map<number, { pagoId: number; importe: Centavos }>();
  for (const p of f.pagos) for (const pi of p.items) pagoDeItem.set(pi.itemId, { pagoId: p.id, importe: pi.importeCentavos });
  const descDeItem = new Map<number, DescuentoDinero>();
  for (const d of f.descuentos) if (d.itemId !== null) descDeItem.set(d.itemId, d);
  const descCuenta = f.descuentos.find((d) => d.itemId === null)?.importeCentavos ?? 0;

  const items = new Map<number, DineroItem>();
  let bruto = 0;
  let descItems = 0;
  let sinPagar = 0;
  let credito = 0;
  for (const it of f.items) {
    const importe = it.cantidad * it.precioUnitarioCentavos;
    const d = descDeItem.get(it.id);
    const desc = d && !d.aCuenta ? d.importeCentavos : 0;
    const descACuenta = d && d.aCuenta ? d.importeCentavos : 0;
    const pago = pagoDeItem.get(it.id);
    items.set(it.id, {
      importeCentavos: importe,
      descuentoCentavos: desc,
      descuentoACuentaCentavos: descACuenta,
      aPagarCentavos: importe - desc,
      pagoId: pago?.pagoId ?? null,
      pagadoCentavos: pago?.importe ?? null,
    });
    // El descuento a cuenta ya se acreditó, aunque después se anule el ítem.
    credito += descACuenta;
    if (it.anulado) {
      if (it.destinoAnulacion === 'CREDITO' && pago) credito += importeADevolver(pago.importe, descACuenta);
      continue;
    }
    bruto += importe;
    descItems += desc + descACuenta;
    if (!pago) sinPagar += importe - desc;
  }

  const medios = f.pagos.flatMap((p) => p.medios);
  credito -= medios.filter((m) => m.tipo === 'CREDITO').reduce((s, m) => s + m.importeCentavos, 0);
  credito -= f.devoluciones.filter((d) => d.origen === 'CREDITO_CIERRE').reduce((s, d) => s + d.importeCentavos, 0);

  const subtotal = bruto - descItems;
  const deCaja = medios.filter((m) => m.tipo === 'MEDIO').reduce((s, m) => s + m.importeCentavos, 0);
  const devuelto = f.devoluciones.reduce((s, d) => s + d.importeCentavos, 0);
  return {
    totalBrutoCentavos: bruto,
    subtotalCentavos: subtotal,
    descuentoCuentaCentavos: descCuenta,
    consumidoCentavos: subtotal - descCuenta,
    pagadoCentavos: f.pagos.reduce((s, p) => s + p.importeCentavos, 0),
    creditoCentavos: credito,
    sinPagarCentavos: sinPagar,
    saldoCentavos: Math.max(0, sinPagar - descCuenta),
    dineroSinDevolverCentavos: deCaja - devuelto,
    items,
  };
}

export type CalculoCierre = {
  /** Importe del descuento sobre la cuenta, sobre el subtotal (RN-16). */
  descuentoCuentaCentavos: Centavos;
  /** Un importe fijo mayor que lo consumido: no se puede cerrar. */
  descuentoSuperaBase: boolean;
  /** Lo que se cobra al cerrar: sin pagar − descuento sobre la cuenta, sin bajar de cero. */
  saldoCentavos: Centavos;
  /** Crédito que no se usa para el saldo: se devuelve en efectivo (RN-21). */
  creditoSinUsarCentavos: Centavos;
  /** Lo que el descuento sobre la cuenta supera a lo que faltaba pagar. */
  excesoDescuentoCentavos: Centavos;
  /** Total a devolver en efectivo al cerrar (RF-COB-05). */
  devolverCentavos: Centavos;
};

/**
 * CU-22: el cierre de una cuenta abierta, con el descuento sobre la cuenta
 * (si lo hay) y el crédito que el usuario decidió usar en el cobro del saldo.
 * Ejemplo de CU-22 2b: $ 30.000 consumidos, $ 25.000 pagados, 10 %: se cobran
 * $ 2.000; con todo pagado, se devuelven $ 3.000.
 */
export function calcularCierre(dinero: DineroCuenta, descuentoCuenta: Descuento | null, creditoUsadoCentavos: Centavos): CalculoCierre {
  const r = descuentoCuenta ? importeDescuento(Math.max(0, dinero.subtotalCentavos), descuentoCuenta) : { importeCentavos: 0, superaBase: false };
  const d = r.importeCentavos;
  return {
    descuentoCuentaCentavos: d,
    descuentoSuperaBase: r.superaBase,
    saldoCentavos: Math.max(0, dinero.sinPagarCentavos - d),
    creditoSinUsarCentavos: Math.max(0, dinero.creditoCentavos - creditoUsadoCentavos),
    excesoDescuentoCentavos: Math.max(0, d - dinero.sinPagarCentavos),
    devolverCentavos: Math.max(0, dinero.creditoCentavos - creditoUsadoCentavos) + Math.max(0, d - dinero.sinPagarCentavos),
  };
}

/**
 * QA-37: al separar *k* unidades de un ítem de *n* con descuento, cuánto
 * descuento lleva cada parte. Un porcentaje queda igual en las dos, con el
 * redondeo de siempre; un importe fijo se reparte por unidades, truncado al
 * centavo. El centavo que sobra queda en la parte que sigue sin pagar o sin
 * anular. La suma de las dos es siempre el descuento original.
 * Ejemplo: $ 1.000 entre 3 empanadas, se separa 1: $ 333,33 y $ 666,67.
 */
export function repartirDescuento(
  descuento: { tipo: 'PORCENTAJE' | 'IMPORTE'; valor: number; importeCentavos: Centavos },
  precioUnitarioCentavos: Centavos,
  n: number,
  k: number,
): { separadaCentavos: Centavos; restoCentavos: Centavos } {
  if (!Number.isInteger(n) || !Number.isInteger(k) || k < 1 || k >= n) throw new Error(`Separación inválida: ${k} de ${n}`);
  const separada =
    descuento.tipo === 'PORCENTAJE'
      ? importeDescuento(k * precioUnitarioCentavos, { tipo: 'PORCENTAJE', valor: descuento.valor }).importeCentavos
      : Math.floor((descuento.importeCentavos * k) / n);
  const tope = Math.min(separada, descuento.importeCentavos);
  return { separadaCentavos: tope, restoCentavos: descuento.importeCentavos - tope };
}
