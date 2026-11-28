import type { Generated } from 'kysely';

/** Tipos de las tablas, para Kysely. Se amplía con cada migración. */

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

export interface BaseDatos {
  ambiente: AmbienteTabla;
  cron_ejecucion: CronEjecucionTabla;
  error_servidor: ErrorServidorTabla;
}
