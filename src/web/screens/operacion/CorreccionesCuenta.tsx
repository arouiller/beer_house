import { useState, type FormEvent } from 'react';
import type { DetalleCuenta, PagoCuenta } from '../../../shared/api.js';
import { dividirEnPartesIguales } from '../../../shared/cobro.js';
import { formatearImporte } from '../../../shared/importes.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useAnularCuenta, useAnularPago, useCorregirMedio, useMediosPago, useMoverCuenta, usePidioCuenta, useReabrirCuenta, useSalon } from '../../api/operacion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { EditorMedios, useMedios } from '../../componentes/EditorMedios.js';

/*
 * Etapa B de la 2.0.0 (prototipos 3, Cuenta): corregir y anular pagos (CU-23,
 * CU-24, QA-38), dividir el saldo y "Pidió la cuenta" (RF-ATE-09 y 10), mover
 * de mesa (CU-14) y, para el gerente, anular y reabrir la cuenta (CU-17).
 */

const textoMedios = (p: PagoCuenta) => p.medios.map((m) => `${m.tipo === 'CREDITO' ? 'crédito' : m.nombre} ${formatearImporte(m.importeCentavos)}`).join(' + ');
const linea = (i: { cantidad: number; nombre: string }) => `${i.cantidad} × ${i.nombre}`;

/** Elegir un motivo de la lista u "Otro" con texto. Devuelve el motivo elegido, o '' si falta. */
function useMotivo(opciones: string[]) {
  const [motivo, setMotivo] = useState<string | null>(null);
  const [otro, setOtro] = useState('');
  const [intento, setIntento] = useState(false);
  const texto = motivo === 'Otro' ? otro.trim() : (motivo ?? '');
  const campo = (
    <div className="campo" role="radiogroup" aria-label="Motivo">
      <span>Motivo</span>
      <div className="sugerencias">
        {[...opciones, 'Otro'].map((m) => (
          <button key={m} type="button" role="radio" aria-checked={motivo === m} style={motivo === m ? { background: 'var(--texto)', color: 'var(--fondo)' } : undefined} onClick={() => setMotivo(m)}>
            {m === 'Otro' ? 'Otro…' : m}
          </button>
        ))}
      </div>
      {motivo === 'Otro' && <input className={`input${intento && !texto ? ' error' : ''}`} value={otro} onChange={(e) => setOtro(e.target.value)} placeholder="Escribí el motivo" aria-label="Otro motivo" autoFocus />}
      {intento && !texto && <span className="error-msj">Elegí el motivo.</span>}
    </div>
  );
  return { texto, campo, intentar: () => setIntento(true) };
}

// ---------------------------------------------------------------- Pagos

/**
 * Las opciones de un pago a cuenta: corregir el medio (CU-24) o anularlo
 * (CU-23). Si alguno de sus ítems se anuló después de pagarlo o tiene un
 * descuento a cuenta, no se anula: se ofrece corregir el medio (QA-38).
 */
export function HojaPago({ d, pago, onCerrar, onError }: { d: DetalleCuenta; pago: PagoCuenta; onCerrar: () => void; onError: (e: Error) => void }) {
  const [modo, setModo] = useState<'menu' | 'anular' | 'corregir'>('menu');
  const sinCaja = pago.medios.every((m) => m.tipo === 'CREDITO');
  const trabados = pago.items.flatMap((pi) => {
    const it = d.items.find((i) => i.id === pi.id);
    if (!it) return [`${linea(pi)} se anuló`];
    return it.descuento?.aCuenta ? [`${linea(pi)} tiene un descuento a cuenta`] : [];
  });
  if (modo === 'anular') return <AnularPago pago={pago} onCerrar={onCerrar} onError={onError} />;
  if (modo === 'corregir') return <CorregirMedio pago={pago} onCerrar={onCerrar} onError={onError} />;
  return (
    <div className="hoja-velo" onClick={onCerrar}>
      <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="pago-t" onClick={(e) => e.stopPropagation()}>
        <h2 className="titulo" id="pago-t" style={{ fontSize: 26 }}>
          Pago {pago.numero}
        </h2>
        <span className="suave chico">
          {formatearImporte(pago.importeCentavos)} · {textoMedios(pago)}
        </span>
        {!sinCaja && (
          <button type="button" className="btn-sec" onClick={() => setModo('corregir')}>
            Corregir el medio de pago
          </button>
        )}
        {trabados.length > 0 ? (
          <span className="bloqueado">
            No se puede anular: {trabados.join(', ')} después de pagarlo, y esa plata ya se devolvió o quedó a cuenta.{sinCaja ? '' : ' Si el problema es el medio, corregilo.'}
          </span>
        ) : (
          <button type="button" className="btn-peligro" onClick={() => setModo('anular')}>
            Anular el pago…
          </button>
        )}
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Volver
        </button>
      </section>
    </div>
  );
}

