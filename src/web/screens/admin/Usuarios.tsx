import { useState, type FormEvent } from 'react';
import type { EstadoSesion, UsuarioListado } from '../../../shared/api.js';
import { compararNombres } from '../../../shared/orden.js';
import { DESCRIPCION_ROL, NOMBRE_ROL, ROLES, type Rol } from '../../../shared/permisos.js';
import { LARGO_MINIMO_CONTRASENA, normalizarNombreUsuario, sugerirContrasenaTemporal } from '../../../shared/usuarios.js';
import { ErrorDeApi } from '../../api/cliente.js';
import {
  useCrearUsuario,
  useDesactivarUsuario,
  useEditarUsuario,
  useReactivarUsuario,
  useRestablecerContrasena,
  useUsuarios,
} from '../../api/sesion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { Cabecera, SubnavAdministracion } from '../../componentes/Cabecera.js';
import { Campo } from '../../componentes/Campo.js';
import { inicial, primerNombre } from '../../componentes/MenuUsuario.js';

type Entrega = { chip: string; nombre: string; usuario: string; clave: string };
type Edicion = { modo: 'nuevo' } | { modo: 'existente'; usuario: UsuarioListado };

/** CU-03 Gestionar usuarios (prototipos 2, Usuarios). Solo Gerente. */
export function Usuarios({ sesion }: { sesion: EstadoSesion }) {
  const { data: usuarios, isPending, isError, error } = useUsuarios();
  const [filtro, setFiltro] = useState<'activos' | 'inactivos'>('activos');
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [entrega, setEntrega] = useState<Entrega | null>(null);

  const lista = usuarios ?? [];
  const visibles = lista.filter((u) => (filtro === 'activos' ? u.activo : !u.activo)).sort((a, b) => compararNombres(a.nombre, b.nombre));
  const gerentesActivos = lista.filter((u) => u.activo && u.roles.includes('GERENTE')).length;

  return (
    <>
      <Cabecera sesion={sesion} titulo="Usuarios" subnav={<SubnavAdministracion />} />
      <main className="pagina" style={{ maxWidth: 860 }}>
        <div className="encabezado">
          <div>
            <h1 className="titulo">Usuarios</h1>
            <p className="bajada">Quién entra al sistema y con qué roles.</p>
          </div>
          <button type="button" className="btn" onClick={() => setEdicion({ modo: 'nuevo' })}>
            + Nuevo usuario
          </button>
        </div>

        <div className="seg" role="group" aria-label="Mostrar">
          <button type="button" aria-pressed={filtro === 'activos'} onClick={() => setFiltro('activos')}>
            Activos · {lista.filter((u) => u.activo).length}
          </button>
          <button type="button" aria-pressed={filtro === 'inactivos'} onClick={() => setFiltro('inactivos')}>
            Inactivos · {lista.filter((u) => !u.activo).length}
          </button>
        </div>

        {isPending && <p className="cargando">Cargando…</p>}
        {isError && <p className="nota peligro">{error.message}</p>}
        <div className="lista">
          {visibles.map((u) => (
            <button key={u.id} type="button" className={`fila${u.activo ? '' : ' apagada'}`} onClick={() => setEdicion({ modo: 'existente', usuario: u })}>
              <span className={`avatar grande${u.activo ? '' : ' apagado'}`}>{inicial(u.nombre)}</span>
              <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 10px' }}>
                  <span className="nombre">{u.nombre}</span>
                  <span className="suave chico">usuario: {u.nombreUsuario}</span>
                </span>
                <span className="chips">
                  {u.roles.map((r) => (
                    <span key={r} className="chip">
                      {NOMBRE_ROL[r]}
                    </span>
                  ))}
                  {u.activo && u.debeCambiarContrasena && <span className="chip info">Todavía no eligió su contraseña</span>}
                </span>
              </span>
              <span className="suave" aria-hidden="true" style={{ fontSize: 22 }}>
                ›
              </span>
            </button>
          ))}
          {!isPending && visibles.length === 0 && <p className="suave" style={{ margin: '8px 0' }}>{filtro === 'activos' ? 'No hay usuarios activos.' : 'No hay usuarios inactivos.'}</p>}
        </div>

        <p className="nota">Los usuarios no se borran: se desactivan, y todo lo que hicieron queda en el historial.</p>
      </main>

      {edicion && (
        <Editor
          edicion={edicion}
          esUltimoGerente={edicion.modo === 'existente' && edicion.usuario.activo && edicion.usuario.roles.includes('GERENTE') && gerentesActivos === 1}
          onCerrar={() => setEdicion(null)}
          onEntrega={(e) => {
            setEdicion(null);
            setEntrega(e);
          }}
          onInactivo={() => setFiltro('activos')}
        />
      )}

      {entrega && <DialogoEntrega entrega={entrega} onCerrar={() => setEntrega(null)} />}
    </>
  );
}

