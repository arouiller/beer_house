import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { INICIO_ROL } from '../../../shared/permisos.js';
import { LARGO_MINIMO_CONTRASENA } from '../../../shared/usuarios.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useCambiarContrasena, useSesion } from '../../api/sesion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { useCerrarSesion, primerNombre } from '../../componentes/MenuUsuario.js';

/**
 * Elegir la contraseña en el primer ingreso (CU-01 2b, RF-ACC-09) o cambiar la
 * propia, con `?modo=propia` (RF-ACC-07). Prototipos 2, CambioClave.
 */
export function ElegirContrasena() {
  const { data: sesion, isPending } = useSesion();
  const [params] = useSearchParams();
  if (isPending) return <p className="cargando">Cargando…</p>;
  if (!sesion) return <Navigate to="/ingresar" replace />;
  const propia = params.get('modo') === 'propia' && !sesion.debeCambiarContrasena;
  if (!propia && !sesion.debeCambiarContrasena) return <Navigate to="/" replace />;
  return <Formulario propia={propia} sesion={sesion} />;
}

function Formulario({ propia, sesion }: { propia: boolean; sesion: NonNullable<ReturnType<typeof useSesion>['data']> }) {
  const navegar = useNavigate();
  const avisar = useAviso();
  const cambiar = useCambiarContrasena();
  const { salir } = useCerrarSesion(sesion);
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repe, setRepe] = useState('');
  const [ver, setVer] = useState(false);
  const [intentado, setIntentado] = useState(false);
  // La temporal no está en el navegador: si el servidor rechaza una nueva por
  // ser igual a la temporal, se recuerda para no marcar esa regla como cumplida.
  const [rechazada, setRechazada] = useState<string | null>(null);

  const largo = nueva.length >= LARGO_MINIMO_CONTRASENA;
  const iguales = nueva.length > 0 && nueva === repe;
  const distintaDeActual = !propia || (nueva.length > 0 && nueva !== actual);
  const errorLocal = propia && !actual
    ? 'Escribí la contraseña que usás ahora.'
    : !largo
      ? `Tiene que tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres.`
      : !distintaDeActual
        ? 'Tiene que ser distinta de la actual.'
        : !iguales
          ? 'Las dos no coinciden. Escribilas de nuevo.'
          : '';
  const errorServidor = cambiar.error instanceof ErrorDeApi ? cambiar.error : null;
  const campoServidor = errorServidor ? Object.keys(errorServidor.campos())[0] : undefined;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setIntentado(true);
    if (errorLocal) return;
    cambiar.mutate(propia ? { actual, nueva } : { nueva }, {
      onSuccess: (estado) => {
        if (propia) {
          avisar('Contraseña cambiada. La próxima vez que entres, usá la nueva.');
          navegar(-1);
        } else if (estado.rolActivo) {
          navegar(INICIO_ROL[estado.rolActivo], { replace: true });
        } else {
          navegar('/rol', { replace: true });
        }
      },
      onError: (err) => {
        if (err instanceof ErrorDeApi && err.codigo === 'CONTRASENA_REPETIDA') setRechazada(nueva);
      },
    });
  };

  const regla = (ok: boolean, txt: string) => (
    <span className={`regla${ok ? ' cumple' : ''}`} key={txt}>
      <span className="marca-r" aria-hidden="true">
        {ok ? '✓' : ''}
      </span>
      {txt}
    </span>
  );
  const tipo = ver ? 'text' : 'password';
  const mensaje = intentado && errorLocal ? errorLocal : errorServidor?.message;

  return (
    <main className="caja">
      <span className="marca" style={{ fontSize: 30 }}>
        Juan Griego
      </span>
      <div>
        <h1 className="titulo">{propia ? 'Cambiar mi contraseña' : `Hola, ${primerNombre(sesion.usuario.nombre)}. Elegí tu contraseña`}</h1>
        <p style={{ margin: '6px 0 0', color: 'var(--texto-2)' }}>
          {propia
            ? 'Para cambiarla, primero escribí la que usás ahora.'
            : 'La que te dieron es temporal. Para empezar a trabajar, elegí una tuya. Nadie más la va a conocer, ni el gerente.'}
        </p>
      </div>

      <form onSubmit={enviar} className="grupo" noValidate>
        {propia && (
          <label className="campo">
            Contraseña actual
            <input
              className={`input${(intentado && !actual) || campoServidor === 'actual' ? ' error' : ''}`}
              type={tipo}
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              autoComplete="current-password"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
        )}
        <label className="campo">
          Contraseña nueva
          <input
            className={`input${(intentado && (!largo || !distintaDeActual)) || campoServidor === 'nueva' ? ' error' : ''}`}
            type={tipo}
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            autoComplete="new-password"
            autoCapitalize="none"
            spellCheck={false}
          />
        </label>
        <label className="campo">
          Repetila
          <input
            className={`input${intentado && largo && !iguales ? ' error' : ''}`}
            type={tipo}
            value={repe}
            onChange={(e) => setRepe(e.target.value)}
            autoComplete="new-password"
            autoCapitalize="none"
            spellCheck={false}
          />
        </label>
        <label className="switch" style={{ minHeight: 40 }}>
          <input type="checkbox" checked={ver} onChange={() => setVer(!ver)} />
          <span className="pista" />
          <span>Mostrar lo que escribo</span>
        </label>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-live="polite">
          {regla(largo, `Al menos ${LARGO_MINIMO_CONTRASENA} caracteres`)}
          {regla(propia ? distintaDeActual : nueva.length > 0 && nueva !== rechazada, propia ? 'Distinta de la actual' : 'Distinta de la temporal')}
          {regla(iguales, 'Las dos iguales')}
        </div>

        {mensaje && (
          <p className="nota peligro" role="alert" style={{ margin: 0 }}>
            {mensaje}
          </p>
        )}

        <button type="submit" className="btn ancho" style={{ minHeight: 56, fontSize: 17 }} disabled={cambiar.isPending}>
          {cambiar.isPending ? 'Guardando…' : propia ? 'Guardar' : 'Guardar y entrar'}
        </button>
      </form>
      {propia ? (
        <button type="button" className="btn-texto" style={{ alignSelf: 'center' }} onClick={() => navegar(-1)}>
          Cancelar
        </button>
      ) : (
        <button type="button" className="btn-texto" style={{ alignSelf: 'center' }} onClick={salir}>
          Salir sin cambiarla
        </button>
      )}
    </main>
  );
}
