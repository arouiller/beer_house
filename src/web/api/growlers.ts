import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EstadoEnvases, InventarioEnvases, ListaPrestamos, PedidoMostrador, ReporteGrowlers, VentaMostradorRegistrada } from '../../shared/api.js';
import { enviar, obtener } from './cliente.js';
import { CLAVES } from './operacion.js';

/**
 * Growlers y préstamo de envases (P-26). Las consultas cuelgan de ['op'], como
 * las de operación: después de una venta, una devolución o un alta se vuelven
 * a pedir todas (el listado de mesas muestra los envases prestados).
 */
export const CLAVES_GRW = {
  prestamos: (buscar: string) => ['op', 'prestamos', buscar] as const,
  envases: ['op', 'envases'] as const,
};

/** Sin texto, los préstamos sin devolver; con texto, el historial de ese nombre (RF-GRW-07). */
export function usePrestamos(buscar: string) {
  const b = buscar.trim();
  return useQuery({
    queryKey: CLAVES_GRW.prestamos(b),
    queryFn: () => obtener<ListaPrestamos>(`/api/prestamos${b ? `?buscar=${encodeURIComponent(b)}` : ''}`),
    placeholderData: (previo) => previo,
    refetchOnWindowFocus: true,
  });
}

export function useEnvases() {
  return useQuery({ queryKey: CLAVES_GRW.envases, queryFn: () => obtener<InventarioEnvases>('/api/envases'), refetchOnWindowFocus: true });
}

export function useReporteGrowlers(desde: string, hasta: string) {
  return useQuery({ queryKey: ['reportes', 'growlers', desde, hasta], queryFn: () => obtener<ReporteGrowlers>(`/api/reportes/growlers?desde=${desde}&hasta=${hasta}`) });
}

function useOperacion<V, R = void>(fn: (v: V) => Promise<R>) {
  const cliente = useQueryClient();
  return useMutation({ mutationFn: fn, onSettled: () => cliente.invalidateQueries({ queryKey: CLAVES.todas }) });
}

export const useVenderMostrador = () => useOperacion((p: PedidoMostrador) => enviar<VentaMostradorRegistrada>('POST', '/api/mostrador', p));
export const useDevolver = () => useOperacion((ids: number[]) => enviar<void>('POST', '/api/prestamos/devolucion', { ids }));
export const usePerder = () => useOperacion((d: { ids: number[]; observacion: string | null }) => enviar<void>('POST', '/api/prestamos/perdida', d));
/** Deshace devoluciones o pérdidas, una por envase (CU-26 3b). */
export const useDeshacer = () =>
  useOperacion(async (ids: number[]) => {
    for (const id of ids) await enviar<void>('POST', `/api/prestamos/${id}/deshacer`);
  });
export const useMovimientoEnvases = () =>
  useOperacion((d: { tipo: 'ALTA' | 'BAJA'; cantidad: number; motivo: string; confirmaNegativo: boolean }) => enviar<EstadoEnvases>('POST', '/api/envases/movimientos', d));
export const useAnularMovimientoEnvases = () => useOperacion((d: { id: number; motivo: string }) => enviar<EstadoEnvases>('POST', `/api/envases/movimientos/${d.id}/anular`, { motivo: d.motivo }));
