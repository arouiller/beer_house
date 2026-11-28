/**
 * Orden de los productos dentro de una categoría (RF-CAR-01, D-4): alfabético,
 * sin distinguir mayúsculas ni acentos. Es la única función que define ese
 * orden: la usan la toma de pedidos, la carta QR y la pantalla de carta del
 * gerente. Si P-17 pasa a un orden manual, se cambia acá (05 §6.3, DV-05).
 */
const comparador = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

export function compararNombres(a: string, b: string): number {
  return comparador.compare(a, b);
}

export function ordenarProductos<T extends { nombre: string }>(productos: readonly T[]): T[] {
  return [...productos].sort((a, b) => compararNombres(a.nombre, b.nombre));
}

/**
 * En la pantalla de carta del gerente los inactivos van al final (RF-CAR-01),
 * cada grupo en el mismo orden alfabético.
 */
export function ordenarProductosGerente<T extends { nombre: string; activo: boolean }>(productos: readonly T[]): T[] {
  return [...productos].sort((a, b) => Number(b.activo) - Number(a.activo) || compararNombres(a.nombre, b.nombre));
}
