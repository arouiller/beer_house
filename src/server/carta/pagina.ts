import { productoAgotado } from '../../shared/carta.js';
import { formatearImporte } from '../../shared/importes.js';

/**
 * HTML de la carta QR (CU-06, 05 DA-16, §7.4), sin JavaScript. Diseño de
 * prototipos 1 (CartaQR), con las reglas de disponibilidad de QA-16:
 * - producto no disponible: en su lugar, atenuado, con "Agotado por hoy";
 * - una presentación no disponible: esa línea atenuada, con "agotada";
 * - categoría con todo agotado: se muestra, con sus productos marcados;
 * - producto o categoría inactivos: no se muestran.
 * La marca nunca depende solo del color: siempre lleva texto.
 */

export type PresentacionQr = { nombre: string; precioCentavos: number; volumenMl: number | null; disponible: boolean };
export type ProductoQr = { nombre: string; descripcion: string | null; disponible: boolean; esTirada: boolean; presentaciones: PresentacionQr[] };
export type CategoriaQr = { id: number; nombre: string; productos: ProductoQr[] };

export function escapar(t: string): string {
  return t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const ESTILOS = `
@font-face{font-family:'Inter';font-weight:400;font-style:normal;font-display:swap;src:url(/app/fuentes/inter-400.woff2) format('woff2')}
@font-face{font-family:'Inter';font-weight:700;font-style:normal;font-display:swap;src:url(/app/fuentes/inter-700.woff2) format('woff2')}
@font-face{font-family:'Barlow Condensed';font-weight:700;font-style:normal;font-display:swap;src:url(/app/fuentes/barlow-condensed-700.woff2) format('woff2')}
*{box-sizing:border-box}
body{margin:0;background:#15110E;color:#F5EFE6;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:16px;line-height:1.4}
.franja{background:#FF8A7A;color:#2A0E0A;text-align:center;font-weight:700;font-size:13px;letter-spacing:.08em;padding:4px 8px}
.contenedor{max-width:560px;margin:0 auto}
header{padding:28px 20px 18px;display:flex;align-items:center;gap:14px}
.logo{width:64px;height:64px;flex-shrink:0;border:2px dashed #5A4D40;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:11px;letter-spacing:.08em;color:#B9AD9F}
h1{margin:0;font-family:'Barlow Condensed','Arial Narrow',sans-serif;font-weight:700;font-size:38px;line-height:1}
.bajada{font-size:14px;color:#B9AD9F}
nav{position:sticky;top:0;z-index:1;padding:10px 20px;display:flex;gap:8px;overflow-x:auto;background:#15110E;border-top:1px solid #332A23;border-bottom:1px solid #332A23}
nav a{flex-shrink:0;min-height:40px;padding:0 14px;border-radius:20px;border:1px solid #4A3F35;color:#D9CFC3;font-size:14px;font-weight:700;text-decoration:none;display:flex;align-items:center;white-space:nowrap}
main{padding:20px;display:flex;flex-direction:column;gap:28px}
section{display:flex;flex-direction:column;gap:12px;scroll-margin-top:64px}
h2{margin:0;font-family:'Barlow Condensed','Arial Narrow',sans-serif;font-weight:700;font-size:28px;color:#F2A93B}
article{padding:14px 16px;border-radius:16px;background:#221C17;border:1px solid #332A23;display:flex;flex-direction:column;gap:4px}
article.agotado{background:#1A1511;border:1px dashed #40362D;color:#A89C8E}
.cab{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
h3{margin:0;font-size:18px;font-weight:700}
.cab h3{flex:1 1 auto}
.precio{font-size:16px;font-weight:700;white-space:nowrap}
.agotado .precio{font-weight:400;color:#8C8073}
.etiqueta{padding:3px 8px;border-radius:8px;background:#3A1F1B;color:#FFB1A6;font-size:12px;font-weight:700;white-space:nowrap}
.desc{margin:0;font-size:14px;color:#B9AD9F}
.agotado .desc{color:#8C8073}
.pres{display:flex;flex-direction:column;gap:4px;margin-top:4px}
.linea{display:flex;justify-content:space-between;gap:10px;font-size:15px}
.linea span:first-child{color:#D9CFC3}
.linea b{font-weight:700;white-space:nowrap}
.linea.agotada,.linea.agotada span:first-child,.agotado .linea span:first-child{color:#8C8073}
.linea.agotada b,.agotado .linea b{font-weight:400;color:#8C8073}
.vacia{color:#B9AD9F}
footer{padding:18px;border-radius:16px;background:#221C17;display:flex;flex-direction:column;gap:6px;text-align:center}
footer strong{font-size:16px}
footer span{font-size:13px;color:#B9AD9F}
`;

/**
 * Con una sola presentación (que no es tirada) la carta muestra solo el
 * precio (RF-CAR-03). Si el producto entero está agotado, sus precios van
 * atenuados; si solo falta una presentación, esa línea dice "agotada".
 */
function lineaPresentacion(p: PresentacionQr, conNombre: boolean, productoEntero: boolean): string {
  const nombre = conNombre ? `${escapar(p.nombre)}${p.volumenMl ? ` · ${p.volumenMl} ml` : ''}` : '';
  if (!productoEntero && !p.disponible) return `<div class="linea agotada"><span>${nombre}</span><b>agotada</b></div>`;
  return `<div class="linea"><span>${nombre}</span><b>${escapar(formatearImporte(p.precioCentavos))}</b></div>`;
}

function articulo(p: ProductoQr): string {
  const agotado = productoAgotado({ activo: true, disponible: p.disponible }, p.presentaciones.map((x) => ({ activa: true, disponible: x.disponible })));
  const conNombre = p.presentaciones.length > 1 || p.esTirada;
  const etiqueta = agotado ? '<span class="etiqueta">Agotado por hoy</span>' : '';
  // Con una sola presentación, el precio va en la línea del nombre.
  const unica = !conNombre ? p.presentaciones[0] : undefined;
  const precioCab = unica ? `<b class="precio">${escapar(formatearImporte(unica.precioCentavos))}</b>` : '';
  return `<article${agotado ? ' class="agotado"' : ''}>
<div class="cab"><h3>${escapar(p.nombre)}</h3>${etiqueta}${precioCab}</div>
${p.descripcion ? `<p class="desc">${escapar(p.descripcion)}</p>` : ''}
${unica ? '' : `<div class="pres">${p.presentaciones.map((x) => lineaPresentacion(x, conNombre, agotado)).join('')}</div>`}
</article>`;
}

export function paginaCarta(categorias: CategoriaQr[], ambiente: string): string {
  const franja = ambiente === 'produccion' ? '' : `<div class="franja">${escapar(ambiente.toUpperCase())} — no imprimir este QR</div>`;
  const nav = categorias.length > 1 ? `<nav aria-label="Categorías">${categorias.map((c) => `<a href="#c${c.id}">${escapar(c.nombre)}</a>`).join('')}</nav>` : '';
  const cuerpo =
    categorias.length === 0
      ? '<p class="vacia">La carta todavía no está cargada.</p>'
      : categorias.map((c) => `<section id="c${c.id}" aria-labelledby="t${c.id}"><h2 id="t${c.id}">${escapar(c.nombre)}</h2>${c.productos.map(articulo).join('\n')}</section>`).join('\n');
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#15110E">
<title>Carta — Juan Griego Beer House</title>
<link rel="preload" href="/app/fuentes/inter-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/app/fuentes/barlow-condensed-700.woff2" as="font" type="font/woff2" crossorigin>
<style>${ESTILOS}</style>
</head>
<body>
${franja}
<div class="contenedor">
<header>
<div class="logo" aria-hidden="true">LOGO</div>
<div><h1>Juan Griego</h1><span class="bajada">Beer house</span></div>
</header>
${nav}
<main>
${cuerpo}
<footer><strong>Pedile a tu mozo o en la barra</strong><span>Precios en pesos argentinos. Esta carta se actualiza cada vez que la abrís.</span></footer>
</main>
</div>
</body>
</html>`;
}
