import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { DescuentoCobro, DetalleCuenta, EstadoSesion, ItemCuenta, ResumenCobro } from '../../../shared/api.js';
import { calcularTotales, type Descuento } from '../../../shared/cobro.js';
import { formatearImporte, formatearPorcentaje, importeParaEditar, leerImporte, leerPorcentaje } from '../../../shared/importes.js';
import { NOMBRE_ROL, puede } from '../../../shared/permisos.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useCobrar, useCuenta, useMediosPago } from '../../api/operacion.js';
import { primerNombre } from '../../componentes/MenuUsuario.js';
import { AvisoConflicto } from '../../componentes/Operacion.js';
import { nombreItemCuenta } from './Cuenta.js';

/** Descuento armado en la pantalla: se confirma junto con el cobro (CU-16 2b). */
type DescPantalla = { tipo: 'INVITAR' | 'PORCENTAJE' | 'IMPORTE'; valor: number; motivo: string };
type Pago = { medioId: number; importe: string | null };

const MOTIVOS = ['Invitación de la casa', 'Demora', 'Error del local'];

function aDescuento(d: DescPantalla): Descuento {
  return d.tipo === 'INVITAR' ? { tipo: 'PORCENTAJE', valor: 10000 } : { tipo: d.tipo, valor: d.valor };
}
function aEnvio(d: DescPantalla): DescuentoCobro {
  return { ...aDescuento(d), motivo: d.motivo };
}
function etiqueta(d: DescPantalla): string {
  return `${d.tipo === 'INVITAR' ? 'Invitado' : d.tipo === 'PORCENTAJE' ? formatearPorcentaje(d.valor) : 'Importe fijo'} · ${d.motivo}`;
}
const linea = (i: ItemCuenta) => `${i.cantidad} × ${nombreItemCuenta(i)}`;

/**
 * Cobrar cuenta (CU-16, prototipos 2, Cobro). Toma la cuenta como estaba al
 * abrir la pantalla: si cambia mientras tanto, el servidor rechaza el cobro y
 * se muestra el total nuevo (5b). Los cálculos son los de `src/shared/cobro.ts`,
 * los mismos del servidor.
 */
