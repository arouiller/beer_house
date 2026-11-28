import { CABECERA_ACTUALIZACION_AUTOMATICA, type ErrorApi } from '../../shared/api.js';

export class ErrorDeApi extends Error {
  constructor(
    readonly estado: number,
    readonly cuerpo: ErrorApi | null,
  ) {
    super(cuerpo?.mensaje ?? `Error ${estado}`);
  }
}

type Opciones = {
  /** Consulta de la actualización automática: no cuenta como actividad (05 §7.1). */
  automatica?: boolean;
};

export async function obtener<T>(ruta: string, { automatica = false }: Opciones = {}): Promise<T> {
  const cabeceras: Record<string, string> = { Accept: 'application/json' };
  if (automatica) cabeceras[CABECERA_ACTUALIZACION_AUTOMATICA] = '1';
  const r = await fetch(ruta, { headers: cabeceras, credentials: 'same-origin' });
  if (!r.ok) {
    const cuerpo = (await r.json().catch(() => null)) as ErrorApi | null;
    throw new ErrorDeApi(r.status, cuerpo);
  }
  return (await r.json()) as T;
}