function AnularPago({ pago, onCerrar, onError }: { pago: PagoCuenta; onCerrar: () => void; onError: (e: Error) => void }) {
  const anular = useAnularPago();
  const avisar = useAviso();
  const m = useMotivo(['Error de carga', 'Se registró otro medio']);
  const conCredito = pago.medios.some((x) => x.tipo === 'CREDITO');
  const confirmar = (e: FormEvent) => {
    e.preventDefault();
    if (!m.texto) return m.intentar();
    anular.mutate(
      { pagoId: pago.id, motivo: m.texto },
      {
        onSuccess: () => {
          onCerrar();
          avisar(`Pago ${pago.numero} anulado. Sus ítems vuelven a estar sin pagar.`);
        },
        onError: (err) => {
          onCerrar();
          onError(err);
        },
      },
    );
  };
  return (
    <div className="dialogo-centro">
      <form className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="anular-pago-t" onSubmit={confirmar} noValidate>
        <h2 className="titulo" id="anular-pago-t">
          ¿Anular el pago {pago.numero}?
        </h2>
        <p style={{ margin: 0, color: 'var(--texto-2)' }}>
          {formatearImporte(pago.importeCentavos)} · {textoMedios(pago)}. Deja de sumar a la caja. Vuelven a quedar sin pagar: {pago.items.map(linea).join(', ')}.
          {conCredito ? ' El crédito usado vuelve a la cuenta.' : ''}
        </p>
        {m.campo}
        <button type="submit" className="btn-peligro lleno" disabled={anular.isPending}>
          Anular el pago
        </button>
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Volver
        </button>
      </form>
    </div>
  );
}

