import { sql, type Kysely, type Transaction } from 'kysely';
import type { CartaGerente, Disponibilidad, PresentacionCarta, ProductoCarta } from '../../../shared/api.js';
import type { esquemaProducto } from '../../../shared/carta.js';
import { ordenarProductos, ordenarProductosGerente } from '../../../shared/orden.js';
import { sectorDeRol, type Rol } from '../../../shared/permisos.js';
import type { z } from 'zod';
import { auditar, diferencias, type Autor } from '../../audit/auditoria.js';
import type { BaseDatos } from '../../db/esquema.js';
import { ErrorNegocio, noEncontrado } from '../../errores.js';

type Db = Kysely<BaseDatos>;
type Trx = Transaction<BaseDatos>;
type Producto = z.output<typeof esquemaProducto>;

/**
 * Carta (módulo CAR): CU-04 Gestionar carta y CU-05 Cambiar disponibilidad.
 * Cada cambio se audita (RNF-10) y aumenta `carta_version`, que da el ETag de
 * la carta QR (05 §7.4).
 */

async function nuevaVersionCarta(trx: Trx): Promise<void> {
  await trx.updateTable('carta_version').set({ version: sql`version + 1` }).where('id', '=', 1).execute();
}

export async function versionCarta(db: Db): Promise<number> {
  const r = await db.selectFrom('carta_version').select('version').where('id', '=', 1).executeTakeFirst();
  return r?.version ?? 0;
}

// ---------------------------------------------------------------- Lectura

async function presentacionesPorProducto(db: Db | Trx, productoIds: number[]): Promise<Map<number, PresentacionCarta[]>> {
  const mapa = new Map<number, PresentacionCarta[]>();
  if (productoIds.length === 0) return mapa;
  const filas = await db.selectFrom('presentacion').selectAll().where('producto_id', 'in', productoIds).orderBy('orden').orderBy('id').execute();
  for (const f of filas) {
    const lista = mapa.get(f.producto_id) ?? [];
    lista.push({ id: f.id, nombre: f.nombre, precioCentavos: f.precio_centavos, volumenMl: f.volumen_ml, activa: f.activa === 1, disponible: f.disponible === 1, esGrowler: f.es_growler === 1 });
    mapa.set(f.producto_id, lista);
  }
  return mapa;
}

/** La carta completa para la pantalla del gerente (incluye lo inactivo). */
export async function cartaGerente(db: Db): Promise<CartaGerente> {
  const categorias = await db.selectFrom('categoria').selectAll().orderBy('orden').orderBy('id').execute();
  const productos = await db.selectFrom('producto').selectAll().execute();
  const pres = await presentacionesPorProducto(db, productos.map((p) => p.id));
  const lista: ProductoCarta[] = productos.map((p) => ({
    id: p.id,
    categoriaId: p.categoria_id,
    nombre: p.nombre,
    descripcion: p.descripcion,
    sector: p.sector,
    esTirada: p.es_tirada === 1,
    activo: p.activo === 1,
    disponible: p.disponible === 1,
    presentaciones: pres.get(p.id) ?? [],
  }));
  return {
    categorias: categorias.map((c) => ({ id: c.id, nombre: c.nombre, activa: c.activa === 1 })),
    productos: ordenarProductosGerente(lista),
  };
}

/** Sector que ve cada rol en Disponibilidad (01 §4.3): está en `src/shared/permisos.ts`. */
export { sectorDeRol };

/** Productos y presentaciones activos, de categorías activas, del sector del rol. */
export async function disponibilidad(db: Db, rol: Rol): Promise<Disponibilidad> {
  const sector = sectorDeRol(rol);
  const categorias = await db.selectFrom('categoria').select(['id', 'nombre']).where('activa', '=', 1).orderBy('orden').orderBy('id').execute();
  let q = db
    .selectFrom('producto')
    .innerJoin('categoria', 'categoria.id', 'producto.categoria_id')
    .selectAll('producto')
    .where('producto.activo', '=', 1)
    .where('categoria.activa', '=', 1);
  if (sector) q = q.where('producto.sector', '=', sector);
  const productos = await q.execute();
  const pres = await presentacionesPorProducto(db, productos.map((p) => p.id));
  const lista = productos.map((p) => ({
    id: p.id,
    categoriaId: p.categoria_id,
    nombre: p.nombre,
    sector: p.sector,
    esTirada: p.es_tirada === 1,
    disponible: p.disponible === 1,
    presentaciones: (pres.get(p.id) ?? []).filter((x) => x.activa).map((x) => ({ id: x.id, nombre: x.nombre, disponible: x.disponible })),
  }));
  const conProductos = new Set(lista.map((p) => p.categoriaId));
  return { sector, categorias: categorias.filter((c) => conProductos.has(c.id)), productos: ordenarProductos(lista) };
}

