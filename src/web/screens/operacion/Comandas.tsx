import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { ComandaCocina, EstadoItem, EstadoSesion, LineaComanda } from '../../../shared/api.js';
import { puede } from '../../../shared/permisos.js';
import { useActualizarAhora } from '../../api/consultas.js';
import { CLAVES, useCocina, useDescartarAviso, useEstadoLinea, useEstadoPedido } from '../../api/operacion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { Cabecera, ChipUsuario } from '../../componentes/Cabecera.js';
import { Actualizacion, AvisoConflicto, SinJornada, useAhora } from '../../componentes/Operacion.js';
import { hora, minutosDesde } from '../../formato.js';
import { usePantallaEncendida } from '../../hooks/usePantallaEncendida.js';

const TARDE_MIN = 10;
const TEXTO: Record<LineaComanda['estado'], string> = { PENDIENTE: 'Pendiente', EN_PREPARACION: 'En preparación', LISTO: 'Listo' };
const ESTABA: Partial<Record<EstadoItem, string>> = { PENDIENTE: 'todavía no se preparaba', EN_PREPARACION: 'ya estaba en preparación', LISTO: 'ya estaba lista' };

type Pedido = ComandaCocina['pedidos'][number];

/**
 * Comanda de cocina (CU-11, prototipos 3, Comanda). Desde la 2.0.0 es la
 * única comanda: las bebidas no pasan por preparación (P-20). Se actualiza
 * sola cada 30 s (RF-COM-10) y la pantalla queda encendida (Wake Lock). Las
 * partes de un ítem en el mismo estado son una sola línea, y su botón las
 * cambia juntas (QA-39).
 */
