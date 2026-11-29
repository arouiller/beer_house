import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import type { EstadoSesion } from '../../shared/api.js';
import { DESCRIPCION_ROL, INICIO_ROL, NOMBRE_ROL, type Rol } from '../../shared/permisos.js';
import { useElegirRol, useSalir } from '../api/sesion.js';
import { borradoresDe, borrarBorradoresDe } from '../borrador.js';
import { useAviso } from './Aviso.js';

/** En la tablet compartida de la cocina, "Cerrar sesión" se llama "Cambiar de usuario" (RN-19). Desde la 2.0.0 no hay tablet de barra (P-20). */
export function esPuestoCompartido(rol: Rol | null): boolean {
  return rol === 'COCINERO';
}

export function inicial(nombre: string): string {
  return (nombre.trim()[0] ?? '?').toUpperCase();
}

export function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? nombre;
}

/**
 * Menú del usuario (prototipos 2, §2.6): cambiar de rol (CU-02), cambiar la
 * contraseña propia (RF-ACC-07) y cerrar sesión, con aviso si hay un pedido
 * sin confirmar en el dispositivo (RNF-02).
 */
export function MenuUsuario({ sesion, onCerrar }: { sesion: EstadoSesion; onCerrar: () => void }) {
  const navegar = useNavigate();
  const avisar = useAviso();
  const elegirRol = useElegirRol();
  const [pidiendoSalir, setPidiendoSalir] = useState(false);
  const { salir, borradores } = useCerrarSesion(sesion);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [onCerrar]);

  const cambiarA = (rol: Rol) => {
    if (rol === sesion.rolActivo) return;
    elegirRol.mutate(rol, {
      onSuccess: () => {
        onCerrar();
        navegar(INICIO_ROL[rol]);
        avisar(`Ahora trabajás como ${NOMBRE_ROL[rol]}.`);
      },
      onError: (e) => avisar(e.message),
    });
  };

  const compartido = esPuestoCompartido(sesion.rolActivo);

  if (pidiendoSalir) {
    return <AvisoBorrador borradores={borradores} onSalir={salir} onCancelar={() => setPidiendoSalir(false)} />;
  }

  return (
    <>
      <div className="velo-menu" onClick={onCerrar} />
      <section className="menu" role="dialog" aria-modal="true" aria-labelledby="menu-t">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="avatar grande">{inicial(sesion.usuario.nombre)}</span>
          <span className="crece" style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="nombre" id="menu-t">
              {sesion.usuario.nombre}
            </span>
            {sesion.rolActivo && (
              <span className="suave chico">
                Trabajando como <b style={{ color: 'var(--acento)' }}>{NOMBRE_ROL[sesion.rolActivo]}</b>
              </span>
            )}
          </span>
          <button type="button" className="btn-icono" aria-label="Cerrar menú" onClick={onCerrar}>
            ×
          </button>
        </div>

        {sesion.roles.length > 1 && (
          <>
            <div className="separador" />
            <h2 className="rotulo-menu">Cambiar rol</h2>
            {sesion.roles.map((r) => (
              <button
                key={r}
                type="button"
                className={`opcion-menu${r === sesion.rolActivo ? ' actual' : ''}`}
                aria-current={r === sesion.rolActivo ? 'true' : undefined}
                disabled={elegirRol.isPending}
                onClick={() => cambiarA(r)}
              >
                <span className="crece">
                  {NOMBRE_ROL[r]}
                  <small>{DESCRIPCION_ROL[r]}</small>
                </span>
                {r === sesion.rolActivo && <span className="chip acento">Actual</span>}
              </button>
            ))}
          </>
        )}

        <div className="separador" />
        <button
          type="button"
          className="opcion-menu"
          onClick={() => {
            onCerrar();
            navegar('/contrasena?modo=propia');
          }}
        >
          <span className="crece">Cambiar mi contraseña</span>
          <span className="suave" aria-hidden="true">
            ›
          </span>
        </button>
        <button type="button" className="opcion-menu salir" onClick={() => (borradores.length > 0 ? setPidiendoSalir(true) : salir())}>
          <span className="crece">
            {compartido ? 'Cambiar de usuario' : 'Cerrar sesión'}
            <small>{compartido ? 'Cerrás tu sesión para que entre quien toma el puesto.' : 'En un dispositivo compartido, hacelo siempre al dejar el puesto.'}</small>
          </span>
        </button>
      </section>
    </>
  );
}

/** Cerrar sesión: borra el borrador del usuario si lo confirmó (05 §7.3) y va a "Sesión cerrada". */
export function useCerrarSesion(sesion: EstadoSesion) {
  const navegar = useNavigate();
  const salirMut = useSalir();
  const borradores = borradoresDe(sesion.usuario.id);
  const salir = () => {
    borrarBorradoresDe(sesion.usuario.id);
    const nombre = primerNombre(sesion.usuario.nombre);
    salirMut.mutate(undefined, { onSettled: () => navegar('/sesion-cerrada', { state: { nombre }, replace: true }) });
  };
  return { salir, borradores };
}

export function AvisoBorrador({
  borradores,
  onSalir,
  onCancelar,
}: {
  borradores: ReturnType<typeof borradoresDe>;
  onSalir: () => void;
  onCancelar: () => void;
}) {
  const b = borradores[0];
  return (
    <div className="dialogo-centro" style={{ zIndex: 50 }}>
      <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="bor-t">
        <h2 className="titulo" id="bor-t">
          Tenés un pedido sin confirmar
        </h2>
        <p style={{ margin: 0, color: 'var(--texto-2)' }}>
          {b ? `${b.descripcion} · ${b.items} ${b.items === 1 ? 'ítem' : 'ítems'}. ` : ''}Todavía no llegó a barra ni a cocina. Si cerrás la sesión, se pierde.
        </p>
        <button type="button" className="btn" onClick={onCancelar}>
          Volver y confirmarlo
        </button>
        <button type="button" className="btn-peligro" onClick={onSalir}>
          Cerrar sesión igual
        </button>
        <button type="button" className="btn-gris" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
