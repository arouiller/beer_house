import { useState } from 'react';
import { formatearImporte, formatearPorcentaje, importeParaEditar, leerImporte, leerPorcentaje } from '../../shared/importes.js';

/** Descuento armado en una hoja: invitar (100 %), porcentaje o importe, con motivo (RF-COB-10). */
export type DescPantalla = { tipo: 'INVITAR' | 'PORCENTAJE' | 'IMPORTE'; valor: number; motivo: string };

const MOTIVOS = ['Invitación de la casa', 'Demora', 'Error del local'];

/** Para mandar al servidor: invitar es el 100 % (10000 centésimos de punto). */
export function aDescuentoApi(d: DescPantalla): { tipo: 'PORCENTAJE' | 'IMPORTE'; valor: number; motivo: string } {
  return d.tipo === 'INVITAR' ? { tipo: 'PORCENTAJE', valor: 10000, motivo: d.motivo } : { tipo: d.tipo, valor: d.valor, motivo: d.motivo };
}

export function etiquetaDescuento(d: { tipo: 'PORCENTAJE' | 'IMPORTE'; valor: number; motivo: string }): string {
  return `${d.tipo === 'PORCENTAJE' ? (d.valor === 10000 ? 'Invitado' : formatearPorcentaje(d.valor)) : 'Importe fijo'} · ${d.motivo}`;
}

/** Hoja de descuento (prototipos 2, Cobro): tipo, valor, motivo y vista previa. */
export function HojaDescuento({
  titulo,
  base,
  explicacion,
  esCuenta,
  actual,
  onCerrar,
  onAplicar,
}: {
  titulo: string;
  base: number;
  explicacion: string;
  esCuenta: boolean;
  actual: DescPantalla | null;
  onCerrar: () => void;
  onAplicar: (d: DescPantalla | null) => void;
}) {
  const otroInicial = actual && !MOTIVOS.includes(actual.motivo) ? actual.motivo : '';
  const [tipo, setTipo] = useState<DescPantalla['tipo']>(actual?.tipo ?? (esCuenta ? 'PORCENTAJE' : 'INVITAR'));
  const [valor, setValor] = useState(
    actual && actual.tipo !== 'INVITAR' ? (actual.tipo === 'PORCENTAJE' ? formatearPorcentaje(actual.valor).replace(' %', '') : importeParaEditar(actual.valor)) : esCuenta ? '10' : '0',
  );
  const [motivo, setMotivo] = useState(actual ? (otroInicial ? 'Otro' : actual.motivo) : '');
  const [otro, setOtro] = useState(otroInicial);
  const [intento, setIntento] = useState(false);

  const v = tipo === 'PORCENTAJE' ? leerPorcentaje(valor) : tipo === 'IMPORTE' ? leerImporte(valor) : 10000;
  let previa: number | null = null;
  let error = '';
  if (tipo === 'INVITAR') previa = base;
  else if (v === 0) error = 'Poné el porcentaje o el importe del descuento.';
  else if (v == null || v < 0) error = tipo === 'PORCENTAJE' ? 'Indicá el porcentaje, hasta 100.' : 'Indicá el importe.';
  else if (tipo === 'PORCENTAJE') previa = Math.min(base, Math.floor((base * v + 5000) / 10000));
  else if (v > base) error = `Supera la base de ${formatearImporte(base)}.`;
  else previa = v;
  const textoMotivo = motivo === 'Otro' ? otro.trim() : motivo;
  if (!error && !motivo) error = 'Elegí un motivo.';
  else if (!error && !textoMotivo) error = 'Escribí el motivo.';

  const tipos: [DescPantalla['tipo'], string][] = esCuenta
    ? [
        ['PORCENTAJE', '%'],
        ['IMPORTE', '$ importe'],
      ]
    : [
        ['INVITAR', 'Invitar (100 %)'],
        ['PORCENTAJE', '%'],
        ['IMPORTE', '$ importe'],
      ];

  const aplicar = () => {
    if (error) return setIntento(true);
    onAplicar({ tipo, valor: tipo === 'INVITAR' ? 10000 : v!, motivo: textoMotivo });
  };

  return (
    <div className="velo" style={{ alignItems: 'flex-end', justifyContent: 'center' }} onClick={onCerrar}>
      <section
        className="panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hoja-desc-t"
        style={{ height: 'auto', maxHeight: '92vh', width: 480, borderLeft: 0, borderRadius: '20px 20px 0 0', borderTop: '1px solid var(--borde-2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-cab">
          <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <h2 className="titulo" id="hoja-desc-t" style={{ fontSize: 26 }}>
              {titulo}
            </h2>
            <span className="suave chico">{explicacion}</span>
          </span>
          <button type="button" className="btn-icono" aria-label="Cerrar" onClick={onCerrar}>
            ×
          </button>
        </div>
        <div className="panel-cuerpo" style={{ gap: 14 }}>
          <div className="seg ancho" role="group" aria-label="Tipo de descuento">
            {tipos.map(([k, n]) => (
              <button
                key={k}
                type="button"
                aria-pressed={tipo === k}
                onClick={() => {
                  setTipo(k);
                  setValor(k === 'PORCENTAJE' ? '10' : '0');
                }}
              >
                {n}
              </button>
            ))}
          </div>
          {tipo !== 'INVITAR' && (
            <label className="campo">
              {tipo === 'PORCENTAJE' ? 'Porcentaje' : 'Importe a descontar'}
              <span className={tipo === 'PORCENTAJE' ? 'sufijo' : 'prefijo'}>
                <span>{tipo === 'PORCENTAJE' ? '%' : '$'}</span>
                <input className={`input${intento && error && !error.includes('motivo') ? ' error' : ''}`} inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
              </span>
            </label>
          )}
          <div className="campo" role="group" aria-labelledby="mot-t">
            <span id="mot-t">Motivo</span>
            <div className="chips">
              {[...MOTIVOS, 'Otro'].map((m) => (
                <button key={m} type="button" className="chip-btn" aria-pressed={motivo === m} onClick={() => setMotivo(m)}>
                  {m}
                </button>
              ))}
            </div>
            {motivo === 'Otro' && <input className="input" value={otro} onChange={(e) => setOtro(e.target.value)} placeholder="Escribí el motivo" aria-label="Otro motivo" maxLength={300} autoFocus />}
          </div>
          <div className="tot grande" style={{ fontSize: 15 }}>
            <span>Descuento</span>
            <span style={{ fontSize: 22, color: 'var(--ok)' }}>{previa != null ? `− ${formatearImporte(previa)}` : '—'}</span>
          </div>
          {intento && error && <span className="error-msj">{error}</span>}
        </div>
        <div className="panel-pie" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={aplicar}>
            Aplicar
          </button>
          {actual && (
            <button type="button" className="btn-peligro" onClick={() => onAplicar(null)}>
              Quitar
            </button>
          )}
          <button type="button" className="btn-gris" onClick={onCerrar}>
            Cancelar
          </button>
        </div>
      </section>
    </div>
  );
}