function CorregirMedio({ pago, onCerrar, onError }: { pago: PagoCuenta; onCerrar: () => void; onError: (e: Error) => void }) {
  const corregir = useCorregirMedio();
  const medios = useMediosPago();
  const avisar = useAviso();
  const credito = pago.medios.filter((x) => x.tipo === 'CREDITO').reduce((s, x) => s + x.importeCentavos, 0);
  const aCorregir = pago.importeCentavos - credito;
  const e = useMedios(aCorregir, medios.data ?? [], 0);
  const m = useMotivo(['Se registró otro medio', 'Error de carga']);
  const [intento, setIntento] = useState(false);
  const clave = (xs: { medioPagoId: number | null; importeCentavos: number }[]) =>
    xs
      .map((x) => `${x.medioPagoId}:${x.importeCentavos}`)
      .sort()
      .join('|');
  const igual = clave(e.enviados()) === clave(pago.medios.filter((x) => x.tipo === 'MEDIO'));
  const confirmar = () => {
    setIntento(true);
    if (!e.cuadra || igual) return;
    if (!m.texto) return m.intentar();
    corregir.mutate(
      { pagoId: pago.id, mediosVistos: pago.medios.filter((x) => x.tipo === 'MEDIO').map((x) => x.id), medios: e.enviados(), motivo: m.texto },
      {
        onSuccess: () => {
          onCerrar();
          avisar(`Medio del pago ${pago.numero} corregido. El pago y sus ítems no cambian.`);
        },
        onError: (err) => {
          onCerrar();
          onError(err);
        },
      },
    );
  };
  return (
    <div className="hoja-velo" onClick={() => !corregir.isPending && onCerrar()}>
      <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="corregir-t" onClick={(ev) => ev.stopPropagation()}>
        <h2 className="titulo" id="corregir-t" style={{ fontSize: 26 }}>
          Corregir el medio del pago {pago.numero}
        </h2>
        <span className="suave chico">Antes: {textoMedios(pago)}. Cuando se registró un medio y fue otro: no cambia el importe ni los ítems.</span>
        {credito > 0 && (
          <p className="nota acento" style={{ margin: 0 }}>
            {formatearImporte(credito)} se pagaron con crédito de la cuenta y no se corrigen. Indicá cómo se pagaron los otros {formatearImporte(aCorregir)}.
          </p>
        )}
        <div className="tot grande">
          <span>A corregir</span>
          <b>{formatearImporte(aCorregir)}</b>
        </div>
        <EditorMedios e={e} titulo="Cómo se pagó en realidad" />
        {m.campo}
        {intento && igual && <span className="error-msj">Es igual a lo registrado: elegí el medio correcto.</span>}
        <button type="button" className="btn" disabled={!e.cuadra || corregir.isPending} onClick={confirmar}>
          Guardar corrección
        </button>
        <button type="button" className="btn-gris" disabled={corregir.isPending} onClick={onCerrar}>
          Cancelar
        </button>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- Dividir y "Pidió la cuenta"

/** RF-ATE-09: el saldo en partes iguales, informativo (QA-06). Desde acá se marca "Pidió la cuenta" (RF-ATE-10). */
export function HojaDividir({ d, onCerrar, onError }: { d: DetalleCuenta; onCerrar: () => void; onError: (e: Error) => void }) {
  const [n, setN] = useState(2);
  const pidio = usePidioCuenta();
  const avisar = useAviso();
  const saldo = d.dinero.saldoCentavos;
  const cuotas = dividirEnPartesIguales(saldo, n);
  const marcado = d.cuenta.pidioCuenta;
  return (
    <div className="hoja-velo" onClick={onCerrar}>
      <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="dividir-t" onClick={(e) => e.stopPropagation()}>
        <h2 className="titulo" id="dividir-t" style={{ fontSize: 26 }}>
          Dividir el saldo
        </h2>
        <span className="suave chico">Saldo pendiente: {formatearImporte(saldo)}, en partes iguales. Es solo para informar: cada uno paga con "Cobrar".</span>
        <div className="contador">
          <span className="crece">Personas</span>
          <button type="button" className="btn-icono" aria-label="Una persona menos" disabled={n <= 2} onClick={() => setN(n - 1)}>
            −
          </button>
          <b aria-live="polite">{n}</b>
          <button type="button" className="btn-icono" aria-label="Una persona más" disabled={n >= 20} onClick={() => setN(n + 1)}>
            +
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }} aria-label="Cuotas">
          {cuotas.map((c, i) => (
            <div key={i} className="tot">
              <span>Persona {i + 1}</span>
              <b>{formatearImporte(c)}</b>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="btn-gris"
          disabled={pidio.isPending}
          onClick={() =>
            pidio.mutate(
              { cuentaId: d.cuenta.id, valor: !marcado },
              {
                onSuccess: () => {
                  onCerrar();
                  avisar(marcado ? 'Se quitó la marca.' : 'Marcada: pidió la cuenta.');
                },
                onError: (err) => {
                  onCerrar();
                  onError(err);
                },
              },
            )
          }
        >
          {marcado ? 'Quitar la marca "Pidió la cuenta"' : 'Marcar que pidió la cuenta'}
        </button>
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Volver
        </button>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- Mover de mesa

/**
 * CU-14 y RF-ATE-08: elegir una mesa libre, para mover la cuenta o para
 * asignarle una mesa a una mesa con nombre. Las ocupadas y la actual no se
 * eligen. Si otro mozo ocupa la mesa mientras se elige, la hoja lo dice y
 * pide otra (RNF-08).
 */
export function HojaMover({ d, onCerrar, onError }: { d: DetalleCuenta; onCerrar: () => void; onError: (e: Error) => void }) {
  const salon = useSalon();
  const mover = useMoverCuenta();
  const avisar = useAviso();
  const asignar = d.cuenta.tipo === 'NOMBRE';
  const [elegida, setElegida] = useState<{ id: number; nombre: string } | null>(null);
  const [ocupada, setOcupada] = useState<string | null>(null);
  const confirmar = () => {
    if (!elegida) return;
    mover.mutate(
      { cuentaId: d.cuenta.id, mesaId: elegida.id },
      {
        onSuccess: () => {
          onCerrar();
          avisar(asignar ? `Asignada a la Mesa ${elegida.nombre}.` : `Movida a la Mesa ${elegida.nombre}.`);
        },
        onError: (err) => {
          if (err instanceof ErrorDeApi && err.codigo === 'MESA_OCUPADA') {
            setOcupada(err.message);
            setElegida(null);
            return;
          }
          onCerrar();
          onError(err);
        },
      },
    );
  };
  return (
    <div className="hoja-velo" onClick={() => !mover.isPending && onCerrar()}>
      <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="mover-t" onClick={(e) => e.stopPropagation()}>
        <h2 className="titulo" id="mover-t" style={{ fontSize: 26 }}>
          {asignar ? 'Asignar a una mesa' : 'Mover a otra mesa'}
        </h2>
        <span className="suave chico">
          {asignar ? `"${d.cuenta.nombreAmistoso}" pasa a una mesa numerada y queda como alias.` : 'La cuenta se lleva sus pagos, su crédito y su alias.'}
        </span>
        {asignar && (
          <p className="nota acento" style={{ margin: 0 }}>
            Después de asignarla, ya no vuelve a ser mesa con nombre.
          </p>
        )}
        {ocupada && (
          <p className="nota peligro" role="alert" style={{ margin: 0 }}>
            {ocupada}
          </p>
        )}
        {!salon.data && <p className="cargando">Cargando…</p>}
        {salon.data?.sectores.map((s) => (
          <div key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h3 className="rotulo">{s.nombre}</h3>
            <div className="sugerencias" role="radiogroup" aria-label={s.nombre}>
              {s.mesas.map((m) => {
                const actual = m.cuenta?.id === d.cuenta.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={elegida?.id === m.id}
                    disabled={!!m.cuenta || mover.isPending}
                    aria-label={actual ? `Mesa ${m.nombre}, la actual` : m.cuenta ? `Mesa ${m.nombre}, ocupada` : `Mesa ${m.nombre}`}
                    style={elegida?.id === m.id ? { background: 'var(--texto)', color: 'var(--fondo)' } : undefined}
                    onClick={() => setElegida({ id: m.id, nombre: m.nombre })}
                  >
                    {m.nombre}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <button type="button" className="btn" disabled={!elegida || mover.isPending} onClick={confirmar}>
          {elegida ? `${asignar ? 'Asignar' : 'Mover'} a la Mesa ${elegida.nombre}` : 'Elegí una mesa libre'}
        </button>
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Cancelar
        </button>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- Anular y reabrir (gerente)

/** CU-17: anular una cuenta abierta, con motivo. Con dinero cobrado sin devolver no se puede (RN-24). */
export function DialogoAnularCuenta({ d, onListo, onCerrar, onError }: { d: DetalleCuenta; onListo: () => void; onCerrar: () => void; onError: (e: Error) => void }) {
  const anular = useAnularCuenta();
  const avisar = useAviso();
  const m = useMotivo(['Abierta por error', 'Se fueron sin consumir']);
  const conDinero = d.dinero.dineroSinDevolverCentavos > 0;
  const confirmar = (e: FormEvent) => {
    e.preventDefault();
    if (!m.texto) return m.intentar();
    anular.mutate(
      { cuentaId: d.cuenta.id, motivo: m.texto },
      {
        onSuccess: () => {
          avisar(`${d.cuenta.titulo}: cuenta anulada.`);
          onListo();
        },
        onError: (err) => {
          onCerrar();
          onError(err);
        },
      },
    );
  };
  return (
    <div className="dialogo-centro">
      <form className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="anular-cuenta-t" onSubmit={confirmar} noValidate>
        <h2 className="titulo" id="anular-cuenta-t">
          ¿Anular {d.cuenta.titulo}?
        </h2>
        {conDinero ? (
          <p className="nota peligro" style={{ margin: 0 }}>
            La cuenta tiene {formatearImporte(d.dinero.dineroSinDevolverCentavos)} cobrados sin devolver: antes hay que anular sus pagos, anular sus ítems con devolución en efectivo o cerrarla.
          </p>
        ) : (
          <>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>
              Se anulan {d.items.length === 1 ? 'su ítem' : `sus ${d.items.length} ítems`} y la cuenta deja de contar en las ventas. Lo que estaba en la cocina recibe un aviso.
            </p>
            {m.campo}
          </>
        )}
        {!conDinero && (
          <button type="submit" className="btn-peligro lleno" disabled={anular.isPending}>
            Anular la cuenta
          </button>
        )}
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Volver
        </button>
      </form>
    </div>
  );
}

/**
 * CU-17: reabrir una cuenta cerrada de la jornada abierta. Se anula solo lo
 * hecho al cerrarla. Si el nombre ya lo usa otra cuenta abierta, se pide uno,
 * con una sugerencia (QA-40).
 */
export function DialogoReabrir({ cuenta, onListo, onCerrar, onError }: { cuenta: { id: number; titulo: string }; onListo: (r: { sinMesa: boolean }) => void; onCerrar: () => void; onError: (e: Error) => void }) {
  const reabrir = useReabrirCuenta();
  const avisar = useAviso();
  const m = useMotivo(['Se cobró mal', 'Pidieron algo más']);
  const [nombre, setNombre] = useState<string | null>(null);
  const [errorNombre, setErrorNombre] = useState<string | null>(null);
  const confirmar = (e: FormEvent) => {
    e.preventDefault();
    if (!m.texto) return m.intentar();
    if (nombre !== null && !nombre.trim()) return setErrorNombre('Escribí un nombre para la cuenta.');
    reabrir.mutate(
      { cuentaId: cuenta.id, motivo: m.texto, nombre: nombre?.trim() || null },
      {
        onSuccess: (r) => {
          avisar(r.sinMesa ? `${cuenta.titulo} reabierta. Su mesa ya tenía otra cuenta: quedó sin mesa.` : `${cuenta.titulo} reabierta.`);
          onListo(r);
        },
        onError: (err) => {
          if (err instanceof ErrorDeApi && (err.codigo === 'NOMBRE_EN_USO' || err.codigo === 'NOMBRE_REQUERIDO')) {
            const sugerencia = (err.cuerpo?.datos as { sugerencia?: string } | undefined)?.sugerencia ?? '';
            setNombre(sugerencia);
            setErrorNombre(err.message);
            return;
          }
          onCerrar();
          onError(err);
        },
      },
    );
  };
  return (
    <div className="dialogo-centro">
      <form className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="reabrir-t" onSubmit={confirmar} noValidate>
        <h2 className="titulo" id="reabrir-t">
          ¿Reabrir {cuenta.titulo}?
        </h2>
        <p style={{ margin: 0, color: 'var(--texto-2)' }}>
          Se anula solo lo hecho al cerrarla: el cobro del cierre, el descuento sobre la cuenta y lo devuelto al cerrar. Los pagos a cuenta y los descuentos por ítem siguen.
        </p>
        {m.campo}
        {nombre !== null && (
          <div className="campo">
            <label htmlFor="nombre-reabierta">Nombre de la cuenta reabierta</label>
            <input id="nombre-reabierta" className={`input${errorNombre ? ' error' : ''}`} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="off" />
            {errorNombre && <span className="error-msj">{errorNombre}</span>}
          </div>
        )}
        <button type="submit" className="btn" disabled={reabrir.isPending}>
          Reabrir la cuenta
        </button>
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Volver
        </button>
      </form>
    </div>
  );
}
