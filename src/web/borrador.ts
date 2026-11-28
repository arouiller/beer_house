/**
 * Borradores de pedido guardados en el dispositivo (05 §7.3). Se guardan por
 * usuario: en una tablet compartida, la persona siguiente no ve el borrador de
 * la anterior (RN-19). Al cerrar sesión con un borrador sin confirmar, si el
 * usuario lo confirma, se borra (05 §7.3). Cambiar de rol no lo borra.
 *
 * La toma de pedido (etapa 3) guarda los borradores con estas claves.
 */
const PREFIJO = 'jg:borrador:';

export function claveBorrador(usuarioId: number, cuentaId: number): string {
  return `${PREFIJO}${usuarioId}:${cuentaId}`;
}

function clavesDe(usuarioId: number): string[] {
  const prefijo = `${PREFIJO}${usuarioId}:`;
  const claves: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(prefijo)) claves.push(k);
    }
  } catch {
    // Sin almacenamiento local (modo privado estricto): no hay borradores.
  }
  return claves;
}

export type ResumenBorrador = { cuentaId: number; descripcion: string; items: number };

/** Borradores sin confirmar del usuario en este dispositivo. */
export function borradoresDe(usuarioId: number): ResumenBorrador[] {
  return clavesDe(usuarioId).flatMap((k) => {
    try {
      const b = JSON.parse(localStorage.getItem(k) ?? 'null') as { descripcion?: string; items?: unknown[] } | null;
      const items = Array.isArray(b?.items) ? b.items.length : 0;
      return items > 0 ? [{ cuentaId: Number(k.split(':').pop()), descripcion: b?.descripcion ?? 'Pedido', items }] : [];
    } catch {
      return [];
    }
  });
}

export function borrarBorradoresDe(usuarioId: number): void {
  for (const k of clavesDe(usuarioId)) localStorage.removeItem(k);
}

/** "Pedido enviado a barra", "a cocina" o "a barra y cocina", según adónde van sus comandas. */
export function mensajeEnviado(sectores: ('BARRA' | 'COCINA' | undefined)[]): string {
  const barra = sectores.some((s) => s !== 'COCINA');
  const cocina = sectores.some((s) => s !== 'BARRA');
  return `Pedido enviado a ${barra && cocina ? 'barra y cocina' : barra ? 'barra' : 'cocina'}.`;
}
