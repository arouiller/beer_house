import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import type { CartaGerente, CategoriaCarta, EstadoSesion, ProductoCarta } from '../../../shared/api.js';
import { productoAgotado, type DatosProducto, type Sector } from '../../../shared/carta.js';
import { formatearImporte, importeParaEditar, leerImporte } from '../../../shared/importes.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useCarta, useCrearCategoria, useCrearProducto, useEditarCategoria, useEditarProducto, useMarcarProducto, useMoverCategoria } from '../../api/carta.js';
import { useAviso } from '../../componentes/Aviso.js';
import { Cabecera, SubnavAdministracion } from '../../componentes/Cabecera.js';

/** CU-04 Gestionar carta (prototipos 2, Carta). Solo Gerente. */
export function Carta({ sesion }: { sesion: EstadoSesion }) {
  const { data, isPending, isError, error } = useCarta();
  const avisar = useAviso();
  const mover = useMoverCategoria();
  const marcar = useMarcarProducto();
  const [catSel, setCatSel] = useState<number | null>(null);
  const [verCats, setVerCats] = useState(false);
  const [editorProducto, setEditorProducto] = useState<ProductoCarta | 'nuevo' | null>(null);
  const [editorCategoria, setEditorCategoria] = useState<CategoriaCarta | 'nueva' | null>(null);

  const categorias = data?.categorias ?? [];
  const productos = data?.productos ?? [];
  const cat = categorias.find((c) => c.id === catSel) ?? categorias[0] ?? null;
  const enCat = cat ? productos.filter((p) => p.categoriaId === cat.id) : [];

  return (
    <>
      <Cabecera sesion={sesion} titulo="Carta" subnav={<SubnavAdministracion />} />
      <main className="pagina">
        <div className="encabezado">
          <div>
            <h1 className="titulo">Carta</h1>
            <p className="bajada">Lo que se guarda acá se ve en la toma de pedidos al actualizar, y en la carta QR al abrirla.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link className="btn-gris" to="/disponibilidad" style={{ textDecoration: 'none' }}>
              Disponibilidad
            </Link>
            <a className="btn-gris" href="/carta" target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>
              Ver carta QR
            </a>
          </div>
        </div>

        {isPending && <p className="cargando">Cargando…</p>}
        {isError && <p className="nota peligro">{error.message}</p>}

        {data && categorias.length === 0 && (
          <div className="card grupo" style={{ alignItems: 'flex-start' }}>
            <h2 className="titulo">Empezá por una categoría</h2>
            <p className="suave" style={{ margin: 0 }}>
              Por ejemplo: Cervezas tiradas, Otras bebidas, Hamburguesas. Después agregás los productos de cada una.
            </p>
            <button type="button" className="btn" onClick={() => setEditorCategoria('nueva')}>
              + Categoría
            </button>
          </div>
        )}

        {cat && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
            <div className="solo-cel chips-scroll" role="group" aria-label="Categoría" style={{ flex: '1 1 100%', minWidth: 0 }}>
              {categorias.map((c) => (
                <button key={c.id} type="button" aria-pressed={c.id === cat.id} onClick={() => setCatSel(c.id)}>
                  {c.nombre}
                </button>
              ))}
              <button type="button" onClick={() => setVerCats(true)}>
                Ordenar y editar…
              </button>
            </div>

            <aside className={`card cats-panel${verCats ? ' abierta' : ''}`} style={{ flex: '1 1 300px', maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 10 }} aria-labelledby="cat-titulo">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <h2 id="cat-titulo" style={{ margin: 0, fontSize: 17 }}>
                  Categorías
                </h2>
                <button type="button" className="btn-texto" onClick={() => setEditorCategoria('nueva')}>
                  + Categoría
                </button>
                <button type="button" className="btn-gris solo-cel" onClick={() => setVerCats(false)}>
                  Listo
                </button>
              </div>
              <p className="suave chico" style={{ margin: 0 }}>
                En este orden aparecen en la carta y en la toma de pedidos.
              </p>
              <div className="lista" style={{ gap: 6 }}>
                {categorias.map((c, i) => {
                  const n = productos.filter((p) => p.categoriaId === c.id && p.activo).length;
                  return (
                    <div key={c.id} className={`fila compacta${c.id === cat.id ? ' elegida' : ''}${c.activa ? '' : ' apagada'}`}>
                      <button type="button" className="boton-plano" style={{ gap: 2 }} aria-pressed={c.id === cat.id} onClick={() => setCatSel(c.id)}>
                        <span style={{ fontWeight: 700 }}>{c.nombre}</span>
                        <span className="suave chico">
                          {n === 1 ? '1 activo' : `${n} activos`}
                          {c.activa ? '' : ' · inactiva'}
                        </span>
                      </button>
                      <button type="button" className="btn-icono" aria-label={`Subir ${c.nombre}`} disabled={i === 0 || mover.isPending} onClick={() => mover.mutate({ id: c.id, direccion: 'subir' })}>
                        ▲
                      </button>
                      <button
                        type="button"
                        className="btn-icono"
                        aria-label={`Bajar ${c.nombre}`}
                        disabled={i === categorias.length - 1 || mover.isPending}
                        onClick={() => mover.mutate({ id: c.id, direccion: 'bajar' })}
                      >
                        ▼
                      </button>
                      <button type="button" className="btn-icono" aria-label={`Editar ${c.nombre}`} onClick={() => setEditorCategoria(c)}>
                        ✎
                      </button>
                    </div>
                  );
                })}
              </div>
            </aside>

            <section style={{ flex: '999 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }} aria-labelledby="prod-titulo">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <h2 className="titulo" id="prod-titulo">
                  {cat.nombre}
                </h2>
                <button type="button" className="btn" onClick={() => setEditorProducto('nuevo')}>
                  + Producto
                </button>
              </div>
              {!cat.activa && (
                <p className="nota" style={{ margin: 0 }}>
                  Categoría inactiva: ni ella ni sus productos se ven en la carta QR ni en la toma de pedidos.
                </p>
              )}
              <div className="lista">
                {enCat.map((p) => (
                  <FilaProducto
                    key={p.id}
                    producto={p}
                    onAbrir={() => setEditorProducto(p)}
                    onDisponible={() =>
                      marcar.mutate(
                        { id: p.id, disponible: !p.disponible },
                        {
                          onSuccess: () => avisar(p.disponible ? `${p.nombre} quedó agotado: ya no se puede pedir.` : `${p.nombre} vuelve a estar disponible.`),
                          onError: (e) => avisar(e.message),
                        },
                      )
                    }
                  />
                ))}
                {enCat.length === 0 && (
                  <p className="suave" style={{ margin: '8px 0' }}>
                    Todavía no hay productos en esta categoría.
                  </p>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {editorProducto && data && cat && (
        <EditorProducto
          carta={data}
          producto={editorProducto === 'nuevo' ? null : editorProducto}
          categoriaId={cat.id}
          onCerrar={() => setEditorProducto(null)}
          onGuardado={(catId, texto) => {
            setEditorProducto(null);
            setCatSel(catId);
            avisar(texto);
          }}
        />
      )}
      {editorCategoria && (
        <EditorCategoria
          categoria={editorCategoria === 'nueva' ? null : editorCategoria}
          onCerrar={() => setEditorCategoria(null)}
          onGuardada={(id, texto) => {
            setEditorCategoria(null);
            setCatSel(id);
            avisar(texto);
          }}
        />
      )}
    </>
  );
}

function FilaProducto({ producto: p, onAbrir, onDisponible }: { producto: ProductoCarta; onAbrir: () => void; onDisponible: () => void }) {
  const activas = p.presentaciones.filter((r) => r.activa);
  const agotado = p.activo && productoAgotado(p, p.presentaciones);
  return (
    <div className={`fila${p.activo ? '' : ' apagada'}`} style={{ cursor: 'default', alignItems: 'flex-start' }}>
      <button type="button" className="boton-plano" onClick={onAbrir} aria-label={`Editar ${p.nombre}`}>
        <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px' }}>
          <span className="nombre">{p.nombre}</span>
          <span className="chips">
            {p.esTirada && <span className="chip acento">Tirada</span>}
            <span className="chip">{p.sector === 'BARRA' ? 'Barra' : 'Cocina'}</span>
            {!p.activo && <span className="chip borde">Inactivo</span>}
            {agotado && <span className="chip peligro">Agotado por hoy</span>}
          </span>
        </span>
        {p.descripcion && <span className="suave chico">{p.descripcion}</span>}
        <span style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2 }}>
          {activas.map((r) => (
            <span key={r.id} className={`pres-linea${!p.disponible || !r.disponible ? ' agotada' : ''}`}>
              <span>
                {r.nombre}
                {p.esTirada && r.volumenMl ? ` · ${r.volumenMl} ml` : ''}
                {p.esTirada && r.esGrowler && (
                  <>
                    {' · '}
                    <span className="chip acento">growler</span>
                  </>
                )}
                {p.disponible && !r.disponible && (
                  <>
                    {' · '}
                    <span className="chip peligro">agotada</span>
                  </>
                )}
              </span>
              <span style={{ fontWeight: 700 }}>{formatearImporte(r.precioCentavos)}</span>
            </span>
          ))}
          {activas.length === 0 && <span className="error-msj">Sin presentaciones</span>}
        </span>
      </button>
      {p.activo && (
        <label className="switch" style={{ flexShrink: 0, flexDirection: 'column', gap: 4, minHeight: 0, fontSize: 12, color: 'var(--suave)' }}>
          <input type="checkbox" checked={p.disponible} onChange={onDisponible} aria-label={`${p.nombre}: disponible`} />
          <span className="pista" />
          <span>{p.disponible ? 'Disponible' : 'Agotado'}</span>
        </label>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Editor de producto

/** `esGrowler`: RF-CAR-08, se marca en la de 2 litros de una cerveza tirada. */
type FilaPres = { id?: number; nombre: string; precio: string; ml: string; activa: boolean; precioAnterior: number | null; esGrowler?: boolean };

/** Valores sugeridos para un producto nuevo, según su categoría (prototipos 2, §2.2). */
function sugerencia(carta: CartaGerente, categoriaId: number): { sector: Sector; esTirada: boolean } {
  const ps = carta.productos.filter((p) => p.categoriaId === categoriaId);
  if (ps.length === 0) return { sector: 'COCINA', esTirada: false };
  const barra = ps.filter((p) => p.sector === 'BARRA').length;
  return { sector: barra * 2 >= ps.length ? 'BARRA' : 'COCINA', esTirada: ps.every((p) => p.esTirada) };
}

/**
 * Precarga de una cerveza tirada nueva (pedido del dueño, decisión 32): Pinta
 * y 1/2 pinta, con el volumen de la pinta estadounidense (473,176 ml y
 * 236,588 ml), redondeado al mililitro. El gerente carga los precios y puede
 * cambiar o quitar cualquiera de las dos.
 */
const PRESENTACIONES_TIRADA: FilaPres[] = [
  { nombre: 'Pinta', precio: '0', ml: '473', activa: true, precioAnterior: null },
  { nombre: '1/2 pinta', precio: '0', ml: '237', activa: true, precioAnterior: null },
];
const PRESENTACION_SIMPLE: FilaPres[] = [{ nombre: 'Unidad', precio: '0', ml: '0', activa: true, precioAnterior: null }];
/** Las filas siguen como vinieron precargadas: no hay nada escrito que se pierda al cambiarlas. */
const sinTocar = (filas: FilaPres[]) =>
  [PRESENTACIONES_TIRADA, PRESENTACION_SIMPLE].some((p) => p.length === filas.length && p.every((x, i) => x.nombre === filas[i]!.nombre && x.ml === filas[i]!.ml && filas[i]!.precio === '0' && !filas[i]!.id));

function leerMl(t: string): number | null {
  return /^\d+$/.test(t.trim()) && Number(t) > 0 ? Number(t) : null;
}

function EditorProducto({
  carta,
  producto,
  categoriaId,
  onCerrar,
  onGuardado,
}: {
  carta: CartaGerente;
  producto: ProductoCarta | null;
  categoriaId: number;
  onCerrar: () => void;
  onGuardado: (categoriaId: number, texto: string) => void;
}) {
  const crear = useCrearProducto();
  const editar = useEditarProducto();
  const inicial = producto ? null : sugerencia(carta, categoriaId);
  const [nombre, setNombre] = useState(producto?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? '');
  const [catId, setCatId] = useState(producto?.categoriaId ?? categoriaId);
  const [sector, setSector] = useState<Sector>(producto?.sector ?? inicial!.sector);
  const [esTirada, setEsTirada] = useState(producto?.esTirada ?? inicial!.esTirada);
  const [activo, setActivo] = useState(producto?.activo ?? true);
  const [pres, setPres] = useState<FilaPres[]>(
    producto
      ? producto.presentaciones.map((r) => ({ id: r.id, nombre: r.nombre, precio: importeParaEditar(r.precioCentavos), ml: r.volumenMl ? String(r.volumenMl) : '0', activa: r.activa, precioAnterior: r.precioCentavos, esGrowler: r.esGrowler }))
      : inicial!.esTirada
        ? PRESENTACIONES_TIRADA
        : PRESENTACION_SIMPLE,
  );
  const [intentado, setIntentado] = useState(false);
  const [errorServidor, setErrorServidor] = useState<ErrorDeApi | null>(null);

  const actualizar = (i: number, cambio: Partial<FilaPres>) => setPres(pres.map((r, j) => (j === i ? { ...r, ...cambio } : r)));

  // Mismas reglas que el servidor (src/shared/carta.ts), para avisar junto a cada campo.
  const vistos = new Set<string>();
  const erroresFila = pres.map((r) => {
    if (!r.activa) return '';
    const k = r.nombre.trim().toLowerCase();
    if (!k) return 'Falta el nombre.';
    if (vistos.has(k)) return 'Ya hay otra presentación con ese nombre.';
    vistos.add(k);
    if (!r.precio.trim()) return 'Falta el precio.';
    const precio = leerImporte(r.precio);
    // Pedido de valores en 0: el precio arranca en 0 y con 0 no se guarda (decisión 7 del avance).
    if (precio === 0) return 'Poné el precio. Para regalar algo, usá un descuento al cobrar.';
    if (precio === null || precio < 0) return 'Precio no válido. Ejemplos: 4500 o 4500,50.';
    if (esTirada && Number(r.ml.trim()) === 0) return 'La cerveza tirada necesita el volumen.';
    if (esTirada && leerMl(r.ml) === null) return 'Volumen no válido: los ml van sin coma, por ejemplo 473.';
    return '';
  });
  const errorNombre = nombre.trim() ? '' : 'Falta el nombre.';
  const errorActivo = activo && pres.filter((r) => r.activa).length === 0 ? 'Para que esté activo necesita al menos una presentación.' : '';
  const hayErrores = !!errorNombre || !!errorActivo || erroresFila.some(Boolean);
  const campos = errorServidor?.campos() ?? {};
  const ver = (local: string, campo: string) => (intentado && local) || campos[campo] || '';

  const cambiosPrecio = pres.map((r) => {
    if (!r.id || r.precioAnterior === null || !r.activa) return '';
    const n = leerImporte(r.precio);
    return n !== null && n > 0 && n !== r.precioAnterior ? `${formatearImporte(r.precioAnterior)} → ${formatearImporte(n)}` : '';
  });
  const hayCambioPrecio = cambiosPrecio.some(Boolean);
  const cambioSector = producto && producto.sector !== sector;
  const ocupado = crear.isPending || editar.isPending;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setIntentado(true);
    setErrorServidor(null);
    if (hayErrores) return;
    const datos: DatosProducto = {
      categoriaId: catId,
      nombre: nombre.trim(),
      descripcion: descripcion.trim() || null,
      sector,
      esTirada,
      activo,
      presentaciones: pres.map((r) => ({
        ...(r.id ? { id: r.id } : {}),
        nombre: r.nombre.trim(),
        // Una dada de baja conserva su precio guardado.
        precioCentavos: r.activa ? leerImporte(r.precio)! : (r.precioAnterior ?? leerImporte(r.precio) ?? 1),
        volumenMl: esTirada ? leerMl(r.ml) : null,
        activa: r.activa,
        // Decisión 62: si deja de ser tirada, sus presentaciones dejan de ser growlers.
        esGrowler: esTirada ? !!r.esGrowler : false,
      })),
    };
    const texto = hayCambioPrecio ? 'Guardado. Los precios nuevos rigen para lo que se pida desde ahora.' : producto ? 'Cambios guardados.' : `${datos.nombre} quedó en la carta.`;
    const alFallar = (err: Error) => setErrorServidor(err instanceof ErrorDeApi ? err : null);
    if (producto) editar.mutate({ id: producto.id, ...datos }, { onSuccess: () => onGuardado(catId, texto), onError: alFallar });
    else crear.mutate(datos, { onSuccess: () => onGuardado(catId, texto), onError: alFallar });
  };

  const columnas = esTirada ? 'minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, .9fr)' : 'minmax(0, 1.6fr) minmax(0, 1fr)';
  const errorGeneral = errorServidor && Object.keys(campos).length === 0 ? errorServidor.message : null;

  return (
    <div className="velo">
      <section className="panel" role="dialog" aria-modal="true" aria-labelledby="panel-titulo">
        <div className="panel-cab">
          <h2 className="titulo crece" id="panel-titulo">
            {producto ? nombre || 'Producto' : 'Nuevo producto'}
          </h2>
          <button type="button" className="btn-icono" aria-label="Cerrar" onClick={onCerrar}>
            ×
          </button>
        </div>
        <form id="form-producto" className="panel-cuerpo" onSubmit={guardar} noValidate>
          <div className="campo">
            <label htmlFor="p-nombre">Nombre</label>
            <input
              id="p-nombre"
              className={`input${ver(errorNombre, 'nombre') ? ' error' : ''}`}
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej.: Golden Ale"
              autoComplete="off"
              aria-describedby={ver(errorNombre, 'nombre') ? 'p-nombre-e' : undefined}
            />
            {ver(errorNombre, 'nombre') && (
              <span className="error-msj" id="p-nombre-e">
                {ver(errorNombre, 'nombre')}
              </span>
            )}
          </div>

          <div className="campo">
            <label htmlFor="p-desc">Descripción</label>
            <span className="ayuda">Opcional. Se ve en la carta QR.</span>
            <textarea id="p-desc" className="input" rows={2} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej.: Rubia, liviana y fresca." />
          </div>

          <div className="campo">
            <label htmlFor="p-cat">Categoría</label>
            <select id="p-cat" className="input" value={catId} onChange={(e) => setCatId(Number(e.target.value))}>
              {carta.categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                  {c.activa ? '' : ' (inactiva)'}
                </option>
              ))}
            </select>
          </div>

          <div className="campo" role="group" aria-labelledby="sector-t">
            <span id="sector-t">Se prepara en</span>
            <div className="seg ancho">
              <button type="button" aria-pressed={sector === 'BARRA'} onClick={() => setSector('BARRA')}>
                Barra
              </button>
              <button type="button" aria-pressed={sector === 'COCINA'} onClick={() => setSector('COCINA')}>
                Cocina
              </button>
            </div>
            <span className="ayuda">Define a qué comanda va cuando lo piden.</span>
            {cambioSector && (
              <span className="ayuda" style={{ color: '#FFC56B' }}>
                Lo que ya está pedido sigue en la comanda donde está. El cambio rige para los pedidos nuevos.
              </span>
            )}
          </div>

          <label className="switch">
            <input
              type="checkbox"
              checked={esTirada}
              onChange={() => {
                // En un producto nuevo, con las presentaciones todavía sin tocar, se cambia la precarga.
                if (!producto && sinTocar(pres)) setPres(esTirada ? PRESENTACION_SIMPLE : PRESENTACIONES_TIRADA);
                setEsTirada(!esTirada);
              }}
            />
            <span className="pista" />
            <span>
              Es cerveza tirada
              <small>Cada presentación lleva su volumen en ml, para el reporte de litros. Marcá “Growler” en la de 2 litros: es la que se vende en el mostrador y pregunta por el envase.</small>
            </span>
          </label>
          {!esTirada && pres.some((r) => r.esGrowler) && (
            <p className="nota acento" style={{ margin: 0 }}>
              Si deja de ser cerveza tirada, sus presentaciones dejan de ser growlers y no se pueden vender en el mostrador.
            </p>
          )}

          <div className="campo" role="group" aria-labelledby="pres-t">
            <span id="pres-t">Presentaciones</span>
            <span className="ayuda">
              Con una sola, el mozo no la elige y la carta muestra solo el precio. El precio va en pesos; si hace falta, con centavos después de una coma.
            </span>
            <div style={{ display: 'grid', gap: 8, gridTemplateColumns: columnas }} className="suave chico" aria-hidden="true">
              <span>Nombre</span>
              <span>Precio</span>
              {esTirada && <span>Volumen</span>}
            </div>
            {pres.map((r, i) => {
              const err = ver(erroresFila[i] ?? '', `presentaciones.${i}.nombre`) || campos[`presentaciones.${i}.precioCentavos`] || campos[`presentaciones.${i}.volumenMl`] || '';
              const baja = !r.activa;
              return (
                <div key={r.id ?? `n${i}`} className={`pres-fila${baja ? ' baja' : ''}`}>
                  <div style={{ display: 'grid', gap: 8, gridTemplateColumns: columnas }}>
                    <input
                      className={`input${err && /nombre/.test(err) ? ' error' : ''}`}
                      type="text"
                      aria-label="Nombre de la presentación"
                      value={r.nombre}
                      onChange={(e) => actualizar(i, { nombre: e.target.value })}
                      placeholder="Ej.: Pinta"
                      disabled={baja}
                    />
                    <div className="prefijo">
                      <span>$</span>
                      <input
                        className={`input${err && /recio/.test(err) ? ' error' : ''}`}
                        type="text"
                        inputMode="decimal"
                        aria-label="Precio"
                        value={r.precio}
                        onChange={(e) => actualizar(i, { precio: e.target.value })}
                        disabled={baja}
                      />
                    </div>
                    {esTirada && (
                      <div className="sufijo">
                        <input
                          className={`input${err && /ml|olumen/.test(err) ? ' error' : ''}`}
                          type="text"
                          inputMode="numeric"
                          data-numero
                          aria-label="Volumen en mililitros"
                          value={r.ml}
                          onChange={(e) => actualizar(i, { ml: e.target.value })}
                          disabled={baja}
                        />
                        <span>ml</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {err && <span className="error-msj">{err}</span>}
                    {cambiosPrecio[i] && <span className="chip acento">{cambiosPrecio[i]}</span>}
                    {esTirada && (
                      <label className="marca-growler">
                        <input type="checkbox" checked={!!r.esGrowler} disabled={baja} onChange={(e) => actualizar(i, { esGrowler: e.target.checked })} aria-label={`${r.nombre || 'Presentación'}: growler`} />
                        Growler
                      </label>
                    )}
                    {baja && <span className="chip borde">Dada de baja: no se ve ni se puede pedir</span>}
                    <button
                      type="button"
                      className="btn-texto"
                      style={{ marginLeft: 'auto', minHeight: 36 }}
                      onClick={() => {
                        if (!r.id) setPres(pres.filter((_, j) => j !== i));
                        else actualizar(i, baja ? { activa: true } : { activa: false, precio: r.precioAnterior !== null ? importeParaEditar(r.precioAnterior) : r.precio });
                      }}
                    >
                      {!r.id ? 'Quitar' : baja ? 'Reactivar' : 'Dar de baja'}
                    </button>
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              className="btn-gris"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => setPres([...pres, { nombre: '', precio: '0', ml: '0', activa: true, precioAnterior: null }])}
            >
              + Agregar presentación
            </button>
          </div>

          {hayCambioPrecio && (
            <p className="nota acento" style={{ margin: 0 }}>
              Los precios nuevos rigen para lo que se pida desde que guardes. Lo que ya está pedido conserva el precio con que se pidió.
            </p>
          )}

          <div className="separador" />
          <label className="switch">
            <input type="checkbox" checked={activo} onChange={() => setActivo(!activo)} />
            <span className="pista" />
            <span>
              Activo<small>Se ve en la carta QR y en la toma de pedidos. Si lo desactivás, deja de verse pero queda en el historial.</small>
            </span>
          </label>
          {ver(errorActivo, 'activo') && <span className="error-msj">{ver(errorActivo, 'activo')}</span>}
          {errorGeneral && (
            <p className="nota peligro" role="alert" style={{ margin: 0 }}>
              {errorGeneral}
            </p>
          )}
        </form>
        <div className="panel-pie">
          <button type="submit" form="form-producto" className="btn" disabled={ocupado}>
            {producto ? 'Guardar cambios' : 'Agregar a la carta'}
          </button>
          <button type="button" className="btn-gris" onClick={onCerrar}>
            Cancelar
          </button>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- Editor de categoría

function EditorCategoria({ categoria, onCerrar, onGuardada }: { categoria: CategoriaCarta | null; onCerrar: () => void; onGuardada: (id: number, texto: string) => void }) {
  const crear = useCrearCategoria();
  const editar = useEditarCategoria();
  const [nombre, setNombre] = useState(categoria?.nombre ?? '');
  const [activa, setActiva] = useState(categoria?.activa ?? true);
  const [intentado, setIntentado] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const errorLocal = nombre.trim() ? '' : 'Falta el nombre.';
  const error = (intentado && errorLocal) || errorServidor;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setIntentado(true);
    setErrorServidor(null);
    if (errorLocal) return;
    const datos = { nombre: nombre.trim(), activa };
    const alFallar = (err: Error) => setErrorServidor(err.message);
    if (categoria) editar.mutate({ id: categoria.id, ...datos }, { onSuccess: () => onGuardada(categoria.id, 'Categoría guardada.'), onError: alFallar });
    else crear.mutate(datos, { onSuccess: (r) => onGuardada(r.id, 'Categoría agregada al final. Movela con las flechas.'), onError: alFallar });
  };

  return (
    <div className="dialogo-centro">
      <form className="dialogo" role="dialog" aria-modal="true" aria-labelledby="cat-dlg" onSubmit={guardar} noValidate>
        <h2 className="titulo" id="cat-dlg">
          {categoria ? 'Editar categoría' : 'Nueva categoría'}
        </h2>
        <div className="campo">
          <label htmlFor="c-nombre">Nombre</label>
          <input id="c-nombre" className={`input${error ? ' error' : ''}`} type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Pizzas" autoComplete="off" />
          {error && <span className="error-msj">{error}</span>}
        </div>
        <label className="switch">
          <input type="checkbox" checked={activa} onChange={() => setActiva(!activa)} />
          <span className="pista" />
          <span>
            Activa<small>Si la desactivás, ni ella ni sus productos se ven en la carta ni en los pedidos.</small>
          </span>
        </label>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="submit" className="btn" style={{ flex: 1 }} disabled={crear.isPending || editar.isPending}>
            Guardar
          </button>
          <button type="button" className="btn-gris" onClick={onCerrar}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
