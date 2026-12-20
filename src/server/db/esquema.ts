import type { ColumnType, Generated, GeneratedAlways } from 'kysely';
import type { Envase, EstadoPrestamo } from '../../shared/growlers.js';

/**
 * Tipos de las tablas, para Kysely (migraciones 0001 a 0007). Los TINYINT(1)
 * llegan como 0 o 1. Las columnas generadas de 05 §6.2 no se escriben.
 */

type Bool = number; // TINYINT(1): 0 o 1
/** JSON: se escribe como texto; con MariaDB 11.8, mysql2 lo devuelve ya leído como objeto. */
type Json = ColumnType<Record<string, unknown> | null, string | null, string | null>;

export interface AmbienteTabla {
  id: Generated<number>;
  nombre: string;
  creado_en: Date;
  carga_inicial_en: Date | null;
}

export interface CronEjecucionTabla {
  id: Generated<number>;
  tarea: string;
  inicio_en: Date;
  fin_en: Date | null;
  resultado: 'EN_CURSO' | 'OK' | 'ERROR';
  detalle: string | null;
}

export interface ErrorServidorTabla {
  id: Generated<number>;
  en: Date;
  ruta: string;
  codigo: number;
  mensaje: string;
  traza: string | null;
}

export interface RolTabla {
  codigo: string;
  nombre: string;
  orden: number;
  /** 2.0.0: BARMAN queda inactivo (P-19). */
  activo: Generated<Bool>;
}

export interface UsuarioTabla {
  id: Generated<number>;
  nombre: string;
  nombre_usuario: string;
  contrasena_hash: string;
  contrasena_temporal: Bool;
  activo: Bool;
  creado_en: Date;
  /** 0004: fallidos seguidos, bloqueo del Mozo o el Cocinero, y bloqueo por tiempo del Gerente. */
  intentos_fallidos: Generated<number>;
  bloqueado: Generated<Bool>;
  bloqueado_hasta: Generated<Date | null>;
}

export interface UsuarioRolTabla {
  usuario_id: number;
  rol: string;
}

export interface SesionTabla {
  id: Generated<number>;
  usuario_id: number;
  token_hash: string;
  rol_activo: string | null;
  creada_en: Date;
  ultimo_uso_en: Date;
  cerrada_en: Date | null;
  motivo_cierre: string | null;
  ip: string | null;
}

export interface IntentoLoginTabla {
  id: Generated<number>;
  nombre_usuario: string;
  ip: string | null;
  en: Date;
  exitoso: Bool;
}

export interface AuditoriaTabla {
  id: Generated<number>;
  en: Date;
  usuario_id: number | null;
  rol_activo: string | null;
  operacion: string;
  entidad: string;
  entidad_id: number | null;
  antes: Json;
  despues: Json;
  motivo: string | null;
}

export interface ConfiguracionTabla {
  id: number;
  inactividad_minutos: number;
  intervalo_actualizacion_segundos: number;
  version: Generated<number>;
}

export interface CategoriaTabla {
  id: Generated<number>;
  nombre: string;
  orden: number;
  activa: Bool;
}

export interface ProductoTabla {
  id: Generated<number>;
  categoria_id: number;
  nombre: string;
  descripcion: string | null;
  sector: 'BARRA' | 'COCINA';
  es_tirada: Bool;
  activo: Bool;
  disponible: Bool;
  foto_id: number | null;
}

export interface PresentacionTabla {
  id: Generated<number>;
  producto_id: number;
  nombre: string;
  precio_centavos: number;
  volumen_ml: number | null;
  orden: number;
  activa: Bool;
  disponible: Bool;
  /** 0007: presentación growler de una cerveza tirada (RF-CAR-08). */
  es_growler: Generated<Bool>;
}

export interface CartaVersionTabla {
  id: number;
  version: number;
}

export interface SectorSalonTabla {
  id: Generated<number>;
  nombre: string;
  orden: number;
  activo: Bool;
}

export interface MesaTabla {
  id: Generated<number>;
  sector_id: number;
  nombre: string;
  orden: number;
  activa: Bool;
}

export interface MedioPagoTabla {
  id: Generated<number>;
  nombre: string;
  es_efectivo: Bool;
  orden: number;
  activo: Bool;
}

export interface JornadaTabla {
  id: Generated<number>;
  fecha: ColumnType<Date, string, string>;
  estado: 'ABIERTA' | 'CERRADA';
  efectivo_inicial_centavos: number;
  abierta_en: Date;
  abierta_por: number;
  cerrada_en: Date | null;
  cerrada_por: number | null;
  observacion_cierre: string | null;
  abierta_flag: GeneratedAlways<number | null>;
}

