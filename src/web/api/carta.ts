import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CartaGerente, Disponibilidad } from '../../shared/api.js';
import type { DatosProducto } from '../../shared/carta.js';
import { enviar, obtener } from './cliente.js';

export const CLAVE_CARTA = ['carta'] as const;
export const CLAVE_DISPONIBILIDAD = ['disponibilidad'] as const;

export function useCarta() {
  return useQuery({ queryKey: CLAVE_CARTA, queryFn: () => obtener<CartaGerente>('/api/carta') });
}

export function useDisponibilidad() {
  return useQuery({ queryKey: CLAVE_DISPONIBILIDAD, queryFn: () => obtener<Disponibilidad>('/api/disponibilidad') });
}

/** Después de cada cambio, se vuelven a pedir la carta y la disponibilidad (05 §7.1). */
function useMutacionCarta<V, R = void>(fn: (v: V) => Promise<R>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => Promise.all([cliente.invalidateQueries({ queryKey: CLAVE_CARTA }), cliente.invalidateQueries({ queryKey: CLAVE_DISPONIBILIDAD })]),
  });
}

export const useCrearCategoria = () => useMutacionCarta((d: { nombre: string; activa: boolean }) => enviar<{ id: number }>('POST', '/api/carta/categorias', d));
export const useEditarCategoria = () =>
  useMutacionCarta((d: { id: number; nombre: string; activa: boolean }) => enviar<void>('PUT', `/api/carta/categorias/${d.id}`, { nombre: d.nombre, activa: d.activa }));
export const useMoverCategoria = () =>
  useMutacionCarta((d: { id: number; direccion: 'subir' | 'bajar' }) => enviar<void>('POST', `/api/carta/categorias/${d.id}/mover`, { direccion: d.direccion }));
export const useCrearProducto = () => useMutacionCarta((d: DatosProducto) => enviar<{ id: number }>('POST', '/api/carta/productos', d));
export const useEditarProducto = () => useMutacionCarta((d: DatosProducto & { id: number }) => enviar<void>('PUT', `/api/carta/productos/${d.id}`, d));

/** Se manda el valor, no "invertir": "Deshacer" es mandar el anterior (05 §6.3). */
export const useMarcarProducto = () =>
  useMutacionCarta((d: { id: number; disponible: boolean }) => enviar<void>('PUT', `/api/disponibilidad/productos/${d.id}`, { disponible: d.disponible }));
export const useMarcarPresentacion = () =>
  useMutacionCarta((d: { id: number; disponible: boolean }) => enviar<void>('PUT', `/api/disponibilidad/presentaciones/${d.id}`, { disponible: d.disponible }));
