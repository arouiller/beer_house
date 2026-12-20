import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { CuentaResumen, EstadoSesion } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { puede } from '../../../shared/permisos.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useActualizarAhora } from '../../api/consultas.js';
import { CLAVES, useAbrirConNombre, useAbrirMesa, useSalon } from '../../api/operacion.js';
import { Cabecera, ChipUsuario } from '../../componentes/Cabecera.js';
import { Franjas } from '../../componentes/Franjas.js';
import { Actualizacion, AvisoConflicto, SinJornada, useAhora } from '../../componentes/Operacion.js';
import { duracion, fechaJornada } from '../../formato.js';

function Marcas({ c }: { c: CuentaResumen }) {
  return (
    <>
      {c.creditoCentavos > 0 && <span className="badge cred">A favor {formatearImporte(c.creditoCentavos)}</span>}
      {c.itemsListos > 0 && <span className="badge listo">{c.itemsListos === 1 ? '1 listo' : `${c.itemsListos} listos`}</span>}
      {c.pidioCuenta && <span className="badge pide">Pidió la cuenta</span>}
    </>
  );
}

const debe = (c: CuentaResumen) => (c.consumidoCentavos === 0 && c.items === 0 ? 'Sin consumo' : c.saldoCentavos > 0 ? `Debe ${formatearImporte(c.saldoCentavos)}` : 'Pagó todo');

/**
 * Listado de mesas (RF-SAL-02 y 03, prototipos 3, Mesas): la pantalla de
 * inicio del Mozo, con las dos franjas arriba y una sola consulta que se
 * actualiza sola cada 30 s (05 §7.1). Dos pestañas: las mesas numeradas, con
 * su alias, y las mesas con nombre (P-25). Cada cuenta muestra lo que debe,
 * lo consumido y el crédito (DA-24).
 */
