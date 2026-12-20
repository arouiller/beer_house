import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { CartaPedido, EstadoSesion, VentaMostradorRegistrada } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useEnvases, useVenderMostrador } from '../../api/growlers.js';
import { useCartaPedido, useMediosPago } from '../../api/operacion.js';
import { ChipUsuario } from '../../componentes/Cabecera.js';
import { EditorMedios, useMedios } from '../../componentes/EditorMedios.js';
import { BloqueEnvases } from '../../componentes/Envases.js';
import { AvisoConflicto } from '../../componentes/Operacion.js';

type Growler = { id: number; nombre: string; detalle: string; precioCentavos: number; pedible: boolean };

const litros = (ml: number | null) => (ml ? `${(ml / 1000).toLocaleString('es-AR', { maximumFractionDigits: 2 })} ${ml === 1000 ? 'litro' : 'litros'}` : 'Growler');

/** Las presentaciones marcadas como growler, con el nombre como se ven en la cuenta ("Growler IPA"). */
function growlersDe(carta: CartaPedido | undefined): Growler[] {
  return (carta?.categorias ?? []).flatMap((c) =>
    c.productos.flatMap((p) =>
      p.presentaciones
        .filter((r) => r.esGrowler)
        .map((r) => ({
          id: r.id,
          nombre: p.presentaciones.length > 1 ? `${r.nombre} ${p.nombre}` : p.nombre,
          detalle: `${litros(r.volumenMl)} · ${formatearImporte(r.precioCentavos)}`,
          precioCentavos: r.precioCentavos,
          pedible: r.pedible && p.pedible,
        })),
    ),
  );
}

type Venta = VentaMostradorRegistrada & { lineas: { texto: string; importe: number }[]; cliente: string };

/**
 * Venta de mostrador (CU-25, prototipos 3, Mostrador): solo growlers, se
 * confirma y se cobra de una vez y la cuenta queda cerrada (RN-28). Los
 * envases arrancan en 0 prestados: lo habitual es que el cliente traiga el
 * suyo. La clave de idempotencia sobrevive a un corte: reintentar no cobra dos
 * veces (RNF-02).
 */