export interface CuentaTabla {
  id: Generated<number>;
  jornada_id: number;
  mesa_id: number | null;
  /** Nombre de una mesa con nombre, o alias de una mesa numerada (P-25). Recortado; vacío es NULL. */
  nombre_amistoso: string | null;
  estado: 'ABIERTA' | 'CERRADA' | 'ANULADA';
  version: Generated<number>;
  pidio_cuenta: Generated<Bool>;
  abierta_en: Date;
  abierta_por: number;
  cerrada_en: Date | null;
  cerrada_por: number | null;
  rol_cierre: string | null;
  anulada_en: Date | null;
  anulada_por: number | null;
  motivo_anulacion: string | null;
  /** 0005 (DV-12): idempotencia del cierre. La reapertura la vacía. */
  clave_cierre: Generated<string | null>;
  mesa_abierta: GeneratedAlways<number | null>;
  /** 0006: nombre único entre las cuentas abiertas (RN-26). */
  nombre_abierto: GeneratedAlways<string | null>;
  /** 0007: venta de mostrador de growlers (RN-28, DA-30). */
  de_mostrador: Generated<Bool>;
}

export interface PedidoTabla {
  id: Generated<number>;
  cuenta_id: number;
  usuario_id: number;
  rol_activo: string;
  confirmado_en: Date;
  clave_idempotencia: string;
  ya_entregado: Generated<Bool>;
}

export type EstadoItem = 'PENDIENTE' | 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO' | 'ANULADO';

export interface ItemTabla {
  id: Generated<number>;
  pedido_id: number;
  cuenta_id: number;
  presentacion_id: number;
  cantidad: number;
  precio_unitario_centavos: number;
  volumen_ml: number | null;
  nombre_producto: string;
  nombre_presentacion: string;
  sector: 'BARRA' | 'COCINA';
  observacion: string | null;
  estado: EstadoItem;
  pendiente_en: Date;
  preparacion_en: Generated<Date | null>;
  listo_en: Generated<Date | null>;
  entregado_en: Generated<Date | null>;
  entregado_por: Generated<number | null>;
  anulado_en: Generated<Date | null>;
  anulado_por: Generated<number | null>;
  motivo_anulacion: Generated<string | null>;
  destino_anulacion: Generated<'DEVOLUCION' | 'CREDITO' | null>;
  estado_al_anular: Generated<EstadoItem | null>;
  aviso_anulacion_descartado_en: Generated<Date | null>;
  item_origen_id: Generated<number | null>;
  item_raiz_id: Generated<number | null>;
  /** 0007: envase de un growler, congelado al pedir; null si no es growler (RF-GRW-02). */
  envase: Generated<Envase | null>;
}

/** 0007: un envase del local que se llevó un cliente (RF-GRW-03, 05 §6.3). */
export interface PrestamoEnvaseTabla {
  id: Generated<number>;
  /** El ítem raíz del growler: `COALESCE(item_raiz_id, id)`, que no cambia si el ítem se separa. */
  item_id: number;
  cuenta_id: number;
  jornada_id: number;
  cliente_nombre: string;
  /** El nombre sin mayúsculas ni acentos, para buscar (RF-GRW-07). */
  cliente_busqueda: string;
  estado: EstadoPrestamo;
  prestado_en: Date;
  prestado_por: number;
  rol_activo: string;
  devuelto_en: Generated<Date | null>;
  devuelto_por: Generated<number | null>;
  perdido_en: Generated<Date | null>;
  perdido_por: Generated<number | null>;
  observacion_perdida: Generated<string | null>;
  anulado_en: Generated<Date | null>;
  anulado_por: Generated<number | null>;
  motivo_anulacion: Generated<string | null>;
  envase_numero: Generated<string | null>;
  envase_prestado: GeneratedAlways<string | null>;
}

/** 0007: altas y bajas del inventario de envases (RF-GRW-06). */
export interface MovimientoEnvasesTabla {
  id: Generated<number>;
  tipo: 'ALTA' | 'BAJA';
  cantidad: number;
  motivo: string;
  usuario_id: number;
  rol_activo: string;
  en: Date;
  anulado: Generated<Bool>;
  anulado_en: Generated<Date | null>;
  anulado_por: Generated<number | null>;
  motivo_anulacion: Generated<string | null>;
}

