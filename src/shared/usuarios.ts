import { z } from 'zod';
import { ROLES } from './permisos.js';

/** Contraseñas de al menos 8 caracteres, sin otras exigencias (RNF-09, QA-13). */
export const LARGO_MINIMO_CONTRASENA = 8;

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

export const esquemaContrasena = z
  .string()
  .min(LARGO_MINIMO_CONTRASENA, `Tiene que tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres.`)
  .max(200, 'Es demasiado larga.');

export const esquemaNombre = z.string().trim().min(1, 'Falta el nombre.').max(80, 'Es demasiado largo: hasta 80 caracteres.');

export const esquemaRoles = z.array(z.enum(ROLES)).min(1, 'Elegí al menos un rol.');

export const esquemaAltaUsuario = z.object({
  nombre: esquemaNombre,
  nombreUsuario: esquemaNombreUsuario,
  roles: esquemaRoles,
  contrasenaTemporal: esquemaContrasena,
});

export const esquemaEdicionUsuario = z.object({
  nombre: esquemaNombre,
  nombreUsuario: esquemaNombreUsuario,
  roles: esquemaRoles,
});

/**
 * Contraseña temporal fácil de dictar: una palabra y cuatro números, por
 * ejemplo `malta4821` (prototipo de usuarios). El gerente puede cambiarla.
 */
const PALABRAS = ['lupulo', 'cebada', 'malta', 'barril', 'pinta', 'espuma', 'ambar', 'trigo', 'tirada', 'porron'];

export function sugerirContrasenaTemporal(azar: () => number = Math.random): string {
  const palabra = PALABRAS[Math.floor(azar() * PALABRAS.length)] ?? 'malta';
  const numero = 1000 + Math.floor(azar() * 9000);
  return `${palabra}${numero}`;
}
