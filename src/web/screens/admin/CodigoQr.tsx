import { useQuery } from '@tanstack/react-query';
import type { DatosQr, EstadoSesion } from '../../../shared/api.js';
import { obtener } from '../../api/cliente.js';
import { useAmbiente } from '../../api/consultas.js';
import { Cabecera, SubnavAdministracion } from '../../componentes/Cabecera.js';

/**
 * Código QR de la carta (RF-QR-03, 05 DA-17). Apunta a la dirección vigente
 * del sitio; el gerente no la escribe. Se descarga en PNG y en SVG para
 * imprimir.
 */
export function CodigoQr({ sesion }: { sesion: EstadoSesion }) {
  const datos = useQuery({ queryKey: ['qr'], queryFn: () => obtener<DatosQr>('/api/admin/qr') });
  const ambiente = useAmbiente();
  const d = datos.data;
  const base = '/api/admin/qr';

  return (
    <>
      <Cabecera sesion={sesion} titulo="Código QR" subnav={<SubnavAdministracion />} />
      <main className="pagina" style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h1 className="titulo" style={{ margin: 0 }}>
          Código QR de la carta
        </h1>
        <p style={{ margin: 0, color: 'var(--texto-2)' }}>Los clientes lo escanean con el celular y ven la carta, con lo agotado marcado. Si cambian los precios o la carta, el QR sigue sirviendo.</p>
        {datos.isPending && <p className="cargando">Cargando…</p>}
        {d && (
          <>
            {d.provisoria && (
              <div className="alerta" role="note">
                <b>Esta dirección es provisoria: no imprimas el QR para las mesas.</b>
                <span>
                  Cuando se conecte el dominio propio, la dirección cambia y este QR deja de servir. Sirve para probar la carta desde el celular.
                  {ambiente.data && ambiente.data.ambiente !== 'produccion' ? ` Además, es el sitio de ${ambiente.data.ambiente}, no el de producción.` : ''}
                </span>
              </div>
            )}
            <section className="card grupo" style={{ alignItems: 'center', textAlign: 'center' }} aria-label="Código QR">
              <img src={`${base}.svg`} alt={`Código QR que abre ${d.url}`} width={260} height={260} style={{ background: '#fff', borderRadius: 12, padding: 8 }} />
              <span className="suave">Apunta a</span>
              <b style={{ wordBreak: 'break-all' }}>{d.url}</b>
            </section>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a className="btn" href={`${base}.png?descargar`} download="carta-qr.png" style={{ textDecoration: 'none', flex: 1 }}>
                Descargar PNG
              </a>
              <a className="btn-sec" href={`${base}.svg?descargar`} download="carta-qr.svg" style={{ textDecoration: 'none', flex: 1 }}>
                Descargar SVG (para imprenta)
              </a>
            </div>
            <span className="suave chico">El PNG sirve para compartir o imprimir en casa; el SVG no pierde calidad al agrandarlo, y es el que conviene llevar a la imprenta.</span>
          </>
        )}
      </main>
    </>
  );
}
