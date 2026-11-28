import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { RespuestaAmbiente } from '../../shared/api.js';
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

function tomarManual(clave: QueryKey): boolean {
  return manuales.delete(claveTexto(clave));
}

/** Devuelve una función que vuelve a consultar ya, como acción del usuario. */
export function useActualizarAhora(clave: QueryKey) {
  const cliente = useQueryClient();
  return useCallback(() => {
    manuales.add(claveTexto(clave));
    return cliente.refetchQueries({ queryKey: clave, exact: true });
  }, [cliente, clave]);
}

const CLAVE_AMBIENTE = ['ambiente'] as const;

/**
 * Datos básicos del sitio. Se repite con el intervalo que manda el servidor
 * (RF-COM-10): así un cambio del gerente se aplica en la siguiente
 * actualización. TanStack Query deja de consultar con la pestaña oculta y
 * consulta apenas vuelve (05 §7.1).
 */
export function useAmbiente() {
  return useQuery({
    queryKey: CLAVE_AMBIENTE,
    queryFn: ({ queryKey, client }) => {
      const yaTieneDatos = client.getQueryData(queryKey) !== undefined;
      const automatica = yaTieneDatos && !tomarManual(queryKey);
      return obtener<RespuestaAmbiente>('/api/ambiente', { automatica });
    },
    refetchInterval: (q) => {
      const s = q.state.data?.intervalo_actualizacion_segundos ?? 30;
      return s > 0 ? s * 1000 : false;
    },
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}

export function useActualizarAmbiente() {
  return useActualizarAhora(CLAVE_AMBIENTE);
}
