import { useState } from 'react';
import type { BebidaParaPreparar, CuentaParaEntregar } from '../../shared/api.js';
import { useEntregar } from '../api/operacion.js';
import { haceCuanto } from '../formato.js';
import { useAviso } from './Aviso.js';
import { AvisoConflicto, useAhora } from './Operacion.js';

/**
 * Las dos franjas del listado de mesas y barra (prototipos 3, Mesas, §2.1):
 * primero "Para preparar en barra" (RF-COM-12, ámbar), que espera a que
 * alguien actúe, y después "Para entregar" (RF-COM-11, verde agua). Cada una
 * tiene su contador y se pliega; si están las dos, "Para entregar" arranca
 * plegada.
 */
export function Franjas({ barra, entregar }: { barra: BebidaParaPreparar[]; entregar: CuentaParaEntregar[] }) {
  const entregarItems = entregar.flatMap((c) => c.items.map((i) => ({ ...i, titulo: c.titulo })));
  const [abiertaBarra, setAbiertaBarra] = useState(true);
  const [abiertaEntregar, setAbiertaEntregar] = useState<boolean | null>(null);
  const entregarAbierta = abiertaEntregar ?? barra.length === 0;
  const ent = useEntregar();
  const avisar = useAviso();
  const ahora = useAhora(30_000);
  const [error, setError] = useState<Error | null>(null);

  const marcar = (id: number, texto: string) => ent.mutate([id], { onSuccess: () => avisar(texto), onError: setError });

  return (
    <>
      {barra.length > 0 && (
        <section className="franja2 barra" aria-labelledby="fb-t">
          <button type="button" className="franja2-cab" aria-expanded={abiertaBarra} onClick={() => setAbiertaBarra(!abiertaBarra)}>
            <span className="cuenta-n">{barra.length}</span>
            <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <h2 id="fb-t">Para preparar en barra</h2>
              <span className="sub-barra">Bebidas que cargó otro mozo. Prepará y llevá.</span>
            </span>
            <span aria-hidden="true" style={{ fontSize: 20 }}>
              {abiertaBarra ? '▾' : '▸'}
            </span>
          </button>
          {abiertaBarra &&
            barra.map((b) => (
              <div key={b.id} className="item-f2">
                <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <b>
                    {b.titulo}
                    {b.cerrada ? ' (cerrada)' : ''}: {b.cantidad} × {b.nombre}
                  </b>
                  <span className="sub-barra">
                    {b.pidio} · {haceCuanto(new Date(b.pendienteEn).getTime(), ahora)}
                    {b.observacion ? ` · ${b.observacion}` : ''}
                  </span>
                </span>
                <button type="button" className="btn-f" disabled={ent.isPending} aria-label={`Entregada: ${b.cantidad} × ${b.nombre} de ${b.titulo}`} onClick={() => marcar(b.id, `Entregada: ${b.nombre} (${b.titulo}).`)}>
                  Entregada
                </button>
              </div>
            ))}
        </section>
      )}
      {entregarItems.length > 0 && (
        <section className="franja2 entregar" aria-labelledby="fe-t">
          <button type="button" className="franja2-cab" aria-expanded={entregarAbierta} onClick={() => setAbiertaEntregar(!entregarAbierta)}>
            <span className="cuenta-n">{entregarItems.length}</span>
            <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <h2 id="fe-t">Para entregar</h2>
              <span className="sub-entregar">Comida lista de cuentas ya cerradas.</span>
            </span>
            <span aria-hidden="true" style={{ fontSize: 20 }}>
              {entregarAbierta ? '▾' : '▸'}
            </span>
          </button>
          {entregarAbierta &&
            entregarItems.map((i) => (
              <div key={i.id} className="item-f2">
                <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <b>
                    {i.titulo} (cerrada): {i.cantidad} × {i.nombre}
                  </b>
                  <span className="sub-entregar">Retirar en cocina{i.observacion ? ` · ${i.observacion}` : ''}</span>
                </span>
                <button type="button" className="btn-f" disabled={ent.isPending} aria-label={`Entregado: ${i.cantidad} × ${i.nombre} de ${i.titulo}`} onClick={() => marcar(i.id, `Entregado: ${i.nombre} (${i.titulo}).`)}>
                  Entregado
                </button>
              </div>
            ))}
        </section>
      )}
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </>
  );
}
