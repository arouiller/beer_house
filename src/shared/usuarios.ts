import { z } from 'zod';
import { ROLES } from './permisos.js';

/**
 * PIN de solo números, de al menos 4 (pedido del dueño 5, en lugar de la
 * contraseña de 8 caracteres de RNF-09). Lo compensa el bloqueo después de
 * `INTENTOS_PARA_BLOQUEO` fallidos seguidos.
 */
export const LARGO_MINIMO_PIN = 4;
export const LARGO_MAXIMO_PIN = 12;
export const INTENTOS_PARA_BLOQUEO = 10;
/** DV-13: un gerente no queda bloqueado del todo, para que el único no quede afuera. */
export const MINUTOS_BLOQUEO_GERENTE = 30;

export function esPin(texto: string): boolean {
  return /^[0-9]+$/.test(texto) && texto.length >= LARGO_MINIMO_PIN && texto.length <= LARGO_MAXIMO_PIN;
}

/**
 * Nombre de usuario (D-7): se guarda en minúsculas y sin espacios. Al entrar
 * no importa si se escribe con mayúsculas.
 */
export function normalizarNombreUsuario(texto: string): string {
  return texto.trim().toLowerCase();
}

export const esquemaNombreUsuario = z
  .string()
  .transform(normalizarNombreUsuario)
  .pipe(
    z
      .string()
      .min(1, 'Falta el nombre de usuario.')
      .max(40, 'Es demasiado largo: hasta 40 caracteres.')
      .refine((v) => !/\s/.test(v), 'Sin espacios. Por ejemplo: juanp.'),
  );

/** El PIN nuevo: al elegirlo, al cambiarlo o al asignarlo el gerente. */
export const esquemaPin = z
  .string()
  .regex(/^\d*$/, 'Solo números.')
  .min(LARGO_MINIMO_PIN, `Tiene que tener al menos ${LARGO_MINIMO_PIN} números.`)
  .max(LARGO_MAXIMO_PIN, `Hasta ${LARGO_MAXIMO_PIN} números.`);

export const esquemaNombre = z.string().trim().min(1, 'Falta el nombre.').max(80, 'Es demasiado largo: hasta 80 caracteres.');

export const esquemaRoles = z.array(z.enum(ROLES)).min(1, 'Elegí al menos un rol.');

export const esquemaAltaUsuario = z.object({
  nombre: esquemaNombre,
  nombreUsuario: esquemaNombreUsuario,
  roles: esquemaRoles,
  contrasenaTemporal: esquemaPin,
});

export const esquemaEdicionUsuario = z.object({
  nombre: esquemaNombre,
  nombreUsuario: esquemaNombreUsuario,
  roles: esquemaRoles,
});

/** PIN fácil de adivinar: todos iguales (0000) o seguidos (1234, 4321). No se sugiere. */
export function pinObvio(pin: string): boolean {
  const d = [...pin].map(Number);
  const pasos = d.slice(1).map((x, i) => x - d[i]!);
  return pasos.every((p) => p === 0) || pasos.every((p) => p === 1) || pasos.every((p) => p === -1);
}

/** PIN temporal que sugiere el sistema: 4 números al azar, que no sean obvios. El gerente puede cambiarlo. */
export function sugerirPinTemporal(azar: () => number = Math.random): string {
  for (;;) {
    const pin = String(Math.floor(azar() * 10_000)).padStart(LARGO_MINIMO_PIN, '0');
    if (!pinObvio(pin)) return pin;
  }
}
