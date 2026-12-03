/*
 * Datos de ejemplo para los reportes de la segunda entrega (prototipos 4).
 * Un año inventado de jornadas de jueves a sábado. No son datos reales.
 * Las cuentas se hacen como en 04 §3: el bruto sale de los productos, las ventas netas
 * son bruto − descuentos, y el día de operación junta las jornadas (RN-03).
 */
(function () {
  'use strict';
  const HOY = '2026-11-29';

  const CARTA = [
    { cat: 'Cervezas tiradas', prod: 'IPA', pres: 'Pinta', precio: 5200, ml: 473, base: 12 },
    { cat: 'Cervezas tiradas', prod: 'IPA', pres: '1/2 pinta', precio: 3400, ml: 237, base: 5 },
    { cat: 'Cervezas tiradas', prod: 'Honey', pres: 'Pinta', precio: 4800, ml: 473, base: 9 },
    { cat: 'Cervezas tiradas', prod: 'Honey', pres: '1/2 pinta', precio: 3200, ml: 237, base: 4 },
    { cat: 'Cervezas tiradas', prod: 'Golden Ale', pres: 'Pinta', precio: 4500, ml: 473, base: 7 },
    { cat: 'Cervezas tiradas', prod: 'Golden Ale', pres: '1/2 pinta', precio: 3000, ml: 237, base: 5 },
    { cat: 'Cervezas tiradas', prod: 'Stout', pres: 'Pinta', precio: 5000, ml: 473, base: 4 },
    { cat: 'Cervezas tiradas', prod: 'Stout', pres: '1/2 pinta', precio: 3300, ml: 237, base: 2 },
    { cat: 'Otras bebidas', prod: 'Fernet con cola', pres: 'Vaso', precio: 5500, base: 5 },
    { cat: 'Otras bebidas', prod: 'Gaseosa', pres: 'Unidad', precio: 2500, base: 6 },
    { cat: 'Otras bebidas', prod: 'Agua sin gas', pres: 'Unidad', precio: 2000, base: 3 },
    { cat: 'Hamburguesas', prod: 'Clásica', pres: 'Unidad', precio: 9500, base: 5 },
    { cat: 'Hamburguesas', prod: 'Doble cheddar', pres: 'Unidad', precio: 12000, base: 3 },
    { cat: 'Papas', prod: 'Papas fritas', pres: 'Porción', precio: 6000, base: 4 },
    { cat: 'Papas', prod: 'Papas fritas', pres: 'Con cheddar y panceta', precio: 8500, base: 3 },
    { cat: 'Empanadas', prod: 'Carne cortada a cuchillo', pres: 'Unidad', precio: 1800, base: 8 },
    { cat: 'Empanadas', prod: 'Carne cortada a cuchillo', pres: 'Docena', precio: 19000, base: 0.6 },
    { cat: 'Pizzas', prod: 'Muzzarella', pres: 'Entera', precio: 11000, base: 2 },
    { cat: 'Pizzas', prod: 'Especial', pres: 'Entera', precio: 13500, base: 2 }
  ];
  const MEDIOS = [['Efectivo', 0.31], ['Mercado Pago', 0.24], ['Débito', 0.23], ['QR', 0.13], ['Transferencia', 0.09]];
  const DIA_FACTOR = { 4: 1, 5: 1.35, 6: 1.6 };
  const MES_FACTOR = [1.15, 1.12, 1.0, 0.93, 0.86, 0.8, 0.83, 0.8, 0.9, 1.0, 1.06, 1.1];
  const SIN_JORNADA = ['2026-04-02', '2026-07-09', '2026-10-15']; // feriados o cierre

  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const deIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  const JORNADAS_ESPECIALES = {
    // Caja cerrada por error y vuelta a abrir: un día, dos jornadas (RN-03).
    '2026-11-27': [{ abre: '19:05', cierra: '21:40', fechaAbre: '2026-11-27' }, { abre: '21:52', cierra: '02:50', fechaAbre: '2026-11-27' }],
    // Jornada abierta después de medianoche: cuenta para el sábado.
    '2026-11-21': [{ abre: '19:10', cierra: '23:55', fechaAbre: '2026-11-21' }, { abre: '00:20', cierra: '03:05', fechaAbre: '2026-11-22' }]
  };

  const dias = [];
  for (let d = new Date(2026, 0, 1); iso(d) < HOY; d.setDate(d.getDate() + 1)) {
    const wd = d.getDay();
    const f = iso(d);
    if (!DIA_FACTOR[wd] || SIN_JORNADA.indexOf(f) >= 0) continue;
    const r = rng(d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate());
    const escala = DIA_FACTOR[wd] * MES_FACTOR[d.getMonth()] * (0.86 + r() * 0.28);
    const productos = CARTA.map((p) => {
      const cant = Math.max(0, Math.round(p.base * escala * (0.7 + r() * 0.6) * 2));
      return Object.assign({}, p, { cant, bruto: cant * p.precio, litros: p.ml ? cant * p.ml / 1000 : 0 });
    });
    const bruto = productos.reduce((a, p) => a + p.bruto, 0);
    const descuentos = Math.round(bruto * (0.008 + r() * 0.014) / 100) * 100;
    const ventas = bruto - descuentos;
    const ticket = 15500 + r() * 3200;
    const cuentas = Math.max(1, Math.round(ventas / ticket));
    const pesos = MEDIOS.map(([, p]) => p * (0.85 + r() * 0.3));
    const totalPesos = pesos.reduce((a, b) => a + b, 0);
    let resto = ventas;
    const medios = MEDIOS.map(([m], i) => {
      const v = i === MEDIOS.length - 1 ? resto : Math.round(ventas * pesos[i] / totalPesos / 100) * 100;
      resto -= v;
      return [m, v];
    });
    const litros = productos.reduce((a, p) => a + p.litros, 0);
    const cierra = pad(1 + Math.floor(r() * 2)) + ':' + pad(Math.floor(r() * 6) * 10);
    const jornadas = JORNADAS_ESPECIALES[f] || [{ abre: '19:' + pad(Math.floor(r() * 3) * 10), cierra, fechaAbre: f }];
    dias.push({ fecha: f, wd, jornadas, productos, bruto, descuentos, ventas, cuentas, medios, litros });
  }

  // ---------- Utilidades ----------
  const DIAS_C = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fmtPesos = (n) => '$ ' + Math.round(n).toLocaleString('es-AR');
  const fmtNum = (n, dec) => n.toLocaleString('es-AR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 });
  // En recuadros, los importes de diez millones o más se abrevian; el valor completo va en el title y en las tablas.
  const fmtRecuadro = (n) => (n >= 1e7 ? '$ ' + fmtNum(n / 1e6, 1) + ' M' : fmtPesos(n));
  const fechaCorta = (s) => { const d = deIso(s); return DIAS_C[d.getDay()] + ' ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
  const fechaLarga = (s) => { const d = deIso(s); return DIAS_L[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear(); };
  const sumar = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const entre = (a, b) => dias.filter((x) => x.fecha >= a && x.fecha <= b);
  const lunesDe = (s) => { const d = deIso(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d); };

  const ATAJOS = [
    ['7', 'Últimos 7 días'], ['30', 'Últimos 30 días'], ['mes', 'Este mes'], ['mesAnt', 'Mes anterior'], ['anio', 'Este año'], ['libre', 'Fechas…']
  ];
  // Rango de un atajo y su período anterior (mismo largo; los atajos de mes comparan con el mes anterior).
  const rango = (atajo, desde, hasta) => {
    const h = HOY;
    const y = Number(h.slice(0, 4)), m = Number(h.slice(5, 7));
    let a, b, pa, pb;
    if (atajo === '7' || atajo === '30') {
      const n = Number(atajo);
      a = sumar(h, -(n - 1)); b = h; pa = sumar(a, -n); pb = sumar(a, -1);
    } else if (atajo === 'mes') {
      a = y + '-' + pad(m) + '-01'; b = h;
      const dAnt = new Date(y, m - 1, 0); // último día del mes anterior
      pa = iso(new Date(y, m - 2, 1)); pb = iso(new Date(y, m - 2, Math.min(Number(h.slice(8)), dAnt.getDate())));
    } else if (atajo === 'mesAnt') {
      a = iso(new Date(y, m - 2, 1)); b = iso(new Date(y, m - 1, 0));
      pa = iso(new Date(y, m - 3, 1)); pb = iso(new Date(y, m - 2, 0));
    } else if (atajo === 'anio') {
      // D-9: el mismo tramo del año anterior; al 29/2, hasta el 28/2.
      a = y + '-01-01'; b = h; pa = (y - 1) + '-01-01'; pb = (y - 1) + (h.slice(4) === '-02-29' ? '-02-28' : h.slice(4));
    } else {
      a = desde; b = hasta;
      const n = Math.round((deIso(b) - deIso(a)) / 86400000) + 1;
      pa = sumar(a, -n); pb = sumar(a, -1);
    }
    return { desde: a, hasta: b, antDesde: pa, antHasta: pb };
  };

  const totales = (lista) => {
    const ventas = lista.reduce((s, x) => s + x.ventas, 0);
    const cuentas = lista.reduce((s, x) => s + x.cuentas, 0);
    return {
      ventas, cuentas,
      ticket: cuentas ? ventas / cuentas : 0,
      litros: lista.reduce((s, x) => s + x.litros, 0),
      descuentos: lista.reduce((s, x) => s + x.descuentos, 0),
      bruto: lista.reduce((s, x) => s + x.bruto, 0),
      dias: lista.length,
      jornadas: lista.reduce((s, x) => s + x.jornadas.length, 0),
      medios: MEDIOS.map(([m], i) => [m, lista.reduce((s, x) => s + x.medios[i][1], 0)])
    };
  };

  const agrupar = (lista, como) => {
    if (como === 'dia') return lista.map((x) => ({ clave: x.fecha, etiqueta: fechaCorta(x.fecha), largo: fechaLarga(x.fecha), items: [x] }));
    const grupos = [];
    lista.forEach((x) => {
      const clave = como === 'semana' ? lunesDe(x.fecha) : x.fecha.slice(0, 7);
      let g = grupos.find((y) => y.clave === clave);
      if (!g) {
        const d = deIso(como === 'semana' ? clave : clave + '-01');
        g = {
          clave, items: [],
          etiqueta: como === 'semana' ? pad(d.getDate()) + '/' + pad(d.getMonth() + 1) : MESES[d.getMonth()].slice(0, 3),
          largo: como === 'semana' ? 'Semana del lunes ' + d.getDate() + ' de ' + MESES[d.getMonth()] : MESES[d.getMonth()][0].toUpperCase() + MESES[d.getMonth()].slice(1) + ' de ' + d.getFullYear()
        };
        grupos.push(g);
      }
      g.items.push(x);
    });
    return grupos;
  };

  const MEDIDAS = {
    ventas: { nombre: 'Ventas netas', fmt: fmtPesos, val: (t) => t.ventas, eje: (v) => (v >= 1e6 ? '$ ' + fmtNum(v / 1e6, 1) + ' M' : v >= 1000 ? '$ ' + fmtNum(v / 1000) + ' k' : '$ ' + fmtNum(v)) },
    cuentas: { nombre: 'Cuentas cerradas', fmt: (v) => fmtNum(v), val: (t) => t.cuentas, eje: (v) => fmtNum(v) },
    ticket: { nombre: 'Ticket promedio', fmt: fmtPesos, val: (t) => t.ticket, eje: (v) => '$ ' + fmtNum(v / 1000, v % 1000 ? 1 : 0) + ' k' },
    litros: { nombre: 'Litros de cerveza tirada', fmt: (v) => fmtNum(v, 1) + ' L', val: (t) => t.litros, eje: (v) => fmtNum(v) + ' L' }
  };

  window.BH = { HOY, dias, MEDIOS, ATAJOS, MEDIDAS, DIAS_C, DIAS_L, MESES, rango, totales, agrupar, entre, fechaCorta, fechaLarga, fmtPesos, fmtNum, fmtRecuadro, deIso, iso, sumar };
})();
