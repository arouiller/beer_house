import type { ColumnType, Generated, GeneratedAlways } from 'kysely';

/**
 * Tipos de las tablas, para Kysely (migraciones 0001 y 0002). Los TINYINT(1)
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
}

export interface UsuarioTabla {
  id: Generated<number>;
  nombre: string;
  nombre_usuario: string;
  contrasena_hash: string;
  contrasena_temporal: Bool;
  activo: Bool;
  creado_en: Date;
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
  tipo: 'MESA' | 'BARRA';
  mesa_id: number | null;
  nombre_amistoso: string | null;
  estado: 'ABIERTA' | 'COBRADA' | 'ANULADA';
  version: Generated<number>;
  pidio_cuenta: Generated<Bool>;
  abierta_en: Date;
  abierta_por: number;
  cobrada_en: Date | null;
  cobrada_por: number | null;
  rol_cobro: string | null;
  anulada_en: Date | null;
  anulada_por: number | null;
  motivo_anulacion: string | null;
  mesa_abierta: GeneratedAlways<number | null>;
  nombre_barra_abierto: GeneratedAlways<string | null>;
}

export interface PedidoTabla {
  id: Generated<number>;
  cuenta_id: number;
  usuario_id: number;
  rol_activo: string;
  confirmado_en: Date;
  clave_idempotencia: string;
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
  preparacion_en: Date | null;
  listo_en: Date | null;
  entregado_en: Date | null;
  anulado_en: Date | null;
  anulado_por: number | null;
  motivo_anulacion: string | null;
  aviso_anulacion_descartado_en: Date | null;
  item_origen_id: number | null;
}

export interface DescuentoTabla {
  id: Generated<number>;
  cuenta_id: number;
  item_id: number | null;
  tipo: 'PORCENTAJE' | 'IMPORTE';
  valor: number;
  importe_centavos: number;
  motivo: string;
  usuario_id: number;
  rol_activo: string;
  en: Date;
  anulado: Generated<Bool>;
  anulado_en: Date | null;
  anulado_por: number | null;
  motivo_anulacion: string | null;
  item_vigente: GeneratedAlways<number | null>;
  cuenta_vigente: GeneratedAlways<number | null>;
}

export interface PagoTabla {
  id: Generated<number>;
  cuenta_id: number;
  medio_pago_id: number;
  importe_centavos: number;
  recibido_centavos: number | null;
  usuario_id: number;
  rol_activo: string;
  en: Date;
  anulado: Generated<Bool>;
  anulado_en: Date | null;
  anulado_por: number | null;
  motivo_anulacion: string | null;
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
  movimiento_caja: MovimientoCajaTabla;
  arqueo_detalle: ArqueoDetalleTabla;
}
