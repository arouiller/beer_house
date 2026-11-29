import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { CartaPedido, EstadoSesion } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { puede } from '../../../shared/permisos.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useCartaPedido, useConfirmarPedido, useCuenta } from '../../api/operacion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { ChipUsuario } from '../../componentes/Cabecera.js';
import { AvisoConflicto } from '../../componentes/Operacion.js';
import { claveBorrador, mensajeEnviado } from '../../borrador.js';

type Linea = { presentacionId: number; nombre: string; precioCentavos: number; cantidad: number; observacion: string; sector?: 'BARRA' | 'COCINA' };
type Borrador = { descripcion: string; clave: string; items: Linea[] };

const DOBLE_TOQUE_MS = 350;

function nuevaClave(): string {
  return crypto.randomUUID();
}

function leer(clave: string): Borrador | null {
  try {
    const b = JSON.parse(localStorage.getItem(clave) ?? 'null') as Borrador | null;
    return b && Array.isArray(b.items) && typeof b.clave === 'string' ? b : null;
  } catch {
    return null;
  }
}

function guardar(clave: string, b: Borrador): void {
  try {
    if (b.items.length === 0) localStorage.removeItem(clave);
    else localStorage.setItem(clave, JSON.stringify(b));
  } catch {
    // Sin almacenamiento local: el borrador vive solo en la pantalla.
  }
}

type Producto = CartaPedido['categorias'][number]['productos'][number];

function nombreLinea(p: Producto, pres: Producto['presentaciones'][number]): string {
  return p.presentaciones.length > 1 ? `${pres.nombre} ${p.nombre}` : p.nombre;
}

/**
 * Toma de pedido (CU-10, prototipos 2, TomaPedido). El borrador se guarda en
 * el dispositivo por usuario y cuenta (05 §7.3) junto con la clave de
 * idempotencia: si se corta la conexión al confirmar, reintentar no duplica
 * el pedido (RNF-02).
 */
