import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { CierreRegistrado, DetalleCuenta, EstadoSesion } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { calcularCierre, type DineroCuenta } from '../../../shared/saldo.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useCerrarCuenta, useCuenta, useMediosPago } from '../../api/operacion.js';
import { EditorMedios, useMedios } from '../../componentes/EditorMedios.js';
import { aDescuentoApi, etiquetaDescuento, HojaDescuento, type DescPantalla } from '../../componentes/HojaDescuento.js';
import { AvisoConflicto } from '../../componentes/Operacion.js';

/**
 * Cerrar cuenta (CU-22, prototipos 3, Cuenta, §2.5). Toma la cuenta como
 * estaba al abrir la pantalla: si cambia mientras tanto, el servidor rechaza
 * el cierre y se muestra el saldo nuevo (6b). El descuento sobre la cuenta se
 * calcula sobre todo lo consumido; lo que supera lo que faltaba pagar y el
 * crédito sin usar se devuelven en efectivo (RF-COB-05). Los cálculos son los
 * de `src/shared/saldo.ts`, los mismos del servidor.
 */
export function CerrarCuenta({ sesion: _sesion }: { sesion: EstadoSesion }) {
  const id = Number(useParams().id);
  const navegar = useNavigate();
  const consulta = useCuenta(id);
  const medios = useMediosPago();
  const cerrar = useCerrarCuenta();
  const [vista, setVista] = useState<DetalleCuenta | null>(null);
  const [descuento, setDescuento] = useState<DescPantalla | null>(null);
  const [hoja, setHoja] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [rechazo, setRechazo] = useState<{ titulo: string; texto: string; nuevo: boolean } | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [hecho, setHecho] = useState<CierreRegistrado | null>(null);
  const [clave] = useState(() => crypto.randomUUID());

  useEffect(() => {
    if (!vista && consulta.data) setVista(consulta.data);
  }, [vista, consulta.data]);

  const dinero = vista ? ({ ...vista.dinero, items: new Map() } as DineroCuenta) : null;
  const desc = descuento ? aDescuentoApi(descuento) : null;
  const r0 = dinero ? calcularCierre(dinero, desc ? { tipo: desc.tipo, valor: desc.valor } : null, 0) : null;
  const e = useMedios(r0?.saldoCentavos ?? 0, medios.data ?? [], vista?.dinero.creditoCentavos ?? 0);
  const r = dinero ? calcularCierre(dinero, desc ? { tipo: desc.tipo, valor: desc.valor } : null, e.creditoUsado) : null;

  if (consulta.isError && !vista) {
    return (
      <main className="caja">
        <p className="nota peligro">{consulta.error.message}</p>
      </main>
    );
  }
  if (!vista || !r) return <p className="cargando">Cargando…</p>;
  const c = vista.cuenta;
  const volverA = c.tipo === 'NOMBRE' ? '/mesas?ver=nombre' : '/mesas';

  if (hecho) {
    return (
      <div className="cel">
        <main className="cuerpo" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 60, gap: 16 }}>
          <div className="marca-ok" aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#5ED3C3" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </div>
          <h1 className="titulo">Cuenta cerrada</h1>
          <p style={{ margin: 0, fontSize: 17, color: 'var(--texto-2)' }}>
            {hecho.titulo} · consumió {formatearImporte(hecho.consumidoCentavos)}
          </p>
          <p className="suave" style={{ margin: 0 }}>
            {/* RN-26: el nombre o alias deja de mostrarse al cerrar. */}
            {c.tipo === 'MESA'
              ? `La Mesa ${c.mesa} quedó libre${c.nombreAmistoso ? ` y sin el alias "${c.nombreAmistoso}"` : ''}.`
              : `"${c.nombreAmistoso}" ya no aparece en las mesas con nombre.`}
          </p>
          {hecho.devueltoCentavos > 0 && (
            <div className="devolver-f" style={{ width: '100%', textAlign: 'left' }}>
              <span>Devolvé en efectivo</span>
              <b style={{ fontSize: 26 }}>{formatearImporte(hecho.devueltoCentavos)}</b>
            </div>
          )}
          {hecho.vueltoCentavos > 0 && (
            <div className="bloque" style={{ width: '100%', textAlign: 'left' }}>
              <div className="tot grande">
                <span>Vuelto a entregar</span>
                <b style={{ fontSize: 30 }}>{formatearImporte(hecho.vueltoCentavos)}</b>
              </div>
            </div>
          )}
          {hecho.sinEntregar > 0 && (
            <p className="nota" style={{ margin: 0, textAlign: 'left' }}>
              {hecho.sinEntregar === 1 ? 'Queda 1 ítem' : `Quedan ${hecho.sinEntregar} ítems`} sin entregar: siguen en la cocina o en la barra, y cuando estén listos aparecen en "Para entregar".
            </p>
          )}
          <button type="button" className="btn" style={{ width: '100%', minHeight: 58, marginTop: 'auto' }} onClick={() => navegar(volverA)}>
            {c.tipo === 'MESA' ? 'Volver a mesas' : 'Volver a las mesas con nombre'}
          </button>
        </main>
      </div>
    );
  }

  const sinEntregar = vista.items.filter((i) => i.estado !== 'ENTREGADO').length;
  const cuadra = r.saldoCentavos === 0 ? e.filas.length === 0 || e.importes.every((x) => x === 0) || e.cuadra : e.cuadra;
  const puedeCerrar = !r.descuentoSuperaBase && (r.saldoCentavos === 0 || e.cuadra) && c.estado === 'ABIERTA';
  const devolverPorque = [r.creditoSinUsarCentavos > 0 ? `crédito sin usar ${formatearImporte(r.creditoSinUsarCentavos)}` : '', r.excesoDescuentoCentavos > 0 ? `descuento mayor que lo que faltaba ${formatearImporte(r.excesoDescuentoCentavos)}` : '']
    .filter(Boolean)
    .join(' + ');

  const confirmar = () => {
    setConfirmando(false);
    cerrar.mutate(
      { cuentaId: c.id, clave, version: c.version, confirmaSinEntregar: sinEntregar > 0, descuentoCuenta: desc, medios: r.saldoCentavos > 0 ? e.enviados() : [] },
      {
        onSuccess: setHecho,
        onError: (err) => {
          if (err instanceof ErrorDeApi && err.codigo === 'CUENTA_CAMBIO') setRechazo({ titulo: 'La cuenta cambió', texto: err.message, nuevo: true });
          else if (err instanceof ErrorDeApi && (err.codigo === 'CUENTA_CERRADA' || err.codigo === 'CUENTA_ANULADA')) setRechazo({ titulo: 'Esta cuenta ya se cerró', texto: err.message, nuevo: false });
          else setError(err);
        },
      },
    );
  };
  const verNuevo = async () => {
    setRechazo(null);
    const n = await consulta.refetch();
    if (n.data) {
      e.reiniciar();
      setVista(n.data);
    }
  };

  return (
    <div className="cel">
      <header className="cel-cab">
        <button type="button" className="volver" onClick={() => navegar(`/cuentas/${c.id}`)}>
          ‹ {c.titulo}
        </button>
        <h1 className="titulo" style={{ fontSize: 34 }}>
          Cerrar {c.titulo}
        </h1>
      </header>

      <main className="cuerpo" style={{ gap: 14 }}>
        {sinEntregar > 0 && (
          <div className="alerta" role="note">
            <b>{sinEntregar === 1 ? '1 ítem todavía sin entregar' : `${sinEntregar} ítems todavía sin entregar`}</b>
            <span>Se cobran como consumidos, salvo que los anules antes. Siguen en la cocina o en la barra hasta que se entreguen.</span>
          </div>
        )}

        <section className="bloque" aria-label="Resumen">
          <div className="tot">
            <span>Consumido</span>
            <span>{formatearImporte(vista.dinero.subtotalCentavos)}</span>
          </div>
          <div className="tot">
            <span>Pagado a cuenta</span>
            <span>{formatearImporte(vista.dinero.pagadoCentavos)}</span>
          </div>
          {vista.dinero.creditoCentavos > 0 && (
            <div className="tot ok">
              <span>Crédito a favor</span>
              <span>{formatearImporte(vista.dinero.creditoCentavos)}</span>
            </div>
          )}
          <div className="tot">
            <span>Sin pagar</span>
            <span>{formatearImporte(vista.dinero.sinPagarCentavos)}</span>
          </div>
          {descuento ? (
            <div className="tot ok" style={{ alignItems: 'center' }}>
              <span style={{ display: 'flex', flexDirection: 'column' }}>
                <span>Descuento sobre la cuenta</span>
                <span className="chico" style={{ color: '#9FDCD2' }}>
                  {etiquetaDescuento(aDescuentoApi(descuento))}
                </span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
                − {formatearImporte(r.descuentoCuentaCentavos)}
                <button type="button" className="mini" onClick={() => setHoja(true)}>
                  Cambiar
                </button>
              </span>
            </div>
          ) : (
            <button type="button" className="btn-add" onClick={() => setHoja(true)}>
              + Descuento sobre la cuenta
            </button>
          )}
          {r.descuentoSuperaBase && (
            <p className="nota peligro" style={{ margin: 0 }}>
              El descuento supera lo consumido ({formatearImporte(vista.dinero.subtotalCentavos)}). Cambialo o quitalo para poder cerrar.
            </p>
          )}
          <div className="separador" />
          <div className="tot grande">
            <span>A cobrar ahora</span>
            <b>{formatearImporte(r.saldoCentavos)}</b>
          </div>
        </section>

        {r.devolverCentavos > 0 && (
          <div className="devolver-f" role="note">
            <span>Devolver en efectivo</span>
            <b>{formatearImporte(r.devolverCentavos)}</b>
            <span className="chico">{devolverPorque}</span>
          </div>
        )}

        {r.saldoCentavos > 0 && <EditorMedios e={e} titulo="Cobrar el saldo" />}
      </main>

      <footer className="cel-pie">
        <button type="button" className="btn" style={{ width: '100%', minHeight: 58, fontSize: 18 }} disabled={!puedeCerrar || !cuadra || cerrar.isPending} onClick={() => setConfirmando(true)}>
          {cerrar.isPending ? 'Cerrando…' : r.saldoCentavos > 0 ? `Cerrar cuenta y cobrar ${formatearImporte(r.saldoCentavos)}` : 'Cerrar cuenta'}
        </button>
      </footer>

      {hoja && (
        <HojaDescuento
          titulo="Descuento sobre la cuenta"
          base={vista.dinero.subtotalCentavos}
          explicacion={`Se calcula sobre todo lo consumido (${formatearImporte(vista.dinero.subtotalCentavos)}), pagado o no.`}
          esCuenta
          actual={descuento}
          onCerrar={() => setHoja(false)}
          onAplicar={(d) => {
            setDescuento(d);
            e.reiniciar();
            setHoja(false);
          }}
        />
      )}

      {confirmando && (
        <div className="dialogo-centro">
          <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="conf-t">
            <h2 className="titulo" id="conf-t">
              ¿Cerrás la cuenta?
            </h2>
            {r.saldoCentavos > 0 &&
              e.enviados().map((m, i) => (
                <div key={i} className="tot">
                  <span>{m.tipo === 'CREDITO' ? 'Crédito de la cuenta' : (medios.data ?? []).find((x) => x.id === m.medioPagoId)?.nombre}</span>
                  <span style={{ fontWeight: 700, color: 'var(--texto)' }}>{formatearImporte(m.importeCentavos)}</span>
                </div>
              ))}
            {r.devolverCentavos > 0 && (
              <div className="tot" style={{ color: 'var(--peligro)' }}>
                <span>Devolver en efectivo</span>
                <span>{formatearImporte(r.devolverCentavos)}</span>
              </div>
            )}
            {sinEntregar > 0 && <p style={{ margin: 0, fontSize: 14, color: '#F2D29A' }}>Incluye {sinEntregar === 1 ? '1 ítem sin entregar' : `${sinEntregar} ítems sin entregar`}.</p>}
            <p style={{ margin: 0, fontSize: 14, color: 'var(--texto-2)' }}>Después de cerrar, la cuenta no admite cambios{c.tipo === 'MESA' ? ' y la mesa queda libre' : ''}.</p>
            <button type="button" className="btn" style={{ minHeight: 56, fontSize: 18 }} onClick={confirmar}>
              Sí, cerrar
            </button>
            <button type="button" className="btn-gris" onClick={() => setConfirmando(false)}>
              Volver
            </button>
          </div>
        </div>
      )}

      {rechazo && (
        <div className="dialogo-centro">
          <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="rech-t">
            <span className="chip peligro" style={{ alignSelf: 'flex-start' }}>
              No se cerró
            </span>
            <h2 className="titulo" id="rech-t">
              {rechazo.titulo}
            </h2>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>{rechazo.texto}</p>
            {rechazo.nuevo ? (
              <button type="button" className="btn" onClick={() => void verNuevo()}>
                Ver el saldo nuevo
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => navegar(volverA)}>
                {c.tipo === 'MESA' ? 'Volver a mesas' : 'Volver a las mesas con nombre'}
              </button>
            )}
          </div>
        </div>
      )}
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </div>
  );
}