// ---------------------------------------------------------------- Categorías

async function nombreCategoriaLibre(trx: Trx, nombre: string, exceptoId?: number): Promise<void> {
  let q = trx.selectFrom('categoria').select('id').where(sql<boolean>`LOWER(nombre) = LOWER(${nombre})`);
  if (exceptoId) q = q.where('id', '!=', exceptoId);
  if (await q.executeTakeFirst()) {
    throw new ErrorNegocio(409, 'CATEGORIA_EXISTENTE', 'Ya hay una categoría con ese nombre.', { campo: 'nombre' });
  }
}

/** Se agrega al final (prototipos 2, Carta). */
export async function crearCategoria(db: Db, autor: Autor, datos: { nombre: string; activa: boolean }): Promise<number> {
  return db.transaction().execute(async (trx) => {
    // Bloquea el orden de las categorías mientras se agrega una.
    const ultima = await trx.selectFrom('categoria').select('orden').orderBy('orden', 'desc').limit(1).forUpdate().executeTakeFirst();
    await nombreCategoriaLibre(trx, datos.nombre);
    const r = await trx
      .insertInto('categoria')
      .values({ nombre: datos.nombre, activa: datos.activa ? 1 : 0, orden: (ultima?.orden ?? 0) + 1 })
      .executeTakeFirstOrThrow();
    const id = Number(r.insertId);
    await auditar(trx, autor, { operacion: 'ALTA_CATEGORIA', entidad: 'categoria', entidadId: id, despues: datos });
    await nuevaVersionCarta(trx);
    return id;
  });
}

export async function editarCategoria(db: Db, autor: Autor, id: number, datos: { nombre: string; activa: boolean }): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const c = await trx.selectFrom('categoria').selectAll().where('id', '=', id).forUpdate().executeTakeFirst();
    if (!c) throw noEncontrado('la categoría');
    await nombreCategoriaLibre(trx, datos.nombre, id);
    await trx.updateTable('categoria').set({ nombre: datos.nombre, activa: datos.activa ? 1 : 0 }).where('id', '=', id).execute();
    const d = diferencias({ nombre: c.nombre, activa: c.activa === 1 }, datos);
    if (Object.keys(d.despues).length > 0) {
      await auditar(trx, autor, { operacion: 'EDICION_CATEGORIA', entidad: 'categoria', entidadId: id, antes: d.antes, despues: d.despues });
      await nuevaVersionCarta(trx);
    }
  });
}

/** Sube o baja una categoría un lugar (flechas ▲ ▼ del prototipo de Carta, RF-CAR-01). */
export async function moverCategoria(db: Db, autor: Autor, id: number, direccion: 'subir' | 'bajar'): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const todas = await trx.selectFrom('categoria').select(['id', 'orden']).orderBy('orden').orderBy('id').forUpdate().execute();
    const i = todas.findIndex((c) => c.id === id);
    if (i < 0) throw noEncontrado('la categoría');
    const j = direccion === 'subir' ? i - 1 : i + 1;
    if (j < 0 || j >= todas.length) return;
    const orden = todas.map((c) => c.id);
    [orden[i], orden[j]] = [orden[j]!, orden[i]!];
    // Se renumera todo: así no importa si había órdenes repetidos.
    for (const [k, catId] of orden.entries()) {
      await trx.updateTable('categoria').set({ orden: k + 1 }).where('id', '=', catId).execute();
    }
    await auditar(trx, autor, { operacion: 'ORDEN_CATEGORIAS', entidad: 'categoria', entidadId: id, antes: { posicion: i + 1 }, despues: { posicion: j + 1 } });
    await nuevaVersionCarta(trx);
  });
}

// ---------------------------------------------------------------- Productos y presentaciones

async function categoriaExiste(trx: Trx, id: number): Promise<void> {
  if (!(await trx.selectFrom('categoria').select('id').where('id', '=', id).executeTakeFirst())) {
    throw new ErrorNegocio(422, 'CATEGORIA_INEXISTENTE', 'La categoría elegida no existe.', { campo: 'categoriaId' });
  }
}

const datosProducto = (p: Producto) => ({
  categoria_id: p.categoriaId,
  nombre: p.nombre,
  descripcion: p.descripcion,
  sector: p.sector,
  es_tirada: p.esTirada ? 1 : 0,
  activo: p.activo ? 1 : 0,
});

