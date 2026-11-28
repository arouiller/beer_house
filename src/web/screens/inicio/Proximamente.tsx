import type { EstadoSesion } from '../../../shared/api.js';
import { Cabecera } from '../../componentes/Cabecera.js';

/**
 * Pantallas de inicio de cada rol que se construyen en las etapas siguientes
 * del pedido de versión funcional (respuesta del desarrollador, §1).
 */
export function Proximamente({ sesion, titulo, etapa, detalle }: { sesion: EstadoSesion; titulo: string; etapa: number; detalle: string }) {
  return (
    <>
      <Cabecera sesion={sesion} titulo={titulo} />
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
