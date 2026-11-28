import type { Rol } from './permisos.js';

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

/** GET /api/usuarios. */
export type UsuarioListado = {
  id: number;
  nombre: string;
  nombreUsuario: string;
  roles: Rol[];
  activo: boolean;
  debeCambiarContrasena: boolean;
};
