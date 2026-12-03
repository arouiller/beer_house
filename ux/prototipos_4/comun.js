/* Cabecera del gerente y submenú de Reportes, comunes a las pantallas de prototipos 4. */
(function () {
  'use strict';
  window.cabecera = function (activa) {
    const pestañas = [
      ['../prototipos_1/Reportes.html', 'Ventas'],
      ['../prototipos_1/Reportes.html', 'Más vendidos'],
      ['../prototipos_1/Reportes.html', 'Litros por variedad'],
      ['../prototipos_3/Reportes.html', 'Anulaciones'],
      ['VentasPorDia.html', 'Ventas por día'],
      ['DetalleDia.html', 'Detalle por día'],
      ['Historial.html', 'Historial']
    ];
    const nav = document.createElement('div');
    nav.innerHTML =
      '<nav class="nav" aria-label="Gerencia"><div class="nav-in"><span class="marca">Juan Griego</span>' +
      '<div class="nav-links"><a href="../prototipos_1/Jornada.html">Jornada</a><a href="../prototipos_3/Mesas.html">Mesas y barra</a>' +
      '<a href="VentasPorDia.html" aria-current="page">Reportes</a><a href="../prototipos_2/Usuarios.html">Administración</a></div>' +
      '<span class="usuario"><span class="avatar">A</span>Ana · Gerente</span></div></nav>' +
      '<div class="subnav" aria-label="Reportes"><div class="subnav-in"></div></div>';
    const sub = nav.querySelector('.subnav-in');
    pestañas.forEach(([href, nombre]) => {
      const a = document.createElement('a');
      a.href = href; a.textContent = nombre;
      if (nombre === activa) a.setAttribute('aria-current', 'page');
      sub.appendChild(a);
    });
    document.body.insertBefore(nav, document.body.firstChild);
    const idx = document.createElement('a');
    idx.href = 'index.html';
    idx.textContent = '← Índice de pantallas';
    idx.setAttribute('style', 'position:fixed;left:12px;bottom:12px;z-index:30;padding:8px 12px;border-radius:10px;background:rgba(34,28,23,.92);border:1px solid #40362D;color:#F2A93B;font:600 13px Inter,system-ui,sans-serif;text-decoration:none');
    document.body.appendChild(idx);
  };
})();
