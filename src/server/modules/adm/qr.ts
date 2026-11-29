import { Router } from 'express';
import QRCode from 'qrcode';
import type { DatosQr } from '../../../shared/api.js';
import { requierePermiso } from '../acc/sesiones.js';

/**
 * Código QR de la carta (RF-QR-03, 05 DA-17, §7.4; pedido del dueño 4). Se
 * genera en el servidor con la dirección vigente del sitio (`PUBLIC_BASE_URL`
 * + `/carta`): el gerente no la escribe. Si la dirección es provisoria (el
 * dominio temporal de Hostinger, o sin HTTPS), la pantalla avisa que no hay
 * que imprimirlo para las mesas (PA-01, 06 PRO-06).
 */

export function datosQr(publicBaseUrl: string): DatosQr {
  const base = new URL(publicBaseUrl);
  const url = new URL('/carta', base).href;
  const provisoria = base.protocol !== 'https:' || base.hostname.endsWith('.hostingersite.com') || base.hostname === 'localhost' || base.hostname === '127.0.0.1';
  return { url, provisoria };
}

const opciones = { errorCorrectionLevel: 'M' as const, margin: 2 };

export function rutasQr(publicBaseUrl: string): Router {
  const r = Router();
  const permiso = requierePermiso('GESTIONAR_CARTA');
  const { url } = datosQr(publicBaseUrl);

  r.get('/api/admin/qr', permiso, (_req, res) => {
    res.set('Cache-Control', 'no-store').json(datosQr(publicBaseUrl));
  });

  r.get('/api/admin/qr.svg', permiso, async (req, res) => {
    const svg = await QRCode.toString(url, { ...opciones, type: 'svg' });
    res.set('Cache-Control', 'no-store').type('image/svg+xml');
    if (req.query.descargar !== undefined) res.attachment('carta-qr.svg');
    res.send(svg);
  });

  r.get('/api/admin/qr.png', permiso, async (req, res) => {
    // 1024 px: alcanza para imprimir con buena calidad en una mesa.
    const png = await QRCode.toBuffer(url, { ...opciones, type: 'png', width: 1024 });
    res.set('Cache-Control', 'no-store').type('image/png');
    if (req.query.descargar !== undefined) res.attachment('carta-qr.png');
    res.send(png);
  });

  return r;
}