export function Pedido({ sesion }: { sesion: EstadoSesion }) {
  const cuentaId = Number(useParams().id);
  const navegar = useNavigate();
  const avisar = useAviso();
  const carta = useCartaPedido();
  const cuenta = useCuenta(cuentaId);
  const confirmar = useConfirmarPedido();
  const almacen = claveBorrador(sesion.usuario.id, cuentaId);
  const [borrador, setBorrador] = useState<Borrador>(() => leer(almacen) ?? { descripcion: 'Pedido', clave: nuevaClave(), items: [] });
  const [categoria, setCategoria] = useState<number | null>(null);
  const [hoja, setHoja] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [sinRespuesta, setSinRespuesta] = useState(false);
  // RF-ATE-04: "Ya entregado" viene marcado; solo aparece si el pedido tiene bebidas.
  const [yaEntregado, setYaEntregado] = useState(true);
  const [confirmado, setConfirmado] = useState<{ pedidoId: number; total: number; lineas: Linea[]; yaEntregado: boolean; repetido: boolean } | null>(null);

  const titulo = cuenta.data?.cuenta.titulo;
  useEffect(() => {
    guardar(almacen, { ...borrador, descripcion: titulo ?? borrador.descripcion });
  }, [almacen, borrador, titulo]);

  const categorias = carta.data?.categorias ?? [];
  const elegida = categorias.find((c) => c.id === categoria) ?? categorias[0];
  const cantidadDe = useMemo(() => new Map(borrador.items.map((l) => [l.presentacionId, l.cantidad])), [borrador.items]);
  const total = borrador.items.reduce((s, l) => s + l.cantidad * l.precioCentavos, 0);
  const unidades = borrador.items.reduce((s, l) => s + l.cantidad, 0);
  const cerrada = cuenta.data && cuenta.data.cuenta.estado !== 'ABIERTA';
  const hayBebidas = borrador.items.some((l) => l.sector === 'BARRA');
  const destino = (l: Linea) => (l.sector === 'COCINA' ? 'Va a la cocina' : yaEntregado ? 'La servís vos ahora' : 'Va a "Para preparar en barra"');

  const cambiar = (f: (items: Linea[]) => Linea[]) => setBorrador((b) => ({ ...b, items: f(b.items) }));
  const sumar = (p: Producto, pres: Producto['presentaciones'][number]) =>
    cambiar((items) =>
      items.some((l) => l.presentacionId === pres.id)
        ? items.map((l) => (l.presentacionId === pres.id ? { ...l, cantidad: Math.min(99, l.cantidad + 1) } : l))
        : [...items, { presentacionId: pres.id, nombre: nombreLinea(p, pres), precioCentavos: pres.precioCentavos, cantidad: 1, observacion: '', sector: p.sector }],
    );
  const fijar = (id: number, cantidad: number) => cambiar((items) => (cantidad <= 0 ? items.filter((l) => l.presentacionId !== id) : items.map((l) => (l.presentacionId === id ? { ...l, cantidad } : l))));

  /**
   * Un toque suma 1; un doble toque (dos en menos de 350 ms sobre el mismo
   * botón) resta 1 (pedido del dueño, decisión 31). El primer toque suma en el
   * momento, para no hacer esperar al toque simple; si llega el segundo, se
   * deshace y se resta 1 a lo que había antes, sin bajar de cero.
   */
  const ultimoToque = useRef<{ id: number; en: number; antes: number } | null>(null);
  const tocar = (p: Producto, pres: Producto['presentaciones'][number]) => {
    const ahora = Date.now();
    const u = ultimoToque.current;
    if (u && u.id === pres.id && ahora - u.en < DOBLE_TOQUE_MS) {
      ultimoToque.current = null;
      fijar(pres.id, Math.max(0, u.antes - 1));
      return;
    }
    ultimoToque.current = { id: pres.id, en: ahora, antes: cantidadDe.get(pres.id) ?? 0 };
    sumar(p, pres);
  };
  const observar = (id: number, observacion: string) => cambiar((items) => items.map((l) => (l.presentacionId === id ? { ...l, observacion } : l)));

  const enviar = () => {
    if (borrador.items.length === 0) return;
    const lineas = borrador.items;
    const conYa = hayBebidas && yaEntregado;
    confirmar.mutate(
      {
        cuentaId,
        clave: borrador.clave,
        yaEntregado: conYa,
        items: borrador.items.map((l) => ({ presentacionId: l.presentacionId, cantidad: l.cantidad, observacion: l.observacion.trim() || null })),
      },
      {
        onSuccess: (r) => {
          try {
            localStorage.removeItem(almacen);
          } catch {
            // nada
          }
          setBorrador({ descripcion: 'Pedido', clave: nuevaClave(), items: [] });
          setHoja(false);
          if (r.repetido) avisar('El pedido ya había llegado antes del corte: no se cargó dos veces. Revisá la cuenta.');
          setConfirmado({ pedidoId: r.pedidoId, total: lineas.reduce((s, l) => s + l.cantidad * l.precioCentavos, 0), lineas, yaEntregado: conYa, repetido: r.repetido });
        },
        onError: (e) => {
          if (e instanceof ErrorDeApi && e.codigo === 'SIN_CONEXION') {
            // No sabemos si llegó: se guarda el borrador con la misma clave (RNF-02).
            setSinRespuesta(true);
            return;
          }
          if (e instanceof ErrorDeApi && e.codigo === 'PRODUCTO_NO_DISPONIBLE') {
            const fuera = new Set((e.cuerpo?.datos?.presentaciones as number[] | undefined) ?? []);
            cambiar((items) => items.filter((l) => !fuera.has(l.presentacionId)));
          }
          setHoja(false);
          setError(e);
        },
      },
    );
  };

  if (confirmado) {
    const bebidas = confirmado.lineas.filter((l) => l.sector === 'BARRA').reduce((s, l) => s + l.cantidad, 0);
    const comida = confirmado.lineas.filter((l) => l.sector !== 'BARRA').reduce((s, l) => s + l.cantidad, 0);
    return (
      <div className="cel">
        <main className="cuerpo" style={{ paddingTop: 40, gap: 18 }}>
          <span className="chip ok" style={{ alignSelf: 'flex-start' }}>
            Pedido confirmado
          </span>
          <h1 className="titulo">
            {titulo} · {formatearImporte(confirmado.total)}
          </h1>
          <div className="bloque" aria-label="Adónde fue">
            {bebidas > 0 && (
              <div className="tot">
                <b style={{ color: 'var(--texto)' }}>{bebidas === 1 ? '1 bebida' : `${bebidas} bebidas`}</b>
                <span>{confirmado.yaEntregado ? 'entregadas' : 'en "Para preparar en barra"'}</span>
              </div>
            )}
            {comida > 0 && (
              <div className="tot">
                <b style={{ color: 'var(--texto)' }}>{comida === 1 ? '1 de comida' : `${comida} de comida`}</b>
                <span>en la comanda de cocina</span>
              </div>
            )}
          </div>
          <p style={{ margin: 0, color: 'var(--texto-2)' }}>{mensajeEnviado(confirmado.lineas.map((l) => l.sector))} ¿El cliente paga ahora?</p>
          {puede(sesion.rolActivo, 'COBRAR') && (
            <button type="button" className="btn" style={{ minHeight: 58, fontSize: 18 }} onClick={() => navegar(`/cuentas/${cuentaId}?cobrar=${confirmado.pedidoId}`, { replace: true })}>
              Cobrar este pedido · {formatearImporte(confirmado.total)}
            </button>
          )}
          <button type="button" className="btn-gris" style={{ minHeight: 52 }} onClick={() => navegar(`/cuentas/${cuentaId}`, { replace: true })}>
            No, sigue abierta
          </button>
          {confirmado.yaEntregado && (
            <p className="nota acento" style={{ margin: 0 }}>
              Serví las bebidas ahora: quedaron como entregadas.
            </p>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="cel">
      <header className="cel-cab">
        <div className="fila-cab">
          <button type="button" className="volver" onClick={() => navegar(`/cuentas/${cuentaId}`)}>
            ‹ {titulo ?? 'Cuenta'}
          </button>
          <ChipUsuario sesion={sesion} />
        </div>
        <h1 className="titulo" style={{ fontSize: 30 }}>
          Nuevo pedido
        </h1>
        <span className="suave chico">Tocá para sumar uno · doble toque para restar uno.</span>
        {categorias.length > 0 && (
          <div className="chips-scroll" style={{ display: 'flex' }} role="group" aria-label="Categorías">
            {categorias.map((c) => (
              <button key={c.id} type="button" aria-pressed={c.id === elegida?.id} onClick={() => setCategoria(c.id)}>
                {c.nombre}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="cuerpo" style={{ gap: 10 }}>
        {cerrada && <p className="nota peligro">Esta cuenta ya no está abierta: no admite pedidos nuevos.</p>}
        {carta.isPending && <p className="cargando">Cargando la carta…</p>}
        {carta.isError && <p className="nota peligro">No se pudo cargar la carta. Revisá la conexión.</p>}
        {carta.data && categorias.length === 0 && <p className="suave">La carta todavía no tiene productos.</p>}
        {elegida?.productos.map((p) => (
          <article key={p.id} className={`tarjeta-prod${p.pedible ? '' : ' agotado'}`} aria-label={p.nombre}>
            <div className="fila-cab" style={{ alignItems: 'baseline' }}>
              <span style={{ fontSize: 17, fontWeight: 700 }}>{p.nombre}</span>
              {!p.pedible && <span className="chico">Agotado</span>}
            </div>
            {p.descripcion && <span className="suave chico">{p.descripcion}</span>}
            <div className="botones-pres">
              {p.presentaciones.map((pres) => {
                const n = cantidadDe.get(pres.id) ?? 0;
                return (
                  <button
                    key={pres.id}
                    type="button"
                    className={`btn-pres${n > 0 ? ' en-borrador' : ''}`}
                    disabled={!pres.pedible || !!cerrada}
                    onClick={() => tocar(p, pres)}
                    aria-label={`Agregar ${nombreLinea(p, pres)}, ${formatearImporte(pres.precioCentavos)}${n ? `, ${n} en el pedido` : ''}${pres.pedible ? '' : ', agotado'}`}
                  >
                    {n > 0 && <span className="cuantos">{n}</span>}
                    <span style={{ fontWeight: 700 }}>{p.presentaciones.length > 1 ? pres.nombre : '+ Agregar'}</span>
                    <span className="suave chico">{pres.pedible ? formatearImporte(pres.precioCentavos) : 'Agotado'}</span>
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </main>

      {borrador.items.length > 0 && (
        <footer className="barra-borrador">
          <button type="button" className="btn" style={{ width: '100%', minHeight: 58, fontSize: 17, justifyContent: 'space-between' }} onClick={() => setHoja(true)}>
            <span>Ver pedido · {unidades === 1 ? '1 ítem' : `${unidades} ítems`}</span>
            <span>{formatearImporte(total)}</span>
          </button>
        </footer>
      )}

      {hoja && (
        <div className="hoja-velo" onClick={() => !confirmar.isPending && setHoja(false)}>
          <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="borrador-t" onClick={(e) => e.stopPropagation()}>
            <h2 className="titulo" id="borrador-t">
              Pedido para {titulo ?? 'la cuenta'}
            </h2>
            {borrador.items.length === 0 && <p className="suave">El pedido quedó vacío.</p>}
            {borrador.items.map((l) => (
              <div key={l.presentacionId} className="linea-borrador">
                <div className="fila-cab">
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontWeight: 700 }}>{l.nombre}</span>
                    <span className="destino">{destino(l)}</span>
                  </span>
                  <span>{formatearImporte(l.cantidad * l.precioCentavos)}</span>
                </div>
                <div className="contador">
                  <button type="button" className="btn-icono" aria-label={`Uno menos de ${l.nombre}`} onClick={() => fijar(l.presentacionId, l.cantidad - 1)}>
                    −
                  </button>
                  <b aria-live="polite">{l.cantidad}</b>
                  <button type="button" className="btn-icono" aria-label={`Uno más de ${l.nombre}`} disabled={l.cantidad >= 99} onClick={() => fijar(l.presentacionId, l.cantidad + 1)}>
                    +
                  </button>
                </div>
                <input
                  className="input"
                  value={l.observacion}
                  maxLength={200}
                  onChange={(e) => observar(l.presentacionId, e.target.value)}
                  placeholder="Observación (sin hielo, punto de la carne…)"
                  aria-label={`Observación de ${l.nombre}`}
                />
              </div>
            ))}
            {sinRespuesta && (
              <p className="nota peligro" role="alert" style={{ margin: 0 }}>
                Se cortó la conexión y no sabemos si el pedido llegó. Quedó guardado: tocá Reintentar cuando vuelva la conexión. No se va a cargar dos veces.
              </p>
            )}
            {hayBebidas && (
              <label className="casilla-grande">
                <input type="checkbox" checked={yaEntregado} onChange={(e) => setYaEntregado(e.target.checked)} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 18, fontWeight: 700 }}>Ya entregado</span>
                  <span style={{ fontSize: 14, color: 'var(--texto-2)' }}>
                    {yaEntregado ? 'Las bebidas las servís vos ahora: quedan como entregadas.' : 'Las bebidas van a "Para preparar en barra", para que las prepare otro mozo.'}
                  </span>
                </span>
              </label>
            )}
            <div className="fila-cab">
              <span className="suave">Total del pedido</span>
              <span className="total-grande" style={{ fontSize: 28 }}>
                {formatearImporte(total)}
              </span>
            </div>
            <button type="button" className="btn" style={{ minHeight: 58, fontSize: 18 }} disabled={confirmar.isPending || borrador.items.length === 0 || !!cerrada} onClick={enviar}>
              {confirmar.isPending ? 'Enviando…' : sinRespuesta ? 'Reintentar' : 'Confirmar pedido'}
            </button>
            <button type="button" className="btn-gris" disabled={confirmar.isPending} onClick={() => setHoja(false)}>
              Seguir agregando
            </button>
          </section>
        </div>
      )}

      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </div>
  );
}
