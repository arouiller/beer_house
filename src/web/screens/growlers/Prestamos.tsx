import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { EstadoEnvases, EstadoSesion, PrestamoEnvase } from '../../../shared/api.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useAnularMovimientoEnvases, useDeshacer, useDevolver, useEnvases, useMovimientoEnvases, usePerder, usePrestamos } from '../../api/growlers.js';
import { ChipUsuario } from '../../componentes/Cabecera.js';
import { AvisoConflicto } from '../../componentes/Operacion.js';
import { diaMes, hora } from '../../formato.js';

/** Umbral de diseño para resaltar un préstamo viejo (entrega de diseño 1.3.1, §8.6). */
const DIAS_VIEJO = 30;

/**
 * Un grupo son los envases de una misma venta, con el mismo estado (decisión
 * de diseño 1.3.1): se muestran juntos y la devolución pregunta cuántos. Cada
 * envase sigue siendo un préstamo en la base (RN-27).
 */
type Grupo = { clave: string; cliente: string; estado: PrestamoEnvase['estado']; ids: number[]; primero: PrestamoEnvase; dias: number };

function agrupar(lista: PrestamoEnvase[]): Grupo[] {
  const grupos = new Map<string, Grupo>();
  for (const p of lista) {
    const cierre = p.devueltoEn ?? p.perdidoEn ?? p.anuladoEn ?? '';
    const clave = `${p.cuentaId}|${p.cliente}|${p.prestadoEn}|${p.estado}|${cierre.slice(0, 16)}`;
    const g = grupos.get(clave);
    if (g) {
      g.ids.push(p.id);
      g.dias = Math.max(g.dias, p.dias);
    } else grupos.set(clave, { clave, cliente: p.cliente, estado: p.estado, ids: [p.id], primero: p, dias: p.dias });
  }
  return [...grupos.values()];
}

const envasesTxt = (n: number) => (n === 1 ? '1 envase' : `${n} envases`);
const diasTxt = (d: number) => (d === 0 ? 'hoy' : d === 1 ? '1 día' : `${d} días`);
const ESTADO: Record<PrestamoEnvase['estado'], string> = { PRESTADO: 'Prestado', DEVUELTO: 'Devuelto', PERDIDO: 'Perdido', ANULADO: 'Anulado' };

function detalleHistorial(g: Grupo): string {
  const p = g.primero;
  const base = `prestado el ${diaMes(p.prestadoEn)} por ${p.prestadoPor} · ${p.cuenta}`;
  if (p.estado === 'DEVUELTO') return `${base} · devuelto el ${diaMes(p.devueltoEn!)} (${p.devueltoPor})`;
  if (p.estado === 'PERDIDO') return `${base} · perdido el ${diaMes(p.perdidoEn!)} (${p.perdidoPor})${p.observacionPerdida ? ` · ${p.observacionPerdida}` : ''}`;
  if (p.estado === 'ANULADO') return `${base} · anulado el ${diaMes(p.anuladoEn!)}${p.motivoAnulacion ? ` · ${p.motivoAnulacion}` : ''}`;
  return base;
}

type Hoja = { grupo: Grupo; tipo: 'DEVUELTO' | 'PERDIDO'; k: number; obs: string; error: string | null };
type AvisoLocal = { texto: string; deshacer: { ids: number[]; cliente: string } | null };

/**
 * Growlers prestados y envases (CU-26, CU-27, prototipos 3, Prestamos): los
 * préstamos sin devolver, del más antiguo al más nuevo; la búsqueda por nombre
 * con su historial; y las altas y bajas del inventario.
 */
