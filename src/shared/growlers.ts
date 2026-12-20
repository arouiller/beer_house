/**
 * Growlers y préstamo de envases (P-26, 01 §5.10, 04 §3), compartido por el
 * servidor y las pantallas.
 */

export type Envase = 'PROPIO' | 'PRESTADO';
export type EstadoPrestamo = 'PRESTADO' | 'DEVUELTO' | 'PERDIDO' | 'ANULADO';

/** El nombre del cliente tal como se guarda: recortado y con un solo espacio entre palabras. */
export function limpiarCliente(nombre: string): string {
  return nombre.trim().replace(/\s+/g, ' ');
}

/**
 * Para buscar por nombre (RF-GRW-07, 05 §6.3): sin mayúsculas ni acentos, y
 * con un solo espacio. "José  Pérez" y "jose perez" dan lo mismo. La ñ queda
 * como n: para buscar alcanza.
 */
export function nombreDeBusqueda(nombre: string): string {
  return limpiarCliente(nombre)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * Estado de los envases (04 §3, RF-GRW-06). Total = altas − bajas − préstamos
 * perdidos, sin lo anulado. Disponibles = total − prestados: puede dar
 * negativo mientras los envases no estén numerados, y el sistema solo avisa.
 */
export function estadoEnvases(m: { altas: number; bajas: number; perdidos: number; prestados: number }): { total: number; prestados: number; disponibles: number } {
  const total = m.altas - m.bajas - m.perdidos;
  return { total, prestados: m.prestados, disponibles: total - m.prestados };
}

/** Días enteros desde el préstamo (RF-GRW-07), contados por fecha de Argentina. */
export function diasDesde(desde: Date, hasta: Date): number {
  const dia = (d: Date) => {
    const [a, m, x] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).split('-').map(Number);
    return Date.UTC(a!, m! - 1, x!) / 86_400_000;
  };
  return Math.max(0, dia(hasta) - dia(desde));
}
