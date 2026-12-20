import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import type { DetalleCuenta, EstadoSesion, ItemCuenta, PagoCuenta } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { puede } from '../../../shared/permisos.js';
import { repartirDescuento } from '../../../shared/saldo.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useActualizarAhora } from '../../api/consultas.js';
import {
  CLAVES,
  useAnular,
  useCerrarSinConsumo,
  useCuenta,
  useDescuentoItem,
  useEntregar,
  useEntregarListos,
  useMediosPago,
  usePagar,
  useQuitarDescuento,
  useNombrar,
} from '../../api/operacion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { ChipUsuario } from '../../componentes/Cabecera.js';
import { EditorMedios, useMedios } from '../../componentes/EditorMedios.js';
import { aDescuentoApi, etiquetaDescuento, HojaDescuento } from '../../componentes/HojaDescuento.js';
import { Actualizacion, AvisoConflicto } from '../../componentes/Operacion.js';
import { hora } from '../../formato.js';
import { DialogoAnularCuenta, DialogoReabrir, HojaDividir, HojaMover, HojaPago } from './CorreccionesCuenta.js';

const ESTADO: Record<ItemCuenta['estado'], string> = {
  PENDIENTE: 'Pendiente',
  EN_PREPARACION: 'En preparación',
  LISTO: 'Listo para entregar',
  ENTREGADO: 'Entregado',
  ANULADO: 'Anulado',
};

export const estadoItem = (i: ItemCuenta) => (i.sector === 'BARRA' && i.estado === 'PENDIENTE' ? 'Para preparar en barra' : ESTADO[i.estado]);
const linea = (i: { cantidad: number; nombre: string }) => `${i.cantidad} × ${i.nombre}`;

/** *k* unidades de un ítem menos su parte del descuento (QA-37), igual que el servidor. */
function menosDescuento(i: ItemCuenta, k: number, d: ItemCuenta['descuento']): number {
  if (!d) return k * i.precioUnitarioCentavos;
  if (k === i.cantidad) return i.importeCentavos - d.importeCentavos;
  return k * i.precioUnitarioCentavos - repartirDescuento({ tipo: d.tipo, valor: d.valor, importeCentavos: d.importeCentavos }, i.precioUnitarioCentavos, i.cantidad, k).separadaCentavos;
}

/** Lo que se paga de *k* unidades de un ítem sin pagar. */
const aPagarParte = (i: ItemCuenta, k: number) => menosDescuento(i, k, i.descuento && !i.descuento.aCuenta ? i.descuento : null);

/**
 * Lo que vuelve al cliente al anular *k* unidades de un ítem pagado (QA-36):
 * lo que pagó por ellas menos el descuento que ya se le dejó a cuenta. Con un
 * descuento antes de pagar, pagó el precio con descuento. El servidor responde
 * el importe exacto.
 */
const aDevolverParte = (i: ItemCuenta, k: number) => menosDescuento(i, k, i.descuento);

/**
 * Detalle de cuenta (RF-ATE-06, CU-15, prototipos 3, Cuenta): los importes de
 * la cuenta (DA-24), los ítems sin pagar y pagados, los pagos registrados y
 * las acciones: cobrar a cuenta (CU-16), descontar un ítem, anular un ítem
 * sin pagar y cerrar la cuenta (CU-22). Se actualiza al abrirla, con el botón
 * y después de cada operación propia.
 */