export function Comandas({ sesion }: { sesion: EstadoSesion }) {
  const consulta = useCocina();
  const actualizar = useActualizarAhora(CLAVES.cocina);
  const estadoLinea = useEstadoLinea();
  const estadoPedido = useEstadoPedido();
  const descartar = useDescartarAviso();
  const avisar = useAviso();
  const ahora = useAhora(15_000);
  const pantalla = usePantallaEncendida(true);
  const [error, setError] = useState<Error | null>(null);
  const nuevos = useNuevos(consulta.data?.pedidos, Math.max(ahora, consulta.dataUpdatedAt));
  const d = consulta.data;
  const rol = sesion.rolActivo!;
  const gerente = rol === 'GERENTE';

  const enPreparacion = (d?.pedidos ?? []).filter((p) => p.lineas.some((l) => l.estado !== 'LISTO'));
  const listos = (d?.pedidos ?? []).flatMap((p) => p.lineas.filter((l) => l.estado === 'LISTO').map((l) => ({ l, p })));

  const avanzar = (l: LineaComanda) => {
    if (l.estado === 'LISTO') return;
    estadoLinea.mutate({ ids: l.ids, estado: l.estado === 'PENDIENTE' ? 'EN_PREPARACION' : 'LISTO' }, { onError: setError });
  };
  const todo = (p: Pedido, estado: 'EN_PREPARACION' | 'LISTO') =>
    estadoPedido.mutate({ pedidoId: p.id, estado }, { onSuccess: () => estado === 'LISTO' && avisar(`${p.destino}: todo listo.`), onError: setError });
  const ocupado = estadoLinea.isPending || estadoPedido.isPending;

  return (
    <>
      {gerente && <Cabecera sesion={sesion} titulo="Comanda de cocina" />}
      <header className="comandas-cab" style={gerente ? { position: 'static' } : undefined}>
        <div className="comandas-in">
          <h1 className="titulo" style={{ fontSize: 30, margin: 0 }}>
            Comanda de cocina
          </h1>
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {puede(rol, 'CAMBIAR_DISPONIBILIDAD') && (
              <Link className="btn-gris" to="/disponibilidad" style={{ textDecoration: 'none' }}>
                Disponibilidad
              </Link>
            )}
            {!gerente && <ChipUsuario sesion={sesion} />}
          </span>
        </div>
        <div className="comandas-in" style={{ paddingTop: 0 }}>
          <div style={{ flex: 1 }}>
            <Actualizacion actualizadoEn={consulta.dataUpdatedAt} automatica intervalo={d?.intervalo_actualizacion_segundos} falla={consulta.isError} cargando={consulta.isFetching} onActualizar={() => void actualizar()} />
          </div>
          {(pantalla === 'no-soportada' || pantalla === 'rechazada') && <span className="suave chico">Esta tablet puede apagar la pantalla: dejala enchufada y sin apagado automático.</span>}
        </div>
      </header>

      <main className="comandas-cuerpo">
        {consulta.isPending && <p className="cargando">Cargando…</p>}
        {d && !d.jornada && <SinJornada onActualizar={() => void actualizar()} />}

        {d?.avisos.map((a) => (
          <div key={a.id} className="aviso-anulacion" role="alert">
            <span className="crece">
              <b>
                {a.destino}: anulado {a.cantidad} × {a.nombre}
              </b>{' '}
              <span className="chip peligro">{ESTABA[a.estadoPrevio] ?? ''}</span>
              {a.estadoPrevio === 'LISTO' && <b> No la entregues.</b>}
              <br />
              <span className="chico">
                {a.motivo} · {a.usuario}, {hora(a.anuladoEn)}
              </span>
            </span>
            <button type="button" className="btn-gris" disabled={descartar.isPending} onClick={() => descartar.mutate(a.id, { onError: setError })}>
              Entendido
            </button>
          </div>
        ))}

        {d?.jornada && (
          <>
            <h2 className="rotulo">Para preparar · {enPreparacion.length}</h2>
            {enPreparacion.length === 0 && <p className="suave">No hay nada para preparar.</p>}
            <div className="grilla-comandas">
              {enPreparacion.map((p) => {
                const min = minutosDesde(p.confirmadoEn, ahora);
                const pendientes = p.lineas.filter((l) => l.estado !== 'LISTO');
                const hayPendiente = pendientes.some((l) => l.estado === 'PENDIENTE');
                return (
                  <article key={p.id} className={`comanda${nuevos.has(p.id) ? ' nueva' : ''}${min >= TARDE_MIN ? ' demorada' : ''}`} aria-label={`${p.destino}, ronda ${p.numero}`}>
                    <div className="comanda-cab">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span className="comanda-dest">{p.destino}</span>
                        <span className="suave chico">
                          Ronda {p.numero} · {hora(p.confirmadoEn)} · {p.usuario}
                          {nuevos.has(p.id) ? ' · nueva' : ''}
                        </span>
                        {p.cerrada && <span className="badge">Cuenta cerrada: igual se entrega</span>}
                      </div>
                      <span className={`edad${min >= TARDE_MIN ? ' tarde' : ''}`}>{min} min</span>
                    </div>
                    {pendientes.map((l) => (
                      <button
                        key={l.ids.join('-')}
                        type="button"
                        className="item-comanda"
                        disabled={ocupado}
                        onClick={() => avanzar(l)}
                        aria-label={`${l.cantidad} × ${l.nombre}, ${TEXTO[l.estado]}. Tocá para pasar a ${l.estado === 'PENDIENTE' ? 'en preparación' : 'listo'}`}
                      >
                        <span style={{ fontSize: 22, fontWeight: 800, minWidth: 34 }}>{l.cantidad}</span>
                        <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontSize: 17, fontWeight: 700 }}>{l.nombre}</span>
                          {l.observacion && <span className="obs">“{l.observacion}”</span>}
                        </span>
                        <span className={`chip-estado ${l.estado}`}>{TEXTO[l.estado]}</span>
                      </button>
                    ))}
                    <button type="button" className={hayPendiente ? 'btn-sec' : 'btn'} disabled={ocupado} onClick={() => todo(p, hayPendiente ? 'EN_PREPARACION' : 'LISTO')}>
                      {hayPendiente ? 'Todo en preparación' : 'Todo listo'}
                    </button>
                  </article>
                );
              })}
            </div>

            <h2 className="rotulo">Listos para retirar · {listos.length}</h2>
            {listos.length === 0 ? (
              <p className="suave">Nada esperando que lo retiren.</p>
            ) : (
              <div className="listos-sector">
                {listos.map(({ l, p }) => (
                  <div key={l.ids.join('-')} className="listo-tarjeta">
                    <span style={{ fontWeight: 700 }}>
                      {l.cantidad} × {l.nombre}
                    </span>
                    <span className="chico">
                      {p.destino} · listo para retirar{p.cerrada ? ' · cuenta cerrada' : ''}
                    </span>
                    <button type="button" className="btn-gris" disabled={ocupado} onClick={() => estadoLinea.mutate({ ids: l.ids, estado: 'EN_PREPARACION' }, { onError: setError })}>
                      Volver a preparación
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      {error && <AvisoConflicto error={error} onCerrar={() => setError(null)} />}
    </>
  );
}

const NUEVA_MS = 2 * 60_000;

/** Pedidos que llegaron mientras la pantalla estaba abierta: se resaltan durante 2 minutos (RF-COM-08). */
function useNuevos(pedidos: Pedido[] | undefined, ahora: number): Set<number> {
  const vistos = useRef<Map<number, number> | null>(null);
  const [, refrescar] = useState(0);
  useEffect(() => {
    if (!pedidos) return;
    if (!vistos.current) {
      vistos.current = new Map(pedidos.map((p) => [p.id, 0]));
      return;
    }
    let hubo = false;
    for (const p of pedidos)
      if (!vistos.current.has(p.id)) {
        vistos.current.set(p.id, Date.now());
        hubo = true;
      }
    if (hubo) refrescar((n) => n + 1);
  }, [pedidos]);
  return new Set([...(vistos.current ?? new Map<number, number>())].filter(([, t]) => t > 0 && ahora - t < NUEVA_MS).map(([id]) => id));
}
