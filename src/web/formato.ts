/** Formatos de fecha y hora en la zona del local (RNF-13). */
const ZONA = 'America/Argentina/Buenos_Aires';

export function hora(iso: string): string {
  return new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
}

/** "28/10": el día y el mes de un momento, en la zona del local. */
export function diaMes(iso: string): string {
  return new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, day: '2-digit', month: '2-digit' }).format(new Date(iso));
}

/** "jueves 26/11" para la jornada (fecha local guardada como YYYY-MM-DD). */
export function fechaJornada(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number);
  const f = new Date(Date.UTC(a!, m! - 1, d!, 12));
  const dia = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', weekday: 'long' }).format(f);
  return `${dia} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

/** Minutos enteros desde un momento hasta ahora. */
export function minutosDesde(iso: string, ahora: number = Date.now()): number {
  return Math.max(0, Math.floor((ahora - new Date(iso).getTime()) / 60_000));
}

/** "5 min", "1 h 10". */
export function duracion(iso: string, ahora: number = Date.now()): string {
  const m = minutosDesde(iso, ahora);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h} h` : `${h} h ${String(r).padStart(2, '0')}`;
}

/** "recién", "hace 12 s", "hace 3 min" (RF-COM-06). */
export function haceCuanto(desde: number, ahora: number = Date.now()): string {
  const s = Math.max(0, Math.floor((ahora - desde) / 1000));
  if (s < 5) return 'recién';
  if (s < 60) return `hace ${s} s`;
  return `hace ${Math.floor(s / 60)} min`;
}
