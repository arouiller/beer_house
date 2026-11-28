import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { INICIO_ROL } from '../../../shared/permisos.js';
import { useIngresar, useSesion } from '../../api/sesion.js';

/** CU-01: ingreso con usuario y contraseña (prototipos 1, Main). */
export function Ingreso() {
  const { data: sesion } = useSesion();
  const ingresar = useIngresar();
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');

  if (sesion) {
    if (sesion.debeCambiarContrasena) return <Navigate to="/contrasena" replace />;
    if (!sesion.rolActivo) return <Navigate to="/rol" replace />;
    return <Navigate to={INICIO_ROL[sesion.rolActivo]} replace />;
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!usuario.trim() || !contrasena) return;
    ingresar.mutate({ usuario, contrasena }, { onError: () => setContrasena('') });
  };

  return (
    <main className="caja ingreso">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, textAlign: 'center' }}>
        <div className="logo-hueco" aria-hidden="true">
          LOGO
        </div>
        <div>
          <h1 className="titulo" style={{ fontSize: 48 }}>
            Juan Griego
          </h1>
          <p className="bajada" style={{ fontSize: 15 }}>
            Beer house · Sistema interno
          </p>
        </div>
      </div>

      <form onSubmit={enviar} className="grupo" style={{ gap: 20 }} noValidate>
        <label className="campo">
          Usuario
          <input
            className="input grande"
            type="text"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
          />
        </label>
        <label className="campo">
          Contraseña
          <input
            className="input grande"
            type="password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {ingresar.isError && (
          <p className="nota peligro" role="alert" style={{ margin: 0 }}>
            {ingresar.error.message}
          </p>
        )}
        <button type="submit" className="btn grande ancho" disabled={ingresar.isPending} style={{ marginTop: 8 }}>
          {ingresar.isPending ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>

      <p className="suave" style={{ margin: 'auto 0 0', fontSize: 14, textAlign: 'center' }}>
        ¿Olvidaste tu contraseña? Pedile al gerente que la restablezca.
      </p>
    </main>
  );
}
