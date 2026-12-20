import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CartaPedido,
  CierreRegistrado,
  ComandaCocina,
  DatosArqueo,
  DetalleCuenta,
  ListadoSalon,
  MedioPago,
  PagoRegistrado,
  PanelJornada,
  PedidoCierre,
  PedidoConfirmado,
  PedidoDescuentoItem,
  MedioEnviado,
  PedidoPago,
  ReporteAnulaciones,
  ResultadoCierre,
} from '../../shared/api.js';
import { enviar, obtener } from './cliente.js';
import { useConsultaOperacion } from './consultas.js';

/** Todas las consultas de operación cuelgan de ['op']: después de cada operación propia se vuelven a pedir (05 §7.1). */
export const CLAVES = {
  todas: ['op'] as const,
  salon: ['op', 'salon'] as const,
  jornada: ['op', 'jornada'] as const,
  cuenta: (id: number) => ['op', 'cuenta', id] as const,
  cocina: ['op', 'cocina'] as const,
  cartaPedido: ['op', 'carta-pedido'] as const,
  arqueo: ['op', 'arqueo'] as const,
};

// Se actualizan solas cada 30 s: el listado de mesas y barra y la comanda de cocina (RF-COM-10, 05 §7.1).
export const useSalon = () => useConsultaOperacion<ListadoSalon>(CLAVES.salon, '/api/salon', true);
export const useCocina = () => useConsultaOperacion<ComandaCocina>(CLAVES.cocina, '/api/comandas/cocina', true);
// El detalle de cuenta y el panel se actualizan al abrirlos, con el botón y después de cada operación propia.
export const useCuenta = (id: number) => useConsultaOperacion<DetalleCuenta>(CLAVES.cuenta(id), `/api/cuentas/${id}`, false);
export const useJornada = () => useConsultaOperacion<PanelJornada>(CLAVES.jornada, '/api/jornada', false);

export function useCartaPedido() {
  return useQuery({ queryKey: CLAVES.cartaPedido, queryFn: () => obtener<CartaPedido>('/api/carta/pedido') });
}
export function useMediosPago() {
  return useQuery({ queryKey: ['medios-pago'], queryFn: () => obtener<MedioPago[]>('/api/medios-pago'), staleTime: 10 * 60_000 });
}
export function useArqueo() {
  return useQuery({ queryKey: CLAVES.arqueo, queryFn: async () => (await obtener<{ arqueo: DatosArqueo | null }>('/api/jornada/arqueo')).arqueo });
}

function useOperacion<V, R = void>(fn: (v: V) => Promise<R>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: fn,
    // También si falla: un 409 dice que la pantalla estaba desactualizada (FA-DESACT).
    onSettled: () => cliente.invalidateQueries({ queryKey: CLAVES.todas }),
  });
}

export const useAbrirJornada = () => useOperacion((efectivoInicialCentavos: number) => enviar<{ id: number }>('POST', '/api/jornada', { efectivoInicialCentavos }));
export const useAbrirMesa = () => useOperacion((mesaId: number) => enviar<{ id: number }>('POST', '/api/cuentas', { tipo: 'MESA', mesaId }));
export const useAbrirConNombre = () => useOperacion((nombre: string) => enviar<{ id: number }>('POST', '/api/cuentas', { tipo: 'NOMBRE', nombre }));
/** Nombre de una mesa con nombre, o alias de una mesa numerada; null quita el alias (RF-ATE-11). */
export const useNombrar = () => useOperacion((d: { id: number; nombre: string | null }) => enviar<void>('PUT', `/api/cuentas/${d.id}/nombre`, { nombre: d.nombre }));
export const useEntregar = () => useOperacion((ids: number[]) => enviar<{ entregados: number }>('POST', '/api/items/entregar', { ids }));
export const useEntregarListos = () => useOperacion((cuentaId: number) => enviar<{ entregados: number }>('POST', `/api/cuentas/${cuentaId}/entregar-listos`));
export const useAnular = () =>
  useOperacion((d: { itemId: number; cantidad: number; motivo: string; destino: 'DEVOLUCION' | 'CREDITO' | null; envasesNoLlevados: number | null }) =>
    enviar<{ devueltoCentavos: number; acreditadoCentavos: number; prestamosAnulados: number }>('POST', `/api/items/${d.itemId}/anular`, {
      cantidad: d.cantidad,
      motivo: d.motivo,
      destino: d.destino,
      envasesNoLlevados: d.envasesNoLlevados,
    }),
  );
export const useEstadoLinea = () => useOperacion((d: { ids: number[]; estado: 'EN_PREPARACION' | 'LISTO' }) => enviar<{ cambiados: number }>('PUT', '/api/comandas/items/estado', d));
export const useEstadoPedido = () =>
  useOperacion((d: { pedidoId: number; estado: 'EN_PREPARACION' | 'LISTO' }) => enviar<{ cambiados: number }>('PUT', `/api/comandas/pedidos/${d.pedidoId}/estado`, { estado: d.estado }));
