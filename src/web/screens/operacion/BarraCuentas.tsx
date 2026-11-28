import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import type { EstadoSesion } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useActualizarAhora } from '../../api/consultas.js';
import { CLAVES, useAbrirBarra, useBarra } from '../../api/operacion.js';
import { Cabecera, ChipUsuario } from '../../componentes/Cabecera.js';
import { Actualizacion, AvisoConflicto, SinJornada } from '../../componentes/Operacion.js';
import { ParaEntregar } from '../../componentes/ParaEntregar.js';
import { hora } from '../../formato.js';

/**
 * Cuentas de barra abiertas (RF-SAL-03, prototipos 1, BarraCuentas). Se
 * actualiza sola cada 30 s (RF-COM-10). Cada cliente de la barra tiene su
 * cuenta, con un nombre amistoso único entre las abiertas (CU-09 2a).
 */
export function BarraCuentas({ sesion }: { sesion: EstadoSesion }) {
  const navegar = useNavigate();
  const consulta = useBarra();
  const actualizar = useActualizarAhora(CLAVES.barra);
  const abrir = useAbrirBarra();
  const [hoja, setHoja] = useState(false);
  const [nombre, setNombre] = useState('');
  const [errorHoja, setErrorHoja] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const d = consulta.data;
  const gerente = sesion.rolActivo === 'GERENTE';

  const usados = new Set((d?.cuentas ?? []).map((c) => c.nombre.trim().toLowerCase()));
  const repetido = usados.has(nombre.trim().toLowerCase());
  const sugerencias = [1, 2, 3, 4, 5].map((n) => `Banqueta ${n}`).filter((s) => !usados.has(s.toLowerCase()));

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setErrorHoja(null);
    if (!nombre.trim()) return setErrorHoja('Escribí un nombre para la cuenta.');
    if (repetido) return setErrorHoja('Ya hay una cuenta abierta con ese nombre. Elegí otro.');
    abrir.mutate(nombre.trim(), {
      onSuccess: (r) => navegar(`/cuentas/${r.id}/pedido`),
      onError: (err) => (err instanceof ErrorDeApi && err.codigo === 'NOMBRE_REPETIDO' ? setErrorHoja(err.message) : (setHoja(false), setError(err))),
    });
  };

  return (
    <>
      {gerente && <Cabecera sesion={sesion} titulo="Barra" />}
      <div className="cel">
        <header className="cel-cab" style={gerente ? { position: 'static' } : undefined}>
          {!gerente && (
            <div className="fila-cab">
              <h1 className="titulo" style={{ fontSize: 30 }}>
                Cuentas de barra
              </h1>
              <ChipUsuario sesion={sesion} />
            </div>
          )}
          {!gerente && (
            <Link className="btn-gris" to="/comandas/barra" style={{ textDecoration: 'none', alignSelf: 'flex-start' }}>
              ← Comandas de barra
            </Link>
          )}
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
          {consulta.isPending && <p className="cargando">Cargando…</p>}
          {d && !d.jornada && <SinJornada onActualizar={() => void actualizar()} />}
          {d?.jornada && (
            <>
              <ParaEntregar cuentas={d.paraEntregar} />
              <button
                type="button"
                className="btn"
                style={{ minHeight: 58, fontSize: 18 }}
                onClick={() => {
                  setNombre('');
                  setErrorHoja(null);
                  setHoja(true);
                }}
              >
                + Nueva cuenta de barra
              </button>
              <div className="lista">
                {d.cuentas.map((c) => (
                  <button key={c.id} type="button" className={`cuenta-barra${c.itemsListos > 0 ? ' listos' : ''}`} onClick={() => navegar(`/cuentas/${c.id}`)}>
                    <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span className="nombre" style={{ fontSize: 18 }}>
                        {c.nombre}
                      </span>
                      <span className="suave chico">
                        Abierta {hora(c.abiertaEn)} · {c.items === 1 ? '1 ítem' : `${c.items} ítems`}
                      </span>
                      {c.itemsListos > 0 && <span className="badge">{c.itemsListos === 1 ? '1 listo' : `${c.itemsListos} listos`}</span>}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: 17 }}>{formatearImporte(c.totalCentavos)}</span>
                  </button>
                ))}
                {d.cuentas.length === 0 && <p className="suave">No hay cuentas de barra abiertas.</p>}
              </div>
            </>
          )}
        </main>
      </div>

      {hoja && (
        <div className="hoja-velo" onClick={() => setHoja(false)}>
          <form className="hoja" role="dialog" aria-modal="true" aria-labelledby="hoja-barra" onClick={(e) => e.stopPropagation()} onSubmit={enviar} noValidate>
            <h2 className="titulo" id="hoja-barra">
              Nueva cuenta de barra
            </h2>
            <div className="campo">
              <label htmlFor="nombre-barra">Nombre para reconocer al cliente</label>
              <span className="ayuda" id="nombre-barra-ayuda">
                Por ejemplo: Lucas, Gorra roja o Banqueta 3.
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
            <button type="submit" className="btn" style={{ minHeight: 58, fontSize: 18 }} disabled={abrir.isPending}>
              Abrir cuenta y cargar pedido
            </button>
            <button type="button" className="btn-gris" onClick={() => setHoja(false)}>
              Cancelar
            </button>
          </form>
        </div>
      )}
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </>
  );
}
