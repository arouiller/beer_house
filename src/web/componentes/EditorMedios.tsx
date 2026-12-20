import { useState } from 'react';
import type { MedioEnviado, MedioPago } from '../../shared/api.js';
import { formatearImporte, importeParaEditar, leerImporte } from '../../shared/importes.js';

/** Una fila del editor: un medio de caja o el crédito de la cuenta. `importe` null = completa lo que falta. */
type Fila = { tipo: 'MEDIO' | 'CREDITO'; medioId: number | null; importe: string | null };

export type EstadoMedios = ReturnType<typeof useMedios>;

/**
 * Medios de un pago (RF-COB-02 a 04, prototipos 3): uno o varios, el último
 * completa lo que falta, vuelto en efectivo y el crédito de la cuenta, que no
 * se aplica solo: se ofrece con "Usar $ X de crédito" (CU-16 5b).
 */
export function useMedios(total: number, medios: MedioPago[], creditoDisponible: number) {
  const efectivoId = medios.find((m) => m.esEfectivo)?.id ?? medios[0]?.id ?? null;
  const [filasElegidas, setFilas] = useState<Fila[] | null>(null);
  // Arranca en 0, que es "no informado": no hay vuelto ni error (pedido de valores en 0).
  const [recibido, setRecibido] = useState('0');
  const filas: Fila[] = filasElegidas ?? (efectivoId ? [{ tipo: 'MEDIO', medioId: efectivoId, importe: null }] : []);
  const fijado = (f: Fila) => (f.importe != null ? (leerImporte(f.importe) ?? 0) : null);
  const importes = filas.map((f, i) => fijado(f) ?? Math.max(0, total - filas.reduce((s, g, j) => s + (j !== i ? (fijado(g) ?? 0) : 0), 0)));
  const suma = importes.reduce((s, x) => s + x, 0);
  const dif = total - suma;
  const iEf = filas.findIndex((f) => f.tipo === 'MEDIO' && f.medioId === efectivoId);
  const rec = recibido.trim() ? leerImporte(recibido) : null;
  const vuelto = iEf >= 0 && rec != null && rec >= importes[iEf]! ? rec - importes[iEf]! : 0;
  const faltaRecibido = iEf >= 0 && rec != null && rec > 0 && rec < importes[iEf]!;
  const creditoUsado = filas.reduce((s, f, i) => s + (f.tipo === 'CREDITO' ? importes[i]! : 0), 0);
  const excedeCredito = creditoUsado > creditoDisponible;
  const cuadra = dif === 0 && !faltaRecibido && !excedeCredito;
  return {
    total,
    medios,
    creditoDisponible,
    filas,
    importes,
    dif,
    iEf,
    recibido,
    vuelto,
    faltaRecibido,
    excedeCredito,
    creditoUsado,
    cuadra,
    setFilas,
    setRecibido,
    reiniciar: () => {
      setFilas(null);
      setRecibido('0');
    },
    usarCredito: () => {
      const usar = Math.min(creditoDisponible, total);
      setFilas([{ tipo: 'CREDITO', medioId: null, importe: importeParaEditar(usar) }, ...(usar < total && efectivoId ? [{ tipo: 'MEDIO' as const, medioId: efectivoId, importe: null }] : [])]);
    },
    nombre: (f: Fila) => (f.tipo === 'CREDITO' ? 'Crédito de la cuenta' : (medios.find((m) => m.id === f.medioId)?.nombre ?? '')),
    /** Lo que se manda al servidor: sin filas en cero. */
    enviados: (): MedioEnviado[] =>
      filas
        .map((f, i) => ({
          tipo: f.tipo,
          medioPagoId: f.tipo === 'CREDITO' ? null : f.medioId,
          importeCentavos: importes[i]!,
          recibidoCentavos: i === iEf && rec != null && rec > 0 ? rec : null,
        }))
        .filter((m) => m.importeCentavos > 0),
  };
}

