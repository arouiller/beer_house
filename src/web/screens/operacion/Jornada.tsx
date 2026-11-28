import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import type { EstadoSesion } from '../../../shared/api.js';
import { formatearImporte, leerImporte } from '../../../shared/importes.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useActualizarAhora } from '../../api/consultas.js';
import { CLAVES, useAbrirJornada, useJornada } from '../../api/operacion.js';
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
  const [texto, setTexto] = useState('');
  const [falta, setFalta] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const centavos = leerImporte(texto);
    if (centavos === null || centavos < 0) return setFalta('Escribí el efectivo con que arranca la caja, por ejemplo 20000. Si no hay, poné 0.');
    setFalta(null);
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
          onChange={(e) => setTexto(e.target.value)}
          placeholder="$ 0"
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
      <button type="submit" className="btn" style={{ minHeight: 58, fontSize: 18 }} disabled={abrir.isPending}>
        Abrir jornada
      </button>
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </form>
  );
}

function Panel({ fecha, resumen: r }: { fecha: string; resumen: NonNullable<import('../../../shared/api.js').PanelJornada['resumen']> }) {
  const navegar = useNavigate();
  const ahora = useAhora(30_000);
  const maximo = Math.max(1, ...r.cobradoPorMedio.map((m) => m.totalCentavos));
  const cobrado = r.cobradoPorMedio.reduce((s, m) => s + m.totalCentavos, 0);
  const abiertoTotal = r.cuentasAbiertas.reduce((s, c) => s + c.totalCentavos, 0);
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
          <span className="suave chico">Efectivo inicial {formatearImporte(r.efectivoInicialCentavos)} más lo cobrado en efectivo.</span>
        </section>
        <section className="card grupo" aria-labelledby="cobrado-t">
          <h2 className="rotulo" id="cobrado-t">
            Cobrado · {r.cuentasCobradas === 1 ? '1 cuenta' : `${r.cuentasCobradas} cuentas`}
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
            Cuentas abiertas · {r.cuentasAbiertas.length} · {formatearImporte(abiertoTotal)}
          </h2>
          {r.cuentasAbiertas.length === 0 && <span className="suave chico">No hay cuentas abiertas.</span>}
          <div className="lista">
            {r.cuentasAbiertas.map((c) => (
              <button key={c.id} type="button" className="cuenta-barra" onClick={() => navegar(`/cuentas/${c.id}`)}>
                <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span className="nombre">{c.titulo}</span>
                  <span className="suave chico">
                    {c.tipo === 'MESA' ? 'Mesa' : 'Barra'} · abierta hace {duracion(c.abiertaEn, ahora)}
                  </span>
                </span>
                <b>{formatearImporte(c.totalCentavos)}</b>
              </button>
            ))}
          </div>
        </section>
      </div>
      <p className="suave chico" style={{ margin: 0 }}>
        El cobro, los movimientos de caja y el cierre de la jornada llegan en las etapas 4 y 5.
      </p>
    </>
  );
}
