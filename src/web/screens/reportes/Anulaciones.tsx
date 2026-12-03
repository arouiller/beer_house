import { useState } from 'react';
import type { EstadoSesion, RegistroControl, TipoRegistroControl } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { NOMBRE_ROL } from '../../../shared/permisos.js';
import { useReporteAnulaciones } from '../../api/operacion.js';
import { Cabecera } from '../../componentes/Cabecera.js';
import { fechaJornada, hora } from '../../formato.js';

const TIPO: Record<TipoRegistroControl, string> = {
  ITEM: 'Ítem anulado',
  CUENTA: 'Cuenta anulada',
  PAGO: 'Pago anulado',
  MEDIO: 'Corrección de medio',
  DESCUENTO: 'Descuento',
  DEVOLUCION: 'Devolución al cerrar',
  REAPERTURA: 'Cuenta reabierta',
};
const ESTADO: Record<string, string> = { PENDIENTE: 'estaba pendiente', EN_PREPARACION: 'estaba en preparación', LISTO: 'ya estaba listo', ENTREGADO: 'ya estaba entregado' };

type Filtro = TipoRegistroControl | 'DEVUELTO' | 'CREDITO';

function efecto(r: RegistroControl): [string, string] {
  if (r.destino === 'EFECTIVO') return ['Devuelto en efectivo', 'caja'];
  if (r.destino === 'CREDITO') return ['Quedó a cuenta', 'cred'];
  if (r.tipo === 'PAGO') return ['Sus ítems volvieron a sin pagar', 'neutro'];
  if (r.tipo === 'MEDIO') return ['Cambia el medio en caja', 'neutro'];
  if (r.tipo === 'REAPERTURA') return ['Se cobra de nuevo al cerrar', 'neutro'];
  if (r.tipo === 'ITEM') return ['Sin pagar: no hubo dinero', 'neutro'];
  return ['—', 'neutro'];
}

/**
 * RF-REP-05 (prototipos 3, Reportes): anulaciones, devoluciones y descuentos
 * de una jornada, la abierta o una cerrada (DV-11). Los recuadros filtran por
 * tipo; los chips, por usuario.
 */
