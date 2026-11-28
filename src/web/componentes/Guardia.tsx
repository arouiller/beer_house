import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import type { EstadoSesion } from '../../shared/api.js';
import { INICIO_ROL, puede, type Operacion } from '../../shared/permisos.js';
import { useSesion } from '../api/sesion.js';

/**
 * Protege una pantalla interna. El orden es el de CU-01: sin sesión, al
 * ingreso; con contraseña temporal, a elegirla (2b); sin rol, a elegirlo (3).
 * Si el rol activo no tiene permiso, lleva a la pantalla de inicio de su rol
 * (RF-ACC-05). El servidor valida lo mismo en cada operación.
 */
export function Guardia({ permiso, children }: { permiso?: Operacion; children: (sesion: EstadoSesion) => ReactNode }) {
  const { data: sesion, isPending, isError, refetch } = useSesion();
  const ubicacion = useLocation();

  if (isPending) return <p className="cargando">Cargando…</p>;
  if (isError) return <SinConexion onReintentar={() => void refetch()} />;
  if (!sesion) return <Navigate to="/ingresar" replace state={{ desde: ubicacion.pathname }} />;
  if (sesion.debeCambiarContrasena) return <Navigate to="/contrasena" replace />;
  if (!sesion.rolActivo) return <Navigate to="/rol" replace />;
  if (permiso && !puede(sesion.rolActivo, permiso)) return <Navigate to={INICIO_ROL[sesion.rolActivo]} replace />;
  return <>{children(sesion)}</>;
}

export function SinConexion({ onReintentar }: { onReintentar: () => void }) {
  return (
    <main className="caja" style={{ textAlign: 'center', alignItems: 'center' }}>
      <span className="marca" style={{ fontSize: 30 }}>
        Juan Griego
      </span>
      <h1 className="titulo">Sin conexión con el servidor</h1>
      <p style={{ margin: 0, color: 'var(--texto-2)' }}>Revisá la conexión a internet del dispositivo y probá de nuevo.</p>
      <button type="button" className="btn ancho" onClick={onReintentar}>
        Reintentar
      </button>
    </main>
  );
}
