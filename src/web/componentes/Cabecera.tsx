import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import type { EstadoSesion } from '../../shared/api.js';
import { NOMBRE_ROL, puede } from '../../shared/permisos.js';
import { useAmbiente } from '../api/consultas.js';
import { inicial, MenuUsuario, primerNombre } from './MenuUsuario.js';

/**
 * Nombre y rol activo, siempre a la vista (RF-ACC-03); tocándolos se abre el
 * menú del usuario (prototipos 2, §2.6).
 */
export function ChipUsuario({ sesion }: { sesion: EstadoSesion }) {
  const [menu, setMenu] = useState(false);
  const rol = sesion.rolActivo;
  return (
    <>
      <button type="button" className="usuario" aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(true)}>
        <span className="avatar">{inicial(sesion.usuario.nombre)}</span>
        {primerNombre(sesion.usuario.nombre)} · <span className="rol">{rol ? NOMBRE_ROL[rol] : 'sin rol'}</span> <span aria-hidden="true">▾</span>
      </button>
      {menu && <MenuUsuario sesion={sesion} onCerrar={() => setMenu(false)} />}
    </>
  );
}

/**
 * Cabecera de las pantallas internas. Con el rol Gerente lleva la barra de
 * gerencia (prototipos 2, Usuarios), con el submenú de Administración: solo
 * Usuarios y Carta en esta versión (DV-04).
 */
export function Cabecera({ sesion, titulo, extras, subnav }: { sesion: EstadoSesion; titulo: string; extras?: ReactNode; subnav?: ReactNode }) {
  if (sesion.rolActivo === 'GERENTE') {
    return (
      <>
        <nav className="nav" aria-label="Gerencia">
          <div className="nav-in">
            <span className="marca">Juan Griego</span>
            <div className="nav-links">
              <Enlace a="/jornada">Jornada</Enlace>
              <Enlace a="/mesas">Mesas y barra</Enlace>
              <Enlace a="/comandas" prefijo>
                Cocina
              </Enlace>
              {puede(sesion.rolActivo, 'VER_REPORTES') && (
                <Enlace a="/reportes" prefijo>
                  Reportes
                </Enlace>
              )}
              {puede(sesion.rolActivo, 'GESTIONAR_USUARIOS') && (
                <Enlace a="/admin" prefijo>
                  Administración
                </Enlace>
              )}
            </div>
            {extras}
            <ChipUsuario sesion={sesion} />
          </div>
        </nav>
        {subnav}
      </>
    );
  }
  return (
    <header className="cab">
      <div className="cab-in">
        <span className="marca" style={{ fontSize: 22 }}>
          {titulo}
        </span>
        {extras}
        <span style={{ marginLeft: 'auto' }}>
          <ChipUsuario sesion={sesion} />
        </span>
      </div>
    </header>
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
 * Submenú de Administración (DV-04): Usuarios, Carta, Código QR y, fuera de producción,
 * Datos de prueba (decisión 33). Las opciones que todavía no entran no se muestran.
 */
export function SubnavAdministracion() {
  const ambiente = useAmbiente();
  return (
    <div className="subnav" aria-label="Administración">
      <div className="subnav-in">
        <NavLink to="/admin/usuarios">Usuarios</NavLink>
        <NavLink to="/admin/carta">Carta</NavLink>
        <NavLink to="/admin/qr">Código QR</NavLink>
        {ambiente.data && ambiente.data.ambiente !== 'produccion' && <NavLink to="/admin/datos-prueba">Datos de prueba</NavLink>}
      </div>
    </div>
  );
}

/** Submenú de Reportes: anulaciones (RF-REP-05) y growlers (RF-REP-10). */
export function SubnavReportes() {
  return (
    <div className="subnav" aria-label="Reportes">
      <div className="subnav-in">
        <NavLink to="/reportes/anulaciones">Anulaciones, devoluciones y descuentos</NavLink>
        <NavLink to="/reportes/growlers">Growlers</NavLink>
      </div>
    </div>
  );
}
