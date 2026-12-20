/**
 * Matriz de permisos aprobada (01 §4.3), en su versión 2.0.0: el Barman se
 * funde en el Mozo (P-19), las bebidas no tienen comanda (P-20), cualquier
 * mozo anula en cualquier estado (P-21) y se paga por ítem (P-22).
 *
 * El servidor la aplica en cada operación con el rol activo de la sesión
 * (05 §8, RF-ACC-05). El cliente la usa solo para mostrar u ocultar.
 *
 * El rol BARMAN sigue en la base, inactivo, porque lo referencian registros
 * anteriores (05 §6.3). No se asigna ni se elige, así que no está acá.
 *
 * La restricción de sector (Mozo: disponibilidad de barra; Cocinero: de
 * cocina) se valida aparte, en el servicio, con el sector del producto.
 */

export const ROLES = ['GERENTE', 'MOZO', 'COCINERO'] as const;
export type Rol = (typeof ROLES)[number];

export const NOMBRE_ROL: Record<Rol, string> = {
  GERENTE: 'Gerente',
  MOZO: 'Mozo',
  COCINERO: 'Cocinero',
};

export const DESCRIPCION_ROL: Record<Rol, string> = {
  GERENTE: 'Panel de la jornada y administración',
  MOZO: 'Mesas, barra y cobros',
  COCINERO: 'Comandas de cocina',
};

const G: Rol = 'GERENTE';
const M: Rol = 'MOZO';
const C: Rol = 'COCINERO';

export const PERMISOS = {
  GESTIONAR_USUARIOS: [G],
  GESTIONAR_CARTA: [G],
  CAMBIAR_DISPONIBILIDAD: [G, M, C],
  GESTIONAR_MESAS: [G],
  ABRIR_CERRAR_JORNADA: [G],
  VER_JORNADA: [G],
  ABRIR_CUENTA_MESA: [G, M],
  ABRIR_CUENTA_NOMBRE: [G, M],
  CARGAR_PEDIDO: [G, M],
  ENTREGAR_DESDE_FRANJA: [G, M],
  VER_COMANDAS_COCINA: [G, C],
  CAMBIAR_ESTADO_PREPARACION: [G, C],
  MARCAR_ENTREGADO: [G, M],
  ANULAR_ITEM: [G, M],
  MOVER_CUENTA: [G, M],
  VER_CUENTA: [G, M],
  COBRAR: [G, M],
  ANULAR_PAGO: [G, M],
  APLICAR_DESCUENTO: [G, M],
  ANULAR_CUENTA: [G],
  CERRAR_SIN_CONSUMO: [G, M],
  REABRIR_CUENTA: [G],
  MOVIMIENTO_CAJA: [G],
  CONFIGURAR_SISTEMA: [G],
  VER_REPORTES: [G],
  /** Growlers (P-26, 01 §4.3): venta de mostrador, préstamos e inventario de envases. */
  VENDER_MOSTRADOR: [G, M],
  GESTIONAR_PRESTAMOS: [G, M],
  GESTIONAR_ENVASES: [G, M],
} as const satisfies Record<string, readonly Rol[]>;

export type Operacion = keyof typeof PERMISOS;

export function puede(rol: Rol | null | undefined, operacion: Operacion): boolean {
  return rol != null && (PERMISOS[operacion] as readonly Rol[]).includes(rol);
}

export function esRol(valor: unknown): valor is Rol {
  return typeof valor === 'string' && (ROLES as readonly string[]).includes(valor);
}

/** Sector cuya disponibilidad cambia cada rol (01 §4.3): el Mozo, barra; el Cocinero, cocina; el Gerente, todo. */
export function sectorDeRol(rol: Rol): 'BARRA' | 'COCINA' | null {
  if (rol === 'MOZO') return 'BARRA';
  if (rol === 'COCINERO') return 'COCINA';
  return null;
}

/**
 * Pantalla de inicio de cada rol (CU-01, paso 4): el panel de la jornada
 * (Gerente), el listado de mesas y barra (Mozo) y la comanda de cocina
 * (Cocinero).
 */
export const INICIO_ROL: Record<Rol, string> = {
  GERENTE: '/jornada',
  MOZO: '/mesas',
  COCINERO: '/comandas/cocina',
};
