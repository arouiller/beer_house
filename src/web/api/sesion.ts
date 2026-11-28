import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EstadoSesion, UsuarioListado } from '../../shared/api.js';
import type { Rol } from '../../shared/permisos.js';
import { enviar, ErrorDeApi, obtener } from './cliente.js';

export const CLAVE_SESION = ['sesion'] as const;

/** La sesión actual, o `null` si no hay (401). */
export function useSesion() {
  return useQuery({
    queryKey: CLAVE_SESION,
    queryFn: async (): Promise<EstadoSesion | null> => {
      try {
        return await obtener<EstadoSesion>('/api/sesion', { sinAvisoSesion: true });
      } catch (e) {
        if (e instanceof ErrorDeApi && e.estado === 401) return null;
        throw e;
      }
    },
    staleTime: 60_000,
    retry: 1,
  });
}

function useActualizarSesion() {
  const cliente = useQueryClient();
  return (estado: EstadoSesion | null) => cliente.setQueryData(CLAVE_SESION, estado);
}

export function useIngresar() {
  const fijar = useActualizarSesion();
  return useMutation({
    mutationFn: (datos: { usuario: string; contrasena: string }) => enviar<EstadoSesion>('POST', '/api/sesion', datos),
    onSuccess: fijar,
  });
}

export function useSalir() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: () => enviar<void>('DELETE', '/api/sesion'),
    onSettled: () => {
      // Lo que quedó en memoria es de la persona que salió (RN-19).
      cliente.clear();
      cliente.setQueryData(CLAVE_SESION, null);
    },
  });
}

export function useElegirRol() {
  const fijar = useActualizarSesion();
  return useMutation({
    mutationFn: (rol: Rol) => enviar<EstadoSesion>('POST', '/api/sesion/rol', { rol }),
    onSuccess: fijar,
  });
}

export function useCambiarContrasena() {
  const fijar = useActualizarSesion();
  return useMutation({
    mutationFn: (datos: { actual?: string; nueva: string }) => enviar<EstadoSesion>('POST', '/api/sesion/contrasena', datos),
    onSuccess: fijar,
  });
}

// ---------------------------------------------------------------- Usuarios (CU-03)

export const CLAVE_USUARIOS = ['usuarios'] as const;

export function useUsuarios() {
  return useQuery({ queryKey: CLAVE_USUARIOS, queryFn: () => obtener<UsuarioListado[]>('/api/usuarios') });
}

function useMutacionUsuarios<V, R = void>(fn: (v: V) => Promise<R>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: fn,
    // También la sesión: el gerente puede haber cambiado sus propios roles.
    onSuccess: () => Promise.all([cliente.invalidateQueries({ queryKey: CLAVE_USUARIOS }), cliente.invalidateQueries({ queryKey: CLAVE_SESION })]),
  });
}

export type DatosUsuario = { nombre: string; nombreUsuario: string; roles: Rol[] };

export const useCrearUsuario = () =>
  useMutacionUsuarios((d: DatosUsuario & { contrasenaTemporal: string }) => enviar<UsuarioListado>('POST', '/api/usuarios', d));
export const useEditarUsuario = () => useMutacionUsuarios((d: DatosUsuario & { id: number }) => enviar<void>('PUT', `/api/usuarios/${d.id}`, d));
export const useRestablecerContrasena = () =>
  useMutacionUsuarios((d: { id: number; contrasenaTemporal: string }) => enviar<void>('POST', `/api/usuarios/${d.id}/contrasena`, d));
export const useDesactivarUsuario = () => useMutacionUsuarios((id: number) => enviar<void>('POST', `/api/usuarios/${id}/desactivar`));
export const useReactivarUsuario = () => useMutacionUsuarios((id: number) => enviar<void>('POST', `/api/usuarios/${id}/reactivar`));