export function Mostrador({ sesion }: { sesion: EstadoSesion }) {
  const navegar = useNavigate();
  const carta = useCartaPedido();
  const mediosPago = useMediosPago();
  const envases = useEnvases();
  const vender = useVenderMostrador();
  const [clave, setClave] = useState(() => crypto.randomUUID());
  const [cant, setCant] = useState<Record<number, number>>({});
  const [prest, setPrest] = useState<Record<number, number>>({});
  const [cliente, setCliente] = useState('');
  const [intentado, setIntentado] = useState(false);
  const [sinRespuesta, setSinRespuesta] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [venta, setVenta] = useState<Venta | null>(null);

  const growlers = growlersDe(carta.data);
  const lineas = growlers.filter((g) => (cant[g.id] ?? 0) > 0);
  const total = lineas.reduce((s, g) => s + g.precioCentavos * cant[g.id]!, 0);
  const nGrowlers = lineas.reduce((s, g) => s + cant[g.id]!, 0);
  const prestados = lineas.reduce((s, g) => s + Math.min(prest[g.id] ?? 0, cant[g.id]!), 0);
  const medios = useMedios(total, mediosPago.data ?? [], 0);
  const disponibles = envases.data?.disponibles ?? null;
  const despues = disponibles === null ? null : disponibles - prestados;
  const errCliente = prestados > 0 && !cliente.trim() ? `Escribí el nombre y apellido de quien se lleva ${prestados === 1 ? 'el envase' : 'los envases'}.` : '';

  const fijarCant = (id: number, n: number) => {
    const v = Math.max(0, Math.min(99, n));
    setCant({ ...cant, [id]: v });
    setPrest({ ...prest, [id]: Math.min(prest[id] ?? 0, v) });
    medios.reiniciar();
    setIntentado(false);
  };

  const cobrar = () => {
    if (!lineas.length) return;
    if (errCliente || !medios.cuadra) return setIntentado(true);
    const detalle = lineas.map((g) => {
      const n = cant[g.id]!;
      const k = Math.min(prest[g.id] ?? 0, n);
      const marca = k ? ` (${k === n ? (n === 1 ? 'prestado' : 'prestados') : `${k} ${k === 1 ? 'prestado' : 'prestados'}`})` : '';
      return { texto: `${n} × ${g.nombre}${marca}`, importe: g.precioCentavos * n };
    });
    vender.mutate(
      {
        clave,
        items: lineas.map((g) => ({ presentacionId: g.id, cantidad: cant[g.id]!, prestados: Math.min(prest[g.id] ?? 0, cant[g.id]!) })),
        cliente: prestados > 0 ? cliente.trim() : null,
        medios: medios.enviados(),
      },
      {
        onSuccess: (r) => {
          setSinRespuesta(false);
          setVenta({ ...r, lineas: detalle, cliente: cliente.trim() });
        },
        onError: (e) => {
          if (e instanceof ErrorDeApi && e.codigo === 'SIN_CONEXION') return setSinRespuesta(true);
          setError(e);
        },
      },
    );
  };

  const otra = () => {
    setVenta(null);
    setCant({});
    setPrest({});
    setCliente('');
    setIntentado(false);
    setClave(crypto.randomUUID());
    medios.reiniciar();
  };

  if (venta) {
    return (
      <div className="cel">
        <main className="cuerpo" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 64, gap: 16 }}>
          <div style={{ width: 88, height: 88, borderRadius: 44, background: 'var(--ok-fondo)', border: '3px solid #5ED3C3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#5ED3C3" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </div>
          <h1 className="titulo">Venta registrada</h1>
          <p style={{ margin: 0, color: 'var(--texto-2)' }}>{venta.repetido ? 'La venta ya había llegado antes del corte: no se cobró dos veces.' : 'Llená los growlers y entregáselos.'}</p>
          <div className="resumen-g">
            {venta.lineas.map((l) => (
              <span key={l.texto} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <span>{l.texto}</span>
                <b>{formatearImporte(l.importe)}</b>
              </span>
            ))}
            <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10, borderTop: '1px solid var(--borde)', paddingTop: 6, fontWeight: 700 }}>
              <span>Cobrado</span>
              <span>{formatearImporte(venta.totalCentavos)}</span>
            </span>
            {venta.envasesPrestados > 0 && (
              <span className="chip acento" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                {venta.envasesPrestados === 1 ? 'Envase prestado a ' : `${venta.envasesPrestados} envases prestados a `}
                {venta.cliente}
              </span>
            )}
          </div>
          {venta.vueltoCentavos > 0 && (
            <div className="resumen-g" style={{ background: '#2A2014', border: '1px solid #5A4220', flexDirection: 'row', justifyContent: 'space-between', fontSize: 18, fontWeight: 700 }}>
              <span>Vuelto a entregar</span>
              <span style={{ color: 'var(--acento)' }}>{formatearImporte(venta.vueltoCentavos)}</span>
            </div>
          )}
          {venta.envasesPrestados > 0 && (
            <p className={venta.envases.disponibles < 0 ? 'nota peligro' : 'suave chico'} style={{ margin: 0 }}>
              Envases disponibles: {venta.envases.disponibles}.
            </p>
          )}
          <button type="button" className="btn ancho" style={{ minHeight: 56, marginTop: 8 }} onClick={otra}>
            Nueva venta de mostrador
          </button>
          <button type="button" className="btn-gris ancho" style={{ minHeight: 52 }} onClick={() => navegar('/mesas')}>
            Volver a mesas
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="cel">
      <header className="cel-cab">
        <div className="fila-cab">
          <button type="button" className="volver" onClick={() => navegar('/mesas')}>
            ‹ Mesas
          </button>
          <ChipUsuario sesion={sesion} />
        </div>
        <h1 className="titulo" style={{ fontSize: 34 }}>
          Venta de mostrador
        </h1>
        <span className="suave chico">Solo growlers. Se cobra ahora y queda cerrada.</span>
      </header>

      <main className="cuerpo" style={{ gap: 16 }}>
        {carta.isPending && <p className="cargando">Cargando la carta…</p>}
        {carta.isError && <p className="nota peligro">No se pudo cargar la carta. Revisá la conexión.</p>}
        {carta.data && growlers.length === 0 && <p className="nota">La carta no tiene growlers. El gerente los marca en la carta, en la presentación de 2 litros de cada cerveza tirada.</p>}

        {growlers.length > 0 && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-labelledby="g-t">
            <h2 className="rotulo" id="g-t">
              Growlers
            </h2>
            {growlers.map((g) => {
              const n = cant[g.id] ?? 0;
              return (
                <div key={g.id} className={`var-g${!g.pedible ? ' agotada' : n ? ' on' : ''}`}>
                  <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontWeight: 700, fontSize: 17 }}>{g.nombre}</span>
                    <span className="suave chico">{g.detalle}</span>
                  </span>
                  {g.pedible ? (
                    <span className="paso">
                      <button type="button" aria-label={`Un ${g.nombre} menos`} disabled={!n} onClick={() => fijarCant(g.id, n - 1)}>
                        −
                      </button>
                      <b aria-live="polite">{n}</b>
                      <button type="button" aria-label={`Un ${g.nombre} más`} disabled={n >= 99} onClick={() => fijarCant(g.id, n + 1)}>
                        +
                      </button>
                    </span>
                  ) : (
                    <span className="chip peligro">Agotado</span>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {lineas.length > 0 && (
          <>
            <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-labelledby="e-t">
              <h2 className="rotulo" id="e-t">
                Envases
              </h2>
              <p className="suave chico" style={{ margin: 0 }}>
                Lo habitual es que el cliente traiga el suyo. Indicá cuántos presta el local.
              </p>
              <BloqueEnvases
                lineas={lineas.map((g) => ({ id: g.id, nombre: g.nombre, cantidad: cant[g.id]! }))}
                prestados={prest}
                onPrestados={(id, k) => {
                  setPrest({ ...prest, [id]: k });
                  setIntentado(false);
                }}
                cliente={cliente}
                onCliente={setCliente}
                errorCliente={intentado ? errCliente : ''}
                placeholder="Ej.: Juan Pérez"
              />
              {prestados > 0 && disponibles !== null && despues !== null && despues >= 0 && (
                <span className="stock-l">
                  <span aria-hidden="true">●</span>
                  <span>
                    Quedan <b>{disponibles}</b> envases disponibles; después de esta venta, {despues}.
                  </span>
                </span>
              )}
              {prestados > 0 && disponibles !== null && despues !== null && despues < 0 && (
                <div className="alerta-ambar" role="note">
                  <b>{disponibles <= 0 ? 'Según el inventario no queda ningún envase disponible.' : `Según el inventario quedan ${disponibles}, y vas a prestar ${prestados}.`}</b>
                  <br />
                  Podés prestar igual: mientras los envases no estén numerados, el inventario puede tener diferencias. Después revisá las altas en Envases.
                </div>
              )}
              <Link to="/prestamos" style={{ fontSize: 14, fontWeight: 600 }}>
                ¿Trae un envase que le prestaron? Registrá antes su devolución
              </Link>
            </section>

            <div className="total-l">
              <span>Total · {nGrowlers === 1 ? '1 growler' : `${nGrowlers} growlers`}</span>
              <b>{formatearImporte(total)}</b>
            </div>

            {mediosPago.data && <EditorMedios e={medios} />}
          </>
        )}

        {growlers.length > 0 && lineas.length === 0 && (
          <p className="suave" style={{ margin: 0 }}>
            Elegí al menos un growler. Si el cliente quiere algo más, abrí una mesa con nombre y cargá el growler ahí.
          </p>
        )}
      </main>

      <footer className="cel-pie" style={{ position: 'sticky', bottom: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {sinRespuesta && (
          <p className="nota peligro" role="alert" style={{ margin: 0 }}>
            Se cortó la conexión y no sabemos si la venta llegó. Tocá Reintentar cuando vuelva la conexión: no se va a cobrar dos veces.
          </p>
        )}
        {intentado && (errCliente || !medios.cuadra) && (
          <span className="error-msj" style={{ textAlign: 'center' }}>
            {errCliente || 'Revisá los medios de pago: tienen que sumar el total.'}
          </span>
        )}
        <button type="button" className="btn ancho" style={{ minHeight: 58, fontSize: 18 }} disabled={!lineas.length || vender.isPending} onClick={cobrar}>
          {vender.isPending ? 'Cobrando…' : !lineas.length ? 'Elegí un growler' : sinRespuesta ? 'Reintentar' : `Cobrar ${formatearImporte(total)}`}
        </button>
      </footer>

      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </div>
  );
}
