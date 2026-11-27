/* =====================================================================================================
   INTERFAZ · PESTAÑA "REVISIÓN" (avisos de la revisión inteligente)
   Al tocar un aviso se resalta la pieza o el cable implicado en el lienzo.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, C = LAB.circuito, U = LAB.util;
  var seccion, contador, lista = [];

  var ICONO = { error: 'error', advertencia: 'advertencia', sugerencia: 'sugerencia' };

  function render() {
    lista = LAB.revisor.avisos;
    var c = LAB.revisor.cuenta(), total = lista.length;
    contador.textContent = String(c.error + c.advertencia || total);
    contador.setAttribute('data-nivel', c.error ? 'error' : c.advertencia ? 'advertencia' : '');
    contador.hidden = !total;
    var h = '<h2>' + LAB.t('ui.revisionTitulo') + '</h2>';
    if (!C.piezas.length) { seccion.innerHTML = h + '<p>' + LAB.t('ui.revisionVacio') + '</p>'; return; }
    h += '<div class="lab-resumen">' +
      '<span><i style="--c:var(--lab-error)"></i>' + LAB.t('ui.nErrores', { n: c.error }) + '</span>' +
      '<span><i style="--c:var(--lab-advertencia)"></i>' + LAB.t('ui.nAdvertencias', { n: c.advertencia }) + '</span>' +
      '<span><i style="--c:var(--lab-sugerencia)"></i>' + LAB.t('ui.nSugerencias', { n: c.sugerencia }) + '</span></div>';
    if (!total) {
      h += '<div class="lab-todo-bien"><svg class="lab-icono"><use href="#lab-i-ok"/></svg>' + LAB.t(LAB.sim.activo ? 'ui.todoBienSim' : 'ui.todoBien') + '</div>';
    } else {
      h += '<div class="lab-avisos">' + lista.map(function (a, i) {
        return '<button type="button" class="lab-aviso" data-nivel="' + a.nivel + '" data-aviso="' + i + '">' +
          '<svg class="lab-icono" aria-label="' + LAB.t('nivel.' + a.nivel) + '"><use href="#lab-i-' + ICONO[a.nivel] + '"/></svg>' +
          '<span><strong>' + U.esc(a.titulo) + '</strong><span>' + U.esc(a.texto) + '</span></span></button>';
      }).join('') + '</div>';
    }
    if (!LAB.sim.activo) h += '<p>' + LAB.t('ui.revisionSinSim') + '</p>';
    seccion.innerHTML = h;
  }

  LAB.ui = LAB.ui || {};
  LAB.ui.avisos = {
    iniciar: function (raiz) {
      seccion = raiz.querySelector('[data-seccion="avisos"]');
      contador = raiz.querySelector('[data-contador]');
      seccion.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-aviso]'); if (!b) return;
        var a = lista[+b.getAttribute('data-aviso')]; if (!a) return;
        LAB.lienzo.resaltar(a);
        LAB.ui.quedarseEnPestana = true;   // seleccionar desde un aviso no debe saltar a Propiedades
        if (a.piezas && a.piezas.length) C.seleccionar(a.piezas.slice(0, 1));
        LAB.ui.quedarseEnPestana = false;
        if (raiz.getAttribute('data-hoja') === 'panel') LAB.ui.mostrarHoja('');
      });
      LAB.on('avisos', render);
      LAB.on('estadoSim', render);
      LAB.on('doc', U.retrasar(render, 200));
      render();
    }
  };
})(window);
