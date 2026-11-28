import type { Rol } from './permisos.js';

/** Tipos de la API compartidos entre el servidor y el cliente (DA-04). */

export type Ambiente = 'desarrollo' | 'testing' | 'produccion';

/** GET /api/ambiente: lo que la app necesita al abrir (franja TESTING, hora, intervalo). */
export type RespuestaAmbiente = {
  ambiente: Ambiente;
  servidor_en: string;
  /** 0 = actualización automática apagada (RF-COM-10). Sale de `configuracion`. */
  intervalo_actualizacion_segundos: number;
};

/** Formato de error de la API (05 §7.5). */
export type ErrorApi = {
  codigo: string;
  mensaje: string;
  datos?: Record<string, unknown>;
};

/** Encabezado de las consultas automáticas: no cuentan como actividad (05 §7.1). */
export const CABECERA_ACTUALIZACION_AUTOMATICA = 'X-Actualizacion-Automatica';

/** GET /api/sesion. */
export type EstadoSesion = {
  usuario: { id: number; nombre: string; nombreUsuario: string };
  roles: Rol[];
  /** null mientras no eligió el rol (CU-01, paso 3). */
  rolActivo: Rol | null;
  /** Contraseña temporal: antes de operar tiene que elegir una propia (RF-ACC-09). */
  debeCambiarContrasena: boolean;
};

// ---------------------------------------------------------------- Carta (CU-04, CU-05)

export type PresentacionCarta = {
  id: number;
  nombre: string;
  precioCentavos: number;
  volumenMl: number | null;
  activa: boolean;
  disponible: boolean;
};

export type ProductoCarta = {
  id: number;
  categoriaId: number;
  nombre: string;
  descripcion: string | null;
  sector: 'BARRA' | 'COCINA';
  esTirada: boolean;
  activo: boolean;
  disponible: boolean;
  /** Ordenadas por `orden`; incluye las dadas de baja. */
  presentaciones: PresentacionCarta[];
};

export type CategoriaCarta = { id: number; nombre: string; activa: boolean };

/** GET /api/carta: la carta completa para el gerente, con lo inactivo. */
export type CartaGerente = {
  categorias: CategoriaCarta[];
  productos: ProductoCarta[];
};

/** GET /api/disponibilidad: productos y presentaciones activos del sector que ve el rol. */
export type Disponibilidad = {
  /** null: el gerente ve todo (CU-05 2a). */
  sector: 'BARRA' | 'COCINA' | null;
  categorias: { id: number; nombre: string }[];
  productos: (Omit<ProductoCarta, 'presentaciones' | 'activo' | 'descripcion'> & {
    presentaciones: Omit<PresentacionCarta, 'precioCentavos' | 'volumenMl' | 'activa'>[];
  })[];
};

/** GET /api/usuarios. */
export type UsuarioListado = {
  id: number;
  nombre: string;
  nombreUsuario: string;
  roles: Rol[];
  activo: boolean;
  debeCambiarContrasena: boolean;
};

// ---------------------------------------------------------------- Operación de la noche (etapa 3)

export type EstadoItem = 'PENDIENTE' | 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO' | 'ANULADO';

/** Datos comunes de las consultas de las pantallas de operación (05 §7.1). */
export type ConsultaOperacion = {
  /** Hora del servidor, para "Actualizado hace N min" (RF-COM-06). */
  servidor_en: string;
  /** Intervalo vigente de la actualización automática; 0 = apagada (RF-COM-10). */
  intervalo_actualizacion_segundos: number;
  /** Jornada abierta, o null: sin jornada no se opera (RN-01). */
  jornada: { id: number; fecha: string } | null;
};

/** Ítem listo de una cuenta ya cobrada: franja "Para entregar" (RF-COM-11, P-18). */
export type ItemParaEntregar = { id: number; cantidad: number; nombre: string; sector: 'BARRA' | 'COCINA'; observacion: string | null };
export type CuentaParaEntregar = { cuentaId: number; titulo: string; cobradaEn: string; items: ItemParaEntregar[] };

/** GET /api/mesas: listado de mesas por sector (RF-SAL-02). */
export type ListadoMesas = ConsultaOperacion & {
  sectores: {
    id: number;
    nombre: string;
    mesas: { id: number; nombre: string; cuenta: { id: number; totalCentavos: number; abiertaEn: string; itemsListos: number } | null }[];
  }[];
  paraEntregar: CuentaParaEntregar[];
};

/** GET /api/cuentas-barra: cuentas de barra abiertas (RF-SAL-03). */
export type ListadoBarra = ConsultaOperacion & {
  cuentas: { id: number; nombre: string; totalCentavos: number; abiertaEn: string; items: number; itemsListos: number }[];
  paraEntregar: CuentaParaEntregar[];
};

export type ItemCuenta = {
  id: number;
  cantidad: number;
  nombreProducto: string;
  nombrePresentacion: string;
  /** El producto tenía más de una presentación al pedirse: se muestra su nombre. */
  conPresentacion: boolean;
  precioUnitarioCentavos: number;
  sector: 'BARRA' | 'COCINA';
  observacion: string | null;
  estado: EstadoItem;
};

/** GET /api/cuentas/:id: detalle de cuenta (RF-ATE-06). */
export type DetalleCuenta = ConsultaOperacion & {
  cuenta: {
    id: number;
    tipo: 'MESA' | 'BARRA';
    titulo: string;
    sector: string | null;
    nombreAmistoso: string | null;
    estado: 'ABIERTA' | 'COBRADA' | 'ANULADA';
    version: number;
    abiertaEn: string;
    abiertaPor: string;
    totalCentavos: number;
  };
  pedidos: { id: number; numero: number; confirmadoEn: string; usuario: string; items: ItemCuenta[] }[];
};

/** GET /api/carta/pedido: la carta para tomar pedidos (CU-10). */
export type CartaPedido = {
  categorias: {
    id: number;
    nombre: string;
    productos: {
      id: number;
      nombre: string;
      descripcion: string | null;
      sector: 'BARRA' | 'COCINA';
      /** Se puede pedir alguna de sus presentaciones (RN-11). */
      pedible: boolean;
      presentaciones: { id: number; nombre: string; precioCentavos: number; volumenMl: number | null; pedible: boolean }[];
    }[];
  }[];
};

export type ItemComanda = { id: number; cantidad: number; nombre: string; observacion: string | null; estado: 'PENDIENTE' | 'EN_PREPARACION' | 'LISTO' };

/** GET /api/comandas/:sector (CU-11, RF-COM-02). */
export type Comandas = ConsultaOperacion & {
  sector: 'BARRA' | 'COCINA';
  pedidos: {
    id: number;
    destino: string;
    numero: number;
    usuario: string;
    confirmadoEn: string;
    /** La cuenta ya se cobró: se sigue preparando y entregando (DV-01). */
    cobrada: boolean;
    items: ItemComanda[];
  }[];
  /** Ítems anulados del sector sin descartar el aviso (RF-COM-07). */
  avisos: { id: number; texto: string; anuladoEn: string }[];
};

/** GET /api/jornada: panel de la jornada (CU-08, RF-CAJ-03). */
export type PanelJornada = ConsultaOperacion & {
  resumen: {
    efectivoInicialCentavos: number;
    abiertaEn: string;
    abiertaPor: string;
    efectivoEsperadoCentavos: number;
    cobradoPorMedio: { medioPagoId: number; nombre: string; totalCentavos: number }[];
    cuentasCobradas: number;
    cuentasAbiertas: { id: number; titulo: string; tipo: 'MESA' | 'BARRA'; abiertaEn: string; totalCentavos: number }[];
  } | null;
};
