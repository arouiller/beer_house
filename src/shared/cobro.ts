import type { CentesimosDePunto, Centavos } from './importes.js';

/**
 * Cálculos del cobro (04 §3, 05 §7.6, RN-16, QA-06 a QA-08). Los usan la
 * pantalla de cobro y el servidor, así los dos dan siempre el mismo número.
 * Todo en centavos enteros.
 */

export type TipoDescuento = 'PORCENTAJE' | 'IMPORTE';

/** Porcentaje en centésimos de punto (1000 = 10 %) o importe en centavos. */
export type Descuento = { tipo: TipoDescuento; valor: number };

export type ItemCobro = {
  id: number;
  cantidad: number;
  precioUnitarioCentavos: Centavos;
  anulado?: boolean;
};

export type ResultadoDescuento = {
  importeCentavos: Centavos;
  /** El importe fijo pedido era mayor que la base y no se puede aplicar (RN-16). */
  superaBase: boolean;
};

/**
 * Importe de un descuento sobre una base.
 * - Porcentaje: redondeo al centavo más cercano, con el medio centavo hacia
 *   arriba (QA-08). Si el redondeo supera la base, se usa la base.
 * - Importe fijo: no puede superar la base. Si la supera, se informa
 *   `superaBase` y el cobro no se puede confirmar (RN-16, prototipo de cobro).
 */
export function importeDescuento(base: Centavos, descuento: Descuento): ResultadoDescuento {
  if (base < 0) throw new Error('Base negativa');
  if (descuento.tipo === 'PORCENTAJE') {
    const valor: CentesimosDePunto = descuento.valor;
    if (!Number.isInteger(valor) || valor < 0 || valor > 10000) throw new Error(`Porcentaje inválido: ${valor}`);
    // base × valor / 10000, redondeado al entero más cercano (0,5 hacia arriba).
    const redondeado = Math.floor((base * valor + 5000) / 10000);
    return { importeCentavos: Math.min(redondeado, base), superaBase: false };
  }
  const importe: Centavos = descuento.valor;
  if (!Number.isInteger(importe) || importe < 0) throw new Error(`Importe inválido: ${importe}`);
  return importe > base ? { importeCentavos: base, superaBase: true } : { importeCentavos: importe, superaBase: false };
}

export function importeItem(item: ItemCobro): Centavos {
  return item.anulado ? 0 : item.cantidad * item.precioUnitarioCentavos;
}

export type TotalesCobro = {
  totalBrutoCentavos: Centavos;
  descuentosPorItem: { itemId: number; importeCentavos: Centavos; superaBase: boolean }[];
  totalDescuentosItemCentavos: Centavos;
  subtotalCentavos: Centavos;
  descuentoCuenta: ResultadoDescuento | null;
  totalACobrarCentavos: Centavos;
  /** Hay un descuento de importe fijo mayor que su base: no se puede cobrar. */
  hayDescuentoInvalido: boolean;
};

/**
 * Totales en cascada (05 §7.6):
 * 1. total bruto = Σ cantidad × precio congelado de los ítems no anulados;
 * 2. cada descuento por ítem (como máximo uno por ítem), sin superar el ítem;
 * 3. subtotal = total bruto − descuentos por ítem;
 * 4. descuento sobre la cuenta (como máximo uno), sobre el subtotal;
 * 5. total a cobrar = subtotal − descuento sobre la cuenta.
 */
export function calcularTotales(
  items: ItemCobro[],
  descuentosItem: Map<number, Descuento> | Record<number, Descuento>,
  descuentoCuenta: Descuento | null,
): TotalesCobro {
  const porItem = descuentosItem instanceof Map ? descuentosItem : new Map(Object.entries(descuentosItem).map(([k, v]) => [Number(k), v]));
  const totalBruto = items.reduce((s, it) => s + importeItem(it), 0);

  const descuentosPorItem: TotalesCobro['descuentosPorItem'] = [];
  for (const [itemId, descuento] of porItem) {
    const item = items.find((i) => i.id === itemId);
    if (!item || item.anulado) throw new Error(`El descuento es de un ítem que no está en la cuenta: ${itemId}`);
    const r = importeDescuento(importeItem(item), descuento);
    descuentosPorItem.push({ itemId, importeCentavos: r.importeCentavos, superaBase: r.superaBase });
  }
  const totalDescuentosItem = descuentosPorItem.reduce((s, d) => s + d.importeCentavos, 0);
  const subtotal = totalBruto - totalDescuentosItem;
  const cuenta = descuentoCuenta ? importeDescuento(subtotal, descuentoCuenta) : null;
  const total = subtotal - (cuenta?.importeCentavos ?? 0);

  return {
    totalBrutoCentavos: totalBruto,
    descuentosPorItem,
    totalDescuentosItemCentavos: totalDescuentosItem,
    subtotalCentavos: subtotal,
    descuentoCuenta: cuenta,
    totalACobrarCentavos: total,
    hayDescuentoInvalido: descuentosPorItem.some((d) => d.superaBase) || cuenta?.superaBase === true,
  };
}

/**
 * División en partes iguales, informativa (RF-ATE-09, QA-06). Cuota base =
 * total ÷ N truncada al centavo, o al peso si el total no tiene centavos; el
 * resto se reparte de a uno entre las primeras personas. La suma da el total.
 */
export function dividirEnPartesIguales(total: Centavos, personas: number): Centavos[] {
  if (!Number.isInteger(personas) || personas < 1) throw new Error('Cantidad de personas inválida');
  if (!Number.isInteger(total) || total < 0) throw new Error('Total inválido');
  const unidad = total % 100 === 0 ? 100 : 1;
  const unidades = total / unidad;
  const base = Math.floor(unidades / personas);
  const resto = unidades - base * personas;
  return Array.from({ length: personas }, (_, i) => (base + (i < resto ? 1 : 0)) * unidad);
}

/**
 * Reparte el total entre varios medios de pago, como la pantalla de cobro:
 * al agregar el segundo medio, mitades; el último siempre completa lo que
 * falta (prototipo de cobro). Devuelve los importes en el orden de los medios.
 */
export function repartirEntreMedios(total: Centavos, medios: number): Centavos[] {
  if (medios < 1) return [];
  const partes = new Array<Centavos>(medios).fill(0);
  const cada = Math.floor(total / medios);
  for (let i = 0; i < medios - 1; i++) partes[i] = cada;
  partes[medios - 1] = total - cada * (medios - 1);
  return partes;
}