export function Prestamos({ sesion }: { sesion: EstadoSesion }) {
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const vista = params.get('vista') === 'envases' ? 'envases' : 'prestados';
  const [texto, setTexto] = useState(params.get('buscar') ?? '');
  const [buscar, setBuscar] = useState(texto);
  useEffect(() => {
    const t = setTimeout(() => setBuscar(texto), 250);
    return () => clearTimeout(t);
  }, [texto]);
  const abiertos = usePrestamos('');
  const busqueda = usePrestamos(buscar);
  const inventario = useEnvases();
  const devolver = useDevolver();
  const perder = usePerder();
  const deshacer = useDeshacer();
  const [hoja, setHoja] = useState<Hoja | null>(null);
  const [aviso, setAviso] = useState<AvisoLocal | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(temporizador.current), []);

  const avisar = (a: AvisoLocal) => {
    clearTimeout(temporizador.current);
    setAviso(a);
    temporizador.current = setTimeout(() => setAviso(null), 7000);
  };

  const estado: EstadoEnvases | undefined = inventario.data ?? abiertos.data?.envases;
  const prestadosN = estado?.prestados ?? abiertos.data?.prestamos.length ?? 0;
  const conBusqueda = buscar.trim().length > 0;
  const lista = conBusqueda ? (busqueda.data?.buscar ? busqueda.data.prestamos : []) : (abiertos.data?.prestamos ?? []);
  const grupos = agrupar(lista);
  const prestadosVisibles = grupos.filter((g) => g.estado === 'PRESTADO').sort((a, b) => a.primero.prestadoEn.localeCompare(b.primero.prestadoEn));
  const historial = conBusqueda ? grupos : [];

  const confirmarHoja = () => {
    if (!hoja) return;
    if (hoja.error) return setHoja(null);
    const ids = hoja.grupo.ids.slice(0, hoja.k);
    const listo = () => {
      setHoja(null);
      avisar({ texto: `${envasesTxt(hoja.k)} ${hoja.tipo === 'DEVUELTO' ? (hoja.k === 1 ? 'devuelto' : 'devueltos') : hoja.k === 1 ? 'perdido' : 'perdidos'} de ${hoja.grupo.cliente}.`, deshacer: { ids, cliente: hoja.grupo.cliente } });
    };
    const fallo = (e: Error) => {
      if (e instanceof ErrorDeApi && e.codigo === 'PRESTAMO_CAMBIO') return setHoja({ ...hoja, error: `${e.message.replace(/ Actualizá la lista y elegí de nuevo\.$/, '')} No hace falta hacer nada.` });
      setHoja(null);
      setError(e);
    };
    if (hoja.tipo === 'DEVUELTO') devolver.mutate(ids, { onSuccess: listo, onError: fallo });
    else perder.mutate({ ids, observacion: hoja.obs.trim() || null }, { onSuccess: listo, onError: fallo });
  };

  const deshacerIds = (ids: number[], cliente: string) =>
    deshacer.mutate(ids, {
      onSuccess: () => avisar({ texto: `Deshecho: ${ids.length === 1 ? 'el envase vuelve a estar prestado' : 'los envases vuelven a estar prestados'} a ${cliente}.`, deshacer: null }),
      onError: (e) => {
        setAviso(null);
        setError(e);
      },
    });

  const ocupado = devolver.isPending || perder.isPending;

  return (
    <div className="cel" style={{ maxWidth: 560 }}>
      <header className="cel-cab" style={{ gap: 8 }}>
        <div className="fila-cab">
          <button type="button" className="volver" onClick={() => navegar('/mesas')}>
            ‹ Mesas
          </button>
          <ChipUsuario sesion={sesion} />
        </div>
        <h1 className="titulo" style={{ fontSize: 32, marginTop: -6 }}>
          Growlers prestados
        </h1>
        <div className="seg ancho" role="tablist" aria-label="Vista">
          <button type="button" role="tab" aria-selected={vista === 'prestados'} aria-pressed={vista === 'prestados'} onClick={() => setParams({}, { replace: true })}>
            Prestados · {prestadosN}
          </button>
          <button type="button" role="tab" aria-selected={vista === 'envases'} aria-pressed={vista === 'envases'} onClick={() => setParams({ vista: 'envases' }, { replace: true })}>
            Envases
          </button>
        </div>
      </header>

      <main className="cuerpo" style={{ gap: 14 }}>
        {estado && (
          <>
            <section className="stock-g" aria-label="Estado de los envases">
              <div>
                <span>Total</span>
                <b>{estado.total}</b>
              </div>
              <div>
                <span>Prestados</span>
                <b>{estado.prestados}</b>
              </div>
              <div className={estado.disponibles < 0 ? 'neg' : ''}>
                <span>Disponibles</span>
                <b>{estado.disponibles}</b>
              </div>
            </section>
            {estado.disponibles < 0 && (
              <p className="nota peligro" style={{ margin: 0 }}>
                Hay más envases prestados que los que figuran en total. Puede pasar mientras los envases no tengan número: revisá las altas y las bajas.
              </p>
            )}
          </>
        )}

        {vista === 'prestados' && (
          <>
            <input className="input" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar por nombre del cliente" maxLength={80} />
            {!conBusqueda && (
              <p className="suave chico" style={{ margin: 0 }}>
                Del más antiguo al más nuevo. En ámbar, los que llevan más de {DIAS_VIEJO} días.
              </p>
            )}
            {(conBusqueda ? busqueda.isPending : abiertos.isPending) && <p className="cargando">Cargando…</p>}
            {prestadosVisibles.map((g) => (
              <article key={g.clave} className="prest" aria-label={`${g.cliente}, ${envasesTxt(g.ids.length)}, hace ${diasTxt(g.dias)}`}>
                <div className="prest-l">
                  <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontWeight: 700, fontSize: 17 }}>{g.cliente}</span>
                    <span className="suave chico">
                      {envasesTxt(g.ids.length)} · desde el {diaMes(g.primero.prestadoEn)} · prestó {g.primero.prestadoPor}
                    </span>
                  </span>
                  <span className={`dias${g.dias > DIAS_VIEJO ? ' viejo' : ''}`}>{diasTxt(g.dias)}</span>
                </div>
                <div className="acciones-p">
                  <button type="button" className="b-dev" onClick={() => setHoja({ grupo: g, tipo: 'DEVUELTO', k: g.ids.length, obs: '', error: null })}>
                    Devuelto
                  </button>
                  <button type="button" className="b-per" onClick={() => setHoja({ grupo: g, tipo: 'PERDIDO', k: 1, obs: '', error: null })}>
                    Perdido
                  </button>
                </div>
              </article>
            ))}
            {(conBusqueda ? busqueda.data : abiertos.data) && prestadosVisibles.length === 0 && (
              <p className="suave" style={{ margin: 0 }}>
                {conBusqueda ? 'Nadie con ese nombre tiene envases prestados ahora.' : 'No hay envases prestados.'}
              </p>
            )}

            {historial.length > 0 && (
              <>
                <h2 className="rotulo" style={{ marginTop: 6 }}>
                  Historial de “{buscar.trim()}”
                </h2>
                <p className="suave chico" style={{ margin: 0 }}>
                  Sin registro de clientes: se muestran todos los préstamos con ese nombre, aunque sean de personas distintas.
                </p>
                {historial.map((g) => (
                  <div key={g.clave} className="hist">
                    <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontWeight: 600 }}>
                        {g.cliente} · {envasesTxt(g.ids.length)}
                      </span>
                      <span className="suave chico">{detalleHistorial(g)}</span>
                    </span>
                    <span className={`est ${g.estado}`}>{ESTADO[g.estado]}</span>
                    {(g.estado === 'DEVUELTO' || g.estado === 'PERDIDO') && (
                      <button type="button" className="btn-texto" style={{ minHeight: 40 }} disabled={deshacer.isPending} onClick={() => deshacerIds(g.ids, g.cliente)}>
                        Deshacer
                      </button>
                    )}
                  </div>
                ))}
              </>
            )}
          </>
        )}

        {vista === 'envases' && <VistaEnvases estado={estado} onError={setError} onAviso={(t) => avisar({ texto: t, deshacer: null })} />}
      </main>

      {hoja && (
        <div className="hoja-velo" onClick={() => !ocupado && setHoja(null)}>
          <section className="hoja" style={{ width: 560 }} role="dialog" aria-modal="true" aria-labelledby="hoja-t" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="crece" style={{ display: 'flex', flexDirection: 'column' }}>
                <h2 className="titulo" id="hoja-t" style={{ fontSize: 28 }}>
                  {hoja.tipo === 'DEVUELTO' ? 'Devolución' : 'Pérdida'}
                </h2>
                <span className="suave chico">
                  {hoja.grupo.cliente} · {envasesTxt(hoja.grupo.ids.length)} desde el {diaMes(hoja.grupo.primero.prestadoEn)}
                </span>
              </span>
              <button type="button" className="btn-icono" aria-label="Cerrar" onClick={() => setHoja(null)}>
                ×
              </button>
            </div>
            {!hoja.error && hoja.grupo.ids.length > 1 && (
              <div className="paso">
                <span className="crece">{hoja.tipo === 'DEVUELTO' ? '¿Cuántos devuelve?' : '¿Cuántos se perdieron?'}</span>
                <button type="button" aria-label="Uno menos" disabled={hoja.k <= 1} onClick={() => setHoja({ ...hoja, k: hoja.k - 1 })}>
                  −
                </button>
                <b aria-live="polite">{hoja.k}</b>
                <button type="button" aria-label="Uno más" disabled={hoja.k >= hoja.grupo.ids.length} onClick={() => setHoja({ ...hoja, k: hoja.k + 1 })}>
                  +
                </button>
                <span>de {hoja.grupo.ids.length}</span>
              </div>
            )}
            {!hoja.error && hoja.tipo === 'PERDIDO' && (
              <>
                <label className="campo">
                  <span>
                    Observación <span className="ayuda">opcional</span>
                  </span>
                  <input className="input" type="text" value={hoja.obs} maxLength={300} onChange={(e) => setHoja({ ...hoja, obs: e.target.value })} placeholder="Ej.: lo devolvió roto" />
                </label>
                <p className="nota" style={{ margin: 0 }}>
                  No se le cobra nada al cliente. El envase sale del inventario.
                </p>
              </>
            )}
            {!hoja.error && hoja.tipo === 'DEVUELTO' && (
              <p className="nota" style={{ margin: 0 }}>
                Lo puede traer otra persona. El envase vuelve a estar disponible.
              </p>
            )}
            {hoja.error && (
              <p className="nota peligro" role="alert" style={{ margin: 0 }}>
                {hoja.error}
              </p>
            )}
            <button
              type="button"
              className={hoja.error ? 'btn ancho' : hoja.tipo === 'DEVUELTO' ? 'btn ancho' : 'btn-peligro lleno ancho'}
              style={{ minHeight: 56, fontSize: 17 }}
              disabled={ocupado}
              onClick={confirmarHoja}
            >
              {hoja.error
                ? 'Entendido'
                : hoja.tipo === 'DEVUELTO'
                  ? `Registrar ${hoja.k === 1 ? '1 envase devuelto' : `${hoja.k} envases devueltos`}`
                  : `Registrar ${hoja.k === 1 ? '1 envase perdido' : `${hoja.k} envases perdidos`}`}
            </button>
          </section>
        </div>
      )}

      {aviso && (
        <div className="aviso-flotante" role="status">
          <span>{aviso.texto}</span>
          {aviso.deshacer ? (
            <button
              type="button"
              disabled={deshacer.isPending}
              onClick={() => deshacerIds(aviso.deshacer!.ids, aviso.deshacer!.cliente)}
            >
              Deshacer
            </button>
          ) : (
            <button type="button" onClick={() => setAviso(null)}>
              OK
            </button>
          )}
        </div>
      )}

      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </div>
  );
}

