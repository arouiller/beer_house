import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CartaPedido, Comandas, DatosArqueo, DetalleCuenta, ListadoBarra, ListadoMesas, MedioPago, PanelJornada, PedidoCobro, ResultadoCierre, ResumenCobro } from '../../shared/api.js';
import { enviar, obtener } from './cliente.js';
import { useConsultaOperacion } from './consultas.js';

/** Todas las consultas de operación cuelgan de ['op']: después de cada operación propia se vuelven a pedir (05 §7.1). */
export const CLAVES = {
  todas: ['op'] as const,
  mesas: ['op', 'mesas'] as const,
  barra: ['op', 'barra'] as const,
  jornada: ['op', 'jornada'] as const,
  cuenta: (id: number) => ['op', 'cuenta', id] as const,
  comandas: (sector: 'barra' | 'cocina') => ['op', 'comandas', sector] as const,
  cartaPedido: ['op', 'carta-pedido'] as const,
  arqueo: ['op', 'arqueo'] as const,
};

// Se actualizan solas cada 30 s: comandas y listados de mesas y de cuentas de barra (RF-COM-10).
export const useMesas = () => useConsultaOperacion<ListadoMesas>(CLAVES.mesas, '/api/mesas', true);
export const useBarra = () => useConsultaOperacion<ListadoBarra>(CLAVES.barra, '/api/cuentas-barra', true);
export const useComandas = (sector: 'barra' | 'cocina') => useConsultaOperacion<Comandas>(CLAVES.comandas(sector), `/api/comandas/${sector}`, true);
// El detalle de cuenta y el panel se actualizan al abrirlos, con el botón y después de cada operación propia.
export const useCuenta = (id: number) => useConsultaOperacion<DetalleCuenta>(CLAVES.cuenta(id), `/api/cuentas/${id}`, false);
export const useJornada = () => useConsultaOperacion<PanelJornada>(CLAVES.jornada, '/api/jornada', false);

export function useCartaPedido() {
  return useQuery({ queryKey: CLAVES.cartaPedido, queryFn: () => obtener<CartaPedido>('/api/carta/pedido') });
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
export const useAbrirBarra = () => useOperacion((nombre: string) => enviar<{ id: number }>('POST', '/api/cuentas', { tipo: 'BARRA', nombre }));
export const useRenombrarBarra = () => useOperacion((d: { id: number; nombre: string }) => enviar<void>('PUT', `/api/cuentas/${d.id}/nombre`, { nombre: d.nombre }));
export const useEntregar = () => useOperacion((ids: number[]) => enviar<{ entregados: number }>('POST', '/api/items/entregar', { ids }));
export const useEntregarListos = () => useOperacion((cuentaId: number) => enviar<{ entregados: number }>('POST', `/api/cuentas/${cuentaId}/entregar-listos`));
export const useAnular = () => useOperacion((d: { itemId: number; cantidad: number; motivo: string }) => enviar<void>('POST', `/api/items/${d.itemId}/anular`, { cantidad: d.cantidad, motivo: d.motivo }));
export const useEstadoItem = () => useOperacion((d: { itemId: number; estado: 'EN_PREPARACION' | 'LISTO' }) => enviar<void>('PUT', `/api/items/${d.itemId}/estado`, { estado: d.estado }));
export const useEstadoPedido = () =>
  useOperacion((d: { sector: 'barra' | 'cocina'; pedidoId: number; estado: 'EN_PREPARACION' | 'LISTO' }) =>
    enviar<{ cambiados: number }>('PUT', `/api/comandas/${d.sector}/pedidos/${d.pedidoId}/estado`, { estado: d.estado }),
  );
export const useDescartarAviso = () => useOperacion((itemId: number) => enviar<void>('POST', `/api/items/${itemId}/descartar-aviso`));

export type LineaPedido = { presentacionId: number; cantidad: number; observacion: string | null };
export const useConfirmarPedido = () =>
  useOperacion((d: { cuentaId: number; clave: string; items: LineaPedido[] }) => enviar<{ pedidoId: number; repetido: boolean }>('POST', `/api/cuentas/${d.cuentaId}/pedidos`, { clave: d.clave, items: d.items }));

// ----- Cobro y caja (etapa 4)

export function useMediosPago() {
  return useQuery({ queryKey: ['medios-pago'], queryFn: () => obtener<MedioPago[]>('/api/medios-pago'), staleTime: 10 * 60_000 });
}
export function useArqueo() {
  return useQuery({ queryKey: CLAVES.arqueo, queryFn: async () => (await obtener<{ arqueo: DatosArqueo | null }>('/api/jornada/arqueo')).arqueo });
}

export const useCobrar = () => useOperacion((d: { cuentaId: number } & PedidoCobro) => {
  const { cuentaId, ...cuerpo } = d;
  return enviar<ResumenCobro>('POST', `/api/cuentas/${cuentaId}/cobro`, cuerpo);
});
export const useCerrarSinConsumo = () => useOperacion((cuentaId: number) => enviar<void>('POST', `/api/cuentas/${cuentaId}/cerrar-sin-consumo`));
export const useMovimiento = () =>
  useOperacion((d: { tipo: 'RETIRO' | 'GASTO'; importeCentavos: number; motivo: string; confirmaSupera: boolean }) => enviar<{ id: number }>('POST', '/api/jornada/movimientos', d));
export const useAnularMovimiento = () => useOperacion((d: { id: number; motivo: string }) => enviar<void>('POST', `/api/movimientos/${d.id}/anular`, { motivo: d.motivo }));
export const useCerrarJornada = () =>
  useOperacion((d: { jornadaId: number; medios: { medioPagoId: number; esperadoCentavos: number; contadoCentavos: number }[]; observacion: string | null }) =>
    enviar<ResultadoCierre>('POST', '/api/jornada/cierre', d),
  );
