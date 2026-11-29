import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { DatosVaciados, EstadoSesion } from '../../../shared/api.js';
import { enviar, ErrorDeApi } from '../../api/cliente.js';
import { useAmbiente } from '../../api/consultas.js';
import { Cabecera, SubnavAdministracion } from '../../componentes/Cabecera.js';

const PALABRA = 'VACIAR';

/**
 * Vaciar los datos de prueba (decisión 33): borra la carta y la operación del
 * sitio de testing para empezar una prueba de cero. No existe en producción.
 */
export function DatosPrueba({ sesion }: { sesion: EstadoSesion }) {
  const ambiente = useAmbiente();
  const cliente = useQueryClient();
  const [palabra, setPalabra] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<DatosVaciados | null>(null);
  const vaciar = useMutation({
    mutationFn: () => enviar<DatosVaciados>('POST', '/api/admin/vaciar-datos-prueba', { confirmacion: palabra.trim() }),
    onSuccess: (r) => {
      setHecho(r);
      setPalabra('');
      void cliente.invalidateQueries();
    },
    onError: (e) => setError(e instanceof ErrorDeApi ? e.message : 'No se pudo vaciar.'),
  });
  const confirmar = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (palabra.trim() !== PALABRA) return setError(`Escribí ${PALABRA} para confirmar.`);
    vaciar.mutate();
  };

  return (
    <>
      <Cabecera sesion={sesion} titulo="Datos de prueba" subnav={<SubnavAdministracion />} />
      <main className="pagina" style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h1 className="titulo" style={{ margin: 0 }}>
          Vaciar los datos de prueba
        </h1>
        {ambiente.data?.ambiente === 'produccion' ? (
          <p className="nota peligro">En producción no se borran datos.</p>
        ) : (
          <>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>Para empezar una prueba de cero en este sitio de {ambiente.data?.ambiente ?? 'testing'}. No se puede deshacer.</p>
            <div className="card grupo">
              <b>Se borra</b>
              <span className="suave">La carta (categorías, productos y presentaciones), las jornadas, las cuentas, los pedidos, los pagos, los descuentos, las devoluciones, los movimientos de caja y los arqueos.</span>
              <b>Se conserva</b>
              <span className="suave">Los usuarios y sus contraseñas, las mesas y sectores, los medios de pago y la configuración.</span>
            </div>
            {hecho && (
              <p className="nota acento" role="status" style={{ margin: 0 }}>
                Listo. Se borraron {hecho.productos === 1 ? '1 producto' : `${hecho.productos} productos`} en {hecho.categorias === 1 ? '1 categoría' : `${hecho.categorias} categorías`},{' '}
                {hecho.jornadas === 1 ? '1 jornada' : `${hecho.jornadas} jornadas`}, {hecho.cuentas === 1 ? '1 cuenta' : `${hecho.cuentas} cuentas`} y {hecho.pagos === 1 ? '1 pago' : `${hecho.pagos} pagos`}.
              </p>
            )}
            <form className="card grupo" onSubmit={confirmar} noValidate>
              <div className="campo">
                <label htmlFor="palabra">Para confirmar, escribí {PALABRA}</label>
                <input id="palabra" className={`input${error ? ' error' : ''}`} value={palabra} onChange={(e) => setPalabra(e.target.value)} autoComplete="off" />
                {error && <span className="error-msj">{error}</span>}
              </div>
              <button type="submit" className="btn-peligro lleno" disabled={vaciar.isPending}>
                {vaciar.isPending ? 'Vaciando…' : 'Vaciar los datos de prueba'}
              </button>
            </form>
          </>
        )}
      </main>
    </>
  );
}