export async function crearProducto(db: Db, autor: Autor, p: Producto): Promise<number> {
  return db.transaction().execute(async (trx) => {
    await categoriaExiste(trx, p.categoriaId);
    const r = await trx.insertInto('producto').values({ ...datosProducto(p), disponible: 1, foto_id: null }).executeTakeFirstOrThrow();
    const id = Number(r.insertId);
    // Una presentación nueva que se agregó y se dio de baja antes de guardar no se guarda (D-5).
    const nuevas = p.presentaciones.filter((x) => x.activa);
    if (nuevas.length) {
      await trx
        .insertInto('presentacion')
        .values(
          nuevas.map((x, i) => ({
            producto_id: id,
            nombre: x.nombre,
            precio_centavos: x.precioCentavos,
            volumen_ml: p.esTirada ? x.volumenMl : null,
            orden: i + 1,
            activa: 1,
            disponible: 1,
            es_growler: p.esTirada && x.esGrowler ? 1 : 0,
          })),
        )
        .execute();
    }
    await auditar(trx, autor, {
      operacion: 'ALTA_PRODUCTO',
      entidad: 'producto',
      entidadId: id,
      despues: { ...datosProducto(p), presentaciones: nuevas.map((x) => ({ nombre: x.nombre, precio_centavos: x.precioCentavos, volumen_ml: x.volumenMl, ...(x.esGrowler ? { es_growler: 1 } : {}) })) },
    });
    await nuevaVersionCarta(trx);
    return id;
  });
}

/**
 * Modifica un producto y sus presentaciones (CU-04). Las presentaciones
 * guardadas se dan de baja, no se borran (RN-15, D-5); las que no vienen en
 * la lista quedan como están. Un cambio de precio rige para los pedidos
 * futuros (RN-06): los ítems ya pedidos tienen su precio congelado.
 */
export async function editarProducto(db: Db, autor: Autor, id: number, p: Producto): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const actual = await trx.selectFrom('producto').selectAll().where('id', '=', id).forUpdate().executeTakeFirst();
    if (!actual) throw noEncontrado('el producto');
    await categoriaExiste(trx, p.categoriaId);
    const existentes = await trx.selectFrom('presentacion').selectAll().where('producto_id', '=', id).orderBy('orden').forUpdate().execute();

    for (const x of p.presentaciones) {
      if (x.id && !existentes.some((e) => e.id === x.id)) {
        throw new ErrorNegocio(422, 'PRESENTACION_AJENA', 'Una de las presentaciones no es de este producto.');
      }
    }
    // Las que no vienen en la lista también cuentan para la regla de CU-04 3a y 4a.
    const resultado = existentes.map((e) => {
      const x = p.presentaciones.find((y) => y.id === e.id);
      return x ? { activa: x.activa, volumenMl: x.volumenMl } : { activa: e.activa === 1, volumenMl: e.volumen_ml };
    });
    const nuevas = p.presentaciones.filter((x) => !x.id && x.activa);
    const activas = [...resultado.filter((r) => r.activa), ...nuevas];
    if (p.activo && activas.length === 0) {
      throw new ErrorNegocio(422, 'PRODUCTO_SIN_PRESENTACIONES', 'Para que esté activo necesita al menos una presentación.', { campo: 'activo' });
    }
    if (p.esTirada && activas.some((r) => !r.volumenMl)) {
      throw new ErrorNegocio(422, 'TIRADA_SIN_VOLUMEN', 'Falta el volumen en ml de alguna presentación: es cerveza tirada.');
    }

    await trx.updateTable('producto').set(datosProducto(p)).where('id', '=', id).execute();
    const cambiosPres: Record<string, unknown>[] = [];
    for (const x of p.presentaciones.filter((y) => y.id)) {
      const e = existentes.find((y) => y.id === x.id)!;
      // RF-CAR-08: sin el dato, la marca queda como estaba; un producto que deja de ser tirada no tiene growlers.
      const growler = p.esTirada ? (x.esGrowler ?? e.es_growler === 1) : false;
      const nuevo = { nombre: x.nombre, precio_centavos: x.precioCentavos, volumen_ml: p.esTirada ? x.volumenMl : null, activa: x.activa ? 1 : 0, es_growler: growler ? 1 : 0 };
      const d = diferencias({ nombre: e.nombre, precio_centavos: e.precio_centavos, volumen_ml: e.volumen_ml, activa: e.activa, es_growler: e.es_growler }, nuevo);
      if (Object.keys(d.despues).length > 0) {
        await trx.updateTable('presentacion').set(nuevo).where('id', '=', e.id).execute();
        cambiosPres.push({ id: e.id, antes: d.antes, despues: d.despues });
      }
    }
    // Las que no vienen en la lista y son growler dejan de serlo si el producto deja de ser tirada.
    if (!p.esTirada) {
      const sueltas = existentes.filter((e) => e.es_growler === 1 && !p.presentaciones.some((x) => x.id === e.id)).map((e) => e.id);
      if (sueltas.length) await trx.updateTable('presentacion').set({ es_growler: 0 }).where('id', 'in', sueltas).execute();
    }
    let orden = existentes.reduce((m, e) => Math.max(m, e.orden), 0);
    for (const x of nuevas) {
      const r = await trx
        .insertInto('presentacion')
        .values({ producto_id: id, nombre: x.nombre, precio_centavos: x.precioCentavos, volumen_ml: p.esTirada ? x.volumenMl : null, orden: ++orden, activa: 1, disponible: 1, es_growler: p.esTirada && x.esGrowler ? 1 : 0 })
        .executeTakeFirstOrThrow();
      cambiosPres.push({ id: Number(r.insertId), alta: { nombre: x.nombre, precio_centavos: x.precioCentavos, volumen_ml: x.volumenMl } });
    }

    const d = diferencias(
      { categoria_id: actual.categoria_id, nombre: actual.nombre, descripcion: actual.descripcion, sector: actual.sector, es_tirada: actual.es_tirada, activo: actual.activo },
      datosProducto(p),
    );
    if (Object.keys(d.despues).length > 0 || cambiosPres.length > 0) {
      const precios = cambiosPres.some((c) => (c.despues as Record<string, unknown> | undefined)?.precio_centavos !== undefined);
      await auditar(trx, autor, {
        operacion: precios ? 'CAMBIO_PRECIO' : 'EDICION_PRODUCTO',
        entidad: 'producto',
        entidadId: id,
        antes: d.antes,
        despues: { ...d.despues, ...(cambiosPres.length ? { presentaciones: cambiosPres } : {}) },
      });
      await nuevaVersionCarta(trx);
    }
  });
}

