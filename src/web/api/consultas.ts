import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { ConsultaOperacion, RespuestaAmbiente } from '../../shared/api.js';
import { obtener } from './cliente.js';

/**
 * Las consultas que repite el intervalo llevan el encabezado de actualización
 * automática, que no cuenta como actividad (RF-ACC-08, 05 §7.1). Las que pide
 * el usuario (al abrir la pantalla o con el botón Actualizar) no lo llevan.
 * TanStack Query no dice qué disparó una consulta, así que el botón marca la
 * siguiente como manual.
 */
const manuales = new Set<string>();

function claveTexto(clave: QueryKey): string {
  return JSON.stringify(clave);
}

export function tomarManual(clave: QueryKey): boolean {
  return manuales.delete(claveTexto(clave));
}

/** Devuelve una función que vuelve a consultar ya, como acción del usuario (botón Actualizar). */
export function useActualizarAhora(clave: QueryKey) {
  const cliente = useQueryClient();
  return useCallback(() => {
    manuales.add(claveTexto(clave));
    return cliente.refetchQueries({ queryKey: clave, exact: true });
  }, [cliente, clave]);
}

/**
 * Consulta de una pantalla de operación (05 §7.1). Si `automatica`, se repite
 * con el intervalo que manda el servidor en cada respuesta (RF-COM-10): un
 * cambio del gerente se aplica en la siguiente actualización. Con la pestaña
 * oculta no consulta, y al volver consulta enseguida.
 */
export function useConsultaOperacion<T extends ConsultaOperacion>(clave: QueryKey, ruta: string, automatica: boolean) {
  return useQuery({
    queryKey: clave,
    queryFn: ({ queryKey, client }) => {
      const yaTieneDatos = client.getQueryData(queryKey) !== undefined;
      return obtener<T>(ruta, { automatica: automatica && yaTieneDatos && !tomarManual(queryKey) });
    },
    refetchInterval: automatica
      ? (q) => {
          const s = q.state.data?.intervalo_actualizacion_segundos ?? 30;
          return s > 0 ? s * 1000 : false;
        }
      : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    // Sin perder lo que se ve si una consulta automática falla: se muestra el aviso y se reintenta.
    retry: 1,
  });
}

const CLAVE_AMBIENTE = ['ambiente'] as const;

/** Datos básicos del sitio (franja de ambiente). */
export function useAmbiente() {
  return useQuery({
    queryKey: CLAVE_AMBIENTE,
    queryFn: () => obtener<RespuestaAmbiente>('/api/ambiente'),
    staleTime: 5 * 60_000,
  });
}
