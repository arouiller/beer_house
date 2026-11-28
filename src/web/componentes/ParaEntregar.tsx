import { useState } from 'react';
import type { CuentaParaEntregar } from '../../shared/api.js';
import { useEntregar } from '../api/operacion.js';
import { hora } from '../formato.js';
import { useAviso } from './Aviso.js';
import { AvisoConflicto } from './Operacion.js';

/**
 * Franja "Para entregar" (RF-COM-11, P-18): ítems listos de cuentas que ya se
 * cobraron. No dependen de lo que pase ahora en la mesa, que puede tener una
 * cuenta nueva. Va arriba de los listados de mesas y de cuentas de barra.
 */
export function ParaEntregar({ cuentas }: { cuentas: CuentaParaEntregar[] }) {
  const entregar = useEntregar();
  const avisar = useAviso();
  const [error, setError] = useState<Error | null>(null);
  const total = cuentas.reduce((s, c) => s + c.items.length, 0);
  if (total === 0) return null;
  return (
    <section className="franja-entregar" aria-labelledby="franja-t">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <h2 id="franja-t">
          <span className="badge" style={{ fontFamily: 'var(--texto-fuente)', fontSize: 14 }}>
            {total}
          </span>
          Para entregar
        </h2>
        <span style={{ fontSize: 13, color: '#9FDCD2' }}>Ítems listos de cuentas que ya se cobraron. No dependen de lo que pase ahora en la mesa.</span>
      </div>
      {cuentas.map((c) => (
        <div key={c.cuentaId} className="cuenta-f">
          <span>
            {c.titulo} · cobrada a las {hora(c.cobradaEn)}
          </span>
          {c.items.map((it) => (
            <div key={it.id} className="item-f">
              <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontWeight: 700 }}>
                  {it.cantidad} × {it.nombre}
                </span>
                <span className="chico" style={{ color: '#9FDCD2' }}>
                  Retirar en {it.sector === 'BARRA' ? 'barra' : 'cocina'}
                  {it.observacion ? ` · ${it.observacion}` : ''}
                </span>
              </span>
              <button
                type="button"
                className="btn-entregar"
                disabled={entregar.isPending}
                aria-label={`Marcar entregado ${it.cantidad} × ${it.nombre} de ${c.titulo}`}
                onClick={() => entregar.mutate([it.id], { onSuccess: () => avisar(`Entregado: ${it.nombre} (${c.titulo}).`), onError: setError })}
              >
                Entregado
              </button>
            </div>
          ))}
        </div>
      ))}
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </section>
  );
}
