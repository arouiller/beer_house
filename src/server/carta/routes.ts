import { createHash } from 'node:crypto';
import { Router } from 'express';

/**
 * Carta QR del esqueleto (DA-16): HTML generado en el servidor, sin JavaScript,
 * con ETag y una foto de prueba servida con caché larga. Sirve para medir
 * VP-02 y VP-05 sobre la misma forma de página que va a tener la carta real.
 * Los productos de verdad llegan con el módulo CAR.
 */

const FOTO_PRUEBA = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
<rect width="320" height="320" fill="#2b1a0e"/>
<rect x="105" y="70" width="110" height="190" rx="10" fill="#e8a33d"/>
<rect x="105" y="70" width="110" height="40" rx="10" fill="#fff4dc"/>
<rect x="215" y="120" width="35" height="90" rx="14" fill="none" stroke="#e8a33d" stroke-width="12"/>
</svg>`,
);
const HASH_FOTO = createHash('sha256').update(FOTO_PRUEBA).digest('hex').slice(0, 16);

function escapar(t: string): string {
  return t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function paginaCarta(ambiente: string): string {
  const franja =
    ambiente === 'produccion' ? '' : `<div class="franja">${escapar(ambiente.toUpperCase())} — no imprimir este QR</div>`;
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Carta — Juan Griego Beer House</title>
<style>
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#16100b;color:#f3e9da}
.franja{position:sticky;top:0;background:#c0392b;color:#fff;text-align:center;font-weight:700;padding:6px}
main{max-width:560px;margin:0 auto;padding:16px}
h1{font-family:"Arial Narrow","Roboto Condensed",sans-serif;font-size:28px;margin:8px 0 16px}
.producto{display:flex;gap:12px;justify-content:space-between;padding:12px 0;border-bottom:1px solid #3a2a1c}
.producto img{width:72px;height:72px;border-radius:8px;flex:none}
.precio{color:#e8a33d;font-weight:700}
p.nota{color:#a8957f;font-size:14px}
</style>
</head>
<body>
${franja}
<main>
<h1>Juan Griego Beer House</h1>
<div class="producto">
  <div><strong>Producto de prueba</strong><br><span class="precio">$ 1.234,50</span></div>
  <img src="/carta/fotos/${HASH_FOTO}" width="72" height="72" loading="lazy" alt="Foto de prueba">
</div>
<p class="nota">Carta en preparación.</p>
</main>
</body>
</html>`;
}

export function rutasCarta(ambiente: string): Router {
  const r = Router();
  const html = paginaCarta(ambiente);
  const etag = `"carta-${createHash('sha256').update(html).digest('hex').slice(0, 16)}"`;

  r.get('/carta', (req, res) => {
    res.set('ETag', etag);
    res.set('Cache-Control', 'no-cache');
    // La CDN de Hostinger (hcdn) entrega el ETag como débil (W/"…"), y el
    // navegador lo devuelve así: se compara sin el prefijo W/.
    const recibidos = (req.get('if-none-match') ?? '').split(',').map((e) => e.trim().replace(/^W\//, ''));
    if (recibidos.includes(etag) || recibidos.includes('*')) {
      res.status(304).end();
      return;
    }
    res.type('html').send(html);
  });

  r.get('/carta/fotos/:hash', (req, res) => {
    if (req.params.hash !== HASH_FOTO) {
      res.status(404).end();
      return;
    }
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.type('image/svg+xml').send(FOTO_PRUEBA);
  });
  return r;
}
