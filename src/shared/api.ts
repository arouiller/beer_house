import type { Rol } from './permisos.js';
import type { Envase, EstadoPrestamo } from './growlers.js';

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
  /** RF-CAR-08: se vende en el mostrador y pide el envase al pedirse. */
  esGrowler: boolean;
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
    presentaciones: Omit<PresentacionCarta, 'precioCentavos' | 'volumenMl' | 'activa' | 'esGrowler'>[];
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
  /** Bloqueado por intentos fallidos seguidos: se desbloquea restableciendo el PIN (pedido del dueño 5). */
  bloqueado: boolean;
};

// ---------------------------------------------------------------- Operación de la noche (2.0.0)

export type EstadoItem = 'PENDIENTE' | 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO' | 'ANULADO';
export type EstadoCuenta = 'ABIERTA' | 'CERRADA' | 'ANULADA';

/** Datos comunes de las consultas de las pantallas de operación (05 §7.1). */
export type ConsultaOperacion = {
  /** Hora del servidor, para "Actualizado hace N min" (RF-COM-06). */
  servidor_en: string;
  /** Intervalo vigente de la actualización automática; 0 = apagada (RF-COM-10). */
  intervalo_actualizacion_segundos: number;
  /** Jornada abierta, o null: sin jornada no se opera (RN-01). */
  jornada: { id: number; fecha: string } | null;
};

/** Lo que una cuenta abierta muestra en el listado (prototipos 3, Mesas). */
/** Mesa numerada, o mesa con nombre (sin mesa asignada, P-25). Se deriva de si la cuenta tiene mesa. */
export type TipoCuenta = 'MESA' | 'NOMBRE';

export type CuentaResumen = {
  id: number;
  titulo: string;
  /** Nombre de la mesa con nombre, o alias de la mesa numerada (RF-ATE-11). */
  nombre: string | null;
  abiertaEn: string;
  consumidoCentavos: number;
  saldoCentavos: number;
  creditoCentavos: number;
  /** Ítems de cocina listos para entregar. */
  itemsListos: number;
  /** Unidades vigentes. */
  items: number;
  pidioCuenta: boolean;
};

/** Bebida pendiente de la franja "Para preparar en barra" (RF-COM-12, P-20). */
export type BebidaParaPreparar = {
  id: number;
  cuentaId: number;
  titulo: string;
  cantidad: number;
  nombre: string;
  observacion: string | null;
  pidio: string;
  pendienteEn: string;
  /** La cuenta ya se cerró: igual se prepara y se entrega (DV-01). */
  cerrada: boolean;
};

/** Ítem listo de una cuenta ya cerrada: franja "Para entregar" (RF-COM-11, P-18). */
export type ItemParaEntregar = { id: number; cantidad: number; nombre: string; observacion: string | null };
export type CuentaParaEntregar = { cuentaId: number; titulo: string; cerradaEn: string; items: ItemParaEntregar[] };

/** GET /api/salon: mesas y barra en una sola consulta, con las dos franjas (RF-SAL-02, 05 §7.1). */
export type ListadoSalon = ConsultaOperacion & {
  sectores: { id: number; nombre: string; mesas: { id: number; nombre: string; cuenta: CuentaResumen | null }[] }[];
  /** Mesas con nombre: las cuentas abiertas sin mesa asignada (P-25). */
  conNombre: CuentaResumen[];
  paraPrepararBarra: BebidaParaPreparar[];
  paraEntregar: CuentaParaEntregar[];
  /** Envases prestados sin devolver, para el acceso "Growlers prestados · N" (P-26). */
  envasesPrestados: number;
};

export type DescuentoItem = { id: number; tipo: 'PORCENTAJE' | 'IMPORTE'; valor: number; importeCentavos: number; aCuenta: boolean; motivo: string };

export type ItemCuenta = {
  id: number;
  pedidoId: number;
  cantidad: number;
  nombre: string;
  precioUnitarioCentavos: number;
  sector: 'BARRA' | 'COCINA';
  observacion: string | null;
  estado: EstadoItem;
  importeCentavos: number;
  /** Lo que falta pagar de este ítem: importe − descuento (no a cuenta). */
  aPagarCentavos: number;
  descuento: DescuentoItem | null;
  /** Pago que lo cubre, con su número en la cuenta ("Pago 2"), o null si está sin pagar. */
  pago: { id: number; numero: number } | null;
  /** Growler: envase del cliente o prestado (RF-GRW-02); null si no es growler. */
  envase: Envase | null;
  /** Growler prestado: a quién ("Envase prestado a Ana Muñoz"). */
  clienteEnvase: string | null;
};

