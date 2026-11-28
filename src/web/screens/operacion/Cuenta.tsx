import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { EstadoSesion, ItemCuenta } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { puede } from '../../../shared/permisos.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { useActualizarAhora } from '../../api/consultas.js';
import { CLAVES, useAnular, useCerrarSinConsumo, useCuenta, useEntregar, useEntregarListos, useRenombrarBarra } from '../../api/operacion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { ChipUsuario } from '../../componentes/Cabecera.js';
import { Actualizacion, AvisoConflicto } from '../../componentes/Operacion.js';
import { hora } from '../../formato.js';

const ESTADO: Record<ItemCuenta['estado'], string> = {
  PENDIENTE: 'Pendiente',
  EN_PREPARACION: 'En preparación',
  LISTO: 'Listo para entregar',
  ENTREGADO: 'Entregado',
  ANULADO: 'Anulado',
};

export function nombreItemCuenta(i: Pick<ItemCuenta, 'nombreProducto' | 'nombrePresentacion' | 'conPresentacion'>): string {
  return i.conPresentacion ? `${i.nombrePresentacion} ${i.nombreProducto}` : i.nombreProducto;
}

/** Detalle de cuenta (RF-ATE-06, prototipos 1, Cuenta). Se actualiza al abrirla, con el botón y después de cada operación propia. */
export function Cuenta({ sesion }: { sesion: EstadoSesion }) {
  const id = Number(useParams().id);
  const navegar = useNavigate();
  const avisar = useAviso();
  const consulta = useCuenta(id);
  const actualizar = useActualizarAhora(CLAVES.cuenta(id));
  const entregar = useEntregar();
  const entregarListos = useEntregarListos();
  const [abierto, setAbierto] = useState<number | null>(null);
  const [anulando, setAnulando] = useState<ItemCuenta | null>(null);
  const [renombrando, setRenombrando] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [cerrandoVacia, setCerrandoVacia] = useState(false);
  const sinConsumo = useCerrarSinConsumo();
  const d = consulta.data;
  const rol = sesion.rolActivo!;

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
  const volverA = c.tipo === 'MESA' ? (puede(rol, 'ABRIR_CUENTA_MESA') ? '/mesas' : '/') : puede(rol, 'ABRIR_CUENTA_BARRA') ? '/barra' : '/';
  const abierta = c.estado === 'ABIERTA';
  const items = d.pedidos.flatMap((p) => p.items);
  const listos = items.filter((i) => i.estado === 'LISTO');
  const cantidad = items.reduce((s, i) => s + i.cantidad, 0);
  const sectorPropio = rol === 'BARMAN' ? 'BARRA' : rol === 'COCINERO' ? 'COCINA' : null;

  const marcarEntregado = (i: ItemCuenta) =>
    entregar.mutate([i.id], {
      onSuccess: () => {
        setAbierto(null);
        avisar(`Entregado: ${nombreItemCuenta(i)}.`);
      },
      onError: setError,
    });

  return (
    <div className="cel">
      <header className="cel-cab">
        <div className="fila-cab">
          <button type="button" className="volver" onClick={() => navegar(volverA)}>
            ‹ {c.tipo === 'MESA' ? 'Mesas' : 'Barra'}
          </button>
          <ChipUsuario sesion={sesion} />
        </div>
        <div className="fila-cab" style={{ alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <h1 className="titulo" style={{ fontSize: 38 }}>
              {c.titulo}
            </h1>
            <span className="suave chico">
              {c.sector} · abierta {hora(c.abiertaEn)} por {c.abiertaPor.split(' ')[0]}
            </span>
          </div>
          {abierta && c.tipo === 'BARRA' && puede(rol, 'ABRIR_CUENTA_BARRA') && (
            <button type="button" className="btn-gris" onClick={() => setRenombrando(true)}>
              Cambiar nombre
            </button>
          )}
        </div>
        <Actualizacion
          actualizadoEn={consulta.dataUpdatedAt}
          automatica={false}
          intervalo={undefined}
          falla={consulta.isError}
          cargando={consulta.isFetching}
          onActualizar={() => void actualizar()}
        />
      </header>

      <main className="cuerpo" style={{ gap: 16 }}>
        {!abierta && (
          <p className="nota acento" style={{ margin: 0 }}>
            {c.estado === 'COBRADA' ? 'Esta cuenta ya se cobró: no admite cambios.' : 'Esta cuenta está anulada.'} Lo que falte entregar aparece en "Para entregar".
          </p>
        )}
        {listos.length > 0 && puede(rol, 'MARCAR_ENTREGADO') && (
          <div className="aviso-listos">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: '#BFF3EA' }}>{listos.length === 1 ? '1 ítem listo para entregar' : `${listos.length} ítems listos para entregar`}</span>
              <span style={{ fontSize: 13, color: '#9FDCD2' }}>Retiralos en barra o cocina</span>
            </div>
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

        {d.cobro && (
          <section className="bloque" aria-label="Cobro">
            <h2 className="rotulo">
              Cobrada a las {hora(d.cobro.cobradaEn)} por {d.cobro.cobradaPor.split(' ')[0]}
            </h2>
            {d.cobro.descuentosCentavos > 0 && (
              <div className="tot ok">
                <span>Descuentos de cortesía</span>
                <span>− {formatearImporte(d.cobro.descuentosCentavos)}</span>
              </div>
            )}
            {d.cobro.pagos.map((p, n) => (
              <div key={n} className="tot">
                <span>{p.medio}</span>
                <span style={{ fontWeight: 700, color: 'var(--texto)' }}>{formatearImporte(p.importeCentavos)}</span>
              </div>
            ))}
          </section>
        )}
        {items.length === 0 && <p className="suave">{abierta ? 'Todavía no hay pedidos en esta cuenta.' : 'La cuenta no tiene ítems.'}</p>}
        {d.pedidos.map((p) => (
          <section key={p.id} className="ronda">
            <h2>
              Ronda {p.numero} · {hora(p.confirmadoEn)} · {p.usuario.split(' ')[0]}
            </h2>
            {p.items.map((i) => {
              const abiertoAqui = abierto === i.id;
              const sePuedeAnular = abierta && (i.estado === 'PENDIENTE' || i.estado === 'EN_PREPARACION') && puede(rol, 'ANULAR_ITEM_NO_PREPARADO');
              const directo = rol === 'GERENTE' || sectorPropio === i.sector;
              const sePuedeEntregar = i.estado !== 'ENTREGADO' && puede(rol, 'MARCAR_ENTREGADO') && (i.estado === 'LISTO' || directo);
              return (
                <div key={i.id} className="item-cuenta">
                  <button type="button" onClick={() => setAbierto(abiertoAqui ? null : i.id)} aria-expanded={abiertoAqui}>
                    <span className="cant">{i.cantidad}</span>
                    <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <span style={{ fontSize: 16, fontWeight: 600, color: i.estado === 'ENTREGADO' ? 'var(--texto-2)' : undefined }}>{nombreItemCuenta(i)}</span>
                      {i.observacion && <span className="obs">“{i.observacion}”</span>}
                      <span className={`estado-chip ${i.estado}`}>
                        {ESTADO[i.estado]}
                        {i.estado === 'PENDIENTE' || i.estado === 'EN_PREPARACION' ? ` · ${i.sector === 'BARRA' ? 'barra' : 'cocina'}` : ''}
                      </span>
                    </span>
                    <span style={{ fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap' }}>{formatearImporte(i.cantidad * i.precioUnitarioCentavos)}</span>
                  </button>
                  {abiertoAqui && (
                    <div className="acciones-item">
                      {sePuedeEntregar && (
                        <button type="button" className="btn-entregar" disabled={entregar.isPending} onClick={() => marcarEntregado(i)}>
                          {i.estado === 'LISTO' ? 'Marcar entregado' : 'Servido: marcar entregado'}
                        </button>
                      )}
                      {sePuedeAnular && (
                        <button type="button" className="btn-peligro" onClick={() => setAnulando(i)}>
                          Anular…
                        </button>
                      )}
                      {(i.estado === 'LISTO' || i.estado === 'ENTREGADO') && abierta && (
                        <span className="bloqueado">🔒 Ya está {i.estado === 'LISTO' ? 'listo' : 'entregado'}: solo el gerente puede anularlo, y eso llega en una versión posterior.</span>
                      )}
                      {!sePuedeEntregar && !sePuedeAnular && i.estado !== 'LISTO' && i.estado !== 'ENTREGADO' && (
                        <span className="bloqueado">Se entrega cuando barra o cocina lo marque listo.</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        ))}
      </main>

      <footer className="pie-cuenta">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 15, color: 'var(--texto-2)' }}>Total · {cantidad === 1 ? '1 ítem' : `${cantidad} ítems`}</span>
          <span className="total-grande">{formatearImporte(d.cobro ? d.cobro.totalCentavos : c.totalCentavos)}</span>
        </div>
        {abierta && (
          <div style={{ display: 'flex', gap: 10 }}>
            {puede(rol, 'CARGAR_PEDIDO') && (
              <button type="button" className={items.length > 0 && puede(rol, 'COBRAR') ? 'btn-sec' : 'btn'} style={{ flex: 1, minHeight: 58, fontSize: 17 }} onClick={() => navegar(`/cuentas/${c.id}/pedido`)}>
                + Agregar pedido
              </button>
            )}
            {items.length > 0 && puede(rol, 'COBRAR') && (
              <button type="button" className="btn" style={{ flex: 1, minHeight: 58, fontSize: 18 }} onClick={() => navegar(`/cuentas/${c.id}/cobro`)}>
                Cobrar
              </button>
            )}
          </div>
        )}
        {abierta && items.length === 0 && puede(rol, 'COBRAR') && (
          <button type="button" className="btn-gris" disabled={sinConsumo.isPending} onClick={() => setCerrandoVacia(true)}>
            Cerrar cuenta sin consumo
          </button>
        )}
      </footer>

      {anulando && <DialogoAnular item={anulando} onCerrar={() => setAnulando(null)} onError={setError} />}
      {renombrando && <DialogoNombre cuentaId={c.id} actual={c.nombreAmistoso ?? ''} onCerrar={() => setRenombrando(false)} />}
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
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </div>
  );
}

const MOTIVOS = ['Error de carga', 'Cambió de idea', 'Producto agotado'];

/** CU-13: anular un ítem con motivo, y una parte de la cantidad si es más de 1 (1b). Prototipos 1, Estados. */
function DialogoAnular({ item, onCerrar, onError }: { item: ItemCuenta; onCerrar: () => void; onError: (e: Error) => void }) {
  const anular = useAnular();
  const avisar = useAviso();
  const [cantidad, setCantidad] = useState(item.cantidad);
  const [motivo, setMotivo] = useState<string>(MOTIVOS[0]!);
  const [otro, setOtro] = useState('');
  const [falta, setFalta] = useState(false);
  const texto = motivo === 'Otro' ? otro.trim() : motivo;

  const confirmar = (e: FormEvent) => {
    e.preventDefault();
    if (!texto) return setFalta(true);
    anular.mutate(
      { itemId: item.id, cantidad, motivo: texto },
      {
        onSuccess: () => {
          onCerrar();
          avisar(`Anulado: ${cantidad} × ${nombreItemCuenta(item)}.`);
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
          ¿Anular {cantidad} × {nombreItemCuenta(item)}?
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
              <button key={m} type="button" role="radio" aria-checked={motivo === m} className={motivo === m ? 'elegido' : ''} style={motivo === m ? { background: 'var(--texto)', color: 'var(--fondo)' } : undefined} onClick={() => setMotivo(m)}>
                {m === 'Otro' ? 'Otro…' : m}
              </button>
            ))}
          </div>
          {motivo === 'Otro' && (
            <input className={`input${falta && !texto ? ' error' : ''}`} value={otro} onChange={(e) => setOtro(e.target.value)} placeholder="Escribí el motivo" aria-label="Otro motivo" autoFocus />
          )}
          {falta && !texto && <span className="error-msj">El motivo es obligatorio.</span>}
        </div>
        <p className="suave chico" style={{ margin: 0 }}>
          {item.sector === 'BARRA' ? 'Barra' : 'Cocina'} verá el aviso de la anulación al actualizar.
        </p>
        <button type="submit" className="btn-peligro lleno" disabled={anular.isPending}>
          Anular ítem
        </button>
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Volver
        </button>
      </form>
    </div>
  );
}

/** CU-09 3a: cambiar el nombre de una cuenta de barra. */
function DialogoNombre({ cuentaId, actual, onCerrar }: { cuentaId: number; actual: string; onCerrar: () => void }) {
  const renombrar = useRenombrarBarra();
  const avisar = useAviso();
  const [nombre, setNombre] = useState(actual);
  const [error, setError] = useState<string | null>(null);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return setError('Escribí un nombre para la cuenta.');
    renombrar.mutate(
      { id: cuentaId, nombre: nombre.trim() },
      {
        onSuccess: () => {
          onCerrar();
          avisar('Nombre cambiado.');
        },
        onError: (err) => setError(err instanceof ErrorDeApi ? err.message : 'No se pudo cambiar el nombre.'),
      },
    );
  };
  return (
    <div className="dialogo-centro">
      <form className="dialogo" role="dialog" aria-modal="true" aria-labelledby="nombre-t" onSubmit={enviar} noValidate>
        <h2 className="titulo" id="nombre-t">
          Cambiar nombre
        </h2>
        <div className="campo">
          <label htmlFor="nuevo-nombre">Nombre de la cuenta</label>
          <input id="nuevo-nombre" className={`input${error ? ' error' : ''}`} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="off" autoFocus />
          {error && <span className="error-msj">{error}</span>}
        </div>
        <button type="submit" className="btn" disabled={renombrar.isPending}>
          Guardar
        </button>
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Cancelar
        </button>
      </form>
    </div>
  );
}