export function Salon({ sesion }: { sesion: EstadoSesion }) {
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const pestania = params.get('ver') === 'nombre' || params.get('ver') === 'barra' ? 'nombre' : 'mesas';
  const consulta = useSalon();
  const actualizar = useActualizarAhora(CLAVES.salon);
  const abrirMesa = useAbrirMesa();
  const abrirConNombre = useAbrirConNombre();
  const ahora = useAhora(30_000);
  const [hojaMesa, setHojaMesa] = useState<{ id: number; nombre: string; sector: string } | null>(null);
  const [hojaBarra, setHojaBarra] = useState(false);
  const [nombre, setNombre] = useState('');
  const [errorHoja, setErrorHoja] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const d = consulta.data;
  const gerente = sesion.rolActivo === 'GERENTE';

  // RN-26: el nombre no se repite entre las cuentas abiertas, como nombre o como alias.
  const abiertas = [...(d?.conNombre ?? []), ...(d?.sectores.flatMap((s) => s.mesas.map((m) => m.cuenta)) ?? [])];
  const usados = new Set(abiertas.flatMap((c) => (c?.nombre ? [c.nombre.trim().toLowerCase()] : [])));
  const repetido = usados.has(nombre.trim().toLowerCase());
  const sugerencias = [1, 2, 3, 4, 5].map((n) => `Banqueta ${n}`).filter((s) => !usados.has(s.toLowerCase()));

  const confirmarMesa = () => {
    if (!hojaMesa) return;
    abrirMesa.mutate(hojaMesa.id, {
      onSuccess: (r) => navegar(`/cuentas/${r.id}/pedido`),
      onError: (e) => {
        setHojaMesa(null);
        setError(e);
      },
    });
  };
  const confirmarBarra = (ev: FormEvent) => {
    ev.preventDefault();
    setErrorHoja(null);
    if (!nombre.trim()) return setErrorHoja('Escribí un nombre para la cuenta.');
    if (repetido) return setErrorHoja('Ya hay una cuenta abierta con ese nombre. Elegí otro.');
    abrirConNombre.mutate(nombre.trim(), {
      onSuccess: (r) => navegar(`/cuentas/${r.id}/pedido`),
      onError: (err) => {
        if (err instanceof ErrorDeApi && err.codigo === 'NOMBRE_EN_USO') {
          setErrorHoja(err.message);
          const sugerencia = err.cuerpo?.datos?.sugerencia;
          if (typeof sugerencia === 'string') setNombre(sugerencia);
          return;
        }
        setHojaBarra(false);
        setError(err);
      },
    });
  };
  const cuentaExistente = error instanceof ErrorDeApi && error.codigo === 'MESA_OCUPADA' ? (error.cuerpo?.datos?.cuentaId as number | undefined) : undefined;

  return (
    <>
      {gerente && <Cabecera sesion={sesion} titulo="Mesas y barra" />}
      <div className="cel">
        <header className="cel-cab" style={gerente ? { position: 'static' } : undefined}>
          <div className="fila-cab">
            <div className="seg" role="tablist" aria-label="Listado">
              <button type="button" role="tab" aria-selected={pestania === 'mesas'} aria-pressed={pestania === 'mesas'} onClick={() => setParams({}, { replace: true })}>
                Mesas
              </button>
              <button type="button" role="tab" aria-selected={pestania === 'nombre'} aria-pressed={pestania === 'nombre'} onClick={() => setParams({ ver: 'nombre' }, { replace: true })}>
                Con nombre · {d?.conNombre.length ?? 0}
              </button>
            </div>
            {!gerente && <ChipUsuario sesion={sesion} />}
          </div>
          <div className="fila-cab">
            {d?.jornada ? <span className="suave chico">Jornada del {fechaJornada(d.jornada.fecha)}</span> : <span />}
            {!gerente && puede(sesion.rolActivo, 'CAMBIAR_DISPONIBILIDAD') && (
              <Link className="btn-gris" to="/disponibilidad" style={{ textDecoration: 'none', minHeight: 40 }}>
                Disponibilidad
              </Link>
            )}
          </div>
          <Actualizacion
            actualizadoEn={consulta.dataUpdatedAt}
            automatica
            intervalo={d?.intervalo_actualizacion_segundos}
            falla={consulta.isError}
            cargando={consulta.isFetching}
            onActualizar={() => void actualizar()}
          />
        </header>

        <main className="cuerpo">
          {d && (puede(sesion.rolActivo, 'VENDER_MOSTRADOR') || puede(sesion.rolActivo, 'GESTIONAR_PRESTAMOS')) && (
            <nav className="accesos" aria-label="Growlers">
              {d.jornada && puede(sesion.rolActivo, 'VENDER_MOSTRADOR') && (
                <Link className="btn-gris" to="/mostrador">
                  Venta de mostrador
                </Link>
              )}
              {puede(sesion.rolActivo, 'GESTIONAR_PRESTAMOS') && (
                <Link className="btn-gris" to="/prestamos">
                  Growlers prestados · {d.envasesPrestados}
                </Link>
              )}
            </nav>
          )}
          {consulta.isPending && <p className="cargando">Cargando…</p>}
          {d && !d.jornada && <SinJornada onActualizar={() => void actualizar()} />}
          {d?.jornada && (
            <>
              <Franjas barra={d.paraPrepararBarra} entregar={d.paraEntregar} />

              {pestania === 'mesas' && (
                <>
                  {d.sectores.map((s) => (
                    <section key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-label={s.nombre}>
                      <h2 className="rotulo">{s.nombre}</h2>
                      <div className="grilla-mesas">
                        {s.mesas.map((m) =>
                          m.cuenta ? (
                            <button
                              key={m.id}
                              type="button"
                              className={`mesa${m.cuenta.itemsListos > 0 ? ' listos' : ''}`}
                              onClick={() => navegar(`/cuentas/${m.cuenta!.id}`)}
                              aria-label={`Mesa ${m.nombre}${m.cuenta.nombre ? ` · ${m.cuenta.nombre}` : ''}, ocupada, ${debe(m.cuenta)}${m.cuenta.itemsListos ? `, ${m.cuenta.itemsListos} listos` : ''}`}
                            >
                              <span className="n">{m.nombre}</span>
                              {m.cuenta.nombre && <span className="alias-m">{m.cuenta.nombre}</span>}
                              <span className={`saldo-m${m.cuenta.saldoCentavos > 0 ? '' : ' cero'}`}>{debe(m.cuenta)}</span>
                              <span className="suave" style={{ fontSize: 12 }}>
                                {formatearImporte(m.cuenta.consumidoCentavos)} · {duracion(m.cuenta.abiertaEn, ahora)}
                              </span>
                              <Marcas c={m.cuenta} />
                            </button>
                          ) : (
                            <button key={m.id} type="button" className="mesa libre" onClick={() => setHojaMesa({ id: m.id, nombre: m.nombre, sector: s.nombre })} aria-label={`Mesa ${m.nombre}, libre`}>
                              <span className="n">{m.nombre}</span>
                              <span className="suave chico">Libre</span>
                            </button>
                          ),
                        )}
                      </div>
                    </section>
                  ))}
                </>
              )}

              {pestania === 'nombre' && (
                <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-label="Mesas con nombre">
                  <p className="suave chico" style={{ margin: 0 }}>
                    Clientes de la barra y grupos que todavía no tienen mesa.
                  </p>
                  {d.conNombre.map((c) => (
                    <FilaCuenta key={c.id} c={c} ahora={ahora} onAbrir={() => navegar(`/cuentas/${c.id}`)} />
                  ))}
                  {d.conNombre.length === 0 && <p className="suave">No hay mesas con nombre abiertas.</p>}
                  <button
                    type="button"
                    className="btn-gris"
                    style={{ minHeight: 52 }}
                    onClick={() => {
                      setNombre('');
                      setErrorHoja(null);
                      setHojaBarra(true);
                    }}
                  >
                    + Nueva mesa con nombre
                  </button>
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {hojaMesa && (
        <div className="hoja-velo" onClick={() => setHojaMesa(null)}>
          <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="hoja-t" onClick={(e) => e.stopPropagation()}>
            <span className="suave chico">{hojaMesa.sector} · Abrir cuenta</span>
            <h2 className="titulo" id="hoja-t">
              Mesa {hojaMesa.nombre} está libre
            </h2>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>Se abre una cuenta nueva a tu nombre y pasás directo a cargar el pedido.</p>
            <button type="button" className="btn" style={{ minHeight: 58, fontSize: 18 }} disabled={abrirMesa.isPending} onClick={confirmarMesa}>
              Abrir cuenta y cargar pedido
            </button>
            <button type="button" className="btn-gris" onClick={() => setHojaMesa(null)}>
              Cancelar
            </button>
          </section>
        </div>
      )}

      {hojaBarra && (
        <div className="hoja-velo" onClick={() => setHojaBarra(false)}>
          <form className="hoja" role="dialog" aria-modal="true" aria-labelledby="hoja-barra" onClick={(e) => e.stopPropagation()} onSubmit={confirmarBarra} noValidate>
            <h2 className="titulo" id="hoja-barra">
              Nueva mesa con nombre
            </h2>
            <div className="campo">
              <label htmlFor="nombre-barra">Nombre para reconocer al cliente o al grupo</label>
              <span className="ayuda" id="nombre-barra-ayuda">
                Por ejemplo: Lucas, Gorra roja o Grupo de Ana. Después se le puede asignar una mesa.
              </span>
              <input
                id="nombre-barra"
                className={`input grande${errorHoja || repetido ? ' error' : ''}`}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                autoComplete="off"
                autoFocus
                aria-describedby="nombre-barra-ayuda"
              />
              {(errorHoja || repetido) && <span className="error-msj">{errorHoja ?? 'Ya hay una cuenta abierta con ese nombre. Elegí otro.'}</span>}
            </div>
            {sugerencias.length > 0 && (
              <div className="sugerencias">
                {sugerencias.map((s) => (
                  <button key={s} type="button" onClick={() => setNombre(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            <button type="submit" className="btn" style={{ minHeight: 58, fontSize: 18 }} disabled={abrirConNombre.isPending}>
              Abrir cuenta y cargar pedido
            </button>
            <button type="button" className="btn-gris" onClick={() => setHojaBarra(false)}>
              Cancelar
            </button>
          </form>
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

function FilaCuenta({ c, ahora, onAbrir }: { c: CuentaResumen; ahora: number; onAbrir: () => void }) {
  return (
    <button type="button" className={`cbarra${c.itemsListos > 0 ? ' listos' : ''}`} onClick={onAbrir} aria-label={`${c.titulo}, ${debe(c)}`}>
      <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ fontWeight: 700, fontSize: 17 }}>{c.titulo}</span>
        <span className="suave" style={{ fontSize: 12 }}>
          {formatearImporte(c.consumidoCentavos)} · {duracion(c.abiertaEn, ahora)}
        </span>
        <span className="chips">
          <Marcas c={c} />
        </span>
      </span>
      <span className={`saldo-m${c.saldoCentavos > 0 ? '' : ' cero'}`}>{debe(c)}</span>
    </button>
  );
}