export function Cuenta({ sesion }: { sesion: EstadoSesion }) {
  const id = Number(useParams().id);
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const avisar = useAviso();
  const consulta = useCuenta(id);
  const actualizar = useActualizarAhora(CLAVES.cuenta(id));
  const entregar = useEntregar();
  const entregarListos = useEntregarListos();
  const sinConsumo = useCerrarSinConsumo();
  const [menu, setMenu] = useState<ItemCuenta | null>(null);
  const [anulando, setAnulando] = useState<ItemCuenta | null>(null);
  const [descontando, setDescontando] = useState<ItemCuenta | null>(null);
  const [pagando, setPagando] = useState<{ pedidoId: number | null } | null>(null);
  const [renombrando, setRenombrando] = useState(false);
  const [verAnulados, setVerAnulados] = useState(false);
  const [cerrandoVacia, setCerrandoVacia] = useState(false);
  const [pagoMenu, setPagoMenu] = useState<PagoCuenta | null>(null);
  const [hoja, setHoja] = useState<'acciones' | 'dividir' | 'mover' | 'anular' | 'reabrir' | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const d = consulta.data;
  const rol = sesion.rolActivo!;

  // "Cobrar este pedido" desde la confirmación del pedido (CU-10 paso 7).
  useEffect(() => {
    const p = params.get('cobrar');
    if (p && d?.cuenta.estado === 'ABIERTA') {
      setPagando({ pedidoId: Number(p) });
      setParams({}, { replace: true });
    }
  }, [params, d, setParams]);

  if (consulta.isError && !d) {
    return (
      <main className="caja">
        <p className="nota peligro">{consulta.error.message}</p>
        <button type="button" className="btn-gris" onClick={() => navegar(-1)}>
          Volver
        </button>
      </main>
    );
  }
  if (!d) return <p className="cargando">Cargando…</p>;

  const c = d.cuenta;
  const volverA = c.tipo === 'NOMBRE' ? '/mesas?ver=nombre' : '/mesas';
  const abierta = c.estado === 'ABIERTA';
  const sinPagar = d.items.filter((i) => !i.pago);
  const pagados = d.items.filter((i) => i.pago);
  const listos = d.items.filter((i) => i.estado === 'LISTO');
  const cobrable = sinPagar.some((i) => i.aPagarCentavos > 0);
  const vacia = d.items.length === 0 && d.dinero.dineroSinDevolverCentavos === 0;
  const entregable = (i: ItemCuenta) =>
    puede(rol, 'MARCAR_ENTREGADO') && i.estado !== 'ENTREGADO' && (i.estado === 'LISTO' || (i.sector === 'BARRA' && i.estado === 'PENDIENTE') || rol === 'GERENTE');

  const marcarEntregado = (i: ItemCuenta) =>
    entregar.mutate([i.id], {
      onSuccess: () => {
        setMenu(null);
        avisar(`Entregado: ${i.nombre}.`);
      },
      onError: setError,
    });

  const item = (i: ItemCuenta) => (
    <div key={i.id} className="item-c">
      <div className="fila">
        <span className="cant">{i.cantidad}</span>
        <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontWeight: 600 }}>{i.nombre}</span>
            <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
              {i.descuento && !i.descuento.aCuenta ? (
                <>
                  <s className="suave" style={{ fontWeight: 400 }}>
                    {formatearImporte(i.importeCentavos)}
                  </s>{' '}
                  {formatearImporte(i.aPagarCentavos)}
                </>
              ) : (
                formatearImporte(i.importeCentavos)
              )}
            </span>
          </span>
          {i.observacion && <span className="obs">“{i.observacion}”</span>}
          {i.envase === 'PRESTADO' && <span className="obs">Envase prestado{i.clienteEnvase ? ` a ${i.clienteEnvase}` : ''}</span>}
          {i.descuento && (
            <span className="desc-i">
              {etiquetaDescuento(i.descuento)} · − {formatearImporte(i.descuento.importeCentavos)}
              {i.descuento.aCuenta ? ' a cuenta' : ''}
            </span>
          )}
          <span className="chips">
            {i.pago && <span className="estado-chip ENTREGADO">Pago {i.pago.numero}</span>}
            <span className={`estado-chip ${i.estado}`}>{estadoItem(i)}</span>
          </span>
          {i.estado === 'LISTO' && entregable(i) && (
            <button type="button" className="btn-entregar" style={{ alignSelf: 'flex-start' }} disabled={entregar.isPending} onClick={() => marcarEntregado(i)}>
              Marcar entregado
            </button>
          )}
        </span>
        {abierta && (
          <button type="button" className="btn-menu" aria-label={`Acciones de ${linea(i)}`} onClick={() => setMenu(i)}>
            ⋯
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="cel">
      <header className="cel-cab">
        <div className="fila-cab">
          <button type="button" className="volver" onClick={() => navegar(volverA)}>
            ‹ {c.tipo === 'MESA' ? 'Mesas' : 'Con nombre'}
          </button>
          <ChipUsuario sesion={sesion} />
        </div>
        <div className="fila-cab" style={{ alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <h1 className="titulo" style={{ fontSize: 36 }}>
              {c.titulo}
            </h1>
            <span className="suave chico">
              {c.tipo === 'MESA' ? c.sector : 'Mesa con nombre, sin mesa asignada'} · abierta {hora(c.abiertaEn)} por {c.abiertaPor.split(' ')[0]}
            </span>
            {c.pidioCuenta && (
              <span className="badge pide" style={{ marginTop: 4 }}>
                Pidió la cuenta
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {abierta && d.dinero.saldoCentavos > 0 && (
              <button type="button" className="btn-gris" onClick={() => setHoja('dividir')}>
                Dividir
              </button>
            )}
            {abierta && (
              <button type="button" className="btn-menu" aria-label="Acciones de la cuenta" onClick={() => setHoja('acciones')}>
                ⋯
              </button>
            )}
          </div>
        </div>
        {abierta && (
          // Acciones según el tipo (prototipos 3 §7): alias y mover en una mesa numerada; asignar y nombre en una mesa con nombre.
          <div className="chips" aria-label="Mesa y nombre">
            {c.tipo === 'MESA' ? (
              <>
                {puede(rol, 'ABRIR_CUENTA_NOMBRE') && (
                  <button type="button" className="chip-btn" onClick={() => setRenombrando(true)}>
                    {c.nombreAmistoso ? 'Cambiar alias' : 'Poner alias'}
                  </button>
                )}
                {puede(rol, 'MOVER_CUENTA') && (
                  <button type="button" className="chip-btn" onClick={() => setHoja('mover')}>
                    Mover de mesa
                  </button>
                )}
              </>
            ) : (
              <>
                {puede(rol, 'MOVER_CUENTA') && (
                  <button type="button" className="chip-btn" onClick={() => setHoja('mover')}>
                    Asignar a una mesa
                  </button>
                )}
                {puede(rol, 'ABRIR_CUENTA_NOMBRE') && (
                  <button type="button" className="chip-btn" onClick={() => setRenombrando(true)}>
                    Cambiar nombre
                  </button>
                )}
              </>
            )}
          </div>
        )}
        <Actualizacion actualizadoEn={consulta.dataUpdatedAt} automatica={false} intervalo={undefined} falla={consulta.isError} cargando={consulta.isFetching} onActualizar={() => void actualizar()} />
      </header>

      <main className="cuerpo" style={{ gap: 16 }}>
        {!abierta && (
          <p className="nota acento" style={{ margin: 0 }}>
            {c.estado === 'CERRADA' ? `Cerrada a las ${hora(c.cerradaEn!)} por ${(c.cerradaPor ?? '').split(' ')[0]}: no admite cambios.` : 'Esta cuenta está anulada.'} Lo que falte entregar sigue en la cocina y en "Para entregar".
          </p>
        )}
        {c.estado === 'CERRADA' && puede(rol, 'REABRIR_CUENTA') && (
          <button type="button" className="btn-sec" style={{ alignSelf: 'flex-start' }} onClick={() => setHoja('reabrir')}>
            Reabrir la cuenta…
          </button>
        )}

        <section className="importes" aria-label="Importes de la cuenta">
          <div className="importe-d">
            <span>Consumido</span>
            <b>{formatearImporte(d.dinero.consumidoCentavos)}</b>
          </div>
          <div className="importe-d">
            <span>Pagado</span>
            <b>{formatearImporte(d.dinero.pagadoCentavos)}</b>
          </div>
          {d.dinero.creditoCentavos > 0 && (
            <div className="importe-d credito">
              <span style={{ fontSize: 14, color: 'var(--ok)' }}>Crédito a favor del cliente</span>
              <b>{formatearImporte(d.dinero.creditoCentavos)}</b>
            </div>
          )}
          {abierta && (
            <div className="importe-d saldo">
              <span style={{ fontSize: 15, color: 'var(--texto)', fontWeight: 700 }}>Saldo pendiente</span>
              <b>{formatearImporte(d.dinero.saldoCentavos)}</b>
            </div>
          )}
        </section>

        {listos.length > 1 && puede(rol, 'MARCAR_ENTREGADO') && (
          <div className="aviso-listos">
            <span style={{ fontSize: 16, fontWeight: 700, color: '#BFF3EA' }}>{listos.length} ítems listos para entregar</span>
            <button
              type="button"
              className="btn-entregar"
              disabled={entregarListos.isPending}
              onClick={() => entregarListos.mutate(c.id, { onSuccess: (r) => avisar(r.entregados === 1 ? '1 ítem entregado.' : `${r.entregados} ítems entregados.`), onError: setError })}
            >
              Entregar todos
            </button>
          </div>
        )}

        <section className="grupo-items" aria-labelledby="sp-t">
          <h2 className="rotulo fila-cab" id="sp-t">
            <span>Sin pagar</span>
            <span>{formatearImporte(d.dinero.sinPagarCentavos)}</span>
          </h2>
          {sinPagar.map(item)}
          {sinPagar.length === 0 && (
            <p className="suave chico" style={{ margin: 0 }}>
              {d.items.length ? 'No queda nada sin pagar.' : 'Todavía no hay pedidos en esta cuenta.'}
            </p>
          )}
        </section>

        {pagados.length > 0 && (
          <section className="grupo-items" aria-labelledby="pg-t">
            <h2 className="rotulo" id="pg-t">
              Pagados
            </h2>
            {pagados.map(item)}
          </section>
        )}

        <section className="grupo-items" aria-labelledby="pagos-t">
          <h2 className="rotulo" id="pagos-t">
            Pagos registrados
          </h2>
          {d.pagos.map((p) => (
            <div key={p.id} className="pago-c">
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <b>
                  {p.tipo === 'CIERRE' ? 'Cobro al cerrar' : `Pago ${p.numero}`} · {hora(p.en)} · {p.usuario}
                </b>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <b>{formatearImporte(p.importeCentavos)}</b>
                  {abierta && p.tipo === 'A_CUENTA' && puede(rol, 'ANULAR_PAGO') && (
                    <button type="button" className="btn-menu" aria-label={`Opciones del pago ${p.numero}`} onClick={() => setPagoMenu(p)}>
                      ⋯
                    </button>
                  )}
                </span>
              </span>
              <span className="suave chico">{p.medios.length ? p.medios.map((m) => `${m.nombre} ${formatearImporte(m.importeCentavos)}`).join(' + ') : 'Sin cobro: estaba todo descontado'}</span>
              <span className="suave chico">{p.items.map(linea).join(', ')}</span>
            </div>
          ))}
          {d.pagos.length === 0 && (
            <p className="suave chico" style={{ margin: 0 }}>
              Todavía no hay pagos.
            </p>
          )}
          {d.devoluciones.map((x) => (
            <div key={x.id} className="devolucion-c">
              <span>Devuelto en efectivo · {x.motivo}</span>
              <b>{formatearImporte(x.importeCentavos)}</b>
            </div>
          ))}
        </section>

        {d.anulados.length > 0 && (
          <section className="grupo-items">
            <button type="button" className="btn-texto" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={() => setVerAnulados(!verAnulados)} aria-expanded={verAnulados}>
              {verAnulados ? 'Ocultar anulados' : `Ver anulados (${d.anulados.length})`}
            </button>
            {verAnulados &&
              d.anulados.map((a) => (
                <div key={a.id} className="item-c" style={{ opacity: 0.6 }}>
                  <span style={{ textDecoration: 'line-through' }}>{linea(a)}</span>
                  <span className="chico">
                    {a.motivo} · {a.usuario} · {hora(a.anuladoEn)}
                  </span>
                </div>
              ))}
          </section>
        )}
      </main>

      {abierta && (
        <footer className="pie-cuenta">
          <div style={{ display: 'flex', gap: 10 }}>
            {puede(rol, 'CARGAR_PEDIDO') && (
              <button type="button" className="btn-gris" style={{ flex: 1, minHeight: 54 }} onClick={() => navegar(`/cuentas/${c.id}/pedido`)}>
                + Pedido
              </button>
            )}
            {puede(rol, 'COBRAR') && (
              <button type="button" className="btn" style={{ flex: 1, minHeight: 54, fontSize: 18 }} disabled={!cobrable} onClick={() => setPagando({ pedidoId: null })}>
                Cobrar
              </button>
            )}
          </div>
          {puede(rol, 'COBRAR') &&
            (vacia ? (
              <button type="button" className="btn-sec" disabled={sinConsumo.isPending} onClick={() => setCerrandoVacia(true)}>
                Cerrar cuenta sin consumo
              </button>
            ) : (
              <button type="button" className="btn-sec" onClick={() => navegar(`/cuentas/${c.id}/cerrar`)}>
                Cerrar cuenta
              </button>
            ))}
        </footer>
      )}

      {menu && (
        <div className="hoja-velo" onClick={() => setMenu(null)}>
          <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="mi-t" onClick={(e) => e.stopPropagation()}>
            <h2 className="titulo" id="mi-t" style={{ fontSize: 26 }}>
              {linea(menu)}
            </h2>
            <span className="suave chico">
              {estadoItem(menu)} · {menu.pago ? `pagado (pago ${menu.pago.numero})` : `debe ${formatearImporte(menu.aPagarCentavos)}`}
            </span>
            {entregable(menu) && (
              <button type="button" className="btn-entregar" onClick={() => marcarEntregado(menu)}>
                Marcar entregado
              </button>
            )}
            {puede(rol, 'APLICAR_DESCUENTO') && !menu.descuento && (
              <button
                type="button"
                className="btn-sec"
                onClick={() => {
                  setDescontando(menu);
                  setMenu(null);
                }}
              >
                {menu.pago ? 'Aplicar descuento (queda a cuenta)' : 'Aplicar descuento'}
              </button>
            )}
            {menu.descuento && !menu.descuento.aCuenta && !menu.pago && <QuitarDescuento item={menu} onListo={() => setMenu(null)} onError={setError} />}
            {puede(rol, 'ANULAR_ITEM') && (
              <button
                type="button"
                className="btn-peligro"
                onClick={() => {
                  setAnulando(menu);
                  setMenu(null);
                }}
              >
                Anular…
              </button>
            )}
            <button type="button" className="btn-gris" onClick={() => setMenu(null)}>
              Volver
            </button>
          </section>
        </div>
      )}

      {descontando && <DescuentoItem item={descontando} onCerrar={() => setDescontando(null)} onError={setError} />}
      {anulando && <DialogoAnular item={anulando} onCerrar={() => setAnulando(null)} onError={setError} />}
      {pagando && <HojaPagar d={d} pedidoId={pagando.pedidoId} onCerrar={() => setPagando(null)} onError={setError} />}
      {renombrando && <DialogoNombre cuentaId={c.id} alias={c.tipo === 'MESA'} mesa={c.mesa} actual={c.nombreAmistoso ?? ''} onCerrar={() => setRenombrando(false)} />}
      {cerrandoVacia && (
        <div className="dialogo-centro">
          <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="vacia-t">
            <h2 className="titulo" id="vacia-t">
              ¿Cerrar {c.titulo} sin consumo?
            </h2>
            <p style={{ margin: 0, color: 'var(--texto-2)' }}>La cuenta no tiene nada para cobrar. Se cierra{c.tipo === 'MESA' ? ' y la mesa queda libre' : ''}.</p>
            <button
              type="button"
              className="btn"
              disabled={sinConsumo.isPending}
              onClick={() =>
                sinConsumo.mutate(c.id, {
                  onSuccess: () => {
                    avisar(`${c.titulo}: cerrada sin consumo.`);
                    navegar(volverA);
                  },
                  onError: (e) => {
                    setCerrandoVacia(false);
                    setError(e);
                  },
                })
              }
            >
              Cerrar sin consumo
            </button>
            <button type="button" className="btn-gris" onClick={() => setCerrandoVacia(false)}>
              Volver
            </button>
          </div>
        </div>
      )}
      {hoja === 'acciones' && (
        <div className="hoja-velo" onClick={() => setHoja(null)}>
          <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="ac-t" onClick={(e) => e.stopPropagation()}>
            <h2 className="titulo" id="ac-t" style={{ fontSize: 26 }}>
              {c.titulo}
            </h2>
            <button type="button" className="btn-sec" onClick={() => setHoja('dividir')}>
              {c.pidioCuenta ? 'Dividir · quitar "Pidió la cuenta"' : 'Dividir · pidió la cuenta'}
            </button>
            {puede(rol, 'ANULAR_CUENTA') && (
              <button type="button" className="btn-peligro" onClick={() => setHoja('anular')}>
                Anular la cuenta…
              </button>
            )}
            <button type="button" className="btn-gris" onClick={() => setHoja(null)}>
              Volver
            </button>
          </section>
        </div>
      )}
      {hoja === 'dividir' && <HojaDividir d={d} onCerrar={() => setHoja(null)} onError={setError} />}
      {hoja === 'mover' && <HojaMover d={d} onCerrar={() => setHoja(null)} onError={setError} />}
      {hoja === 'anular' && <DialogoAnularCuenta d={d} onListo={() => navegar(volverA)} onCerrar={() => setHoja(null)} onError={setError} />}
      {hoja === 'reabrir' && <DialogoReabrir cuenta={c} onListo={() => setHoja(null)} onCerrar={() => setHoja(null)} onError={setError} />}
      {pagoMenu && <HojaPago d={d} pago={pagoMenu} onCerrar={() => setPagoMenu(null)} onError={setError} />}
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </div>
  );
}

function QuitarDescuento({ item, onListo, onError }: { item: ItemCuenta; onListo: () => void; onError: (e: Error) => void }) {
  const quitar = useQuitarDescuento();
  const avisar = useAviso();
  return (
    <button
      type="button"
      className="btn-sec"
      disabled={quitar.isPending}
      onClick={() =>
        quitar.mutate(item.id, {
          onSuccess: () => {
            onListo();
            avisar(`Descuento quitado: ${item.nombre}.`);
          },
          onError: (e) => {
            onListo();
            onError(e);
          },
        })
      }
    >
      Quitar el descuento
    </button>
  );
}

/** RF-COB-10 a: descuento sobre un ítem, en el momento. Si ya está pagado, queda a cuenta. */
function DescuentoItem({ item, onCerrar, onError }: { item: ItemCuenta; onCerrar: () => void; onError: (e: Error) => void }) {
  const aplicar = useDescuentoItem();
  const avisar = useAviso();
  return (
    <HojaDescuento
      titulo={`Descontar ${item.nombre.toLowerCase()}`}
      base={item.importeCentavos}
      explicacion={`Ítem de ${formatearImporte(item.importeCentavos)} (${linea(item)}).${item.pago ? ' Ya está pagado: el descuento queda a cuenta, como crédito.' : ''}`}
      esCuenta={false}
      actual={null}
      onCerrar={onCerrar}
      onAplicar={(d) => {
        if (!d) return onCerrar();
        aplicar.mutate(
          { itemId: item.id, ...aDescuentoApi(d) },
          {
            onSuccess: () => {
              onCerrar();
              avisar(item.pago ? 'Descuento aplicado: quedó a favor del cliente.' : 'Descuento aplicado.');
            },
            onError: (e) => {
              onCerrar();
              onError(e);
            },
          },
        );
      }}
    />
  );
}

/**
 * CU-16: pago a cuenta por ítems (prototipos 3, Cobrar). Vienen elegidos los
 * ítems del último pedido (o los del pedido recién confirmado); si ya está
 * pagado, ninguno (2b). Un ítem de más de una unidad se puede pagar en parte,
 * con el descuento repartido (QA-37).
 */
function HojaPagar({ d, pedidoId, onCerrar, onError }: { d: DetalleCuenta; pedidoId: number | null; onCerrar: () => void; onError: (e: Error) => void }) {
  const pagar = usePagar();
  const medios = useMediosPago();
  const avisar = useAviso();
  const [clave] = useState(() => crypto.randomUUID());
  const sinPagar = d.items.filter((i) => !i.pago);
  const ultimo = pedidoId ?? d.pedidos.at(-1)?.id ?? null;
  const delUltimo = sinPagar.filter((i) => i.pedidoId === ultimo).map((i) => i.id);
  const [elegidos, setElegidos] = useState<Map<number, number>>(() => new Map(sinPagar.filter((i) => delUltimo.includes(i.id)).map((i) => [i.id, i.cantidad])));
  const [sinRespuesta, setSinRespuesta] = useState(false);

  const importe = useMemo(() => sinPagar.reduce((s, i) => s + (elegidos.has(i.id) ? aPagarParte(i, elegidos.get(i.id)!) : 0), 0), [sinPagar, elegidos]);
  const e = useMedios(importe, medios.data ?? [], d.dinero.creditoCentavos);
  const cambiarElegidos = (n: Map<number, number>) => {
    setElegidos(n);
    e.reiniciar();
  };
  const elegir = (ids: number[]) => cambiarElegidos(new Map(sinPagar.filter((i) => ids.includes(i.id)).map((i) => [i.id, i.cantidad])));

  const confirmar = () =>
    pagar.mutate(
      {
        cuentaId: d.cuenta.id,
        clave,
        items: [...elegidos].map(([itemId, cantidad]) => ({ itemId, cantidad, aPagarVistoCentavos: sinPagar.find((i) => i.id === itemId)!.aPagarCentavos })),
        medios: e.enviados(),
      },
      {
        onSuccess: (r) => {
          onCerrar();
          avisar(
            `${r.repetido ? 'El pago ya había llegado antes del corte' : `Pago registrado: ${formatearImporte(r.importeCentavos)}`}. La cuenta sigue abierta.${r.vueltoCentavos > 0 ? ` Vuelto: ${formatearImporte(r.vueltoCentavos)}.` : ''}`,
          );
        },
        onError: (err) => {
          if (err instanceof ErrorDeApi && err.codigo === 'SIN_CONEXION') return setSinRespuesta(true);
          onCerrar();
          onError(err);
        },
      },
    );

  return (
    <div className="hoja-velo" onClick={() => !pagar.isPending && onCerrar()}>
      <section className="hoja" role="dialog" aria-modal="true" aria-labelledby="pagar-t" onClick={(ev) => ev.stopPropagation()}>
        <h2 className="titulo" id="pagar-t" style={{ fontSize: 28 }}>
          Cobrar a cuenta
        </h2>
        <span className="suave chico">Elegí lo que se paga ahora. La cuenta sigue abierta.</span>
        <div className="chips">
          <button type="button" className="chip-btn" onClick={() => elegir(delUltimo)}>
            Último pedido
          </button>
          <button type="button" className="chip-btn" onClick={() => elegir(sinPagar.map((i) => i.id))}>
            Todo lo sin pagar
          </button>
          <button type="button" className="chip-btn" onClick={() => elegir([])}>
            Ninguno
          </button>
        </div>
        {sinPagar.map((i) => {
          const k = elegidos.get(i.id);
          return (
            <div key={i.id} className="elegible" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  aria-label={`Pagar ${linea(i)}`}
                  checked={k !== undefined}
                  onChange={(ev) => {
                    const n = new Map(elegidos);
                    if (ev.target.checked) n.set(i.id, i.cantidad);
                    else n.delete(i.id);
                    cambiarElegidos(n);
                  }}
                />
                <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontWeight: 600 }}>{linea(i)}</span>
                  {i.descuento && <span className="desc-i">{etiquetaDescuento(i.descuento)}</span>}
                </span>
                <b>{formatearImporte(k !== undefined ? aPagarParte(i, k) : i.aPagarCentavos)}</b>
              </label>
              {k !== undefined && i.cantidad > 1 && (
                <div className="contador">
                  <span className="crece">Paga</span>
                  <button type="button" className="btn-icono" aria-label={`Una menos de ${i.nombre}`} disabled={k <= 1} onClick={() => cambiarElegidos(new Map(elegidos).set(i.id, k - 1))}>
                    −
                  </button>
                  <b>{k}</b>
                  <button type="button" className="btn-icono" aria-label={`Una más de ${i.nombre}`} disabled={k >= i.cantidad} onClick={() => cambiarElegidos(new Map(elegidos).set(i.id, k + 1))}>
                    +
                  </button>
                  <span>de {i.cantidad}</span>
                </div>
              )}
            </div>
          );
        })}
        <div className="tot grande">
          <span>Importe del pago</span>
          <b>{formatearImporte(importe)}</b>
        </div>
        {elegidos.size > 0 && importe === 0 && (
          <p className="nota acento" style={{ margin: 0 }}>
            Lo elegido no tiene nada para cobrar: lo invitado se cubre al cerrar la cuenta.
          </p>
        )}
        {importe > 0 && <EditorMedios e={e} />}
        {sinRespuesta && (
          <p className="nota peligro" role="alert" style={{ margin: 0 }}>
            Se cortó la conexión y no sabemos si el pago llegó. Tocá Reintentar cuando vuelva la conexión: no se va a cobrar dos veces.
          </p>
        )}
        <button type="button" className="btn" style={{ minHeight: 58, fontSize: 18 }} disabled={importe === 0 || !e.cuadra || pagar.isPending} onClick={confirmar}>
          {pagar.isPending ? 'Registrando…' : sinRespuesta ? 'Reintentar' : `Registrar pago de ${formatearImporte(importe)}`}
        </button>
        <button type="button" className="btn-gris" disabled={pagar.isPending} onClick={onCerrar}>
          Cancelar
        </button>
      </section>
    </div>
  );
}

const MOTIVOS = ['Error de carga', 'Cambió de idea', 'Producto agotado', 'Mal tirada'];

/**
 * CU-13: anular un ítem en cualquier estado (P-21), con motivo y una parte de
 * la cantidad (1b). Si está pagado (3a, RF-COB-13), se elige si lo pagado se
 * devuelve en efectivo o queda a cuenta.
 */
function DialogoAnular({ item, onCerrar, onError }: { item: ItemCuenta; onCerrar: () => void; onError: (e: Error) => void }) {
  const anular = useAnular();
  const avisar = useAviso();
  const [cantidad, setCantidad] = useState(item.cantidad);
  const [motivo, setMotivo] = useState<string>(MOTIVOS[0]!);
  const [otro, setOtro] = useState('');
  const [falta, setFalta] = useState(false);
  const [destino, setDestino] = useState<'DEVOLUCION' | 'CREDITO' | null>(null);
  // CU-13 3b: un growler con envase prestado pregunta cuántos envases se llevó; los que no, anulan su préstamo.
  const conEnvase = item.envase === 'PRESTADO';
  const [llevoElegido, setLlevo] = useState<number | null>(null);
  const llevo = llevoElegido === null ? null : Math.min(llevoElegido, cantidad);
  const noLlevados = conEnvase && llevo !== null ? cantidad - llevo : 0;
  const aQuien = item.clienteEnvase ?? 'el cliente';
  const efectoEnvase =
    !conEnvase || llevo === null
      ? ''
      : [
          noLlevados ? `${noLlevados === 1 ? 'Se anula 1 préstamo' : `Se anulan ${noLlevados} préstamos`} a ${aQuien}.` : '',
          llevo ? `${llevo === 1 ? '1 envase sigue prestado' : `${llevo} envases siguen prestados`} a ${aQuien}.` : '',
        ]
          .filter(Boolean)
          .join(' ');
  const pagado = !!item.pago;
  const monto = pagado ? aDevolverParte(item, cantidad) : 0;
  const texto = motivo === 'Otro' ? otro.trim() : motivo;
  const efecto =
    item.sector === 'BARRA'
      ? item.estado === 'PENDIENTE'
        ? 'Sale de la franja "Para preparar en barra".'
        : null
      : item.estado === 'ENTREGADO'
        ? null
        : `La cocina recibe un aviso${item.estado === 'LISTO' ? ': ya estaba listo' : item.estado === 'EN_PREPARACION' ? ': ya estaba en preparación' : ''}.`;

  const confirmar = (e: FormEvent) => {
    e.preventDefault();
    if (!texto || (pagado && !destino) || (conEnvase && llevo === null)) return setFalta(true);
    anular.mutate(
      { itemId: item.id, cantidad, motivo: texto, destino: pagado ? destino : null, envasesNoLlevados: conEnvase ? noLlevados : null },
      {
        onSuccess: (r) => {
          onCerrar();
          avisar(
            (r.devueltoCentavos > 0
              ? `Anulado: ${cantidad} × ${item.nombre}. Devolvé ${formatearImporte(r.devueltoCentavos)} en efectivo.`
              : r.acreditadoCentavos > 0
                ? `Anulado: ${cantidad} × ${item.nombre}. Quedaron ${formatearImporte(r.acreditadoCentavos)} a favor del cliente.`
                : `Anulado: ${cantidad} × ${item.nombre}.`) + (efectoEnvase ? ` ${efectoEnvase}` : ''),
          );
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
      <form className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="anular-t" onSubmit={confirmar} noValidate>
        <h2 className="titulo" id="anular-t">
          ¿Anular {cantidad} × {item.nombre}?
        </h2>
        {item.cantidad > 1 && (
          <div className="campo">
            <span>Cuántos anular</span>
            <div className="contador">
              <button type="button" className="btn-icono" aria-label="Uno menos" disabled={cantidad <= 1} onClick={() => setCantidad(cantidad - 1)}>
                −
              </button>
              <b aria-live="polite">{cantidad}</b>
              <button type="button" className="btn-icono" aria-label="Uno más" disabled={cantidad >= item.cantidad} onClick={() => setCantidad(cantidad + 1)}>
                +
              </button>
              <span className="suave chico">de {item.cantidad}</span>
            </div>
          </div>
        )}
        <div className="campo" role="radiogroup" aria-label="Motivo">
          <span>Motivo</span>
          <div className="sugerencias">
            {[...MOTIVOS, 'Otro'].map((m) => (
              <button key={m} type="button" role="radio" aria-checked={motivo === m} style={motivo === m ? { background: 'var(--texto)', color: 'var(--fondo)' } : undefined} onClick={() => setMotivo(m)}>
                {m === 'Otro' ? 'Otro…' : m}
              </button>
            ))}
          </div>
          {motivo === 'Otro' && <input className={`input${falta && !texto ? ' error' : ''}`} value={otro} onChange={(e) => setOtro(e.target.value)} placeholder="Escribí el motivo" aria-label="Otro motivo" autoFocus />}
          {falta && !texto && <span className="error-msj">El motivo es obligatorio.</span>}
        </div>
        {conEnvase && (
          <div className="campo" role="group" aria-label="Envase prestado">
            <span>Envase prestado a {aQuien}</span>
            {cantidad === 1 ? (
              <>
                <button type="button" role="radio" aria-checked={llevo === 0} className={`elegible${llevo === 0 ? ' elegido' : ''}`} style={{ flexDirection: 'column', alignItems: 'flex-start' }} onClick={() => setLlevo(0)}>
                  <b>No se lo llevó</b>
                  <span className="suave chico">El envase quedó en el local: se anula su préstamo.</span>
                </button>
                <button type="button" role="radio" aria-checked={llevo === 1} className={`elegible${llevo === 1 ? ' elegido' : ''}`} style={{ flexDirection: 'column', alignItems: 'flex-start' }} onClick={() => setLlevo(1)}>
                  <b>Sí, se lo llevó</b>
                  <span className="suave chico">Sigue prestado hasta que lo devuelva.</span>
                </button>
              </>
            ) : (
              <>
                <div className="contador">
                  <span className="crece" style={{ fontWeight: 400 }}>
                    ¿Cuántos envases se llevó?
                  </span>
                  <button type="button" className="btn-icono" aria-label="Uno menos" disabled={(llevo ?? 0) <= 0} onClick={() => setLlevo(Math.max(0, (llevo ?? 0) - 1))}>
                    −
                  </button>
                  <b aria-live="polite">{llevo ?? 0}</b>
                  <button type="button" className="btn-icono" aria-label="Uno más" disabled={(llevo ?? 0) >= cantidad} onClick={() => setLlevo(Math.min(cantidad, (llevo ?? 0) + 1))}>
                    +
                  </button>
                  <span className="suave chico">de {cantidad}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="chip-btn" aria-pressed={llevo === 0} onClick={() => setLlevo(0)}>
                    Ninguno
                  </button>
                  <button type="button" className="chip-btn" aria-pressed={llevo === cantidad} onClick={() => setLlevo(cantidad)}>
                    Todos
                  </button>
                </div>
              </>
            )}
            {efectoEnvase && (
              <span className="ayuda" style={{ color: 'var(--texto-2)' }}>
                {efectoEnvase}
              </span>
            )}
            {falta && llevo === null && <span className="error-msj">{cantidad === 1 ? 'Indicá si se llevó el envase.' : 'Indicá cuántos envases se llevó.'}</span>}
          </div>
        )}
        {efecto && (
          <p className="suave chico" style={{ margin: 0 }}>
            {efecto}
          </p>
        )}
        {item.descuento && !pagado && (
          <p className="suave chico" style={{ margin: 0 }}>
            Su descuento se anula con el ítem.
          </p>
        )}
        {pagado && (
          <div className="campo" role="radiogroup" aria-label="Qué se hace con lo pagado">
            <span>Ya está pagado: {formatearImporte(monto)}</span>
            <button type="button" role="radio" aria-checked={destino === 'DEVOLUCION'} className={`elegible${destino === 'DEVOLUCION' ? ' elegido' : ''}`} style={{ flexDirection: 'column', alignItems: 'flex-start' }} onClick={() => setDestino('DEVOLUCION')}>
              <b>Devolver en efectivo</b>
              <span className="suave chico">Sale de la caja ahora.</span>
            </button>
            <button type="button" role="radio" aria-checked={destino === 'CREDITO'} className={`elegible${destino === 'CREDITO' ? ' elegido' : ''}`} style={{ flexDirection: 'column', alignItems: 'flex-start' }} onClick={() => setDestino('CREDITO')}>
              <b>Dejar a cuenta</b>
              <span className="suave chico">Queda como crédito para lo próximo que pida. Lo que no use se le devuelve al cerrar.</span>
            </button>
            {item.descuento?.aCuenta && (
              <span className="suave chico">Es lo que pagó menos el descuento que ya se le dejó a cuenta, para que recupere exactamente lo que pagó.</span>
            )}
            {falta && texto && !destino && <span className="error-msj">Elegí si se devuelve en efectivo o queda a cuenta.</span>}
          </div>
        )}
        <button type="submit" className="btn-peligro lleno" disabled={anular.isPending}>
          Anular {cantidad === 1 ? '1 unidad' : `${cantidad} unidades`}
          {pagado && destino === 'DEVOLUCION' ? ` y devolver ${formatearImporte(monto)}` : pagado && destino === 'CREDITO' ? ` y dejar ${formatearImporte(monto)} a cuenta` : ''}
        </button>
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Volver
        </button>
      </form>
    </div>
  );
}

/**
 * CU-09 3a y 3b: cambiar el nombre de una mesa con nombre, o poner, cambiar o
 * quitar el alias de una mesa numerada (RF-ATE-11). El nombre no se repite
 * entre las cuentas abiertas (RN-26): si ya está, se sugiere otro.
 */
function DialogoNombre({ cuentaId, alias, mesa, actual, onCerrar }: { cuentaId: number; alias: boolean; mesa: string | null; actual: string; onCerrar: () => void }) {
  const nombrar = useNombrar();
  const avisar = useAviso();
  const [nombre, setNombre] = useState(actual);
  const [error, setError] = useState<string | null>(null);
  const guardar = (valor: string | null) =>
    nombrar.mutate(
      { id: cuentaId, nombre: valor },
      {
        onSuccess: () => {
          onCerrar();
          avisar(alias ? (valor ? 'Alias guardado.' : 'Alias quitado.') : 'Nombre cambiado.');
        },
        onError: (err) => {
          setError(err instanceof ErrorDeApi ? err.message : 'No se pudo guardar.');
          const sugerencia = err instanceof ErrorDeApi ? err.cuerpo?.datos?.sugerencia : undefined;
          if (typeof sugerencia === 'string') setNombre(sugerencia);
        },
      },
    );
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return alias ? guardar(null) : setError('Escribí un nombre para la cuenta.');
    guardar(nombre.trim());
  };
  const titulo = alias ? (actual ? 'Cambiar alias' : 'Poner alias') : 'Cambiar nombre';
  return (
    <div className="dialogo-centro">
      <form className="dialogo" role="dialog" aria-modal="true" aria-labelledby="nombre-t" onSubmit={enviar} noValidate>
        <h2 className="titulo" id="nombre-t">
          {titulo}
        </h2>
        <div className="campo">
          <label htmlFor="nuevo-nombre">{alias ? `Alias de la Mesa ${mesa}` : 'Nombre de la mesa'}</label>
          {alias && (
            <span className="ayuda" id="alias-ayuda">
              Por ejemplo: Grupo de Ana. La mesa se sigue identificando por su número, y el alias desaparece al cerrar la cuenta.
            </span>
          )}
          <input
            id="nuevo-nombre"
            className={`input${error ? ' error' : ''}`}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            autoComplete="off"
            maxLength={40}
            autoFocus
            aria-describedby={alias ? 'alias-ayuda' : undefined}
          />
          {error && <span className="error-msj">{error}</span>}
        </div>
        <button type="submit" className="btn" disabled={nombrar.isPending}>
          Guardar
        </button>
        {alias && actual && (
          <button type="button" className="btn-sec" disabled={nombrar.isPending} onClick={() => guardar(null)}>
            Quitar el alias
          </button>
        )}
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Cancelar
        </button>
      </form>
    </div>
  );
}
