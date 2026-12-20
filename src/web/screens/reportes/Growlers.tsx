import { useState } from 'react';
import { Link } from 'react-router';
import type { EstadoSesion, ReporteGrowlers as Reporte } from '../../../shared/api.js';
import { formatearImporte } from '../../../shared/importes.js';
import { useReporteGrowlers } from '../../api/growlers.js';
import { useReporteAnulaciones } from '../../api/operacion.js';
import { Cabecera, SubnavReportes } from '../../componentes/Cabecera.js';
import { diaMes, fechaJornada } from '../../formato.js';

/** Hoy en el local, como AAAA-MM-DD (RNF-13). */
function hoyLocal(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
}

const mesNombre = (a: number, m: number) => {
  const t = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', month: 'long' }).format(new Date(Date.UTC(a, m - 1, 15)));
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const ultimoDia = (a: number, m: number) => new Date(Date.UTC(a, m, 0)).getUTCDate();
const dos = (n: number) => String(n).padStart(2, '0');

type Rango = 'jornada' | 'mes' | 'anterior';
type Fila = { variedad: string; propio: number; prestado: number; mostrador: number; mesas: number; total: number; ml: number; importe: number; importeMostrador: number };

function porVariedad(r: Reporte): Fila[] {
  const m = new Map<string, Fila>();
  for (const f of r.filas) {
    const x = m.get(f.variedad) ?? { variedad: f.variedad, propio: 0, prestado: 0, mostrador: 0, mesas: 0, total: 0, ml: 0, importe: 0, importeMostrador: 0 };
    if (f.envase === 'PRESTADO') x.prestado += f.cantidad;
    else x.propio += f.cantidad;
    if (f.lugar === 'MOSTRADOR') {
      x.mostrador += f.cantidad;
      x.importeMostrador += f.importeCentavos;
    } else x.mesas += f.cantidad;
    x.total += f.cantidad;
    x.ml += f.volumenMl;
    x.importe += f.importeCentavos;
    m.set(f.variedad, x);
  }
  return [...m.values()].sort((a, b) => a.variedad.localeCompare(b.variedad, 'es'));
}

const litros = (ml: number) => `${(ml / 1000).toLocaleString('es-AR', { maximumFractionDigits: 1 })} L`;

/**
 * Reporte de growlers (RF-REP-10, prototipos 3, ReporteGrowlers): vendidos en
 * el rango, por variedad, envase y lugar, de cuentas cerradas y ventas de
 * mostrador; importe sin descuentos (decisión 60); estado de los envases hoy y
 * pérdidas registradas en el rango, por la fecha de la pérdida.
 */
export function ReporteGrowlers({ sesion }: { sesion: EstadoSesion }) {
  const [rango, setRango] = useState<Rango>('jornada');
  // La última jornada, la abierta o la más reciente, sale de la lista del reporte de anulaciones.
  const ultima = useReporteAnulaciones(null).data?.jornadas[0] ?? null;
  const hoy = hoyLocal();
  const [a, m, d] = hoy.split('-').map(Number) as [number, number, number];
  const [aa, ma] = m === 1 ? [a - 1, 12] : [a, m - 1];
  const fechas: Record<Rango, [string, string]> = {
    jornada: ultima ? [ultima.fecha, ultima.fecha] : [hoy, hoy],
    mes: [`${a}-${dos(m)}-01`, hoy],
    anterior: [`${aa}-${dos(ma)}-01`, `${aa}-${dos(ma)}-${dos(ultimoDia(aa, ma))}`],
  };
  const [desde, hasta] = fechas[rango];
  const consulta = useReporteGrowlers(desde, hasta);
  const r = consulta.data;
  const filas = r ? porVariedad(r) : [];
  const suma = (k: keyof Omit<Fila, 'variedad'>) => filas.reduce((s, f) => s + f[k], 0);
  const total = suma('total');
  const importe = suma('importe');
  const impMostrador = suma('importeMostrador');

  return (
    <>
      <Cabecera sesion={sesion} titulo="Reportes" subnav={<SubnavReportes />} />
      <main className="pagina">
        <div className="encabezado">
          <div>
            <h1 className="titulo">Growlers</h1>
            <p className="bajada">Ventas de growlers, en el mostrador y en las mesas, y el estado de los envases prestados.</p>
          </div>
          <label className="campo" style={{ minWidth: 220 }}>
            Rango
            <select className="input" style={{ height: 46 }} value={rango} onChange={(e) => setRango(e.target.value as Rango)}>
              <option value="jornada">{ultima ? `Jornada del ${fechaJornada(ultima.fecha)}` : 'Jornada de hoy'}</option>
              <option value="mes">
                {mesNombre(a, m)} (al {dos(d)}/{dos(m)})
              </option>
              <option value="anterior">{mesNombre(aa, ma)}</option>
            </select>
          </label>
        </div>

        {consulta.isPending && <p className="cargando">Cargando…</p>}
        {consulta.isError && <p className="nota peligro">No se pudo cargar el reporte. Revisá la conexión.</p>}
        {r && (
          <>
            <section className="kpis fijos" aria-label="Resumen">
              <div className="kpi">
                <span>Growlers vendidos</span>
                <b>{total}</b>
                <small>{litros(suma('ml'))}</small>
              </div>
              <div className="kpi">
                <span>Importe</span>
                <b className="chico-b">{formatearImporte(importe)}</b>
                <small>sin descuentos; suma a las ventas</small>
              </div>
              <div className="kpi">
                <span>En el mostrador</span>
                <b>{suma('mostrador')}</b>
                <small>{formatearImporte(impMostrador)}</small>
              </div>
              <div className="kpi">
                <span>En cuentas de mesa</span>
                <b>{suma('mesas')}</b>
                <small>{formatearImporte(importe - impMostrador)}</small>
              </div>
              <div className="kpi">
                <span>Con envase prestado</span>
                <b>{suma('prestado')}</b>
                <small>{total ? `${Math.round((suma('prestado') / total) * 100)} % de los growlers vendidos` : 'sin ventas en el rango'}</small>
              </div>
              <div className={`kpi${r.envases.disponibles < 0 ? ' caja' : ''}`}>
                <span>Envases hoy</span>
                <b className="chico-b">{r.envases.disponibles} disponibles</b>
                <small>
                  {r.envases.total} en total · {r.envases.prestados} prestados
                </small>
              </div>
            </section>

            <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-labelledby="var-t">
              <h2 className="titulo" id="var-t" style={{ fontSize: 26 }}>
                Por variedad
              </h2>
              {filas.length === 0 ? (
                <p className="suave" style={{ margin: 0 }}>
                  No se vendieron growlers en el rango{r.jornadas === 0 ? ': no hubo jornadas' : ''}.
                </p>
              ) : (
                <div className="tabla-env grw">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col" rowSpan={2}>
                          Variedad
                        </th>
                        <th scope="colgroup" colSpan={2} className="num grupo-col">
                          Envase
                        </th>
                        <th scope="colgroup" colSpan={2} className="num grupo-col">
                          Dónde
                        </th>
                        <th scope="col" rowSpan={2} className="num grupo-col">
                          Total
                        </th>
                        <th scope="col" rowSpan={2} className="num">
                          Litros
                        </th>
                        <th scope="col" rowSpan={2} className="num">
                          Importe
                        </th>
                      </tr>
                      <tr>
                        <th scope="col" className="num grupo-col">
                          Propio
                        </th>
                        <th scope="col" className="num">
                          Prestado
                        </th>
                        <th scope="col" className="num grupo-col">
                          Mostrador
                        </th>
                        <th scope="col" className="num">
                          Mesas
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filas.map((f) => (
                        <tr key={f.variedad}>
                          <th scope="row">{f.variedad}</th>
                          <td className="num grupo-col">{f.propio}</td>
                          <td className="num">{f.prestado}</td>
                          <td className="num grupo-col">{f.mostrador}</td>
                          <td className="num">{f.mesas}</td>
                          <td className="num grupo-col">{f.total}</td>
                          <td className="num">{litros(f.ml)}</td>
                          <td className="num">{formatearImporte(f.importe)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th scope="row">Total</th>
                        <td className="num grupo-col">{suma('propio')}</td>
                        <td className="num">{suma('prestado')}</td>
                        <td className="num grupo-col">{suma('mostrador')}</td>
                        <td className="num">{suma('mesas')}</td>
                        <td className="num grupo-col">{total}</td>
                        <td className="num">{litros(suma('ml'))}</td>
                        <td className="num">{formatearImporte(importe)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </section>

            <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-labelledby="per-t">
              <h2 className="titulo" id="per-t" style={{ fontSize: 26 }}>
                Envases perdidos en el rango
              </h2>
              {r.perdidos.length > 0 ? (
                <div className="tabla-env grw">
                  <table style={{ minWidth: 620 }}>
                    <thead>
                      <tr>
                        <th scope="col">Cliente</th>
                        <th scope="col">Prestado el</th>
                        <th scope="col">Perdido el</th>
                        <th scope="col">Registró</th>
                        <th scope="col">Observación</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.perdidos.map((p) => (
                        <tr key={p.id}>
                          <th scope="row">{p.cliente}</th>
                          <td>{diaMes(p.prestadoEn)}</td>
                          <td>{diaMes(p.perdidoEn)}</td>
                          <td>{p.perdidoPor}</td>
                          <td className="suave">{p.observacion ?? ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="suave" style={{ margin: 0 }}>
                  No se registraron pérdidas en el rango.
                </p>
              )}
              <p className="suave chico" style={{ margin: 0 }}>
                Las pérdidas se cuentan por la fecha en que se registraron, no por la del préstamo. Quién tiene envases ahora se ve en <Link to="/prestamos">Growlers prestados</Link>.
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}