export const useDescartarAviso = () => useOperacion((itemId: number) => enviar<void>('POST', `/api/items/${itemId}/descartar-aviso`));

/** `prestados`: en un growler, cuántas unidades van en envase prestado (CU-10 5d). */
export type LineaPedido = { presentacionId: number; cantidad: number; observacion: string | null; prestados?: number | null };
export const useConfirmarPedido = () =>
  useOperacion((d: { cuentaId: number; clave: string; yaEntregado: boolean; items: LineaPedido[]; cliente: string | null }) =>
    enviar<PedidoConfirmado>('POST', `/api/cuentas/${d.cuentaId}/pedidos`, { clave: d.clave, yaEntregado: d.yaEntregado, items: d.items, cliente: d.cliente }),
  );

// ----- Descuentos, pagos y cierre (2.0.0)

export const useDescuentoItem = () => useOperacion((d: { itemId: number } & PedidoDescuentoItem) => enviar<void>('POST', `/api/items/${d.itemId}/descuento`, { tipo: d.tipo, valor: d.valor, motivo: d.motivo }));
export const useQuitarDescuento = () => useOperacion((itemId: number) => enviar<void>('DELETE', `/api/items/${itemId}/descuento`));
export const usePagar = () =>
  useOperacion((d: { cuentaId: number } & PedidoPago) => {
    const { cuentaId, ...cuerpo } = d;
    return enviar<PagoRegistrado>('POST', `/api/cuentas/${cuentaId}/pagos`, cuerpo);
  });
export const useCerrarCuenta = () =>
  useOperacion((d: { cuentaId: number } & PedidoCierre) => {
    const { cuentaId, ...cuerpo } = d;
    return enviar<CierreRegistrado>('POST', `/api/cuentas/${cuentaId}/cierre`, cuerpo);
  });
// ----- Correcciones (etapa B de la 2.0.0)

export const useAnularPago = () => useOperacion((d: { pagoId: number; motivo: string }) => enviar<void>('POST', `/api/pagos/${d.pagoId}/anular`, { motivo: d.motivo }));
export const useCorregirMedio = () =>
  useOperacion((d: { pagoId: number; mediosVistos: number[]; medios: MedioEnviado[]; motivo: string }) =>
    enviar<void>('POST', `/api/pagos/${d.pagoId}/corregir`, { mediosVistos: d.mediosVistos, medios: d.medios, motivo: d.motivo }),
  );
export const useAnularCuenta = () => useOperacion((d: { cuentaId: number; motivo: string }) => enviar<void>('POST', `/api/cuentas/${d.cuentaId}/anular`, { motivo: d.motivo }));
export const useReabrirCuenta = () =>
  useOperacion((d: { cuentaId: number; motivo: string; nombre: string | null }) => enviar<{ sinMesa: boolean }>('POST', `/api/cuentas/${d.cuentaId}/reabrir`, { motivo: d.motivo, nombre: d.nombre }));
export const useMoverCuenta = () => useOperacion((d: { cuentaId: number; mesaId: number }) => enviar<void>('PUT', `/api/cuentas/${d.cuentaId}/mesa`, { mesaId: d.mesaId }));
export const usePidioCuenta = () => useOperacion((d: { cuentaId: number; valor: boolean }) => enviar<void>('PUT', `/api/cuentas/${d.cuentaId}/pidio-la-cuenta`, { valor: d.valor }));

/** RF-REP-05. No es una consulta de operación: se pide al abrir la pantalla o al cambiar de jornada. */
export function useReporteAnulaciones(jornada: number | null) {
  return useQuery({ queryKey: ['reportes', 'anulaciones', jornada], queryFn: () => obtener<ReporteAnulaciones>(`/api/reportes/anulaciones${jornada ? `?jornada=${jornada}` : ''}`) });
}

export const useCerrarSinConsumo = () => useOperacion((cuentaId: number) => enviar<void>('POST', `/api/cuentas/${cuentaId}/cerrar-sin-consumo`));

// ----- Caja

export const useMovimiento = () =>
  useOperacion((d: { tipo: 'RETIRO' | 'GASTO'; importeCentavos: number; motivo: string; confirmaSupera: boolean }) => enviar<{ id: number }>('POST', '/api/jornada/movimientos', d));
export const useAnularMovimiento = () => useOperacion((d: { id: number; motivo: string }) => enviar<void>('POST', `/api/movimientos/${d.id}/anular`, { motivo: d.motivo }));
export const useCerrarJornada = () =>
  useOperacion((d: { jornadaId: number; medios: { medioPagoId: number; esperadoCentavos: number; contadoCentavos: number }[]; observacion: string | null }) =>
    enviar<ResultadoCierre>('POST', '/api/jornada/cierre', d),
  );
