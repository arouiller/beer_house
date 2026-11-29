import QRCode from 'qrcode';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { datosQr } from '../../src/server/modules/adm/qr.js';
import { gerenteListo, levantarApp, ORIGEN, type AppPrueba, type Navegador } from '../ayudas/app.js';
import { Escenario } from '../ayudas/operacion.js';

/** Código QR de la carta (RF-QR-03, DA-17): con la dirección vigente del sitio, sin que el gerente la escriba. */
let app: AppPrueba;
let gerente: Navegador;
let mozo: Navegador;

beforeAll(async () => {
  app = await levantarApp('desarrollo');
  gerente = await gerenteListo(app.url);
  mozo = await new Escenario(app, gerente).usuario('mozo', ['MOZO']);
});
afterAll(async () => {
  await app.cerrar();
});

describe('código QR de la carta', () => {
  it('apunta a la carta del sitio, tomada de PUBLIC_BASE_URL', async () => {
    const r = await gerente.get('/api/admin/qr');
    expect(r.json).toEqual({ url: `${ORIGEN}/carta`, provisoria: false });
    // El SVG que entrega el servidor es exactamente el QR de esa dirección.
    const svg = await fetch(`${app.url}/api/admin/qr.svg`, { headers: { Cookie: gerente.cookie! } });
    expect(svg.headers.get('content-type')).toMatch(/^image\/svg\+xml/);
    expect(await svg.text()).toBe(await QRCode.toString(`${ORIGEN}/carta`, { type: 'svg', errorCorrectionLevel: 'M', margin: 2 }));
  });

  it('se descarga en PNG, con nombre de archivo', async () => {
    const r = await fetch(`${app.url}/api/admin/qr.png?descargar`, { headers: { Cookie: gerente.cookie! } });
    expect(r.headers.get('content-type')).toBe('image/png');
    expect(r.headers.get('content-disposition')).toMatch(/^attachment; filename="?carta-qr\.png"?$/);
    const bytes = new Uint8Array(await r.arrayBuffer());
    expect([...bytes.slice(1, 4)].map((b) => String.fromCharCode(b)).join('')).toBe('PNG');
  });

  it('solo el gerente', async () => {
    expect((await mozo.get('/api/admin/qr')).status).toBe(403);
    expect((await fetch(`${app.url}/api/admin/qr.png`)).status).toBe(401);
  });

  it('la dirección temporal de Hostinger, o sin HTTPS, es provisoria: no se imprime (PA-01)', () => {
    expect(datosQr('https://celestial-mediumaquamarine-crab-91.hostingersite.com')).toEqual({ url: 'https://celestial-mediumaquamarine-crab-91.hostingersite.com/carta', provisoria: true });
    expect(datosQr('http://localhost:3100').provisoria).toBe(true);
    expect(datosQr('https://juangriegobeerhouse.com.ar').provisoria).toBe(false);
  });
});