// ---------------------------------------------------------------- Disponibilidad (CU-05)

function exigirSector(rol: Rol, sector: 'BARRA' | 'COCINA'): void {
  const propio = sectorDeRol(rol);
  if (propio && propio !== sector) {
    throw new ErrorNegocio(403, 'SECTOR_AJENO', `Solo podés cambiar lo que se prepara en ${propio === 'BARRA' ? 'la barra' : 'la cocina'}.`);
  }
}

/**
 * Marca un producto entero como disponible o agotado (DV-02: solo su propia
 * marca). Se manda el valor, no "invertir": así dos toques a la vez no se
 * anulan entre sí, y "Deshacer" es mandar el valor anterior (05 §6.3).
 */
export async function marcarProducto(db: Db, autor: Autor & { rolActivo: Rol }, id: number, disponible: boolean): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const p = await trx.selectFrom('producto').select(['id', 'sector', 'disponible', 'nombre']).where('id', '=', id).forUpdate().executeTakeFirst();
    if (!p) throw noEncontrado('el producto');
    exigirSector(autor.rolActivo, p.sector);
    if ((p.disponible === 1) === disponible) return;
    await trx.updateTable('producto').set({ disponible: disponible ? 1 : 0 }).where('id', '=', id).execute();
    await auditar(trx, autor, { operacion: 'CAMBIO_DISPONIBILIDAD', entidad: 'producto', entidadId: id, antes: { disponible: !disponible }, despues: { disponible } });
    await nuevaVersionCarta(trx);
  });
}

export async function marcarPresentacion(db: Db, autor: Autor & { rolActivo: Rol }, id: number, disponible: boolean): Promise<void> {
  await db.transaction().execute(async (trx) => {
    const p = await trx
      .selectFrom('presentacion')
      .innerJoin('producto', 'producto.id', 'presentacion.producto_id')
      .select(['presentacion.id', 'presentacion.disponible', 'producto.sector'])
      .where('presentacion.id', '=', id)
      .forUpdate()
      .executeTakeFirst();
    if (!p) throw noEncontrado('la presentación');
    exigirSector(autor.rolActivo, p.sector);
    if ((p.disponible === 1) === disponible) return;
    await trx.updateTable('presentacion').set({ disponible: disponible ? 1 : 0 }).where('id', '=', id).execute();
    await auditar(trx, autor, { operacion: 'CAMBIO_DISPONIBILIDAD', entidad: 'presentacion', entidadId: id, antes: { disponible: !disponible }, despues: { disponible } });
    await nuevaVersionCarta(trx);
  });
}
