import { Navigate, useNavigate } from 'react-router';
import { DESCRIPCION_ROL, INICIO_ROL, NOMBRE_ROL } from '../../../shared/permisos.js';
import { useElegirRol, useSesion } from '../../api/sesion.js';
import { useCerrarSesion, primerNombre } from '../../componentes/MenuUsuario.js';

/** CU-01 paso 3: con más de un rol, el usuario elige con cuál trabaja (prototipos 1, Main). */
export function ElegirRol() {
  const { data: sesion, isPending } = useSesion();
  if (isPending) return <p className="cargando">Cargando…</p>;
  if (!sesion) return <Navigate to="/ingresar" replace />;
  if (sesion.debeCambiarContrasena) return <Navigate to="/contrasena" replace />;
  if (sesion.rolActivo && sesion.roles.length < 2) return <Navigate to={INICIO_ROL[sesion.rolActivo]} replace />;
  return <Eleccion sesion={sesion} />;
}

function Eleccion({ sesion }: { sesion: NonNullable<ReturnType<typeof useSesion>['data']> }) {
  const navegar = useNavigate();
  const elegir = useElegirRol();
  const { salir } = useCerrarSesion(sesion);

  return (
    <main className="caja" style={{ gap: 28 }}>
      <button type="button" className="btn-texto" style={{ alignSelf: 'flex-start', paddingLeft: 0 }} onClick={salir}>
        ‹ Salir
      </button>
      <div>
        <h1 className="titulo">Hola, {primerNombre(sesion.usuario.nombre)}</h1>
        <p style={{ margin: '8px 0 0', fontSize: 17, color: 'var(--texto-2)' }}>¿Con qué rol vas a trabajar ahora?</p>
      </div>
      <div className="lista" style={{ gap: 12 }}>
        {sesion.roles.map((rol) => (
          <button
            key={rol}
            type="button"
            className="tarjeta-rol"
            disabled={elegir.isPending}
            onClick={() => elegir.mutate(rol, { onSuccess: () => navegar(INICIO_ROL[rol], { replace: true }) })}
          >
            <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="titulo-rol">{NOMBRE_ROL[rol]}</span>
              <span className="suave" style={{ fontSize: 14 }}>
                {DESCRIPCION_ROL[rol]}
              </span>
            </span>
            <span className="suave" aria-hidden="true" style={{ fontSize: 22 }}>
              ›
            </span>
          </button>
        ))}
      </div>
      {elegir.isError && <p className="nota peligro">{elegir.error.message}</p>}
      <p className="nota" style={{ marginTop: 'auto' }}>
        Solo ves los roles que tenés asignados. Podés cambiar de rol en cualquier momento tocando tu nombre arriba, sin cerrar sesión.
      </p>
    </main>
  );
}