export function EditorMedios({ e, titulo = 'Medios de pago' }: { e: EstadoMedios; titulo?: string }) {
  const { filas, importes, medios, total } = e;
  const opciones = [...medios.map((m) => ({ tipo: 'MEDIO' as const, id: m.id, nombre: m.nombre })), ...(e.creditoDisponible > 0 ? [{ tipo: 'CREDITO' as const, id: 0, nombre: `Crédito de la cuenta · ${formatearImporte(e.creditoDisponible)}` }] : [])];
  const usado = (o: (typeof opciones)[number], i: number) => filas.some((f, j) => j !== i && f.tipo === o.tipo && (o.tipo === 'CREDITO' || f.medioId === o.id));
  const cambiar = (i: number, f: Partial<Fila>) => e.setFilas(filas.map((g, j) => (j === i ? { ...g, ...f } : g)));
  const usaCredito = filas.some((f) => f.tipo === 'CREDITO');

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-label={titulo}>
      <h2 className="rotulo">{titulo}</h2>
      {e.creditoDisponible > 0 && !usaCredito && (
        <div className="importe-d credito">
          <span style={{ fontSize: 14, color: 'var(--ok)' }}>Tiene {formatearImporte(e.creditoDisponible)} a favor</span>
          <button type="button" className="mini" onClick={e.usarCredito}>
            Usar {formatearImporte(Math.min(e.creditoDisponible, total))} de crédito
          </button>
        </div>
      )}
      {filas.map((f, i) => (
        <div key={i} className="bloque">
          <div className="chips" role="group" aria-label={`Medio de pago ${i + 1}`}>
            {opciones.map((o) => (
              <button
                key={`${o.tipo}-${o.id}`}
                type="button"
                className="chip-btn"
                aria-pressed={f.tipo === o.tipo && (o.tipo === 'CREDITO' || f.medioId === o.id)}
                disabled={usado(o, i)}
                onClick={() => cambiar(i, { tipo: o.tipo, medioId: o.tipo === 'CREDITO' ? null : o.id })}
              >
                {o.nombre}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <label className="campo crece">
              Importe en {e.nombre(f)}
              <span className="prefijo">
                <span>$</span>
                <input className="input" inputMode="decimal" value={f.importe ?? importeParaEditar(importes[i]!)} onChange={(ev) => cambiar(i, { importe: ev.target.value })} style={{ fontWeight: 700 }} />
              </span>
            </label>
            {filas.length > 1 && (
              <button
                type="button"
                className="btn-icono"
                style={{ width: 50, height: 50 }}
                aria-label={`Quitar ${e.nombre(f)}`}
                onClick={() => e.setFilas(filas.filter((_, j) => j !== i).map((g, j) => (j === 0 ? { ...g, importe: null } : g)))}
              >
                ×
              </button>
            )}
          </div>
          {i === e.iEf && (
            <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                <label className="campo crece">
                  <span>
                    Recibido <span className="ayuda">opcional, para calcular el vuelto</span>
                  </span>
                  <span className="prefijo">
                    <span>$</span>
                    <input className={`input${e.faltaRecibido ? ' error' : ''}`} inputMode="decimal" value={e.recibido} onChange={(ev) => e.setRecibido(ev.target.value)} />
                  </span>
                </label>
                <div style={{ minWidth: 110, height: 50, padding: '0 12px', borderRadius: 12, background: 'var(--sup-3)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <span className="suave" style={{ fontSize: 11 }}>
                    Vuelto
                  </span>
                  <span style={{ fontSize: 17, fontWeight: 700 }} aria-live="polite">
                    {formatearImporte(e.vuelto)}
                  </span>
                </div>
              </div>
              {e.faltaRecibido && <span className="error-msj">Lo recibido es menos que el importe en efectivo.</span>}
            </>
          )}
          {f.tipo === 'CREDITO' && e.excedeCredito && <span className="error-msj">No puede usar más crédito que el disponible ({formatearImporte(e.creditoDisponible)}).</span>}
        </div>
      ))}
      {filas.length < opciones.length && (
        <button
          type="button"
          className="btn-add"
          onClick={() => {
            const libre = opciones.find((o) => !filas.some((f) => f.tipo === o.tipo && (o.tipo === 'CREDITO' || f.medioId === o.id)) && o.tipo === 'MEDIO');
            if (!libre) return;
            const fijas = filas.map((f, i) => ({ ...f, importe: importeParaEditar(importes[i]!) }));
            if (filas.length === 1) fijas[0]!.importe = importeParaEditar(Math.floor(total / 200) * 100);
            e.setFilas([...fijas, { tipo: 'MEDIO', medioId: libre.id, importe: null }]);
          }}
        >
          + Pagar con otro medio también
        </button>
      )}
      <span role="status" style={{ textAlign: 'center', fontSize: 14, fontWeight: 600, color: e.cuadra ? 'var(--ok)' : '#F7C873' }}>
        {e.dif === 0 ? 'Los importes suman el total' : e.dif > 0 ? `Falta asignar ${formatearImporte(e.dif)}` : `Los importes superan el total por ${formatearImporte(-e.dif)}`}
      </span>
    </section>
  );
}
