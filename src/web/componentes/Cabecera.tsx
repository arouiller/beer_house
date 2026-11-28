import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import type { EstadoSesion } from '../../shared/api.js';
import { NOMBRE_ROL, puede } from '../../shared/permisos.js';
import { inicial, MenuUsuario, primerNombre } from './MenuUsuario.js';

/**
 * Cabecera de todas las pantallas internas. El nombre y el rol activo se ven
 * siempre arriba a la derecha (RF-ACC-03); tocándolos se abre el menú del
 * usuario (prototipos 2, §2.6).
 *
 * Con el rol Gerente lleva la barra de gerencia (prototipos 2, Usuarios), con
 * el submenú de Administración: solo Usuarios y Carta en esta versión (DV-04).
 */
export function Cabecera({ sesion, titulo, extras, subnav }: { sesion: EstadoSesion; titulo: string; extras?: ReactNode; subnav?: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const rol = sesion.rolActivo;
  const chip = (
    <button type="button" className="usuario" aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(true)}>
      <span className="avatar">{inicial(sesion.usuario.nombre)}</span>
      {primerNombre(sesion.usuario.nombre)} · <span className="rol">{rol ? NOMBRE_ROL[rol] : 'sin rol'}</span> <span aria-hidden="true">▾</span>
    </button>
  );

  return (
    <>
      {rol === 'GERENTE' ? (
        <>
          <nav className="nav" aria-label="Gerencia">
            <div className="nav-in">
              <span className="marca">Juan Griego</span>
              <div className="nav-links">
                <Enlace a="/jornada">Jornada</Enlace>
                <Enlace a="/mesas">Mesas</Enlace>
                <Enlace a="/barra">Barra</Enlace>
                {puede(rol, 'GESTIONAR_USUARIOS') && <Enlace a="/admin" prefijo>Administración</Enlace>}
              </div>
              {extras}
              {chip}
            </div>
          </nav>
          {subnav}
        </>
      ) : (
        <header className="cab">
          <div className="cab-in">
            <span className="marca" style={{ fontSize: 22 }}>
              {titulo}
            </span>
            {extras}
            <span style={{ marginLeft: 'auto' }}>{chip}</span>
          </div>
        </header>
      )}
      {menu && <MenuUsuario sesion={sesion} onCerrar={() => setMenu(false)} />}
    </>
  );
}

function Enlace({ a, prefijo, children }: { a: string; prefijo?: boolean; children: ReactNode }) {
  return (
    <NavLink to={a} end={!prefijo}>
      {children}
    </NavLink>
  );
}

/**
 * Submenú de Administración (DV-04): en esta versión, Usuarios y Carta. Las
 * opciones que todavía no entran no se muestran.
 */
export function SubnavAdministracion() {
  return (
    <div className="subnav" aria-label="Administración">
      <div className="subnav-in">
        <NavLink to="/admin/usuarios">Usuarios</NavLink>
        <NavLink to="/admin/carta">Carta</NavLink>
      </div>
    </div>
  );
}
