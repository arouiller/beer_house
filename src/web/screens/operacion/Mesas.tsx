import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { EstadoSesion } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useActualizarAhora } from '../../api/consultas.js';
import { CLAVES, useAbrirMesa, useMesas } from '../../api/operacion.js';
import { Cabecera, ChipUsuario } from '../../componentes/Cabecera.js';
import { Actualizacion, AvisoConflicto, SinJornada, useAhora } from '../../componentes/Operacion.js';
import { ParaEntregar } from '../../componentes/ParaEntregar.js';
import { duracion, fechaJornada } from '../../formato.js';

/**
 * Listado de mesas por sector (RF-SAL-02, prototipos 2, Mesas). Se actualiza
 * solo cada 30 s (RF-COM-10). Una mesa libre se abre y se pasa a cargar el
 * pedido (CU-09); una ocupada abre su cuenta.
 */
export function Mesas({ sesion }: { sesion: EstadoSesion }) {
  const navegar = useNavigate();
  const consulta = useMesas();
  const actualizar = useActualizarAhora(CLAVES.mesas);
  const abrir = useAbrirMesa();
  const ahora = useAhora(30_000);
  const [soloListos, setSoloListos] = useState(false);
  const [hoja, setHoja] = useState<{ id: number; nombre: string; sector: string } | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const d = consulta.data;
  const gerente = sesion.rolActivo === 'GERENTE';

  const mesas = d?.sectores.flatMap((s) => s.mesas) ?? [];
  const conListos = mesas.filter((m) => (m.cuenta?.itemsListos ?? 0) > 0).length;

  const abrirCuenta = () => {
    if (!hoja) return;
    abrir.mutate(hoja.id, {
      onSuccess: (r) => navegar(`/cuentas/${r.id}/pedido`),
      onError: (e) => {
        setHoja(null);
        setError(e);
      },
    });
  };
  const cuentaExistente = error instanceof ErrorDeApi && error.codigo === 'MESA_OCUPADA' ? (error.cuerpo?.datos?.cuentaId as number | undefined) : undefined;

  return (
    <>
      {gerente && <Cabecera sesion={sesion} titulo="Mesas" />}
      <div className="cel">
        <header className="cel-cab" style={gerente ? { position: 'static' } : undefined}>
          {!gerente && (
            <div className="fila-cab">
              <h1 className="titulo" style={{ fontSize: 34 }}>
                Mesas
              </h1>
              <ChipUsuario sesion={sesion} />
            </div>
          )}
          {d?.jornada && <span className="suave chico">Jornada del {fechaJornada(d.jornada.fecha)}</span>}
          <Actualizacion
            actualizadoEn={consulta.dataUpdatedAt}
            automatica
            intervalo={d?.intervalo_actualizacion_segundos}
            falla={consulta.isError}
            cargando={consulta.isFetching}
            onActualizar={() => void actualizar()}
          />
          {d?.jornada && (
            <div className="filtros" role="group" aria-label="Mostrar">
              <button type="button" aria-pressed={!soloListos} onClick={() => setSoloListos(false)}>
                Todas · {mesas.length}
              </button>
              <button type="button" aria-pressed={soloListos} onClick={() => setSoloListos(true)}>
                Con listos · {conListos}
              </button>
            </div>
          )}
        </header>

        <main className="cuerpo">
          {consulta.isPending && <p className="cargando">Cargando…</p>}
          {d && !d.jornada && <SinJornada onActualizar={() => void actualizar()} />}
          {d?.jornada && (
            <>
              <ParaEntregar cuentas={d.paraEntregar} />
              {d.sectores.map((s) => {
                const visibles = s.mesas.filter((m) => !soloListos || (m.cuenta?.itemsListos ?? 0) > 0);
                if (visibles.length === 0) return null;
                return (
                  <section key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-label={s.nombre}>
                    <h2 className="rotulo">{s.nombre}</h2>
                    <div className="grilla-mesas">
                      {visibles.map((m) =>
                        m.cuenta ? (
                          <button
                            key={m.id}
                            type="button"
                            className={`mesa${m.cuenta.itemsListos > 0 ? ' listos' : ''}`}
                            onClick={() => navegar(`/cuentas/${m.cuenta!.id}`)}
                            aria-label={`Mesa ${m.nombre}, ocupada, ${formatearImporte(m.cuenta.totalCentavos)}${m.cuenta.itemsListos ? `, ${m.cuenta.itemsListos} listos` : ''}`}
                          >
                            <span className="n">{m.nombre}</span>
                            <span style={{ fontSize: 15, fontWeight: 700 }}>{formatearImporte(m.cuenta.totalCentavos)}</span>
                            <span className="suave" style={{ fontSize: 12 }}>
                              {duracion(m.cuenta.abiertaEn, ahora)}
                            </span>
                            {m.cuenta.itemsListos > 0 && <span className="badge">{m.cuenta.itemsListos === 1 ? '1 listo' : `${m.cuenta.itemsListos} listos`}</span>}
                          </button>
                        ) : (
                          <button key={m.id} type="button" className="mesa libre" onClick={() => setHoja({ id: m.id, nombre: m.nombre, sector: s.nombre })} aria-label={`Mesa ${m.nombre}, libre`}>
                            <span className="n">{m.nombre}</span>
                            <span className="suave chico">Libre</span>
                          </button>
                        ),
                      )}
                    </div>
                  </section>
                );
              })}
              {soloListos && conListos === 0 && <p className="suave">Ninguna mesa tiene ítems listos.</p>}
              <p className="suave chico" style={{ margin: 0, textAlign: 'center' }}>
                Tocá una mesa libre para abrir la cuenta, o una ocupada para verla.
              </p>
            </>
          )}
        </main>
      </div>

      {hoja && (
        <div className="hoja-velo" onClick={() => setHoja(null)}>
          <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="hoja-t" onClick={(e) => e.stopPropagation()}>
            <span className="suave chico">{hoja.sector} · Abrir cuenta</span>
            <h2 className="titulo" id="hoja-t">
              Mesa {hoja.nombre} está libre
            </h2>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>Se abre una cuenta nueva a tu nombre y pasás directo a cargar el pedido.</p>
            <button type="button" className="btn" style={{ minHeight: 58, fontSize: 18 }} disabled={abrir.isPending} onClick={abrirCuenta}>
              Abrir cuenta y cargar pedido
            </button>
            <button type="button" className="btn-gris" onClick={() => setHoja(null)}>
              Cancelar
            </button>
          </section>
        </div>
      )}

      {error && (
        <AvisoConflicto error={error} onCerrar={() => setError(null)}>
          {cuentaExistente && (
            <button type="button" className="btn" onClick={() => navegar(`/cuentas/${cuentaExistente}`)}>
              Ver la cuenta
            </button>
          )}
        </AvisoConflicto>
      )}
    </>
  );
}
