import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { Disponibilidad as DatosDisponibilidad, EstadoSesion } from '../../../shared/api.js';
import { productoAgotado } from '../../../shared/carta.js';
import { INICIO_ROL, NOMBRE_ROL } from '../../../shared/permisos.js';
import { useDisponibilidad, useMarcarPresentacion, useMarcarProducto } from '../../api/carta.js';
import { inicial, primerNombre } from '../../componentes/MenuUsuario.js';

type Producto = DatosDisponibilidad['productos'][number];
type Cambio = { tipo: 'producto' | 'presentacion'; id: number; anterior: boolean; texto: string };

/**
 * CU-05 Cambiar disponibilidad (prototipos 2, Disponibilidad). Pensada para la
 * tablet de comandas. El Mozo ve solo la barra y el Cocinero solo la cocina (CU-05 2a, P-19).
 *
 * Cada toque se guarda en el momento y queda auditado. "Deshacer", durante
 * 6 segundos, manda el valor anterior: es otra operación, también auditada
 * (05 §6.3). Lo agotado sigue así hasta que alguien lo habilita (D-3).
 */
export function Disponibilidad({ sesion }: { sesion: EstadoSesion }) {
  const navegar = useNavigate();
  const { data, isPending, isError, error } = useDisponibilidad();
  const marcarProducto = useMarcarProducto();
  const marcarPresentacion = useMarcarPresentacion();
  const [busqueda, setBusqueda] = useState('');
  const [soloAgotados, setSoloAgotados] = useState(false);
  const [ultimo, setUltimo] = useState<Cambio | null>(null);
  const [falla, setFalla] = useState<string | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(temporizador.current), []);

  const rol = sesion.rolActivo!;
  const volver = rol === 'GERENTE' ? { a: '/admin/carta', texto: 'Carta' } : { a: INICIO_ROL[rol], texto: rol === 'MOZO' ? 'Mesas y barra' : 'Comanda' };

  const avisar = (c: Cambio) => {
    clearTimeout(temporizador.current);
    setUltimo(c);
    temporizador.current = setTimeout(() => setUltimo(null), 6000);
  };
  const alFallar = (e: Error) => setFalla(e.message);

  const cambiarProducto = (p: Producto) => {
    const nuevo = !p.disponible;
    setFalla(null);
    marcarProducto.mutate(
      { id: p.id, disponible: nuevo },
      {
        onSuccess: () => avisar({ tipo: 'producto', id: p.id, anterior: p.disponible, texto: `${p.nombre}${nuevo ? ': disponible de nuevo.' : ': agotado. Ya no se puede pedir.'}` }),
        onError: alFallar,
      },
    );
  };

  const cambiarPresentacion = (p: Producto, r: Producto['presentaciones'][number]) => {
    const nuevo = !r.disponible;
    const quedan = p.presentaciones.some((x) => (x.id === r.id ? nuevo : x.disponible));
    setFalla(null);
    marcarPresentacion.mutate(
      { id: r.id, disponible: nuevo },
      {
        onSuccess: () =>
          avisar({
            tipo: 'presentacion',
            id: r.id,
            anterior: r.disponible,
            texto: `${p.nombre}, ${r.nombre.toLowerCase()}${nuevo ? ': disponible de nuevo.' : ': agotada.'}${quedan ? '' : ' No queda ninguna: no se puede pedir.'}`,
          }),
        onError: alFallar,
      },
    );
  };

  const deshacer = () => {
    if (!ultimo) return;
    clearTimeout(temporizador.current);
    const mut = ultimo.tipo === 'producto' ? marcarProducto : marcarPresentacion;
    mut.mutate({ id: ultimo.id, disponible: ultimo.anterior }, { onError: alFallar });
    setUltimo(null);
  };

  const q = busqueda.trim().toLowerCase();
  const productos = data?.productos ?? [];
  const estaAgotado = (p: Producto) => !p.disponible || p.presentaciones.some((r) => !r.disponible);
  const nombreCategoria = new Map((data?.categorias ?? []).map((c) => [c.id, c.nombre]));
  const visibles = productos.filter(
    (p) => (!q || p.nombre.toLowerCase().includes(q) || (nombreCategoria.get(p.categoriaId) ?? '').toLowerCase().includes(q)) && (!soloAgotados || estaAgotado(p)),
  );
  const grupos = (data?.categorias ?? []).map((c) => ({ ...c, productos: visibles.filter((p) => p.categoriaId === c.id) })).filter((g) => g.productos.length > 0);
  const ocupado = marcarProducto.isPending || marcarPresentacion.isPending;

  const titulo = data?.sector === 'BARRA' ? 'Barra' : data?.sector === 'COCINA' ? 'Cocina' : 'Toda la carta';

  return (
    <>
      <header className="nav">
        <div className="nav-in">
          <button type="button" className="btn-gris" onClick={() => navegar(volver.a)}>
            ← {volver.texto}
          </button>
          <span className="marca" style={{ fontSize: 22 }}>
            Disponibilidad
          </span>
          <span className="usuario" style={{ cursor: 'default' }}>
            <span className="avatar">{inicial(sesion.usuario.nombre)}</span>
            {primerNombre(sesion.usuario.nombre)} · <span className="rol">{NOMBRE_ROL[rol]}</span>
          </span>
        </div>
      </header>

      <main className="pagina" style={{ gap: 16 }}>
        <div>
          <h1 className="titulo">{titulo}</h1>
          <p className="bajada">Lo que marques como agotado deja de poder pedirse en el momento, y la carta QR lo muestra "Agotado por hoy".</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <input
            className="input"
            type="search"
            style={{ flex: '1 1 260px', maxWidth: 420 }}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar producto"
            aria-label="Buscar producto"
          />
          <div className="seg" role="group" aria-label="Mostrar">
            <button type="button" aria-pressed={!soloAgotados} onClick={() => setSoloAgotados(false)}>
              Todos
            </button>
            <button type="button" aria-pressed={soloAgotados} onClick={() => setSoloAgotados(true)}>
              Agotados · {productos.filter(estaAgotado).length}
            </button>
          </div>
        </div>

        {isPending && <p className="cargando">Cargando…</p>}
        {isError && <p className="nota peligro">{error.message}</p>}
        {falla && (
          <p className="nota peligro" role="alert" style={{ margin: 0 }}>
            {falla}
          </p>
        )}

        {grupos.map((g) => (
          <section key={g.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-label={g.nombre}>
            <h2 className="grupo-titulo">{g.nombre}</h2>
            <div className="grilla">
              {g.productos.map((p) => {
                const varias = p.presentaciones.length > 1;
                const agotadas = p.presentaciones.filter((r) => !r.disponible).map((r) => r.nombre.toLowerCase());
                const todas = productoAgotado({ activo: true, disponible: true }, p.presentaciones.map((r) => ({ activa: true, disponible: r.disponible })));
                const resumen = !p.disponible
                  ? 'No se puede pedir'
                  : todas
                    ? varias
                      ? 'No se puede pedir: todas sus presentaciones están agotadas'
                      : 'No se puede pedir'
                    : agotadas.length
                      ? `Sin ${agotadas.join(', ')}`
                      : '';
                return (
                  <div key={p.id} className={`prod${p.disponible && !todas ? '' : ' agotado'}`}>
                    <div className="prod-cab">
                      <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span className="nombre">{p.nombre}</span>
                        {resumen && <span className="suave chico">{resumen}</span>}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={p.disponible}
                        aria-label={`${p.nombre}, disponible`}
                        className={`disp ${p.disponible ? 'si' : 'no'}`}
                        disabled={ocupado}
                        onClick={() => cambiarProducto(p)}
                      >
                        <span className="punto" />
                        {p.disponible ? 'Disponible' : 'Agotado'}
                      </button>
                    </div>
                    {/* Con la marca del producto apagada, las presentaciones se ocultan: manda el producto (DV-02). */}
                    {varias &&
                      p.disponible &&
                      p.presentaciones.map((r) => (
                        <div key={r.id} className="sub">
                          <span className="crece" style={{ fontSize: 15, color: 'var(--texto-2)' }}>
                            {r.nombre}
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={r.disponible}
                            aria-label={`${p.nombre} ${r.nombre}, disponible`}
                            className={`disp chica ${r.disponible ? 'si' : 'no'}`}
                            disabled={ocupado}
                            onClick={() => cambiarPresentacion(p, r)}
                          >
                            <span className="punto" />
                            {r.disponible ? 'Disponible' : 'Agotada'}
                          </button>
                        </div>
                      ))}
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        {!isPending && grupos.length === 0 && (
          <p className="suave">{productos.length === 0 ? 'Todavía no hay productos en la carta.' : soloAgotados && !q ? 'No hay nada agotado.' : 'No hay productos que coincidan.'}</p>
        )}

        {data?.sector && (
          <p className="nota" style={{ marginTop: 8 }}>
            Ves solo lo que se prepara en {data.sector === 'BARRA' ? 'la barra' : 'la cocina'}. Lo demás lo cambia quien lo prepara, o el gerente.
          </p>
        )}
      </main>

      {ultimo && (
        <div className="aviso-flotante" role="status">
          <span>{ultimo.texto}</span>
          <button type="button" onClick={deshacer}>
            Deshacer
          </button>
        </div>
      )}
    </>
  );
}
