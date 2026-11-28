import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

/**
 * Contraseñas con scrypt de node:crypto (05 DA-09), con sal por usuario y los
 * parámetros guardados junto al hash: se pueden subir más adelante sin
 * invalidar las contraseñas existentes (QA-19).
 *
 * Formato: `scrypt$N$r$p$sal(base64)$hash(base64)`.
 */
const PARAMETROS = { N: 16384, r: 8, p: 1 } as const;
const LARGO_CLAVE = 32;

function derivar(contrasena: string, sal: Buffer, opciones: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(contrasena.normalize('NFC'), sal, LARGO_CLAVE, { ...opciones, maxmem: 64 * 1024 * 1024 }, (err, clave) =>
      err ? reject(err) : resolve(clave),
    );
  });
}

export async function hashearContrasena(contrasena: string): Promise<string> {
  const sal = randomBytes(16);
  const clave = await derivar(contrasena, sal, PARAMETROS);
  return ['scrypt', PARAMETROS.N, PARAMETROS.r, PARAMETROS.p, sal.toString('base64'), clave.toString('base64')].join('$');
}

export async function verificarContrasena(contrasena: string, guardado: string): Promise<boolean> {
  const partes = guardado.split('$');
  if (partes.length !== 6 || partes[0] !== 'scrypt') return false;
  const [, n, r, p, salB64, claveB64] = partes as [string, string, string, string, string, string];
  const esperada = Buffer.from(claveB64, 'base64');
  const obtenida = await derivar(contrasena, Buffer.from(salB64, 'base64'), { N: Number(n), r: Number(r), p: Number(p) });
  return obtenida.length === esperada.length && timingSafeEqual(obtenida, esperada);
}

/**
 * Hash de una contraseña que no existe: se usa cuando el usuario no existe,
 * para que el ingreso tarde lo mismo y no revele qué usuarios hay (CU-01 2a).
 */
let hashFicticio: Promise<string> | null = null;
export function hashParaUsuarioInexistente(): Promise<string> {
  hashFicticio ??= hashearContrasena(randomBytes(12).toString('hex'));
  return hashFicticio;
}
