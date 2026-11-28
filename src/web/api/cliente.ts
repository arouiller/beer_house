import { CABECERA_ACTUALIZACION_AUTOMATICA, type ErrorApi } from '../../shared/api.js';

export class ErrorDeApi extends Error {
  constructor(
    readonly estado: number,
    readonly cuerpo: ErrorApi | null,
  ) {
    super(cuerpo?.mensaje ?? (estado === 0 ? 'Sin conexión con el servidor.' : `Error ${estado}`));
  }

  get codigo(): string {
    return this.cuerpo?.codigo ?? (this.estado === 0 ? 'SIN_CONEXION' : 'ERROR');
  }

  /** Mensaje de cada campo, para mostrarlo junto al campo (FORMATO_INVALIDO y otros con `datos.campo`). */
  campos(): Record<string, string> {
    const d = this.cuerpo?.datos;
    if (!d) return {};
    if (d.campos && typeof d.campos === 'object') return d.campos as Record<string, string>;
    if (typeof d.campo === 'string') return { [d.campo]: this.message };
    return {};
  }
}

/** Avisa a la app que la sesión terminó (401), para volver al ingreso. */
type Oyente = (e: ErrorDeApi) => void;
const oyentesSesion = new Set<Oyente>();
export function alTerminarSesion(f: Oyente): () => void {
  oyentesSesion.add(f);
  return () => oyentesSesion.delete(f);
}

type Opciones = {
  /** Consulta de la actualización automática: no cuenta como actividad (05 §7.1). */
  automatica?: boolean;
  /** No avisar a la app si responde 401 (la consulta de la propia sesión). */
  sinAvisoSesion?: boolean;
};

async function pedir<T>(metodo: string, ruta: string, cuerpo: unknown, { automatica = false, sinAvisoSesion = false }: Opciones = {}): Promise<T> {
  const cabeceras: Record<string, string> = { Accept: 'application/json' };
  if (automatica) cabeceras[CABECERA_ACTUALIZACION_AUTOMATICA] = '1';
  if (metodo !== 'GET') cabeceras['X-Requested-With'] = 'fetch'; // CSRF (05 §8)
  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';

  let r: Response;
  try {
    r = await fetch(ruta, {
      method: metodo,
      headers: cabeceras,
      credentials: 'same-origin',
      ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}),
    });
  } catch {
    throw new ErrorDeApi(0, null);
  }
  if (r.status === 204) return undefined as T;
  const json = (await r.json().catch(() => null)) as unknown;
  if (!r.ok) {
    const e = new ErrorDeApi(r.status, json as ErrorApi | null);
    if (!sinAvisoSesion && r.status === 401 && (e.codigo === 'SIN_SESION' || e.codigo === 'SESION_VENCIDA')) oyentesSesion.forEach((f) => f(e));
    throw e;
  }
  return json as T;
}

export function obtener<T>(ruta: string, opciones?: Opciones): Promise<T> {
  return pedir<T>('GET', ruta, undefined, opciones);
}

export function enviar<T>(metodo: 'POST' | 'PUT' | 'DELETE', ruta: string, cuerpo?: unknown): Promise<T> {
  return pedir<T>(metodo, ruta, cuerpo ?? (metodo === 'DELETE' ? undefined : {}));
}
