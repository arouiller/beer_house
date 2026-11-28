import { Router } from 'express';
import type { Kysely } from 'kysely';
import { ordenarProductos } from '../../shared/orden.js';
import type { BaseDatos } from '../db/esquema.js';
import { versionCarta } from '../modules/car/service.js';
import { paginaCarta, type CategoriaQr } from './pagina.js';

/**
 * Carta QR pública (CU-06, RF-QR-01 a 04, 05 §7.4): sin sesión ni cookies,
 * solo datos de la carta. El ETag combina `carta_version` (cambia con cada
 * cambio de carta o disponibilidad) y la huella del código (cambia si cambia
 * el diseño). Si el navegador ya tiene esa versión, recibe 304.
 */
export function rutasCartaQr(db: Kysely<BaseDatos>, ambiente: string, huella: string): Router {
  const r = Router();

  r.get('/carta', async (req, res) => {
    const version = await versionCarta(db);
    const etag = `"carta-${version}-${huella}"`;
    res.set('ETag', etag);
    res.set('Cache-Control', 'no-cache');
    // La CDN de Hostinger (hcdn) entrega el ETag como débil (W/"…"): se compara sin el prefijo.
    const recibidos = (req.get('if-none-match') ?? '').split(',').map((e) => e.trim().replace(/^W\//, ''));
    if (recibidos.includes(etag) || recibidos.includes('*')) {
      res.status(304).end();
      return;
    }
    res.type('html').send(paginaCarta(await leerCarta(db), ambiente));
  });

  return r;
}

/** Categorías y productos activos, en el orden de la carta (RF-CAR-01, DV-05). */
export async function leerCarta(db: Kysely<BaseDatos>): Promise<CategoriaQr[]> {
  const categorias = await db.selectFrom('categoria').select(['id', 'nombre']).where('activa', '=', 1).orderBy('orden').orderBy('id').execute();
  const productos = await db
    .selectFrom('producto')
    .select(['id', 'categoria_id', 'nombre', 'descripcion', 'disponible', 'es_tirada'])
    .where('activo', '=', 1)
    .execute();
  const presentaciones = productos.length
    ? await db
        .selectFrom('presentacion')
        .select(['producto_id', 'nombre', 'precio_centavos', 'volumen_ml', 'disponible'])
        .where('activa', '=', 1)
        .where(
          'producto_id',
          'in',
          productos.map((p) => p.id),
        )
        .orderBy('orden')
        .orderBy('id')
        .execute()
    : [];

  return categorias
    .map((c) => ({
      id: c.id,
      nombre: c.nombre,
      productos: ordenarProductos(
        productos
          .filter((p) => p.categoria_id === c.id)
          .map((p) => ({
            nombre: p.nombre,
            descripcion: p.descripcion,
            disponible: p.disponible === 1,
            esTirada: p.es_tirada === 1,
            presentaciones: presentaciones
              .filter((x) => x.producto_id === p.id)
              .map((x) => ({ nombre: x.nombre, precioCentavos: x.precio_centavos, volumenMl: x.volumen_ml, disponible: x.disponible === 1 })),
          }))
          .filter((p) => p.presentaciones.length > 0),
      ),
    }))
    .filter((c) => c.productos.length > 0);
}
