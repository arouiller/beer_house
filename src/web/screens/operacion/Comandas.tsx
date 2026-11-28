import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router';
import type { Comandas as DatosComandas, EstadoSesion, ItemComanda } from '../../../shared/api.js';
import { puede } from '../../../shared/permisos.js';
import { useActualizarAhora } from '../../api/consultas.js';
import { CLAVES, useComandas, useDescartarAviso, useEstadoItem, useEstadoPedido } from '../../api/operacion.js';
import { useAviso } from '../../componentes/Aviso.js';
import { Cabecera, ChipUsuario } from '../../componentes/Cabecera.js';
import { Actualizacion, AvisoConflicto, SinJornada, useAhora } from '../../componentes/Operacion.js';
import { hora, minutosDesde } from '../../formato.js';
import { usePantallaEncendida } from '../../hooks/usePantallaEncendida.js';

const TARDE_MIN = 10;
const TEXTO: Record<ItemComanda['estado'], string> = { PENDIENTE: 'Pendiente', EN_PREPARACION: 'En preparación', LISTO: 'Listo' };

type Pedido = DatosComandas['pedidos'][number];

/**
 * Comandas de barra o de cocina (CU-11, prototipos 2, Comandas). Se
 * actualizan solas cada 30 s (RF-COM-10) y la pantalla queda encendida
 * (Wake Lock). Tocar un ítem lo avanza: Pendiente → En preparación → Listo.
 */
