import { useActualizarAmbiente, useAmbiente } from '../../api/consultas.js';
import { usePantallaEncendida, type EstadoPantalla } from '../../hooks/usePantallaEncendida.js';

const TEXTO_PANTALLA: Record<EstadoPantalla, string> = {
  activa: 'Se mantiene encendida',
  'no-soportada': 'Este navegador no permite mantenerla encendida',
  rechazada: 'El navegador no la mantiene encendida (¿ahorro de batería?)',
  inactiva: 'Sin pedir',
};

function formatearHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' });
}

/**
 * Pantalla del esqueleto (05 §11). Comprueba que la app React se sirve desde
 * /app, que la API responde en el mismo dominio (VP-04) y que la actualización
 * automática y la pantalla encendida funcionan en las tablets (VP-09).
 */
export function Inicio() {
  const ambiente = useAmbiente();
  const actualizar = useActualizarAmbiente();
  const pantalla = usePantallaEncendida(true);

  return (
    <main className="pantalla">
      <h1>Juan Griego Beer House</h1>
      <section className="tarjeta" aria-live="polite">
        {ambiente.isPending && <p>Consultando al servidor…</p>}
        {ambiente.isError && <p className="aviso">Sin conexión con el servidor.</p>}
        {ambiente.data && (
          <dl>
            <dt>Sitio</dt>
            <dd>{ambiente.data.ambiente}</dd>
            <dt>Hora del servidor (Argentina)</dt>
            <dd>{formatearHora(ambiente.data.servidor_en)}</dd>
            <dt>Actualización automática</dt>
            <dd>
              {ambiente.data.intervalo_actualizacion_segundos > 0
                ? `Cada ${ambiente.data.intervalo_actualizacion_segundos} s`
                : 'Apagada'}
            </dd>
            <dt>Pantalla</dt>
            <dd>{TEXTO_PANTALLA[pantalla]}</dd>
          </dl>
        )}
      </section>
      <button type="button" onClick={() => void actualizar()} disabled={ambiente.isFetching}>
        Actualizar
      </button>
    </main>
  );
}