/** CU-27: altas y bajas del inventario de envases, con su lista de movimientos. */
function VistaEnvases({ estado, onError, onAviso }: { estado: EstadoEnvases | undefined; onError: (e: Error) => void; onAviso: (t: string) => void }) {
  const inventario = useEnvases();
  const registrar = useMovimientoEnvases();
  const anular = useAnularMovimientoEnvases();
  const [tipo, setTipo] = useState<'ALTA' | 'BAJA'>('ALTA');
  const [cant, setCant] = useState('0');
  const [motivo, setMotivo] = useState('');
  const [intentado, setIntentado] = useState(false);
  const [confirmaBaja, setConfirmaBaja] = useState<string | null>(null);
  const [anulando, setAnulando] = useState<{ id: number; titulo: string } | null>(null);
  const [motivoAnular, setMotivoAnular] = useState('');
  const [faltaMotivoAnular, setFaltaMotivoAnular] = useState(false);
  const k = /^\d+$/.test(cant.trim()) ? Number(cant.trim()) : NaN;
  const errCant = !(k > 0) ? 'La cantidad tiene que ser mayor que 0.' : k > 1000 ? 'Hasta 1000 por vez.' : '';
  const errMotivo = !motivo.trim() ? 'Escribí el motivo.' : '';

  const textoNegativo = (e: EstadoEnvases) =>
    `Con esta baja quedarían ${e.total - k} envases en total y hay ${e.prestados} prestados, así que los disponibles quedarían en ${e.total - k - e.prestados}. Puede pasar mientras los envases no estén numerados.`;

  const enviar = (confirmado: boolean) => {
    registrar.mutate(
      { tipo, cantidad: k, motivo: motivo.trim(), confirmaNegativo: confirmado },
      {
        onSuccess: () => {
          setConfirmaBaja(null);
          onAviso(`${tipo === 'ALTA' ? 'Alta' : 'Baja'} de ${k === 1 ? '1 envase' : `${k} envases`} registrada.`);
          setCant('0');
          setMotivo('');
          setIntentado(false);
        },
        onError: (e) => {
          if (e instanceof ErrorDeApi && e.codigo === 'ENVASES_NEGATIVO') {
            const datos = e.cuerpo?.datos?.envases as EstadoEnvases | undefined;
            return setConfirmaBaja(datos ? textoNegativo(datos) : e.message);
          }
          setConfirmaBaja(null);
          onError(e);
        },
      },
    );
  };

  const registrarMov = (ev: FormEvent) => {
    ev.preventDefault();
    if (errCant || errMotivo) return setIntentado(true);
    // Decisión 58: una baja que deja menos envases que los prestados pide confirmar.
    if (tipo === 'BAJA' && estado && estado.disponibles - k < 0) return setConfirmaBaja(textoNegativo(estado));
    enviar(false);
  };

  const confirmarAnular = (ev: FormEvent) => {
    ev.preventDefault();
    if (!anulando) return;
    if (!motivoAnular.trim()) return setFaltaMotivoAnular(true);
    anular.mutate(
      { id: anulando.id, motivo: motivoAnular.trim() },
      {
        onSuccess: () => {
          setAnulando(null);
          onAviso('Movimiento anulado.');
        },
        onError: (e) => {
          setAnulando(null);
          onError(e);
        },
      },
    );
  };

  return (
    <>
      <form className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-labelledby="mov-t" onSubmit={registrarMov} noValidate>
        <h2 id="mov-t" style={{ margin: 0, fontSize: 17 }}>
          Registrar un alta o una baja
        </h2>
        <div className="seg ancho" role="group" aria-label="Tipo de movimiento">
          <button type="button" aria-pressed={tipo === 'ALTA'} onClick={() => setTipo('ALTA')}>
            Alta: envases nuevos
          </button>
          <button type="button" aria-pressed={tipo === 'BAJA'} onClick={() => setTipo('BAJA')}>
            Baja: rotos o perdidos en el local
          </button>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <label className="campo" style={{ flex: '0 0 120px' }}>
            Cantidad
            <input className={`input${intentado && errCant ? ' error' : ''}`} type="text" inputMode="numeric" data-numero value={cant} onChange={(e) => setCant(e.target.value)} />
          </label>
          <label className="campo" style={{ flex: '1 1 200px' }}>
            Motivo
            <input
              className={`input${intentado && !errCant && errMotivo ? ' error' : ''}`}
              type="text"
              value={motivo}
              maxLength={300}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder={tipo === 'ALTA' ? 'Ej.: compra de 10 envases' : 'Ej.: se cayó uno en la barra'}
            />
          </label>
        </div>
        <span className="ayuda" style={{ color: 'var(--suave)', fontSize: 13 }}>
          Un envase que se llevó un cliente y no volvió se registra como “Perdido” en su préstamo, no como baja.
        </span>
        {intentado && (errCant || errMotivo) && <span className="error-msj">{errCant || errMotivo}</span>}
        <button type="submit" className="btn" disabled={registrar.isPending}>
          {tipo === 'ALTA' ? 'Registrar alta' : 'Registrar baja'}
        </button>
      </form>

      <h2 className="rotulo">Movimientos</h2>
      {inventario.isPending && <p className="cargando">Cargando…</p>}
      {inventario.data?.movimientos.length === 0 && (
        <p className="suave" style={{ margin: 0 }}>
          Todavía no hay altas ni bajas. Empezá por el alta de los envases que tiene el local.
        </p>
      )}
      {inventario.data?.movimientos.map((m) => {
        const titulo = `${m.tipo === 'ALTA' ? '+' : '−'} ${envasesTxt(m.cantidad)} · ${m.tipo === 'ALTA' ? 'alta' : 'baja'}`;
        return (
          <div key={m.id} className={`mov${m.anulado ? ' anulado' : ''}`}>
            <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <b>{titulo}</b>
              <span className="suave chico">
                {m.motivo} · {diaMes(m.en)} {hora(m.en)} · {m.usuario}
                {m.anulado ? ` · anulado${m.motivoAnulacion ? `: ${m.motivoAnulacion}` : ''}` : ''}
              </span>
            </span>
            {!m.anulado && (
              <button
                type="button"
                className="btn-texto"
                style={{ minHeight: 40 }}
                onClick={() => {
                  setMotivoAnular('');
                  setFaltaMotivoAnular(false);
                  setAnulando({ id: m.id, titulo });
                }}
              >
                Anular
              </button>
            )}
          </div>
        );
      })}

      {confirmaBaja && (
        <div className="dialogo-centro">
          <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="neg-t">
            <h2 className="titulo" id="neg-t">
              Quedarían menos envases que los prestados
            </h2>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>{confirmaBaja}</p>
            <button type="button" className="btn-peligro lleno" disabled={registrar.isPending} onClick={() => enviar(true)}>
              Registrar la baja igual
            </button>
            <button type="button" className="btn-gris" onClick={() => setConfirmaBaja(null)}>
              Volver
            </button>
          </div>
        </div>
      )}

      {anulando && (
        <div className="dialogo-centro">
          <form className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="anu-t" onSubmit={confirmarAnular} noValidate>
            <h2 className="titulo" id="anu-t">
              ¿Anular el movimiento?
            </h2>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>{anulando.titulo}. Deja de contar en el total de envases.</p>
            <label className="campo">
              Motivo
              <input className={`input${faltaMotivoAnular && !motivoAnular.trim() ? ' error' : ''}`} value={motivoAnular} maxLength={300} onChange={(e) => setMotivoAnular(e.target.value)} placeholder="Ej.: lo cargué dos veces" autoFocus />
              {faltaMotivoAnular && !motivoAnular.trim() && <span className="error-msj">El motivo es obligatorio.</span>}
            </label>
            <button type="submit" className="btn-peligro lleno" disabled={anular.isPending}>
              Anular el movimiento
            </button>
            <button type="button" className="btn-gris" onClick={() => setAnulando(null)}>
              Volver
            </button>
          </form>
        </div>
      )}
    </>
  );
}