export function Comandas({ sesion, sector }: { sesion: EstadoSesion; sector: 'barra' | 'cocina' }) {
  const consulta = useComandas(sector);
  const actualizar = useActualizarAhora(CLAVES.comandas(sector));
  const estadoItem = useEstadoItem();
  const estadoPedido = useEstadoPedido();
  const descartar = useDescartarAviso();
  const avisar = useAviso();
  const ahora = useAhora(15_000);
  const pantalla = usePantallaEncendida(true);
  const [error, setError] = useState<Error | null>(null);
  const nuevos = useNuevos(consulta.data?.pedidos, sector, Math.max(ahora, consulta.dataUpdatedAt));
  const d = consulta.data;
  const rol = sesion.rolActivo!;
  const gerente = rol === 'GERENTE';
  const nombre = sector === 'barra' ? 'Barra' : 'Cocina';

  const enPreparacion = (d?.pedidos ?? []).filter((p) => p.items.some((i) => i.estado !== 'LISTO'));
  const listos = (d?.pedidos ?? []).flatMap((p) => p.items.filter((i) => i.estado === 'LISTO').map((i) => ({ i, p })));

  const avanzar = (i: ItemComanda) => {
    if (i.estado === 'LISTO') return;
    estadoItem.mutate({ itemId: i.id, estado: i.estado === 'PENDIENTE' ? 'EN_PREPARACION' : 'LISTO' }, { onError: setError });
  };
  const todo = (p: Pedido, estado: 'EN_PREPARACION' | 'LISTO') =>
    estadoPedido.mutate({ sector, pedidoId: p.id, estado }, { onSuccess: () => estado === 'LISTO' && avisar(`${p.destino}: todo listo.`), onError: setError });
  const ocupado = estadoItem.isPending || estadoPedido.isPending;

  return (
    <>
      {gerente && <Cabecera sesion={sesion} titulo={`Comandas de ${nombre.toLowerCase()}`} />}
      <header className="comandas-cab" style={gerente ? { position: 'static' } : undefined}>
        <div className="comandas-in">
          {gerente ? (
            <div className="filtros" role="group" aria-label="Sector">
              <NavLink to="/comandas/barra" className="btn-gris" style={{ textDecoration: 'none', ...(sector === 'barra' ? { background: 'var(--texto)', color: 'var(--fondo)' } : {}) }}>
                Barra
              </NavLink>
              <NavLink to="/comandas/cocina" className="btn-gris" style={{ textDecoration: 'none', ...(sector === 'cocina' ? { background: 'var(--texto)', color: 'var(--fondo)' } : {}) }}>
                Cocina
              </NavLink>
            </div>
          ) : (
            <h1 className="titulo" style={{ fontSize: 30, margin: 0 }}>
              Comandas de {nombre.toLowerCase()}
            </h1>
          )}
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {rol === 'BARMAN' && puede(rol, 'ABRIR_CUENTA_BARRA') && (
              <Link className="btn-gris" to="/barra" style={{ textDecoration: 'none' }}>
                Cuentas de barra
              </Link>
            )}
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
            <Actualizacion
              actualizadoEn={consulta.dataUpdatedAt}
              automatica
              intervalo={d?.intervalo_actualizacion_segundos}
              falla={consulta.isError}
              cargando={consulta.isFetching}
              onActualizar={() => void actualizar()}
            />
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
              <b>Anulado:</b> {a.texto} <span className="chico">({hora(a.anuladoEn)})</span>
            </span>
            <button type="button" className="btn-gris" disabled={descartar.isPending} onClick={() => descartar.mutate(a.id, { onError: setError })}>
              Descartar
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
                const pendientes = p.items.filter((i) => i.estado !== 'LISTO');
                const hayPendiente = pendientes.some((i) => i.estado === 'PENDIENTE');
                return (
                  <article key={p.id} className={`comanda${nuevos.has(p.id) ? ' nueva' : ''}${min >= TARDE_MIN ? ' demorada' : ''}`} aria-label={`${p.destino}, ronda ${p.numero}`}>
                    <div className="comanda-cab">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span className="comanda-dest">{p.destino}</span>
                        <span className="suave chico">
                          Ronda {p.numero} · {hora(p.confirmadoEn)} · {p.usuario.split(' ')[0]}
                          {nuevos.has(p.id) ? ' · nueva' : ''}
                        </span>
                        {p.cobrada && <span className="badge">Cuenta cobrada: igual se entrega</span>}
                      </div>
                      <span className={`edad${min >= TARDE_MIN ? ' tarde' : ''}`}>{min} min</span>
                    </div>
                    {pendientes.map((i) => (
                      <button key={i.id} type="button" className="item-comanda" disabled={ocupado} onClick={() => avanzar(i)} aria-label={`${i.cantidad} × ${i.nombre}, ${TEXTO[i.estado]}. Tocá para pasar a ${i.estado === 'PENDIENTE' ? 'en preparación' : 'listo'}`}>
                        <span style={{ fontSize: 22, fontWeight: 800, minWidth: 34 }}>{i.cantidad}</span>
                        <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontSize: 17, fontWeight: 700 }}>{i.nombre}</span>
                          {i.observacion && <span className="obs">“{i.observacion}”</span>}
                        </span>
                        <span className={`chip-estado ${i.estado}`}>{TEXTO[i.estado]}</span>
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
                {listos.map(({ i, p }) => (
                  <div key={i.id} className="listo-tarjeta">
                    <span style={{ fontWeight: 700 }}>
                      {i.cantidad} × {i.nombre}
                    </span>
                    <span className="chico">
                      {p.destino} · listo para retirar{p.cobrada ? ' · cuenta cobrada' : ''}
                    </span>
                    <button type="button" className="btn-gris" disabled={ocupado} onClick={() => estadoItem.mutate({ itemId: i.id, estado: 'EN_PREPARACION' }, { onError: setError })}>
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

/**
 * Pedidos que llegaron mientras la pantalla estaba abierta: se resaltan
 * durante 2 minutos (RF-COM-02). Los que ya estaban al abrirla, no.
 */
function useNuevos(pedidos: Pedido[] | undefined, sector: string, ahora: number): Set<number> {
  const vistos = useRef<{ sector: string; desde: Map<number, number> } | null>(null);
  const [, refrescar] = useState(0);
  useEffect(() => {
    if (!pedidos) return;
    const antes = vistos.current;
    if (!antes || antes.sector !== sector) {
      vistos.current = { sector, desde: new Map(pedidos.map((p) => [p.id, 0])) };
    } else {
      let hubo = false;
      for (const p of pedidos)
        if (!antes.desde.has(p.id)) {
          antes.desde.set(p.id, Date.now());
          hubo = true;
        }
      if (hubo) refrescar((n) => n + 1);
    }
  }, [pedidos, sector]);
  const desde = vistos.current?.sector === sector ? vistos.current.desde : new Map<number, number>();
  return new Set([...desde].filter(([, t]) => t > 0 && ahora - t < NUEVA_MS).map(([id]) => id));
}