export function Cobro({ sesion }: { sesion: EstadoSesion }) {
  const id = Number(useParams().id);
  const navegar = useNavigate();
  const consulta = useCuenta(id);
  const medios = useMediosPago();
  const cobrar = useCobrar();
  const [vista, setVista] = useState<DetalleCuenta | null>(null);
  const [descItems, setDescItems] = useState<Record<number, DescPantalla>>({});
  const [descCuenta, setDescCuenta] = useState<DescPantalla | null>(null);
  const [hoja, setHoja] = useState<number | 'cuenta' | null>(null);
  const [pagos, setPagos] = useState<Pago[] | null>(null);
  const [recibido, setRecibido] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [rechazo, setRechazo] = useState<{ titulo: string; texto: string; nuevo: boolean } | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [hecho, setHecho] = useState<ResumenCobro | null>(null);

  // La cuenta que se cobra es la que se vio al abrir la pantalla (o al pedir "Ver el total nuevo").
  useEffect(() => {
    if (!vista && consulta.data) setVista(consulta.data);
  }, [vista, consulta.data]);

  const items = useMemo(() => (vista ? vista.pedidos.flatMap((p) => p.items) : []), [vista]);
  const listaMedios = medios.data ?? [];
  const efectivoId = listaMedios.find((m) => m.esEfectivo)?.id;
  const t = useMemo(
    () =>
      calcularTotales(
        items.map((i) => ({ id: i.id, cantidad: i.cantidad, precioUnitarioCentavos: i.precioUnitarioCentavos })),
        new Map(Object.entries(descItems).map(([k, d]) => [Number(k), aDescuento(d)])),
        descCuenta ? aDescuento(descCuenta) : null,
      ),
    [items, descItems, descCuenta],
  );
  const total = t.hayDescuentoInvalido ? t.subtotalCentavos : t.totalACobrarCentavos;
  const cuentaExcede = t.descuentoCuenta?.superaBase === true;

  const lista: Pago[] = pagos ?? (efectivoId ? [{ medioId: efectivoId, importe: null }] : listaMedios[0] ? [{ medioId: listaMedios[0].id, importe: null }] : []);
  const fijado = (p: Pago) => (p.importe != null ? (leerImporte(p.importe) ?? 0) : null);
  const efectivos = lista.map((p, i) => fijado(p) ?? Math.max(0, total - lista.reduce((s, q, j) => s + (j !== i ? (fijado(q) ?? 0) : 0), 0)));
  const suma = efectivos.reduce((s, x) => s + x, 0);
  const dif = total - suma;
  const iEf = lista.findIndex((p) => p.medioId === efectivoId);
  const rec = recibido.trim() ? leerImporte(recibido) : null;
  const vuelto = iEf >= 0 && rec != null && rec >= efectivos[iEf]! ? rec - efectivos[iEf]! : 0;
  const faltaRecibido = iEf >= 0 && rec != null && rec > 0 && rec < efectivos[iEf]!;
  const cuadra = dif === 0 && !t.hayDescuentoInvalido && !faltaRecibido && items.length > 0;
  const sinEntregar = items.filter((i) => i.estado !== 'ENTREGADO').length;
  const nombreMedio = (mid: number) => listaMedios.find((m) => m.id === mid)?.nombre ?? '';
  const reiniciarPagos = () => {
    setPagos(null);
    setRecibido('');
  };

  if (consulta.isError && !vista) {
    return (
      <main className="caja">
        <p className="nota peligro">{consulta.error.message}</p>
      </main>
    );
  }
  if (!vista) return <p className="cargando">Cargando…</p>;
  const c = vista.cuenta;
  const volverA = c.tipo === 'MESA' ? (puede(sesion.rolActivo, 'ABRIR_CUENTA_MESA') ? '/mesas' : '/') : puede(sesion.rolActivo, 'ABRIR_CUENTA_BARRA') ? '/barra' : '/';

  if (hecho) {
    return (
      <div className="cel">
        <main className="cuerpo" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 70, gap: 16 }}>
          <div className="marca-ok" aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#5ED3C3" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </div>
          <h1 className="titulo">Cuenta cobrada</h1>
          <p style={{ margin: 0, fontSize: 17, color: 'var(--texto-2)' }}>
            {formatearImporte(hecho.totalCentavos)} · {c.tipo === 'MESA' ? `${hecho.titulo} quedó libre` : hecho.titulo}
          </p>
          <div className="bloque" style={{ width: '100%', textAlign: 'left' }}>
            {hecho.pagos.map((p) => (
              <div key={p.medio} className="tot">
                <span>{p.medio}</span>
                <span style={{ fontWeight: 700, color: 'var(--texto)' }}>{formatearImporte(p.importeCentavos)}</span>
              </div>
            ))}
            {hecho.pagos.length === 0 && <span className="suave">Sin pagos: todo invitado.</span>}
            {hecho.vueltoCentavos > 0 && (
              <div className="tot grande" style={{ fontSize: 18 }}>
                <span>Vuelto a entregar</span>
                <span style={{ color: 'var(--acento)' }}>{formatearImporte(hecho.vueltoCentavos)}</span>
              </div>
            )}
          </div>
          <button type="button" className="btn" style={{ width: '100%', minHeight: 58, marginTop: 'auto' }} onClick={() => navegar(volverA)}>
            {c.tipo === 'MESA' ? 'Volver a mesas' : 'Volver a cuentas de barra'}
          </button>
        </main>
      </div>
    );
  }

  const itemHoja = typeof hoja === 'number' ? items.find((i) => i.id === hoja) : undefined;

  const confirmar = () => {
    setConfirmando(false);
    cobrar.mutate(
      {
        cuentaId: c.id,
        version: c.version,
        confirmaSinEntregar: sinEntregar > 0,
        descuentosItem: Object.entries(descItems).map(([k, d]) => ({ itemId: Number(k), ...aEnvio(d) })),
        descuentoCuenta: descCuenta ? aEnvio(descCuenta) : null,
        pagos: lista
          .map((p, i) => ({ medioPagoId: p.medioId, importeCentavos: efectivos[i]!, recibidoCentavos: i === iEf && rec != null && rec > 0 ? rec : null }))
          .filter((p) => p.importeCentavos > 0),
      },
      {
        onSuccess: setHecho,
        onError: (e) => {
          if (e instanceof ErrorDeApi && e.codigo === 'CUENTA_CAMBIO') setRechazo({ titulo: 'La cuenta cambió', texto: e.message, nuevo: true });
          else if (e instanceof ErrorDeApi && (e.codigo === 'CUENTA_YA_COBRADA' || e.codigo === 'CUENTA_ANULADA'))
            setRechazo({ titulo: e.codigo === 'CUENTA_ANULADA' ? 'La cuenta se anuló' : 'Esta cuenta ya está cobrada', texto: e.message, nuevo: false });
          else setError(e);
        },
      },
    );
  };

  const verNuevo = async () => {
    setRechazo(null);
    const r = await consulta.refetch();
    if (!r.data) return;
    const vivos = new Set(r.data.pedidos.flatMap((p) => p.items.map((i) => i.id)));
    setDescItems((d) => Object.fromEntries(Object.entries(d).filter(([k]) => vivos.has(Number(k)))));
    reiniciarPagos();
    setVista(r.data);
  };

  return (
    <div className="cel">
      <header className="cel-cab">
        <button type="button" className="volver" onClick={() => navegar(`/cuentas/${c.id}`)}>
          ‹ {c.titulo}
        </button>
        <h1 className="titulo" style={{ fontSize: 34 }}>
          Cobrar {c.titulo}
        </h1>
        <span className="suave chico">
          {primerNombre(sesion.usuario.nombre)} · {sesion.rolActivo ? NOMBRE_ROL[sesion.rolActivo] : ''}
        </span>
      </header>

      <main className="cuerpo" style={{ gap: 14 }}>
        {c.estado !== 'ABIERTA' && <p className="nota peligro">Esta cuenta ya no está abierta: no se puede cobrar.</p>}
        {sinEntregar > 0 && (
          <div className="alerta" role="note">
            <b>{sinEntregar === 1 ? '1 ítem todavía sin entregar' : `${sinEntregar} ítems todavía sin entregar`}</b>
            <span>
              Se cobran como consumidos, salvo que los anules antes.{' '}
              <button type="button" className="btn-texto" style={{ color: '#FFD48A', padding: 0, minHeight: 0 }} onClick={() => navegar(`/cuentas/${c.id}`)}>
                Revisar ítems
              </button>
            </span>
          </div>
        )}

        <section className="bloque" aria-labelledby="det-t">
          <h2 className="rotulo" id="det-t">
            Detalle · podés mostrárselo al cliente
          </h2>
          {items.map((i) => {
            const d = descItems[i.id];
            const importe = i.cantidad * i.precioUnitarioCentavos;
            const monto = t.descuentosPorItem.find((x) => x.itemId === i.id);
            return (
              <div key={i.id} className="item-cobro">
                <div className="item-cobro-l">
                  <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ fontWeight: 600 }}>{linea(i)}</span>
                    {i.estado !== 'ENTREGADO' && (
                      <span className="chip acento" style={{ alignSelf: 'flex-start' }}>
                        Sin entregar
                      </span>
                    )}
                  </span>
                  <span style={{ fontWeight: 700, whiteSpace: 'nowrap', ...(d ? { color: 'var(--tenue)', textDecoration: 'line-through' } : {}) }}>{formatearImporte(importe)}</span>
                </div>
                {d && monto ? (
                  <div className="desc-l">
                    <span className="crece">{etiqueta(d)}</span>
                    <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>− {formatearImporte(monto.importeCentavos)}</span>
                    <button type="button" className="mini" onClick={() => setHoja(i.id)} aria-label={`Cambiar el descuento de ${linea(i)}`}>
                      Cambiar
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn-texto" style={{ alignSelf: 'flex-start', minHeight: 36, padding: 0, fontSize: 14 }} onClick={() => setHoja(i.id)} aria-label={`Descontar ${linea(i)}`}>
                    Descontar este ítem
                  </button>
                )}
              </div>
            );
          })}
        </section>

        <section className="bloque" aria-label="Totales">
          <div className="tot">
            <span>Total bruto · {items.length === 1 ? '1 ítem' : `${items.length} ítems`}</span>
            <span>{formatearImporte(t.totalBrutoCentavos)}</span>
          </div>
          {t.totalDescuentosItemCentavos > 0 && (
            <>
              <div className="tot ok">
                <span>Descuentos por ítem</span>
                <span>− {formatearImporte(t.totalDescuentosItemCentavos)}</span>
              </div>
              <div className="tot">
                <span>Subtotal</span>
                <span>{formatearImporte(t.subtotalCentavos)}</span>
              </div>
            </>
          )}
          {descCuenta && t.descuentoCuenta && (
            <div className="tot ok" style={{ alignItems: 'center' }}>
              <span style={{ display: 'flex', flexDirection: 'column' }}>
                <span>Descuento sobre la cuenta</span>
                <span className="chico" style={{ color: '#9FDCD2' }}>
                  {etiqueta(descCuenta)}
                </span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
                − {formatearImporte(cuentaExcede ? descCuenta.valor : t.descuentoCuenta.importeCentavos)}
                <button type="button" className="mini" onClick={() => setHoja('cuenta')}>
                  Cambiar
                </button>
              </span>
            </div>
          )}
          {cuentaExcede && descCuenta && (
            <p className="nota peligro" style={{ margin: 0 }}>
              El descuento sobre la cuenta ({formatearImporte(descCuenta.valor)}) ya supera el subtotal ({formatearImporte(t.subtotalCentavos)}), por los descuentos por ítem. Cambialo o quitalo para poder cobrar.
            </p>
          )}
          <div className="separador" />
          <div className="tot grande">
            <span>Total a cobrar</span>
            <b>{formatearImporte(total)}</b>
          </div>
          <span className="suave chico">Sin recargos: el total es el mismo con cualquier medio de pago.</span>
          {!descCuenta && (
            <button type="button" className="btn-add" onClick={() => setHoja('cuenta')}>
              + Descuento sobre la cuenta
            </button>
          )}
        </section>

        {total > 0 && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-labelledby="mp-t">
            <h2 className="rotulo" id="mp-t">
              Medios de pago
            </h2>
            {lista.map((p, i) => (
              <div key={i} className="bloque">
                <div className="chips" role="group" aria-label={`Medio de pago ${i + 1}`}>
                  {listaMedios.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className="chip-btn"
                      aria-pressed={p.medioId === m.id}
                      onClick={() => setPagos(lista.map((q, j) => (j === i ? { ...q, medioId: m.id } : q)))}
                    >
                      {m.nombre}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                  <label className="campo crece">
                    Importe {lista.length > 1 ? `en ${nombreMedio(p.medioId)}` : ''}
                    <span className="prefijo">
                      <span>$</span>
                      <input
                        className="input"
                        inputMode="decimal"
                        value={p.importe ?? importeParaEditar(efectivos[i]!)}
                        onChange={(e) => setPagos(lista.map((q, j) => (j === i ? { ...q, importe: e.target.value } : q)))}
                        style={{ fontWeight: 700 }}
                      />
                    </span>
                  </label>
                  {lista.length > 1 && (
                    <button
                      type="button"
                      className="btn-icono"
                      style={{ width: 50, height: 50 }}
                      aria-label={`Quitar ${nombreMedio(p.medioId)}`}
                      onClick={() => setPagos(lista.filter((_, j) => j !== i).map((q, j) => (j === 0 ? { ...q, importe: null } : q)))}
                    >
                      ×
                    </button>
                  )}
                </div>
                {i === iEf && (
                  <>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                      <label className="campo crece">
                        <span>
                          Recibido <span className="ayuda">opcional, para calcular el vuelto</span>
                        </span>
                        <span className="prefijo">
                          <span>$</span>
                          <input className={`input${faltaRecibido ? ' error' : ''}`} inputMode="decimal" value={recibido} onChange={(e) => setRecibido(e.target.value)} placeholder="Ej.: 30000" />
                        </span>
                      </label>
                      <div style={{ minWidth: 120, height: 50, padding: '0 12px', borderRadius: 12, background: 'var(--sup-3)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                        <span className="suave" style={{ fontSize: 11 }}>
                          Vuelto
                        </span>
                        <span style={{ fontSize: 17, fontWeight: 700 }} aria-live="polite">
                          {formatearImporte(vuelto)}
                        </span>
                      </div>
                    </div>
                    {faltaRecibido && <span className="error-msj">Lo recibido es menos que el importe en efectivo.</span>}
                  </>
                )}
              </div>
            ))}
            {lista.length < listaMedios.length && (
              <button
                type="button"
                className="btn-add"
                onClick={() => {
                  const usados = new Set(lista.map((p) => p.medioId));
                  const sig = listaMedios.find((m) => !usados.has(m.id))!;
                  const fijos = lista.map((p, i) => ({ ...p, importe: importeParaEditar(efectivos[i]!) }));
                  if (lista.length === 1) fijos[0]!.importe = importeParaEditar(Math.floor(total / 200) * 100);
                  setPagos([...fijos, { medioId: sig.id, importe: null }]);
                }}
              >
                + Pagar con otro medio también
              </button>
            )}
          </section>
        )}
      </main>

      <footer className="cel-pie">
        <span role="status" style={{ textAlign: 'center', fontSize: 14, fontWeight: 600, color: cuadra ? 'var(--ok)' : '#F7C873' }}>
          {cuentaExcede
            ? 'Revisá el descuento sobre la cuenta'
            : total === 0
              ? 'Todo invitado: no hay nada para cobrar'
              : dif === 0
                ? 'Los importes suman el total'
                : dif > 0
                  ? `Falta asignar ${formatearImporte(dif)}`
                  : `Los importes superan el total por ${formatearImporte(-dif)}`}
        </span>
        <button type="button" className="btn" style={{ width: '100%', minHeight: 58, fontSize: 18 }} disabled={!cuadra || cobrar.isPending || c.estado !== 'ABIERTA'} onClick={() => setConfirmando(true)}>
          {cobrar.isPending ? 'Cobrando…' : `Cobrar ${formatearImporte(total)}`}
        </button>
      </footer>

      {hoja !== null && (hoja === 'cuenta' || itemHoja) && (
        <HojaDescuento
          titulo={itemHoja ? `Descontar ${nombreItemCuenta(itemHoja).toLowerCase()}` : 'Descuento sobre la cuenta'}
          base={itemHoja ? itemHoja.cantidad * itemHoja.precioUnitarioCentavos : t.subtotalCentavos}
          explicacion={
            itemHoja
              ? `Ítem de ${formatearImporte(itemHoja.cantidad * itemHoja.precioUnitarioCentavos)} (${linea(itemHoja)}).`
              : `Se calcula sobre ${formatearImporte(t.subtotalCentavos)}${t.totalDescuentosItemCentavos ? ', el total después de los descuentos por ítem' : ', el total de la cuenta'}.`
          }
          esCuenta={hoja === 'cuenta'}
          actual={hoja === 'cuenta' ? descCuenta : (descItems[hoja] ?? null)}
          onCerrar={() => setHoja(null)}
          onAplicar={(d) => {
            if (hoja === 'cuenta') setDescCuenta(d);
            else
              setDescItems((x) => {
                const n = { ...x };
                if (d) n[hoja] = d;
                else delete n[hoja];
                return n;
              });
            reiniciarPagos();
            setHoja(null);
          }}
        />
      )}

      {confirmando && (
        <div className="dialogo-centro">
          <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="conf-t">
            <h2 className="titulo" id="conf-t">
              ¿Confirmás el cobro?
            </h2>
            {lista.map((p, i) =>
              efectivos[i]! > 0 ? (
                <div key={i} className="tot">
                  <span>{nombreMedio(p.medioId)}</span>
                  <span style={{ fontWeight: 700, color: 'var(--texto)' }}>{formatearImporte(efectivos[i]!)}</span>
                </div>
              ) : null,
            )}
            {t.totalBrutoCentavos - total > 0 && (
              <div className="tot ok">
                <span>Descuentos de cortesía</span>
                <span>− {formatearImporte(t.totalBrutoCentavos - total)}</span>
              </div>
            )}
            {sinEntregar > 0 && <p style={{ margin: 0, fontSize: 14, color: '#F2D29A' }}>Incluye {sinEntregar === 1 ? '1 ítem sin entregar' : `${sinEntregar} ítems sin entregar`}.</p>}
            <p style={{ margin: 0, fontSize: 14, color: 'var(--texto-2)' }}>
              Después de cobrar, la cuenta no admite cambios{c.tipo === 'MESA' ? ' y la mesa queda libre' : ''}.
            </p>
            <button type="button" className="btn" style={{ minHeight: 56, fontSize: 18 }} onClick={confirmar}>
              Sí, cobrar {formatearImporte(total)}
            </button>
            <button type="button" className="btn-gris" onClick={() => setConfirmando(false)}>
              Volver
            </button>
          </div>
        </div>
      )}

      {rechazo && (
        <div className="dialogo-centro">
          <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="rech-t">
            <span className="chip peligro" style={{ alignSelf: 'flex-start' }}>
              No se cobró
            </span>
            <h2 className="titulo" id="rech-t">
              {rechazo.titulo}
            </h2>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>{rechazo.texto}</p>
            {rechazo.nuevo ? (
              <button type="button" className="btn" onClick={() => void verNuevo()}>
                Ver el total nuevo
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => navegar(volverA)}>
                {c.tipo === 'MESA' ? 'Volver a mesas' : 'Volver a cuentas de barra'}
              </button>
            )}
          </div>
        </div>
      )}
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </div>
  );
}

/** Hoja de descuento (prototipos 2, Cobro): tipo, valor, motivo y vista previa. */
function HojaDescuento({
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
    actual && actual.tipo !== 'INVITAR' ? (actual.tipo === 'PORCENTAJE' ? formatearPorcentaje(actual.valor).replace(' %', '') : importeParaEditar(actual.valor)) : esCuenta ? '10' : '',
  );
  const [motivo, setMotivo] = useState(actual ? (otroInicial ? 'Otro' : actual.motivo) : '');
  const [otro, setOtro] = useState(otroInicial);
  const [intento, setIntento] = useState(false);

  const v = tipo === 'PORCENTAJE' ? leerPorcentaje(valor) : tipo === 'IMPORTE' ? leerImporte(valor) : 10000;
  let previa: number | null = null;
  let error = '';
  if (tipo === 'INVITAR') previa = base;
  else if (v == null || v <= 0) error = tipo === 'PORCENTAJE' ? 'Indicá el porcentaje, hasta 100.' : 'Indicá el importe.';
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
                  setValor(k === 'PORCENTAJE' ? '10' : '');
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