export type ItemAnulado = { id: number; cantidad: number; nombre: string; motivo: string; anuladoEn: string; usuario: string; estadoAlAnular: EstadoItem | null; envase: Envase | null };

export type PagoCuenta = {
  id: number;
  numero: number;
  tipo: 'A_CUENTA' | 'CIERRE';
  importeCentavos: number;
  en: string;
  usuario: string;
  medios: { id: number; tipo: 'MEDIO' | 'CREDITO'; medioPagoId: number | null; nombre: string; importeCentavos: number; recibidoCentavos: number | null }[];
  items: { id: number; cantidad: number; nombre: string; importeCentavos: number }[];
};

export type DevolucionCuenta = { id: number; origen: 'ANULACION_ITEM' | 'CREDITO_CIERRE' | 'EXCESO_DESCUENTO'; importeCentavos: number; en: string; usuario: string; motivo: string };

/** Importes de una cuenta (RF-ATE-06), calculados con `src/shared/saldo.ts` (DA-24). */
export type DineroCuentaApi = {
  totalBrutoCentavos: number;
  subtotalCentavos: number;
  descuentoCuentaCentavos: number;
  consumidoCentavos: number;
  pagadoCentavos: number;
  creditoCentavos: number;
  sinPagarCentavos: number;
  saldoCentavos: number;
  dineroSinDevolverCentavos: number;
};

/** GET /api/cuentas/:id: detalle de cuenta (RF-ATE-06, prototipos 3, Cuenta). */
export type DetalleCuenta = ConsultaOperacion & {
  cuenta: {
    id: number;
    tipo: TipoCuenta;
    /** Número de la mesa, o null en una mesa con nombre. */
    mesa: string | null;
    titulo: string;
    sector: string | null;
    nombreAmistoso: string | null;
    estado: EstadoCuenta;
    /** Versión que manda el cierre (CU-22 6b). */
    version: number;
    pidioCuenta: boolean;
    /** Venta de mostrador de growlers, o una reabierta (RN-28). */
    deMostrador: boolean;
    abiertaEn: string;
    abiertaPor: string;
    cerradaEn: string | null;
    cerradaPor: string | null;
  };
  dinero: DineroCuentaApi;
  pedidos: { id: number; numero: number; confirmadoEn: string; usuario: string }[];
  /** Ítems vigentes, en orden de pedido. */
  items: ItemCuenta[];
  anulados: ItemAnulado[];
  pagos: PagoCuenta[];
  devoluciones: DevolucionCuenta[];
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
      presentaciones: { id: number; nombre: string; precioCentavos: number; volumenMl: number | null; pedible: boolean; esGrowler: boolean }[];
    }[];
  }[];
};

/** Respuesta de POST /api/cuentas/:id/pedidos. */
export type PedidoConfirmado = { pedidoId: number; repetido: boolean };

/** Una línea de la comanda de cocina: las partes de un ítem en el mismo estado (QA-39). */
export type LineaComanda = { ids: number[]; cantidad: number; nombre: string; observacion: string | null; estado: 'PENDIENTE' | 'EN_PREPARACION' | 'LISTO' };

/** GET /api/comandas/cocina (CU-11, RF-COM-02). Desde la 2.0.0 no hay comanda de barra (P-20). */
export type ComandaCocina = ConsultaOperacion & {
  pedidos: {
    id: number;
    destino: string;
    numero: number;
    usuario: string;
    confirmadoEn: string;
    /** La cuenta ya se cerró: se sigue preparando y entregando (DV-01). */
    cerrada: boolean;
    lineas: LineaComanda[];
  }[];
  /** Ítems anulados sin descartar el aviso, salvo los que ya estaban entregados (RF-COM-07, QA-39). */
  avisos: { id: number; destino: string; cantidad: number; nombre: string; motivo: string; usuario: string; anuladoEn: string; estadoPrevio: EstadoItem }[];
};

// ---------------------------------------------------------------- Pagos, cierre y caja (2.0.0)

export type MedioPago = { id: number; nombre: string; esEfectivo: boolean };

/** Medio de un pago: un medio de caja, o el crédito de la cuenta (RF-COB-02). */
export type MedioEnviado = { tipo: 'MEDIO' | 'CREDITO'; medioPagoId: number | null; importeCentavos: number; recibidoCentavos: number | null };

