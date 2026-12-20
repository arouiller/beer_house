import { z } from 'zod';

/**
 * Reglas de la carta compartidas por el servidor y el cliente: carta del
 * gerente, disponibilidad, carta QR y toma de pedidos.
 */

export type Sector = 'BARRA' | 'COCINA';
export const SECTORES: readonly Sector[] = ['BARRA', 'COCINA'];
export const NOMBRE_SECTOR: Record<Sector, string> = { BARRA: 'Barra', COCINA: 'Cocina' };

/**
 * Disponibilidad con dos marcas (DV-02, 05 §6.3):
 * - el producto se muestra agotado si su marca está apagada o si todas sus
 *   presentaciones activas están agotadas; se calcula, no se guarda;
 * - una presentación se puede pedir solo si las dos marcas están encendidas
 *   y la presentación y el producto están activos (RN-11, RN-15).
 */
export type MarcasProducto = { activo: boolean; disponible: boolean };
export type MarcasPresentacion = { activa: boolean; disponible: boolean };

export function productoAgotado(producto: MarcasProducto, presentaciones: readonly MarcasPresentacion[]): boolean {
  if (!producto.disponible) return true;
  const activas = presentaciones.filter((p) => p.activa);
  return activas.length > 0 && activas.every((p) => !p.disponible);
}

export function presentacionPedible(producto: MarcasProducto, presentacion: MarcasPresentacion): boolean {
  return producto.activo && producto.disponible && presentacion.activa && presentacion.disponible;
}

// ---------------------------------------------------------------- Validaciones (CU-04)

export const esquemaCategoria = z.object({
  nombre: z.string().trim().min(1, 'Falta el nombre.').max(60, 'Es demasiado largo: hasta 60 caracteres.'),
  activa: z.boolean(),
});

export const esquemaPresentacion = z.object({
  /** Ausente: presentación nueva. */
  id: z.number().int().positive().optional(),
  nombre: z.string().trim().min(1, 'Falta el nombre.').max(60, 'Es demasiado largo: hasta 60 caracteres.'),
  precioCentavos: z.number().int('Precio no válido.').positive('El precio tiene que ser mayor que cero.').max(99_999_999_99, 'Precio no válido.'),
  volumenMl: z.number().int().positive('El volumen tiene que ser mayor que cero.').max(10_000, 'Volumen no válido.').nullable(),
  activa: z.boolean(),
  /** RF-CAR-08: growler, solo en cerveza tirada. Ausente al editar: queda como estaba. */
  esGrowler: z.boolean().optional(),
});

export const esquemaProducto = z
  .object({
    categoriaId: z.number().int().positive(),
    nombre: z.string().trim().min(1, 'Falta el nombre.').max(80, 'Es demasiado largo: hasta 80 caracteres.'),
    descripcion: z
      .string()
      .trim()
      .max(500, 'Es demasiado larga: hasta 500 caracteres.')
      .transform((v) => (v === '' ? null : v))
      .nullable(),
    sector: z.enum(['BARRA', 'COCINA']),
    esTirada: z.boolean(),
    activo: z.boolean(),
    presentaciones: z.array(esquemaPresentacion).max(20, 'Demasiadas presentaciones.'),
  })
  .superRefine((p, ctx) => {
    const activas = p.presentaciones.filter((x) => x.activa);
    // CU-04 3a: un producto activo necesita al menos una presentación.
    if (p.activo && activas.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['activo'], message: 'Para que esté activo necesita al menos una presentación.' });
    }
    const vistos = new Set<string>();
    p.presentaciones.forEach((x, i) => {
      if (!x.activa) return;
      const clave = x.nombre.trim().toLowerCase();
      if (vistos.has(clave)) ctx.addIssue({ code: 'custom', path: ['presentaciones', i, 'nombre'], message: 'Ya hay otra presentación con ese nombre.' });
      vistos.add(clave);
      // CU-04 4a: cerveza tirada sin volumen.
      if (p.esTirada && !x.volumenMl) {
        ctx.addIssue({ code: 'custom', path: ['presentaciones', i, 'volumenMl'], message: 'Falta el volumen en ml: es cerveza tirada.' });
      }
    });
    // RF-CAR-08: solo una cerveza tirada se vende en growler.
    p.presentaciones.forEach((x, i) => {
      if (x.esGrowler && !p.esTirada) ctx.addIssue({ code: 'custom', path: ['presentaciones', i, 'esGrowler'], message: 'Solo una cerveza tirada se vende en growler.' });
    });
  });

export type DatosProducto = z.input<typeof esquemaProducto>;
export type DatosPresentacion = z.input<typeof esquemaPresentacion>;
