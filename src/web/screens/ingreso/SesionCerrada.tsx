import { Link, useLocation } from 'react-router';

/** Después de cerrar sesión: quien sigue entra con su propio usuario (RN-19, prototipos 2). */
export function SesionCerrada() {
  const estado = useLocation().state as { nombre?: string; vencida?: boolean } | null;
  return (
    <main className="caja" style={{ paddingTop: 80, textAlign: 'center', alignItems: 'center' }}>
      <span className="marca" style={{ fontSize: 30 }}>
        Juan Griego
      </span>
      <h1 className="titulo">Sesión cerrada</h1>
      <p style={{ margin: 0, color: 'var(--texto-2)' }}>
        {estado?.vencida
          ? 'La sesión se cerró por inactividad. Volvé a ingresar.'
          : `${estado?.nombre ? `${estado.nombre} salió. ` : ''}Quien sigue entra con su propio usuario.`}
      </p>
      <Link className="btn ancho" to="/ingresar" replace style={{ minHeight: 56 }}>
        Ingresar
      </Link>
    </main>
  );
}