function Editor({
  edicion,
  esUltimoGerente,
  onCerrar,
  onEntrega,
  onInactivo,
}: {
  edicion: Edicion;
  esUltimoGerente: boolean;
  onCerrar: () => void;
  onEntrega: (e: Entrega) => void;
  onInactivo: () => void;
}) {
  const avisar = useAviso();
  const crear = useCrearUsuario();
  const editar = useEditarUsuario();
  const restablecer = useRestablecerContrasena();
  const desactivar = useDesactivarUsuario();
  const reactivar = useReactivarUsuario();

  const u0 = edicion.modo === 'existente' ? edicion.usuario : null;
  const [nombre, setNombre] = useState(u0?.nombre ?? '');
  const [nombreUsuario, setNombreUsuario] = useState(u0?.nombreUsuario ?? '');
  const [roles, setRoles] = useState<Rol[]>(u0?.roles ?? []);
  const [clave, setClave] = useState(() => (u0 ? '' : sugerirContrasenaTemporal()));
  const [verClave, setVerClave] = useState(true);
  const [intentado, setIntentado] = useState(false);
  const [reset, setReset] = useState<string | null>(null);
  const [resetIntentado, setResetIntentado] = useState(false);
  const [confirmarDesactivar, setConfirmarDesactivar] = useState(false);
  const [errorServidor, setErrorServidor] = useState<ErrorDeApi | null>(null);

  const norm = normalizarNombreUsuario(nombreUsuario);
  const errores: Record<string, string> = {};
  if (!nombre.trim()) errores.nombre = 'Falta el nombre.';
  if (!norm) errores.nombreUsuario = 'Falta el nombre de usuario.';
  else if (/\s/.test(norm)) errores.nombreUsuario = 'Sin espacios. Por ejemplo: juanp.';
  if (roles.length === 0) errores.roles = 'Elegí al menos un rol.';
  if (!u0 && clave.length < LARGO_MINIMO_CONTRASENA) errores.contrasenaTemporal = `Tiene que tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres.`;
  const camposServidor = errorServidor?.campos() ?? {};
  const error = (k: string) => (intentado ? errores[k] : undefined) ?? camposServidor[k];
  const errorGeneral = errorServidor && Object.keys(camposServidor).length === 0 ? errorServidor.message : null;
  const ocupado = crear.isPending || editar.isPending;

  const alFallar = (e: Error) => setErrorServidor(e instanceof ErrorDeApi ? e : null);

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setIntentado(true);
    setErrorServidor(null);
    if (Object.keys(errores).length > 0) return;
    const datos = { nombre: nombre.trim(), nombreUsuario: norm, roles: ROLES.filter((r) => roles.includes(r)) };
    if (!u0) {
      crear.mutate(
        { ...datos, contrasenaTemporal: clave },
        { onSuccess: (nu) => onEntrega({ chip: 'Usuario creado', nombre: primerNombre(nu.nombre), usuario: nu.nombreUsuario, clave }), onError: alFallar },
      );
    } else {
      editar.mutate(
        { id: u0.id, ...datos },
        {
          onSuccess: () => {
            avisar('Cambios guardados.');
            onCerrar();
          },
          onError: alFallar,
        },
      );
    }
  };

  const asignarReset = () => {
    setResetIntentado(true);
    if (!u0 || reset === null || reset.length < LARGO_MINIMO_CONTRASENA) return;
    restablecer.mutate(
      { id: u0.id, contrasenaTemporal: reset },
      { onSuccess: () => onEntrega({ chip: 'Contraseña restablecida', nombre: primerNombre(u0.nombre), usuario: u0.nombreUsuario, clave: reset }), onError: alFallar },
    );
  };

  return (
    <div className="velo">
      <section className="panel" role="dialog" aria-modal="true" aria-labelledby="panel-titulo">
        <div className="panel-cab">
          <h2 className="titulo crece" id="panel-titulo">
            {u0 ? u0.nombre : 'Nuevo usuario'}
          </h2>
          <button type="button" className="btn-icono" aria-label="Cerrar" onClick={onCerrar}>
            ×
          </button>
        </div>
        <form id="form-usuario" className="panel-cuerpo" onSubmit={guardar} noValidate>
          {u0 && !u0.activo && <p className="nota">Este usuario está inactivo: no puede entrar.</p>}

          <Campo etiqueta="Nombre" error={error('nombre')} type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Juan Pérez" autoComplete="off" />

          <Campo
            etiqueta="Nombre de usuario"
            ayuda="Es lo que escribe para entrar. Sin espacios."
            error={error('nombreUsuario')}
            type="text"
            value={nombreUsuario}
            onChange={(e) => setNombreUsuario(e.target.value)}
            placeholder="Ej.: juanp"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />

          <div className="campo" role="group" aria-labelledby="roles-titulo">
            <span id="roles-titulo">Roles</span>
            <span className="ayuda">Si tiene más de uno, al entrar elige con cuál trabaja y puede cambiarlo sin salir.</span>
            <div className="opciones">
              {ROLES.map((r) => {
                const on = roles.includes(r);
                const bloqueada = esUltimoGerente && r === 'GERENTE';
                return (
                  <label key={r} className={`opcion${on ? ' marcada' : ''}${bloqueada ? ' bloqueada' : ''}`}>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={bloqueada}
                      onChange={() => setRoles(on ? roles.filter((x) => x !== r) : [...roles, r])}
                    />
                    <span style={{ display: 'flex', flexDirection: 'column' }}>
                      <span>{NOMBRE_ROL[r]}</span>
                      <span className="suave chico" style={{ fontWeight: 400 }}>
                        {DESCRIPCION_ROL[r]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {error('roles') && <span className="error-msj">{error('roles')}</span>}
            {esUltimoGerente && (
              <p className="nota acento" style={{ margin: 0 }}>
                Es el único gerente activo: no se le puede quitar el rol Gerente ni desactivarlo. Primero hay que darle el rol a otra persona.
              </p>
            )}
          </div>

          {!u0 && (
            <div className="campo">
              <label htmlFor="clave">Contraseña temporal</label>
              <span className="ayuda">Al menos {LARGO_MINIMO_CONTRASENA} caracteres. En su primer ingreso va a tener que elegir una propia.</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="clave"
                  className={`input${error('contrasenaTemporal') ? ' error' : ''}`}
                  type={verClave ? 'text' : 'password'}
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  style={{ flex: 1 }}
                />
                <button type="button" className="btn-gris" onClick={() => setVerClave(!verClave)}>
                  {verClave ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              <button type="button" className="btn-texto" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={() => {
                setClave(sugerirContrasenaTemporal());
                setVerClave(true);
              }}>
                Generar otra
              </button>
              {error('contrasenaTemporal') && <span className="error-msj">{error('contrasenaTemporal')}</span>}
            </div>
          )}

          {u0 && (
            <div className="grupo">
              <div className="separador" />
              <h3>Contraseña</h3>
              {reset === null ? (
                <>
                  <p className="suave chico" style={{ margin: 0 }}>
                    Si se la olvidó, asignale una temporal nueva. La va a tener que cambiar al entrar.
                  </p>
                  <button type="button" className="btn-gris" style={{ alignSelf: 'flex-start' }} onClick={() => setReset(sugerirContrasenaTemporal())}>
                    Restablecer contraseña…
                  </button>
                </>
              ) : (
                <>
                  <label className="campo">
                    Contraseña temporal nueva
                    <input
                      className={`input${resetIntentado && reset.length < LARGO_MINIMO_CONTRASENA ? ' error' : ''}`}
                      type="text"
                      value={reset}
                      onChange={(e) => setReset(e.target.value)}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                    />
                  </label>
                  <button type="button" className="btn-texto" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={() => setReset(sugerirContrasenaTemporal())}>
                    Generar otra
                  </button>
                  {resetIntentado && reset.length < LARGO_MINIMO_CONTRASENA && <span className="error-msj">Tiene que tener al menos {LARGO_MINIMO_CONTRASENA} caracteres.</span>}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="btn-sec" disabled={restablecer.isPending} onClick={asignarReset}>
                      Asignar contraseña temporal
                    </button>
                    <button type="button" className="btn-texto" onClick={() => setReset(null)}>
                      Cancelar
                    </button>
                  </div>
                </>
              )}

              <div className="separador" />
              <h3>Estado</h3>
              {u0.activo ? (
                <>
                  <p className="suave chico" style={{ margin: 0 }}>
                    Si lo desactivás, no puede entrar más. Lo que hizo queda en el historial.
                  </p>
                  <button type="button" className="btn-peligro" style={{ alignSelf: 'flex-start' }} disabled={esUltimoGerente} onClick={() => setConfirmarDesactivar(true)}>
                    Desactivar usuario…
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-sec"
                  style={{ alignSelf: 'flex-start' }}
                  disabled={reactivar.isPending}
                  onClick={() =>
                    reactivar.mutate(u0.id, {
                      onSuccess: () => {
                        avisar(`${primerNombre(u0.nombre)} puede volver a entrar, con su contraseña de antes.`);
                        onInactivo();
                        onCerrar();
                      },
                      onError: alFallar,
                    })
                  }
                >
                  Reactivar usuario
                </button>
              )}
            </div>
          )}

          {errorGeneral && (
            <p className="nota peligro" role="alert" style={{ margin: 0 }}>
              {errorGeneral}
            </p>
          )}
        </form>
        <div className="panel-pie">
          <button type="submit" form="form-usuario" className="btn" disabled={ocupado}>
            {u0 ? 'Guardar cambios' : 'Crear usuario'}
          </button>
          <button type="button" className="btn-gris" onClick={onCerrar}>
            Cancelar
          </button>
        </div>
      </section>

      {confirmarDesactivar && u0 && (
        <div className="dialogo-centro">
          <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="desact-titulo">
            <h2 className="titulo" id="desact-titulo">
              ¿Desactivar a {u0.nombre}?
            </h2>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>
              No va a poder entrar más. Si tiene la sesión abierta en algún dispositivo, se cierra ahora. Lo que hizo queda en el historial, y se puede reactivar.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-peligro lleno"
                disabled={desactivar.isPending}
                onClick={() =>
                  desactivar.mutate(u0.id, {
                    onSuccess: () => {
                      avisar(`${primerNombre(u0.nombre)} quedó inactivo. Si tenía la sesión abierta, se cerró.`);
                      onCerrar();
                    },
                    onError: (e) => {
                      setConfirmarDesactivar(false);
                      alFallar(e);
                    },
                  })
                }
              >
                Desactivar
              </button>
              <button type="button" className="btn-gris" onClick={() => setConfirmarDesactivar(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** La contraseña temporal se muestra una sola vez (CU-03 3e). */
function DialogoEntrega({ entrega, onCerrar }: { entrega: Entrega; onCerrar: () => void }) {
  return (
    <div className="dialogo-centro">
      <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="entrega-titulo">
        <span className="chip ok" style={{ alignSelf: 'flex-start' }}>
          {entrega.chip}
        </span>
        <h2 className="titulo" id="entrega-titulo">
          Pasale estos datos a {entrega.nombre}
        </h2>
        <dl className="dato-entrega" style={{ margin: 0 }}>
          <dt>Usuario</dt>
          <dd>{entrega.usuario}</dd>
          <dt>Contraseña</dt>
          <dd>{entrega.clave}</dd>
        </dl>
        <p className="nota acento" style={{ margin: 0 }}>
          Dásela ahora, en persona o por mensaje directo. Cuando cierres este aviso no se puede volver a ver. Al entrar va a tener que elegir una propia.
        </p>
        <button type="button" className="btn" onClick={onCerrar}>
          Listo, ya se la di
        </button>
      </div>
    </div>
  );
}