/** POST /api/cuentas/:id/pagos: pago a cuenta por ítems (CU-16). */
export type PedidoPago = {
  /** Idempotencia: si se corta la conexión, el reintento no duplica el pago. */
  clave: string;
  /** Cada ítem con las unidades que se pagan y lo que el usuario vio que faltaba pagar del ítem entero. */
  items: { itemId: number; cantidad: number; aPagarVistoCentavos: number }[];
  medios: MedioEnviado[];
};

export type PagoRegistrado = { pagoId: number; numero: number; importeCentavos: number; vueltoCentavos: number; repetido: boolean };

/** POST /api/items/:id/descuento (RF-COB-10 a). */
export type PedidoDescuentoItem = { tipo: 'PORCENTAJE' | 'IMPORTE'; valor: number; motivo: string };

/** POST /api/cuentas/:id/cierre (CU-22). */
export type PedidoCierre = {
  clave: string;
  version: number;
  confirmaSinEntregar: boolean;
  descuentoCuenta: { tipo: 'PORCENTAJE' | 'IMPORTE'; valor: number; motivo: string } | null;
  medios: MedioEnviado[];
};

export type CierreRegistrado = {
  titulo: string;
  consumidoCentavos: number;
  cobradoCentavos: number;
  medios: { nombre: string; importeCentavos: number }[];
  vueltoCentavos: number;
  devueltoCentavos: number;
  /** Ítems que siguen en la cocina o en la franja de barra (DV-01). */
  sinEntregar: number;
  repetido: boolean;
};

export type MovimientoCaja = { id: number; tipo: 'RETIRO' | 'GASTO'; importeCentavos: number; motivo: string; en: string; usuario: string; anulado: boolean; motivoAnulacion: string | null };

/** GET /api/jornada: panel de la jornada (CU-08, RF-CAJ-03). */
export type PanelJornada = ConsultaOperacion & {
  resumen: {
    efectivoInicialCentavos: number;
    abiertaEn: string;
    abiertaPor: string;
    efectivoEsperadoCentavos: number;
    /** Pagos con medios de caja, de cuentas abiertas y cerradas. El crédito no es un medio de caja. */
    cobradoPorMedio: { medioPagoId: number; nombre: string; totalCentavos: number }[];
    devueltoCentavos: number;
    /** Sin las ventas de mostrador (RF-REP-01). */
    cuentasCerradas: number;
    /** Ventas de mostrador cerradas: suman a lo cobrado, aparte de las cuentas (RF-REP-01, 04 §3). */
    ventasMostrador: { cantidad: number; totalCentavos: number };
    /** Las cerradas de la jornada, la última primero, con las ventas de mostrador: el gerente las puede reabrir (CU-17, RN-28). */
    cerradas: { id: number; titulo: string; cerradaEn: string; cerradaPor: string; consumidoCentavos: number; deMostrador: boolean }[];
    cuentasAbiertas: { id: number; titulo: string; tipo: TipoCuenta; abiertaEn: string; consumidoCentavos: number; saldoCentavos: number }[];
    movimientos: MovimientoCaja[];
  } | null;
};

/** GET /api/jornada/arqueo: lo esperado por medio para cerrar la jornada (CU-18). */
export type DatosArqueo = {
  jornada: { id: number; fecha: string };
  medios: { medioPagoId: number; nombre: string; esEfectivo: boolean; esperadoCentavos: number }[];
  /** Efectivo esperado: inicial + cobrado en efectivo − devoluciones − movimientos. */
  efectivo: { inicialCentavos: number; cobradoCentavos: number; devolucionesCentavos: number; movimientosCentavos: number };
  cuentasAbiertas: { id: number; titulo: string; totalCentavos: number }[];
};

export type ResultadoCierre = {
  fecha: string;
  detalle: { medio: string; esperadoCentavos: number; contadoCentavos: number; diferenciaCentavos: number }[];
  diferenciaTotalCentavos: number;
  observacion: string | null;
};

/** POST /api/admin/vaciar-datos-prueba: lo que había antes de vaciar (decisión 33, solo fuera de producción). */
export type DatosVaciados = {
  categorias: number;
  productos: number;
  presentaciones: number;
  jornadas: number;
  cuentas: number;
  pedidos: number;
  pagos: number;
  movimientos: number;
};

/** GET /api/admin/qr: adónde apunta el QR de la carta (RF-QR-03, DA-17). */
export type DatosQr = { url: string; provisoria: boolean };

