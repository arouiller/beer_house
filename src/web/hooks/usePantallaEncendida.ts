import { useEffect, useState } from 'react';

export type EstadoPantalla = 'activa' | 'no-soportada' | 'rechazada' | 'inactiva';

/**
 * Pide al navegador que no apague la pantalla mientras la página está visible
 * (Wake Lock, O-4 del desarrollador, 05 §7.1). El navegador libera el bloqueo
 * al ocultarse la página, así que se vuelve a pedir al volver a verla.
 *
 * No reemplaza la regla operativa de QA-28 (tablets enchufadas y sin apagado
 * automático): si alguien bloquea la tablet a mano, se apaga igual.
 * Solo funciona con HTTPS (o en localhost).
 */
export function usePantallaEncendida(activar: boolean): EstadoPantalla {
  const [estado, setEstado] = useState<EstadoPantalla>('inactiva');

  useEffect(() => {
    if (!activar) return;
    if (!('wakeLock' in navigator)) {
      setEstado('no-soportada');
      return;
    }
    let bloqueo: WakeLockSentinel | null = null;
    let cancelado = false;

    const pedir = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        bloqueo = await navigator.wakeLock.request('screen');
        if (cancelado) {
          await bloqueo.release();
          return;
        }
        setEstado('activa');
        bloqueo.addEventListener('release', () => {
          if (!cancelado) setEstado('inactiva');
        });
      } catch {
        // Ahorro de batería, permiso denegado o página sin HTTPS.
        setEstado('rechazada');
      }
    };

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'visible') void pedir();
    };

    void pedir();
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    return () => {
      cancelado = true;
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      void bloqueo?.release().catch(() => undefined);
    };
  }, [activar]);

  return estado;
}