export interface DescuentoTabla {
  id: Generated<number>;
  cuenta_id: number;
  item_id: number | null;
  tipo: 'PORCENTAJE' | 'IMPORTE';
  valor: number;
  importe_centavos: number;
  a_cuenta: Generated<Bool>;
  motivo: string;
  usuario_id: number;
  rol_activo: string;
  en: Date;
  anulado: Generated<Bool>;
  anulado_en: Generated<Date | null>;
  anulado_por: Generated<number | null>;
  motivo_anulacion: Generated<string | null>;
  item_vigente: GeneratedAlways<number | null>;
  cuenta_vigente: GeneratedAlways<number | null>;
}

/** Acto de pago (05 §6.3): a cuenta, con la cuenta abierta, o el cobro del saldo al cerrarla. */
export interface PagoTabla {
  id: Generated<number>;
  cuenta_id: number;
  tipo: 'A_CUENTA' | 'CIERRE';
  importe_centavos: number;
  clave_idempotencia: string | null;
  usuario_id: number;
  rol_activo: string;
  en: Date;
  anulado: Generated<Bool>;
  anulado_en: Generated<Date | null>;
  anulado_por: Generated<number | null>;
  motivo_anulacion: Generated<string | null>;
  cierre_vigente: GeneratedAlways<number | null>;
}

export interface PagoMedioTabla {
  id: Generated<number>;
  pago_id: number;
  tipo: 'MEDIO' | 'CREDITO';
  medio_pago_id: number | null;
  importe_centavos: number;
  recibido_centavos: number | null;
  anulado: Generated<Bool>;
  anulado_en: Generated<Date | null>;
  anulado_por: Generated<number | null>;
  motivo_anulacion: Generated<string | null>;
  medio_vigente: GeneratedAlways<number | null>;
}

export interface PagoItemTabla {
  pago_id: number;
  item_id: number;
  importe_centavos: number;
  anulado: Generated<Bool>;
  item_vigente: GeneratedAlways<number | null>;
}

export type OrigenDevolucion = 'ANULACION_ITEM' | 'CREDITO_CIERRE' | 'EXCESO_DESCUENTO';

export interface DevolucionTabla {
  id: Generated<number>;
  cuenta_id: number;
  jornada_id: number;
  importe_centavos: number;
  origen: OrigenDevolucion;
  item_id: number | null;
  motivo: string;
  usuario_id: number;
  rol_activo: string;
  en: Date;
  anulado: Generated<Bool>;
  anulado_en: Generated<Date | null>;
  anulado_por: Generated<number | null>;
  motivo_anulacion: Generated<string | null>;
}

export interface MovimientoCajaTabla {
  id: Generated<number>;
  jornada_id: number;
  tipo: 'RETIRO' | 'GASTO';
  importe_centavos: number;
  motivo: string;
  usuario_id: number;
  rol_activo: string;
  en: Date;
  anulado: Generated<Bool>;
  anulado_en: Date | null;
  anulado_por: number | null;
  motivo_anulacion: string | null;
}

export interface ArqueoDetalleTabla {
  id: Generated<number>;
  jornada_id: number;
  medio_pago_id: number;
  esperado_centavos: number;
  contado_centavos: number;
  diferencia_centavos: number;
}

export interface BaseDatos {
  ambiente: AmbienteTabla;
  cron_ejecucion: CronEjecucionTabla;
  error_servidor: ErrorServidorTabla;
  rol: RolTabla;
  usuario: UsuarioTabla;
  usuario_rol: UsuarioRolTabla;
  sesion: SesionTabla;
  intento_login: IntentoLoginTabla;
  auditoria: AuditoriaTabla;
  configuracion: ConfiguracionTabla;
  categoria: CategoriaTabla;
  producto: ProductoTabla;
  presentacion: PresentacionTabla;
  carta_version: CartaVersionTabla;
  sector_salon: SectorSalonTabla;
  mesa: MesaTabla;
  medio_pago: MedioPagoTabla;
  jornada: JornadaTabla;
  cuenta: CuentaTabla;
  pedido: PedidoTabla;
  item: ItemTabla;
  descuento: DescuentoTabla;
  pago: PagoTabla;
  pago_medio: PagoMedioTabla;
  pago_item: PagoItemTabla;
  devolucion: DevolucionTabla;
  movimiento_caja: MovimientoCajaTabla;
  arqueo_detalle: ArqueoDetalleTabla;
  prestamo_envase: PrestamoEnvaseTabla;
  movimiento_envases: MovimientoEnvasesTabla;
}