/** RF-REP-05: tipo de un registro del reporte de anulaciones, devoluciones y descuentos. */
export type TipoRegistroControl = 'ITEM' | 'CUENTA' | 'PAGO' | 'MEDIO' | 'DESCUENTO' | 'DEVOLUCION' | 'REAPERTURA';

/** Un registro del reporte: lo que alguien anuló, devolvió, descontó o corrigió. */
export type RegistroControl = {
  en: string;
  tipo: TipoRegistroControl;
  cuenta: string;
  detalle: string;
  /** Ítems anulados: en qué estado estaba (RN-08) y si estaba pagado. */
  estadoAlAnular: EstadoItem | null;
  pagado: boolean | null;
  motivo: string | null;
  usuario: string;
  rol: string | null;
  importeCentavos: number;
  /** Adónde fue el dinero: devuelto en efectivo o a favor del cliente. */
  destino: 'EFECTIVO' | 'CREDITO' | null;
};

/** GET /api/reportes/anulaciones?jornada=N (RF-REP-05, DV-11). */
export type ReporteAnulaciones = {
  jornadas: { id: number; fecha: string; abierta: boolean }[];
  jornadaId: number | null;
  registros: RegistroControl[];
};

// ---------------------------------------------------------------- Growlers y préstamo de envases (P-26)

/** Total, prestados y disponibles (04 §3). Disponibles puede dar negativo (RF-GRW-06). */
export type EstadoEnvases = { total: number; prestados: number; disponibles: number };

/** POST /api/mostrador: venta de mostrador, confirmada y cobrada de una vez (CU-25, RN-28). */
export type PedidoMostrador = {
  /** Idempotencia: un reintento devuelve la misma venta. */
  clave: string;
  /** Cada growler con su cantidad y cuántas unidades van en envase prestado. */
  items: { presentacionId: number; cantidad: number; prestados: number }[];
  /** Nombre y apellido de quien se lleva los envases prestados. */
  cliente: string | null;
  medios: MedioEnviado[];
};

export type VentaMostradorRegistrada = {
  cuentaId: number;
  totalCentavos: number;
  medios: { nombre: string; importeCentavos: number }[];
  vueltoCentavos: number;
  envasesPrestados: number;
  /** Después de la venta: si quedaron disponibles en negativo, la pantalla lo muestra. */
  envases: EstadoEnvases;
  repetido: boolean;
};

/** Un envase prestado (RF-GRW-03). */
export type PrestamoEnvase = {
  id: number;
  cliente: string;
  estado: EstadoPrestamo;
  prestadoEn: string;
  /** Días que pasaron desde el préstamo, por fecha de Argentina (RF-GRW-07). */
  dias: number;
  prestadoPor: string;
  /** El growler, como en la cuenta ("Growler IPA"). */
  growler: string;
  cuentaId: number;
  cuenta: string;
  devueltoEn: string | null;
  devueltoPor: string | null;
  perdidoEn: string | null;
  perdidoPor: string | null;
  observacionPerdida: string | null;
  anuladoEn: string | null;
  motivoAnulacion: string | null;
};

/**
 * GET /api/prestamos?buscar=…: sin `buscar`, los préstamos sin devolver, del
 * más antiguo al más nuevo; con `buscar`, el historial de ese nombre, en todos
 * los estados (RF-GRW-07).
 */
export type ListaPrestamos = { servidor_en: string; buscar: string | null; prestamos: PrestamoEnvase[]; envases: EstadoEnvases };

export type MovimientoEnvases = { id: number; tipo: 'ALTA' | 'BAJA'; cantidad: number; motivo: string; en: string; usuario: string; anulado: boolean; motivoAnulacion: string | null };

/** GET /api/envases: estado de los envases y sus altas y bajas (CU-27). */
export type InventarioEnvases = EstadoEnvases & { movimientos: MovimientoEnvases[] };

/** GET /api/reportes/growlers?desde=AAAA-MM-DD&hasta=AAAA-MM-DD (RF-REP-10). */
export type ReporteGrowlers = {
  desde: string;
  hasta: string;
  jornadas: number;
  /** Growlers vendidos por variedad, envase y lugar, de cuentas cerradas y ventas de mostrador (04 §3). */
  filas: { variedad: string; envase: Envase; lugar: 'MOSTRADOR' | 'CUENTA'; cantidad: number; importeCentavos: number; volumenMl: number }[];
  envases: EstadoEnvases;
  perdidos: { id: number; cliente: string; prestadoEn: string; perdidoEn: string; perdidoPor: string; observacion: string | null }[];
};
