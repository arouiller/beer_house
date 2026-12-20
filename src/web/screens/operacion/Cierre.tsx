import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { DatosArqueo, EstadoSesion, ResultadoCierre } from '../../../shared/api.js';
import { formatearImporte, leerImporte } from '../../../shared/importes.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useArqueo, useCerrarJornada } from '../../api/operacion.js';
import { Cabecera } from '../../componentes/Cabecera.js';
import { AvisoConflicto } from '../../componentes/Operacion.js';
import { fechaJornada } from '../../formato.js';

function Diferencia({ centavos }: { centavos: number | null }) {
  if (centavos === null) return <span className="suave">—</span>;
  const clase = centavos === 0 ? 'cero' : centavos < 0 ? 'falta' : 'sobra';
  const texto = centavos === 0 ? 'Sin diferencia' : centavos < 0 ? `Falta ${formatearImporte(-centavos)}` : `Sobra ${formatearImporte(centavos)}`;
  return <span className={`dif ${clase}`}>{texto}</span>;
}

/**
 * Cerrar jornada con arqueo (CU-18, prototipos 1, Arqueo). Con cuentas
 * abiertas no se puede (RN-04): las lista con acceso a cada una. Lo esperado
 * en efectivo es el inicial, más lo cobrado en efectivo, menos los retiros y
 * gastos (CU-20).
 */
