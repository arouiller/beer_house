/*
 * Gráficos en SVG propio, sin biblioteca (05 DA-28). Prototipo: el desarrollador los
 * rehace como componentes React, con las mismas reglas:
 * - una sola serie por gráfico, color de serie validado sobre la superficie oscura;
 * - barras de hasta 24 px con extremo redondeado de 4 px y base recta;
 * - línea de 2 px con lavado del 10 %, punto final de 8 px con anillo del color de fondo;
 * - grilla en una línea fina recesiva, sin líneas punteadas;
 * - etiquetas directas solo en el máximo y el último valor;
 * - tooltip al pasar el mouse y con el teclado; los valores también están en la tabla.
 */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const C = { serie: '#D2881F', serieHover: '#F2A93B', grilla: '#2C251F', superficie: '#1A1511', eje: '#B9AD9F', texto: '#D9CFC3' };
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  };
  const texto = (parent, x, y, t, attrs) => { const e = el('text', Object.assign({ x, y, fill: C.eje, 'font-size': 12 }, attrs || {}), parent); e.textContent = t; return e; };

  const escalaLinda = (max) => {
    if (max <= 0) return { tope: 1, paso: 1 };
    const crudo = max / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(crudo)));
    const paso = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= crudo);
    return { tope: paso * Math.ceil(max / paso), paso };
  };

  const tooltip = (cont) => {
    let tt = cont.querySelector('.tt');
    if (!tt) {
      tt = document.createElement('div');
      tt.className = 'tt';
      tt.setAttribute('role', 'status');
      tt.innerHTML = '<b></b><span></span>';
      cont.appendChild(tt);
    }
    return {
      mostrar: (x, y, valor, etiqueta) => {
        tt.querySelector('b').textContent = valor;
        tt.querySelector('span').textContent = etiqueta;
        tt.style.display = 'flex';
        const w = tt.offsetWidth;
        const left = Math.max(4, Math.min(cont.clientWidth - w - 4, x - w / 2));
        tt.style.left = left + 'px';
        tt.style.top = Math.max(0, y - tt.offsetHeight - 10) + 'px';
      },
      ocultar: () => { tt.style.display = 'none'; }
    };
  };

  // puntos: [{ etiqueta, largo, valor, texto }]
  function dibujar(cont, puntos, opts) {
    cont.querySelectorAll('svg').forEach((s) => s.remove());
    const W = Math.max(280, cont.clientWidth);
    const H = opts.alto || 260;
    const m = { t: 24, r: 16, b: 30, l: 62 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const max = Math.max.apply(null, puntos.map((p) => p.valor).concat([0]));
    const { tope, paso } = escalaLinda(max);
    const y = (v) => m.t + ph - (v / tope) * ph;
    const svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'group', 'aria-label': opts.titulo }, null);
    svg.style.display = 'block';
    for (let v = 0; v <= tope + 1e-9; v += paso) {
      el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: C.grilla, 'stroke-width': 1 }, svg);
      texto(svg, m.l - 8, y(v) + 4, opts.eje(v), { 'text-anchor': 'end', 'font-variant-numeric': 'tabular-nums' });
    }
    const n = puntos.length;
    const banda = pw / n;
    const cx = (i) => m.l + banda * i + banda / 2;
    // etiquetas del eje x sin superponerse
    const anchoEtiqueta = Math.max.apply(null, puntos.map((p) => p.etiqueta.length)) * 6.6 + 10;
    const cada = Math.max(1, Math.ceil(anchoEtiqueta / banda));
    puntos.forEach((p, i) => { if (i % cada === 0 || i === n - 1 && (n - 1) % cada > cada / 2) texto(svg, cx(i), H - 10, p.etiqueta, { 'text-anchor': 'middle' }); });
    const iMax = puntos.reduce((a, p, i) => (p.valor > puntos[a].valor ? i : a), 0);
    const marcar = [iMax, n - 1].filter((v, i, a) => a.indexOf(v) === i);
    const tt = tooltip(cont);
    const usarLinea = opts.forma === 'linea' || (opts.forma !== 'barras' && n > 40);

    if (!usarLinea) {
      const bw = Math.min(24, banda * 0.62);
      puntos.forEach((p, i) => {
        const g = el('g', { tabindex: 0, role: 'img', 'aria-label': p.largo + ': ' + p.texto }, svg);
        g.style.outline = 'none';
        const x0 = cx(i) - bw / 2, y0 = y(p.valor), h = m.t + ph - y0, r = Math.min(4, h, bw / 2);
        el('rect', { x: m.l + banda * i, y: m.t, width: banda, height: ph, fill: 'transparent' }, g);
        const d = h <= 0 ? '' : 'M' + x0 + ',' + (m.t + ph) + 'V' + (y0 + r) + 'Q' + x0 + ',' + y0 + ' ' + (x0 + r) + ',' + y0 + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + y0 + ' ' + (x0 + bw) + ',' + (y0 + r) + 'V' + (m.t + ph) + 'Z';
        const barra = el('path', { d, fill: C.serie }, g);
        const on = () => { barra.setAttribute('fill', C.serieHover); tt.mostrar(cx(i), y0, p.texto, p.largo); };
        const off = () => { barra.setAttribute('fill', C.serie); tt.ocultar(); };
        g.addEventListener('pointerenter', on); g.addEventListener('pointerleave', off);
        g.addEventListener('focus', on); g.addEventListener('blur', off);
        if (opts.alTocar) { g.style.cursor = 'pointer'; g.addEventListener('click', () => opts.alTocar(p)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter') opts.alTocar(p); }); }
        if (marcar.indexOf(i) >= 0 || opts.etiquetarTodas) texto(svg, cx(i), y0 - 7, p.corto || p.texto, { 'text-anchor': 'middle', fill: C.texto, 'font-weight': 600 });
      });
    } else {
      const pts = puntos.map((p, i) => [cx(i), y(p.valor)]);
      const linea = 'M' + pts.map((q) => q.join(',')).join('L');
      el('path', { d: linea + 'L' + pts[n - 1][0] + ',' + (m.t + ph) + 'L' + pts[0][0] + ',' + (m.t + ph) + 'Z', fill: C.serie, 'fill-opacity': 0.1 }, svg);
      el('path', { d: linea, fill: 'none', stroke: C.serie, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      marcar.forEach((i) => {
        el('circle', { cx: pts[i][0], cy: pts[i][1], r: 4, fill: C.serie, stroke: C.superficie, 'stroke-width': 2 }, svg);
        texto(svg, Math.min(pts[i][0], W - m.r - 30), pts[i][1] - 10, puntos[i].corto || puntos[i].texto, { 'text-anchor': 'middle', fill: C.texto, 'font-weight': 600 });
      });
      const guia = el('line', { y1: m.t, y2: m.t + ph, stroke: C.eje, 'stroke-width': 1, visibility: 'hidden' }, svg);
      const punto = el('circle', { r: 5, fill: C.serieHover, stroke: C.superficie, 'stroke-width': 2, visibility: 'hidden' }, svg);
      const capa = el('rect', { x: m.l, y: m.t, width: pw, height: ph, fill: 'transparent', tabindex: 0, role: 'img', 'aria-label': opts.titulo + '. Usá las flechas para recorrer los valores.' }, svg);
      capa.style.outline = 'none';
      let actual = n - 1;
      const ir = (i) => {
        actual = Math.max(0, Math.min(n - 1, i));
        const [px, py] = pts[actual];
        guia.setAttribute('x1', px); guia.setAttribute('x2', px); guia.setAttribute('visibility', 'visible');
        punto.setAttribute('cx', px); punto.setAttribute('cy', py); punto.setAttribute('visibility', 'visible');
        tt.mostrar(px, py, puntos[actual].texto, puntos[actual].largo);
      };
      const salir = () => { guia.setAttribute('visibility', 'hidden'); punto.setAttribute('visibility', 'hidden'); tt.ocultar(); };
      capa.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(); ir(Math.floor((e.clientX - r.left - m.l) / banda)); });
      capa.addEventListener('pointerleave', salir);
      capa.addEventListener('focus', () => ir(actual)); capa.addEventListener('blur', salir);
      capa.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { ir(actual - 1); e.preventDefault(); } if (e.key === 'ArrowRight') { ir(actual + 1); e.preventDefault(); } });
    }
    cont.insertBefore(svg, cont.firstChild);
  }

  function grafico(cont, puntos, opts) {
    cont.classList.add('grafico');
    dibujar(cont, puntos, opts);
    if (cont._ro) cont._ro.disconnect();
    let ancho = cont.clientWidth;
    cont._ro = new ResizeObserver(() => { if (Math.abs(cont.clientWidth - ancho) > 4) { ancho = cont.clientWidth; dibujar(cont, puntos, opts); } });
    cont._ro.observe(cont);
  }

  // Tabla de valores plegada debajo del gráfico (RF-REP-09, 05 DA-28).
  function tablaValores(cont, titulo, columnas, filas) {
    cont.textContent = '';
    const det = document.createElement('details');
    det.className = 'valores';
    const sum = document.createElement('summary');
    sum.textContent = 'Ver los valores en una tabla (' + filas.length + ')';
    det.appendChild(sum);
    const env = document.createElement('div');
    env.className = 'tabla-env';
    const t = document.createElement('table');
    const cap = document.createElement('caption'); cap.className = 'sr'; cap.textContent = titulo; t.appendChild(cap);
    const tr = document.createElement('tr');
    columnas.forEach((c, i) => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = c; if (i) th.className = 'num'; tr.appendChild(th); });
    const thead = document.createElement('thead'); thead.appendChild(tr); t.appendChild(thead);
    const tb = document.createElement('tbody');
    filas.forEach((f) => {
      const r = document.createElement('tr');
      f.forEach((v, i) => { const td = document.createElement(i ? 'td' : 'th'); if (!i) td.scope = 'row'; else td.className = 'num'; td.textContent = v; r.appendChild(td); });
      tb.appendChild(r);
    });
    t.appendChild(tb);
    env.appendChild(t);
    det.appendChild(env);
    cont.appendChild(det);
  }

  window.Graficos = { grafico, tablaValores };
})();
