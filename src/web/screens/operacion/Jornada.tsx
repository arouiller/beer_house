import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import type { EstadoSesion, MovimientoCaja, PanelJornada } from '../../../shared/api.js';
import { formatearImporte, leerImporte } from '../../../shared/importes.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useActualizarAhora } from '../../api/consultas.js';
import { CLAVES, useAbrirJornada, useAnularMovimiento, useJornada, useMovimiento } from '../../api/operacion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { Cabecera } from '../../componentes/Cabecera.js';
import { Actualizacion, AvisoConflicto, useAhora } from '../../componentes/Operacion.js';
import { duracion, fechaJornada, hora } from '../../formato.js';

/**
 * Panel de la jornada (CU-08, RF-CAJ-03, prototipos 2, Jornada). Sin jornada
 * abierta, el gerente la abre con el efectivo inicial. Con la jornada
 * abierta, muestra el resumen de caja y las cuentas abiertas. Se actualiza al
 * abrirlo, con el botón y después de cada operación propia.
 */
export function Jornada({ sesion }: { sesion: EstadoSesion }) {
  const consulta = useJornada();
  const actualizar = useActualizarAhora(CLAVES.jornada);
  const d = consulta.data;
  return (
    <>
      <Cabecera sesion={sesion} titulo="Jornada" />
      <main className="pagina" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Actualizacion
          actualizadoEn={consulta.dataUpdatedAt}
          automatica={false}
          intervalo={undefined}
          falla={consulta.isError}
          cargando={consulta.isFetching}
          onActualizar={() => void actualizar()}
        />
        {consulta.isPending && <p className="cargando">Cargando…</p>}
        {d && !d.jornada && <AbrirJornada />}
        {d?.jornada && d.resumen && <Panel fecha={d.jornada.fecha} resumen={d.resumen} />}
      </main>
    </>
  );
}

function AbrirJornada() {
  const abrir = useAbrirJornada();
  const avisar = useAviso();
  const [texto, setTexto] = useState('0');
  const [falta, setFalta] = useState<string | null>(null);
  const [sinEfectivo, setSinEfectivo] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const enviar = (e: FormEvent | null, confirmaCero = false) => {
    e?.preventDefault();
    const centavos = leerImporte(texto);
    if (centavos === null || centavos < 0) return setFalta('Escribí el efectivo con que arranca la caja, por ejemplo 20000. Si no hay, poné 0.');
    setFalta(null);
    // Pedido de valores en 0: abrir con $ 0 puede ser un olvido, se reconfirma.
    if (centavos === 0 && !confirmaCero) return setSinEfectivo(true);
    setSinEfectivo(false);
    abrir.mutate(centavos, {
      onSuccess: () => avisar('Jornada abierta. Ya se pueden abrir cuentas y cargar pedidos.'),
      onError: (err) => (err instanceof ErrorDeApi && err.estado === 400 ? setFalta(err.campos().efectivoInicialCentavos ?? err.message) : setError(err)),
    });
  };
  return (
    <form className="card grupo" style={{ maxWidth: 480 }} onSubmit={enviar} noValidate>
      <h1 className="titulo">Abrir la jornada</h1>
      <p style={{ margin: 0, color: 'var(--texto-2)' }}>Hasta que la abras, nadie puede abrir cuentas ni cargar pedidos.</p>
      <div className="campo">
        <label htmlFor="efectivo-inicial">Efectivo inicial en caja</label>
        <span className="ayuda" id="efectivo-ayuda">
          Lo que hay en la caja al empezar, para dar cambio.
        </span>
        <input
          id="efectivo-inicial"
          className={`input grande${falta ? ' error' : ''}`}
          inputMode="decimal"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setSinEfectivo(false);
          }}
          autoComplete="off"
          aria-describedby={falta ? 'efectivo-ayuda efectivo-error' : 'efectivo-ayuda'}
          aria-invalid={!!falta}
        />
        {falta && (
          <span className="error-msj" id="efectivo-error">
            {falta}
          </span>
        )}
      </div>
      {sinEfectivo ? (
        <>
          <p className="nota acento" role="alert" style={{ margin: 0 }}>
            Vas a abrir la jornada sin efectivo inicial ($ 0). ¿Confirmás?
          </p>
          <button type="button" className="btn" style={{ minHeight: 58, fontSize: 18 }} disabled={abrir.isPending} onClick={() => enviar(null, true)}>
            Sí, abrir sin efectivo
          </button>
          <button type="button" className="btn-gris" onClick={() => setSinEfectivo(false)}>
            Volver
          </button>
        </>
      ) : (
        <button type="submit" className="btn" style={{ minHeight: 58, fontSize: 18 }} disabled={abrir.isPending}>
          Abrir jornada
        </button>
      )}
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </form>
  );
}

