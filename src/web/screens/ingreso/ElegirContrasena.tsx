import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { INICIO_ROL } from '../../../shared/permisos.js';
import { LARGO_MINIMO_PIN } from '../../../shared/usuarios.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useCambiarContrasena, useSesion } from '../../api/sesion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { useCerrarSesion, primerNombre } from '../../componentes/MenuUsuario.js';

/**
 * Elegir el PIN en el primer ingreso (CU-01 2b, RF-ACC-09) o cambiar el propio,
 * con `?modo=propia` (RF-ACC-07). Prototipos 2, CambioClave. Desde el pedido
 * del dueño 5 es un PIN: solo números, al menos 4.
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

  const soloNumeros = /^[0-9]*$/.test(nueva);
  const largo = nueva.length >= LARGO_MINIMO_PIN && soloNumeros;
  const iguales = nueva.length > 0 && nueva === repe;
  const distintaDeActual = !propia || (nueva.length > 0 && nueva !== actual);
  const errorLocal = propia && !actual
    ? 'Escribí el PIN que usás ahora.'
    : !soloNumeros
      ? 'Solo números.'
      : !largo
        ? `Tiene que tener al menos ${LARGO_MINIMO_PIN} números.`
        : !distintaDeActual
          ? 'Tiene que ser distinto del actual.'
          : !iguales
            ? 'Los dos no coinciden. Escribilos de nuevo.'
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
          avisar('PIN cambiado. La próxima vez que entres, usá el nuevo.');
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
        <h1 className="titulo">{propia ? 'Cambiar mi PIN' : `Hola, ${primerNombre(sesion.usuario.nombre)}. Elegí tu PIN`}</h1>
        <p style={{ margin: '6px 0 0', color: 'var(--texto-2)' }}>
          {propia
            ? 'Para cambiarlo, primero escribí el que usás ahora.'
            : 'Para entrar se usa un PIN de números. El que te dieron es temporal: elegí uno tuyo, de al menos 4 números. Nadie más lo va a conocer, ni el gerente.'}
        </p>
      </div>

      <form onSubmit={enviar} className="grupo" noValidate>
        {propia && (
          <label className="campo">
            PIN actual
            <input
              inputMode="numeric"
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
          PIN nuevo
          <input
            inputMode="numeric"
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
          Repetilo
          <input
            inputMode="numeric"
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
          {regla(largo, `Al menos ${LARGO_MINIMO_PIN} números, solo números`)}
          {regla(propia ? distintaDeActual : nueva.length > 0 && nueva !== rechazada, propia ? 'Distinto del actual' : 'Distinto del temporal')}
          {regla(iguales, 'Los dos iguales')}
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
          Salir sin cambiarlo
        </button>
      )}
    </main>
  );
}
