import { Link } from 'react-router';
import type { EstadoSesion } from '../../../shared/api.js';
import { puede } from '../../../shared/permisos.js';
import { Cabecera } from '../../componentes/Cabecera.js';

/**
 * Pantallas de inicio de cada rol que se construyen en las etapas siguientes
 * del pedido de versión funcional (respuesta del desarrollador, §1). En barra
 * y cocina la cabecera ya tiene "Disponibilidad", como en el prototipo de
 * comandas (prototipos 2, §3).
 */
export function Proximamente({ sesion, titulo, etapa, detalle }: { sesion: EstadoSesion; titulo: string; etapa: number; detalle: string }) {
  const conDisponibilidad = sesion.rolActivo !== 'GERENTE' && puede(sesion.rolActivo, 'CAMBIAR_DISPONIBILIDAD');
  return (
    <>
      <Cabecera
        sesion={sesion}
        titulo={titulo}
        extras={
          conDisponibilidad ? (
            <Link className="btn-gris" to="/disponibilidad" style={{ textDecoration: 'none' }}>
              Disponibilidad
            </Link>
          ) : undefined
        }
      />
      <main className="pagina">
        <h1 className="titulo">{titulo}</h1>
        <div className="hueco">
          <span>
            {detalle}
            <br />
            Llega en la etapa {etapa} de la versión funcional.
          </span>
        </div>
      </main>
    </>
  );
}