function Panel({ fecha, resumen: r }: { fecha: string; resumen: NonNullable<PanelJornada['resumen']> }) {
  const navegar = useNavigate();
  const ahora = useAhora(30_000);
  const [nuevo, setNuevo] = useState(false);
  const [anulando, setAnulando] = useState<MovimientoCaja | null>(null);
  const maximo = Math.max(1, ...r.cobradoPorMedio.map((m) => m.totalCentavos));
  const cobrado = r.cobradoPorMedio.reduce((s, m) => s + m.totalCentavos, 0);
  const saldoTotal = r.cuentasAbiertas.reduce((s, c) => s + c.saldoCentavos, 0);
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h1 className="titulo" style={{ fontSize: 34, margin: 0 }}>
          Jornada del {fechaJornada(fecha)}
        </h1>
        <span className="suave">
          Abierta a las {hora(r.abiertaEn)} por {r.abiertaPor} · hace {duracion(r.abiertaEn, ahora)}
        </span>
      </div>
      <div className="panel-jornada">
        <section className="card grupo" aria-labelledby="caja-t">
          <h2 className="rotulo" id="caja-t">
            Efectivo esperado en caja
          </h2>
          <span className="cifra">{formatearImporte(r.efectivoEsperadoCentavos)}</span>
          <span className="suave chico">
            Efectivo inicial {formatearImporte(r.efectivoInicialCentavos)}, más lo cobrado en efectivo, menos las devoluciones y los retiros.
            {r.devueltoCentavos > 0 ? ` Devuelto en efectivo: ${formatearImporte(r.devueltoCentavos)}.` : ''}
          </span>
        </section>
        <section className="card grupo" aria-labelledby="cobrado-t">
          <h2 className="rotulo" id="cobrado-t">
            Cobrado · {r.cuentasCerradas === 1 ? '1 cuenta cerrada' : `${r.cuentasCerradas} cuentas cerradas`}
          </h2>
          <span className="cifra">{formatearImporte(cobrado)}</span>
          {r.cobradoPorMedio.length === 0 && <span className="suave chico">Todavía no se cobró nada.</span>}
          {r.cobradoPorMedio.map((m) => (
            <div key={m.medioPagoId} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div className="fila-cab">
                <span>{m.nombre}</span>
                <b>{formatearImporte(m.totalCentavos)}</b>
              </div>
              <div className="barra-medio" style={{ width: `${Math.round((m.totalCentavos / maximo) * 100)}%` }} />
            </div>
          ))}
        </section>
        <section className="card grupo" aria-labelledby="abiertas-t">
          <h2 className="rotulo" id="abiertas-t">
            Cuentas abiertas · {r.cuentasAbiertas.length} · deben {formatearImporte(saldoTotal)}
          </h2>
          {r.cuentasAbiertas.length === 0 && <span className="suave chico">No hay cuentas abiertas.</span>}
          <div className="lista">
            {r.cuentasAbiertas.map((c) => (
              <button key={c.id} type="button" className="cuenta-barra" onClick={() => navegar(`/cuentas/${c.id}`)}>
                <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span className="nombre">{c.titulo}</span>
                  <span className="suave chico">
                    {c.tipo === 'MESA' ? 'Mesa' : 'Mesa con nombre'} · abierta hace {duracion(c.abiertaEn, ahora)}
                  </span>
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <b>{c.saldoCentavos > 0 ? `Debe ${formatearImporte(c.saldoCentavos)}` : 'Pagó todo'}</b>
                  <span className="suave chico">{formatearImporte(c.consumidoCentavos)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        {r.cerradas.length > 0 && (
          <section className="card grupo" aria-labelledby="cerradas-t">
            <h2 className="rotulo" id="cerradas-t">
              Cuentas cerradas · {r.cerradas.length}
            </h2>
            <span className="suave chico">Tocá una para verla. Desde ahí el gerente la puede reabrir.</span>
            <div className="lista">
              {r.cerradas.map((c) => (
                <button key={c.id} type="button" className="cuenta-barra" onClick={() => navegar(`/cuentas/${c.id}`)}>
                  <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span className="nombre">{c.titulo}</span>
                    <span className="suave chico">
                      Cerrada a las {hora(c.cerradaEn)} por {c.cerradaPor.split(' ')[0]}
                    </span>
                  </span>
                  <b>{formatearImporte(c.consumidoCentavos)}</b>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
      <section className="card grupo" aria-labelledby="mov-t">
        <div className="fila-cab">
          <h2 className="rotulo" id="mov-t">
            Movimientos de caja
          </h2>
          <button type="button" className="btn-sec" onClick={() => setNuevo(true)}>
            + Retiro o gasto
          </button>
        </div>
        {r.movimientos.length === 0 && <span className="suave chico">Sin retiros ni gastos.</span>}
        {r.movimientos.map((m) => (
          <div key={m.id} className="fila-cab" style={{ opacity: m.anulado ? 0.55 : 1, alignItems: 'center' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontWeight: 600, textDecoration: m.anulado ? 'line-through' : undefined }}>
                {m.tipo === 'RETIRO' ? 'Retiro' : 'Gasto'} · {m.motivo}
              </span>
              <span className="suave chico">
                {hora(m.en)} · {m.usuario.split(' ')[0]}
                {m.anulado ? ` · anulado: ${m.motivoAnulacion}` : ''}
              </span>
            </span>
            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <b>− {formatearImporte(m.importeCentavos)}</b>
              {!m.anulado && (
                <button type="button" className="btn-gris" style={{ minHeight: 40 }} onClick={() => setAnulando(m)} aria-label={`Anular ${m.tipo === 'RETIRO' ? 'retiro' : 'gasto'} ${m.motivo}`}>
                  Anular
                </button>
              )}
            </span>
          </div>
        ))}
      </section>
      <button type="button" className="btn" style={{ minHeight: 58, fontSize: 18, alignSelf: 'flex-start' }} onClick={() => navegar('/jornada/cierre')}>
        Cerrar jornada…
      </button>
      {nuevo && <DialogoMovimiento esperado={r.efectivoEsperadoCentavos} onCerrar={() => setNuevo(false)} />}
      {anulando && <DialogoAnularMovimiento movimiento={anulando} onCerrar={() => setAnulando(null)} />}
    </>
  );
}

/** CU-20: retiro o gasto de efectivo, con importe y motivo. */
function DialogoMovimiento({ esperado, onCerrar }: { esperado: number; onCerrar: () => void }) {
  const registrar = useMovimiento();
  const avisar = useAviso();
  const [tipo, setTipo] = useState<'RETIRO' | 'GASTO'>('RETIRO');
  const [importe, setImporte] = useState('0');
  const [motivo, setMotivo] = useState('');
  const [errores, setErrores] = useState<{ importe?: string; motivo?: string }>({});
  const [supera, setSupera] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const enviar = (confirmaSupera: boolean) => {
    const centavos = leerImporte(importe);
    const e: typeof errores = {};
    if (centavos === null) e.importe = 'Escribí el importe, por ejemplo 5000.';
    else if (centavos <= 0) e.importe = 'El importe tiene que ser mayor que $ 0.';
    if (!motivo.trim()) e.motivo = 'El motivo es obligatorio.';
    setErrores(e);
    if (centavos === null || e.importe || e.motivo) return;
    // 2b: si supera el efectivo esperado, se advierte antes de mandar.
    if (!confirmaSupera && centavos > esperado) return setSupera(`Supera el efectivo esperado en caja (${formatearImporte(esperado)}).`);
    registrar.mutate(
      { tipo, importeCentavos: centavos, motivo: motivo.trim(), confirmaSupera },
      {
        onSuccess: () => {
          onCerrar();
          avisar(`${tipo === 'RETIRO' ? 'Retiro' : 'Gasto'} de ${formatearImporte(centavos)} registrado.`);
        },
        onError: (err) => {
          if (err instanceof ErrorDeApi && err.codigo === 'SUPERA_EFECTIVO') setSupera(err.message);
          else if (err instanceof ErrorDeApi && err.estado === 400) setErrores({ importe: err.campos().importeCentavos, motivo: err.campos().motivo });
          else setError(err);
        },
      },
    );
  };

  return (
    <div className="dialogo-centro">
      <form
        className="dialogo"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mov-nuevo-t"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar(false);
        }}
      >
        <h2 className="titulo" id="mov-nuevo-t">
          Movimiento de caja
        </h2>
        <div className="seg ancho" role="group" aria-label="Tipo">
          <button type="button" aria-pressed={tipo === 'RETIRO'} onClick={() => setTipo('RETIRO')}>
            Retiro
          </button>
          <button type="button" aria-pressed={tipo === 'GASTO'} onClick={() => setTipo('GASTO')}>
            Gasto
          </button>
        </div>
        <div className="campo">
          <label htmlFor="mov-importe">Importe</label>
          <span className="prefijo">
            <span>$</span>
            <input id="mov-importe" className={`input${errores.importe ? ' error' : ''}`} inputMode="decimal" value={importe} onChange={(e) => setImporte(e.target.value)} autoFocus autoComplete="off" />
          </span>
          {errores.importe && <span className="error-msj">{errores.importe}</span>}
        </div>
        <div className="campo">
          <label htmlFor="mov-motivo">Motivo</label>
          <input
            id="mov-motivo"
            className={`input${errores.motivo ? ' error' : ''}`}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder={tipo === 'RETIRO' ? 'Retiro para resguardo' : 'Compra de hielo'}
            maxLength={300}
            autoComplete="off"
          />
          {errores.motivo && <span className="error-msj">{errores.motivo}</span>}
        </div>
        {supera ? (
          <>
            <p className="nota acento" role="alert" style={{ margin: 0 }}>
              {supera} ¿Lo registrás igual?
            </p>
            <button type="button" className="btn" disabled={registrar.isPending} onClick={() => enviar(true)}>
              Sí, registrar igual
            </button>
          </>
        ) : (
          <button type="submit" className="btn" disabled={registrar.isPending}>
            Registrar {tipo === 'RETIRO' ? 'retiro' : 'gasto'}
          </button>
        )}
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Cancelar
        </button>
        {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
      </form>
    </div>
  );
}

/** CU-20 3a: anular un movimiento cargado por error, con motivo. */
function DialogoAnularMovimiento({ movimiento: m, onCerrar }: { movimiento: MovimientoCaja; onCerrar: () => void }) {
  const anular = useAnularMovimiento();
  const avisar = useAviso();
  const [motivo, setMotivo] = useState('');
  const [falta, setFalta] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  return (
    <div className="dialogo-centro">
      <form
        className="dialogo"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="mov-anular-t"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!motivo.trim()) return setFalta(true);
          anular.mutate(
            { id: m.id, motivo: motivo.trim() },
            {
              onSuccess: () => {
                onCerrar();
                avisar('Movimiento anulado.');
              },
              onError: setError,
            },
          );
        }}
      >
        <h2 className="titulo" id="mov-anular-t">
          ¿Anular el {m.tipo === 'RETIRO' ? 'retiro' : 'gasto'} de {formatearImporte(m.importeCentavos)}?
        </h2>
        <div className="campo">
          <label htmlFor="mov-anular-motivo">Motivo de la anulación</label>
          <input
            id="mov-anular-motivo"
            className={`input${falta && !motivo.trim() ? ' error' : ''}`}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Cargado por error"
            autoFocus
            maxLength={300}
          />
          {falta && !motivo.trim() && <span className="error-msj">El motivo es obligatorio.</span>}
        </div>
        <button type="submit" className="btn-peligro lleno" disabled={anular.isPending}>
          Anular movimiento
        </button>
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Volver
        </button>
        {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
      </form>
    </div>
  );
}