export function ReporteAnulaciones({ sesion }: { sesion: EstadoSesion }) {
  const [jornada, setJornada] = useState<number | null>(null);
  const [tipo, setTipo] = useState<Filtro | null>(null);
  const [usuario, setUsuario] = useState<string | null>(null);
  const consulta = useReporteAnulaciones(jornada);
  const d = consulta.data;
  const todos = d?.registros ?? [];
  const base = todos.filter((r) => !usuario || r.usuario === usuario);
  const de = (t: TipoRegistroControl) => base.filter((r) => r.tipo === t);
  const suma = (l: RegistroControl[]) => l.reduce((s, r) => s + r.importeCentavos, 0);
  const visibles = base.filter((r) => !tipo || (tipo === 'DEVUELTO' ? r.destino === 'EFECTIVO' : tipo === 'CREDITO' ? r.destino === 'CREDITO' : r.tipo === tipo));
  const kpis: [Filtro, string, string, string, string][] = [
    ['ITEM', 'Ítems anulados', String(de('ITEM').length), `${formatearImporte(suma(de('ITEM')))} en total`, 'kpi'],
    ['DEVUELTO', 'Devuelto en efectivo', formatearImporte(suma(base.filter((r) => r.destino === 'EFECTIVO'))), 'salió de la caja', 'kpi caja'],
    ['CREDITO', 'Crédito generado', formatearImporte(suma(base.filter((r) => r.destino === 'CREDITO'))), 'quedó a favor del cliente', 'kpi cred'],
    ['DESCUENTO', 'Descuentos', formatearImporte(suma(de('DESCUENTO'))), de('DESCUENTO').length === 1 ? '1 descuento' : `${de('DESCUENTO').length} descuentos`, 'kpi'],
    ['PAGO', 'Pagos anulados', String(de('PAGO').length), formatearImporte(suma(de('PAGO'))), 'kpi'],
    ['MEDIO', 'Correcciones de medio', String(de('MEDIO').length), `${formatearImporte(suma(de('MEDIO')))} corregidos`, 'kpi'],
    ['CUENTA', 'Cuentas anuladas', String(de('CUENTA').length), 'incluye sin consumo', 'kpi'],
    ['REAPERTURA', 'Cuentas reabiertas', String(de('REAPERTURA').length), 'se anuló su cierre', 'kpi'],
  ];
  const nombres = [...new Set(todos.map((r) => r.usuario))];
  const nombreFiltro = tipo ? kpis.find((k) => k[0] === tipo)![1].toLowerCase() : null;

  return (
    <>
      <Cabecera
        sesion={sesion}
        titulo="Reportes"
        subnav={
          <div className="subnav" aria-label="Reportes">
            <div className="subnav-in">
              <a href="/app/reportes/anulaciones" aria-current="page">
                Anulaciones, devoluciones y descuentos
              </a>
            </div>
          </div>
        }
      />
      <main className="pagina">
        <div className="encabezado">
          <div>
            <h1 className="titulo">Anulaciones, devoluciones y descuentos</h1>
            <p className="bajada">El control de lo que cualquier mozo puede anular, devolver o descontar.</p>
          </div>
          {d && d.jornadas.length > 0 && (
            <label className="campo" style={{ minWidth: 220 }}>
              Jornada
              <select className="input" style={{ height: 46 }} value={d.jornadaId ?? ''} onChange={(e) => setJornada(Number(e.target.value))}>
                {d.jornadas.map((j) => (
                  <option key={j.id} value={j.id}>
                    {fechaJornada(j.fecha)}
                    {j.abierta ? ' · abierta' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {consulta.isPending && <p className="cargando">Cargando…</p>}
        {consulta.isError && <p className="nota peligro">{consulta.error.message}</p>}
        {d && d.jornadaId === null && <p className="suave">Todavía no hubo ninguna jornada.</p>}

        {d && d.jornadaId !== null && (
          <>
            <section aria-label="Resumen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="kpis">
                {kpis.map(([id, nombre, valor, detalle, clase]) => (
                  <button key={id} type="button" className={clase} aria-pressed={tipo === id} onClick={() => setTipo(tipo === id ? null : id)}>
                    <span>{nombre}</span>
                    <b>{valor}</b>
                    <small>{detalle}</small>
                  </button>
                ))}
              </div>
              <p className="suave chico" style={{ margin: 0 }}>
                Tocá un recuadro para ver solo ese tipo. Lo devuelto en efectivo ya está descontado de las ventas y del efectivo esperado en caja. El crédito generado no es plata que salió: queda a favor del cliente hasta que lo usa o se le devuelve al cerrar.
              </p>
            </section>

            <div className="chips-f" role="group" aria-label="Usuario">
              <span className="suave chico" style={{ marginRight: 4 }}>
                Usuario:
              </span>
              <button type="button" aria-pressed={!usuario} onClick={() => setUsuario(null)}>
                Todos
              </button>
              {nombres.map((n) => (
                <button key={n} type="button" aria-pressed={usuario === n} onClick={() => setUsuario(n)}>
                  {n.split(' ')[0]}
                </button>
              ))}
              {(tipo || usuario) && (
                <button
                  type="button"
                  style={{ borderStyle: 'dashed' }}
                  onClick={() => {
                    setTipo(null);
                    setUsuario(null);
                  }}
                >
                  Quitar filtros
                </button>
              )}
            </div>

            <div className="tabla-env">
              <table>
                <caption className="suave chico" style={{ textAlign: 'left', padding: '12px 10px 0' }}>
                  {visibles.length === 1 ? '1 registro' : `${visibles.length} registros`}
                  {nombreFiltro ? ` · ${nombreFiltro}` : ''}
                  {usuario ? ` · ${usuario.split(' ')[0]}` : ''}, del más antiguo al más nuevo
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Hora</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Cuenta</th>
                    <th scope="col">Detalle</th>
                    <th scope="col">Motivo</th>
                    <th scope="col">Usuario</th>
                    <th scope="col" style={{ textAlign: 'right' }}>
                      Importe
                    </th>
                    <th scope="col">Efecto</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((r, i) => {
                    const [ef, efc] = efecto(r);
                    const alerta = r.estadoAlAnular === 'ENTREGADO' || r.estadoAlAnular === 'LISTO';
                    return (
                      <tr key={i}>
                        <td className="suave">{hora(r.en)}</td>
                        <td>
                          <span className={`tag ${r.tipo}`}>{TIPO[r.tipo]}</span>
                        </td>
                        <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{r.cuenta}</td>
                        <td>
                          {r.detalle}
                          {r.tipo === 'ITEM' && r.estadoAlAnular && (
                            <span className={`rep-estado${alerta ? ' rep-alerta' : ''}`}>
                              {ESTADO[r.estadoAlAnular] ?? ''} · {r.pagado ? 'pagado' : 'sin pagar'}
                            </span>
                          )}
                        </td>
                        <td className="suave">{r.motivo ?? '—'}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {r.usuario.split(' ')[0]}
                          {r.rol ? ` · ${NOMBRE_ROL[r.rol as keyof typeof NOMBRE_ROL] ?? r.rol}` : ''}
                        </td>
                        <td className="num">{r.importeCentavos ? formatearImporte(r.importeCentavos) : '—'}</td>
                        <td>
                          <span className={`efecto ${efc}`}>{ef}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {visibles.length === 0 && (
                <p className="suave" style={{ padding: '16px 12px', margin: 0 }}>
                  No hay registros con estos filtros.
                </p>
              )}
            </div>

            <section className="por-usuario" aria-labelledby="pu-t" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 className="titulo" id="pu-t" style={{ fontSize: 26 }}>
                Por usuario
              </h2>
              <div className="tabla-env">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Usuario</th>
                      <th scope="col" style={{ textAlign: 'right' }}>
                        Ítems anulados
                      </th>
                      <th scope="col" style={{ textAlign: 'right' }}>
                        Ya entregados al anular
                      </th>
                      <th scope="col" style={{ textAlign: 'right' }}>
                        Devuelto en efectivo
                      </th>
                      <th scope="col" style={{ textAlign: 'right' }}>
                        Descuentos
                      </th>
                      <th scope="col" style={{ textAlign: 'right' }}>
                        Pagos anulados o corregidos
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {nombres.map((n) => {
                      const l = todos.filter((r) => r.usuario === n);
                      const items = l.filter((r) => r.tipo === 'ITEM');
                      const entregados = items.filter((r) => r.estadoAlAnular === 'ENTREGADO').length;
                      const devuelto = suma(l.filter((r) => r.destino === 'EFECTIVO'));
                      const descuentos = l.filter((r) => r.tipo === 'DESCUENTO');
                      const pagos = l.filter((r) => r.tipo === 'PAGO' || r.tipo === 'MEDIO').length;
                      return (
                        <tr key={n}>
                          <th scope="row" style={{ fontSize: 14, color: 'var(--texto)' }}>
                            {n}
                          </th>
                          <td className="num">{items.length ? `${items.length} · ${formatearImporte(suma(items))}` : '—'}</td>
                          <td className="num" style={entregados ? { color: '#FFC56B' } : undefined}>
                            {entregados || '—'}
                          </td>
                          <td className="num">{devuelto ? formatearImporte(devuelto) : '—'}</td>
                          <td className="num">{descuentos.length ? formatearImporte(suma(descuentos)) : '—'}</td>
                          <td className="num">{pagos || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="suave chico" style={{ margin: 0 }}>
                "Ya entregados al anular" son ítems que el cliente ya tenía cuando se anularon: el caso que el dueño quiere poder controlar (RN-08).
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}