export function Cierre({ sesion }: { sesion: EstadoSesion }) {
  const navegar = useNavigate();
  const consulta = useArqueo();
  const cerrar = useCerrarJornada();
  const [vista, setVista] = useState<DatosArqueo | null>(null);
  const [contado, setContado] = useState<Record<number, string>>({});
  const [observacion, setObservacion] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [intento, setIntento] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hecho, setHecho] = useState<ResultadoCierre | null>(null);

  // Lo esperado que se muestra es el que se manda: si cambia, el servidor rechaza el cierre (FA-DESACT).
  useEffect(() => {
    if (consulta.data && (!vista || consulta.data.cuentasAbiertas.length !== vista.cuentasAbiertas.length)) setVista(consulta.data);
  }, [consulta.data, vista]);

  if (hecho) {
    return (
      <>
        <Cabecera sesion={sesion} titulo="Jornada" />
        <main className="pagina">
          <section className="card grupo" style={{ maxWidth: 560, margin: '24px auto', alignItems: 'center', textAlign: 'center' }}>
            <div className="marca-ok" aria-hidden="true">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#5ED3C3" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </div>
            <h1 className="titulo">Jornada cerrada</h1>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>
              {fechaJornada(hecho.fecha)} · diferencia total {formatearImporte(hecho.diferenciaTotalCentavos)}. La jornada ya no admite cambios.
            </p>
            <div className="bloque" style={{ width: '100%', textAlign: 'left' }}>
              {hecho.detalle.map((d) => (
                <div key={d.medio} className="tot">
                  <span>{d.medio}</span>
                  <span>
                    {formatearImporte(d.contadoCentavos)} · <Diferencia centavos={d.diferenciaCentavos} />
                  </span>
                </div>
              ))}
            </div>
            <Link to="/jornada" className="btn" style={{ textDecoration: 'none', minHeight: 54 }}>
              Volver al panel
            </Link>
          </section>
        </main>
      </>
    );
  }

  const a = vista;
  // Cada medio arranca en 0 (pedido de valores en 0); borrado del todo, falta completarlo.
  const leer = (id: number) => {
    const t = contado[id] ?? '0';
    return t.trim() === '' ? null : leerImporte(t);
  };
  const filas = (a?.medios ?? []).map((m) => {
    const c = leer(m.medioPagoId);
    return { ...m, contado: c, diferencia: c === null ? null : c - m.esperadoCentavos, invalido: contado[m.medioPagoId]?.trim() && c === null };
  });
  const completo = filas.every((f) => f.contado !== null);
  const totalEsperado = filas.reduce((s, f) => s + f.esperadoCentavos, 0);
  const totalContado = filas.reduce((s, f) => s + (f.contado ?? 0), 0);
  const bloqueada = (a?.cuentasAbiertas.length ?? 0) > 0;
  // Un medio en 0 cuando se esperaba plata puede ser un olvido: se lista al reconfirmar.
  const enCero = filas.filter((f) => f.contado === 0 && f.esperadoCentavos !== 0);

  const confirmar = () => {
    if (!a) return;
    setConfirmando(false);
    cerrar.mutate(
      {
        jornadaId: a.jornada.id,
        medios: filas.map((f) => ({ medioPagoId: f.medioPagoId, esperadoCentavos: f.esperadoCentavos, contadoCentavos: f.contado! })),
        observacion: observacion.trim() || null,
      },
      {
        onSuccess: setHecho,
        onError: (e) => {
          setError(e);
          // Lo esperado cambió o aparecieron cuentas: se muestra lo nuevo.
          if (e instanceof ErrorDeApi && (e.codigo === 'ARQUEO_CAMBIO' || e.codigo === 'HAY_CUENTAS_ABIERTAS')) void consulta.refetch().then((r) => r.data && setVista(r.data));
        },
      },
    );
  };

  return (
    <>
      <Cabecera sesion={sesion} titulo="Jornada" />
      <main className="pagina" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Link to="/jornada" className="volver" style={{ textDecoration: 'none' }}>
          ‹ Volver al panel
        </Link>
        {consulta.isPending && <p className="cargando">Cargando…</p>}
        {consulta.data === null && (
          <div className="card grupo">
            <p style={{ margin: 0 }}>No hay una jornada abierta.</p>
            <Link to="/jornada" className="btn" style={{ textDecoration: 'none', alignSelf: 'flex-start' }}>
              Ir al panel
            </Link>
          </div>
        )}
        {a && (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h1 className="titulo" style={{ fontSize: 38, margin: 0 }}>
                Cerrar jornada del {fechaJornada(a.jornada.fecha)}
              </h1>
              <span className="suave">Contá el efectivo y verificá cada medio electrónico. El sistema calcula las diferencias.</span>
            </div>

            {bloqueada && (
              <div role="alert" className="aviso-anulacion" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
                <b style={{ color: '#FFE6E1', fontSize: 17 }}>
                  {a.cuentasAbiertas.length === 1 ? 'Queda 1 cuenta abierta' : `Quedan ${a.cuentasAbiertas.length} cuentas abiertas`}: no se puede cerrar todavía
                </b>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {a.cuentasAbiertas.map((c) => (
                    <button key={c.id} type="button" className="btn-gris" onClick={() => navegar(`/cuentas/${c.id}`)}>
                      {c.titulo} · {formatearImporte(c.totalCentavos)} ›
                    </button>
                  ))}
                </div>
                <span className="chico">Cerralas (o cerralas sin consumo si están vacías) y volvé a esta pantalla.</span>
                <button type="button" className="btn-sec" onClick={() => void consulta.refetch().then((r) => r.data && setVista(r.data))}>
                  ↻ Actualizar
                </button>
              </div>
            )}

            <section className="card" aria-label="Arqueo por medio de pago">
              {filas.map((f) => (
                <div key={f.medioPagoId} className="fila-arqueo">
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontWeight: 700 }}>{f.nombre}</span>
                    <span className="suave chico">
                      Esperado {formatearImporte(f.esperadoCentavos)}
                      {f.esEfectivo
                        ? ` = inicial ${formatearImporte(a.efectivo.inicialCentavos)} + cobrado ${formatearImporte(a.efectivo.cobradoCentavos)}${a.efectivo.devolucionesCentavos ? ` − devoluciones ${formatearImporte(a.efectivo.devolucionesCentavos)}` : ''}${a.efectivo.movimientosCentavos ? ` − retiros y gastos ${formatearImporte(a.efectivo.movimientosCentavos)}` : ''}`
                        : ''}
                    </span>
                    <Diferencia centavos={f.diferencia} />
                  </span>
                  <span className="prefijo">
                    <span>$</span>
                    <input
                      className={`input${(intento && f.contado === null) || f.invalido ? ' error' : ''}`}
                      inputMode="decimal"
                      aria-label={`${f.esEfectivo ? 'Contado' : 'Verificado'} en ${f.nombre}`}
                      value={contado[f.medioPagoId] ?? '0'}
                      onChange={(e) => setContado((c) => ({ ...c, [f.medioPagoId]: e.target.value }))}
                      disabled={bloqueada}
                      style={{ fontWeight: 700 }}
                    />
                  </span>
                </div>
              ))}
              <div className="fila-arqueo" style={{ borderTop: '2px solid var(--borde-2)' }}>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <b>Total</b>
                  <span className="suave chico">Esperado {formatearImporte(totalEsperado)}</span>
                  <Diferencia centavos={completo ? totalContado - totalEsperado : null} />
                </span>
                <b style={{ textAlign: 'right' }}>{formatearImporte(totalContado)}</b>
              </div>
            </section>
            {intento && !completo && <span className="error-msj">Completá lo contado o verificado de cada medio. Si no hubo nada, poné 0.</span>}

            <label className="campo">
              Observación (opcional)
              <textarea className="input" rows={3} value={observacion} onChange={(e) => setObservacion(e.target.value)} placeholder="Ej.: faltante de $ 500, posible error de vuelto" maxLength={500} style={{ height: 'auto', paddingTop: 10 }} />
            </label>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'flex-end' }}>
              <Link to="/jornada" className="btn-gris" style={{ textDecoration: 'none' }}>
                Todavía no
              </Link>
              <button
                type="button"
                className="btn"
                disabled={bloqueada || cerrar.isPending}
                onClick={() => {
                  setIntento(true);
                  if (completo) setConfirmando(true);
                }}
              >
                Cerrar jornada
              </button>
            </div>
          </>
        )}
      </main>

      {confirmando && (
        <div className="dialogo-centro">
          <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="cierre-t">
            <h2 className="titulo" id="cierre-t">
              {enCero.length ? (enCero.length === 1 ? 'Quedó un medio en $ 0' : `Quedaron ${enCero.length} medios en $ 0`) : '¿Cerrar la jornada?'}
            </h2>
            {enCero.length > 0 && (
              <ul className="nota acento" style={{ margin: 0, paddingLeft: 28, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {enCero.map((f) => (
                  <li key={f.medioPagoId}>
                    {f.nombre}: {f.esEfectivo ? 'contado' : 'verificado'} $ 0, esperado {formatearImporte(f.esperadoCentavos)}, diferencia {formatearImporte(-f.esperadoCentavos)}.
                  </li>
                ))}
              </ul>
            )}
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>
              Se registra el arqueo con una diferencia total de <strong style={{ color: 'var(--texto)' }}>{formatearImporte(totalContado - totalEsperado)}</strong>. Una vez cerrada, la jornada no se puede modificar.
            </p>
            <button type="button" className="btn" onClick={confirmar}>
              {enCero.length ? 'Sí, cerrar igual' : 'Sí, cerrar jornada'}
            </button>
            <button type="button" className="btn-gris" onClick={() => setConfirmando(false)}>
              Volver
            </button>
          </div>
        </div>
      )}
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </>
  );
}
