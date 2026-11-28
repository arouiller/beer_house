import { existsSync } from 'node:fs';
import { z } from 'zod';

/**
 * Ambientes (DA-22). `desarrollo` es la computadora del técnico y las pruebas
 * automáticas; en Hostinger solo existen `testing` y `produccion`.
 */
export const AMBIENTES = ['desarrollo', 'testing', 'produccion'] as const;
export type Ambiente = (typeof AMBIENTES)[number];

const esquema = z.object({
  NODE_ENV: z.string().default('development'),
  AMBIENTE: z.enum(AMBIENTES),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_NAME: z.string().min(1),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string(),
  PUBLIC_BASE_URL: z.url(),
  PORT: z.coerce.number().int().positive().default(3000),
  DIAGNOSTICO_TOKEN: z
    .string()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined)),
});

export type Config = {
  nodeEnv: string;
  ambiente: Ambiente;
  db: { host: string; port: number; database: string; user: string; password: string };
  publicBaseUrl: string;
  port: number;
  diagnosticoToken: string | undefined;
};

/** Lee y valida las variables de entorno. Falla con un mensaje claro si falta alguna. */
export function leerConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const r = esquema.safeParse(env);
  if (!r.success) {
    const faltan = r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Configuración inválida. Revisar las variables de entorno (06 PRO-03). ${faltan}`);
  }
  const v = r.data;
  return {
    nodeEnv: v.NODE_ENV,
    ambiente: v.AMBIENTE,
    db: { host: v.DB_HOST, port: v.DB_PORT, database: v.DB_NAME, user: v.DB_USER, password: v.DB_PASSWORD },
    publicBaseUrl: v.PUBLIC_BASE_URL.replace(/\/+$/, ''),
    port: v.PORT,
    diagnosticoToken: v.DIAGNOSTICO_TOKEN,
  };
}

/**
 * En la computadora del técnico, carga `.env` si existe. En Hostinger no hay
 * `.env`: las variables las inyecta el panel (H-08).
 */
export function cargarEnvLocal(): void {
  if (process.env.NODE_ENV !== 'production' && existsSync('.env')) {
    process.loadEnvFile('.env');
  }
}
