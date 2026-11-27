/* =====================================================================================================
   INTERFAZ · TUTORIAL RÁPIDO (se muestra solo la primera vez; se puede repetir desde el botón "?")
   Cada paso ilumina una zona de la interfaz y explica qué hacer.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;
  var raiz, capa, i = 0;

  var PASOS = [
    { sel: '.lab-biblioteca', movil: '.lab-nav-movil [data-hoja="biblioteca"]', t: 'tut.1t', d: 'tut.1d' },
    { sel: '.lab-escena', t: 'tut.2t', d: 'tut.2d' },
    { sel: '.lab-simular', t: 'tut.3t', d: 'tut.3d' },
    { sel: '.lab-pestanas [data-pestana="avisos"]', movil: '.lab-nav-movil [data-hoja="panel"]', t: 'tut.4t', d: 'tut.4d' },
    { sel: '.lab-modos', t: 'tut.5t', d: 'tut.5d' }
  ];

  function movil() { return w.matchMedia('(max-width: 900px)').matches; }

  function pintar() {
    var p = PASOS[i], el = raiz.querySelector(movil() && p.movil ? p.movil : p.sel);
    var rr = raiz.getBoundingClientRect(), r = el ? el.getBoundingClientRect() : { left: rr.left + rr.width / 2, top: rr.top + rr.height / 2, width: 0, height: 0 };
    var m = 6, x = r.left - rr.left - m, y = r.top - rr.top - m, ww = r.width + 2 * m, h = r.height + 2 * m;
    capa.innerHTML = '<div class="lab-tutorial-hueco" style="left:' + x + 'px;top:' + y + 'px;width:' + ww + 'px;height:' + h + 'px"></div>' +
      '<div class="lab-tutorial-caja" role="dialog" aria-modal="true" aria-labelledby="lab-tut-t"><h2 id="lab-tut-t">' + LAB.t(p.t) + '</h2><p>' + LAB.t(p.d) + '</p>' +
      '<div class="lab-tutorial-pie"><span>' + (i + 1) + ' / ' + PASOS.length + '</span>' +
      '<button type="button" class="lab-btn" data-tut="omitir">' + LAB.t('tut.omitir') + '</button>' +
      (i ? '<button type="button" class="lab-btn" data-tut="atras">' + LAB.t('tut.atras') + '</button>' : '') +
      '<button type="button" class="lab-btn lab-btn-primario" data-tut="sig">' + LAB.t(i === PASOS.length - 1 ? 'tut.fin' : 'tut.sig') + '</button></div></div>';
    var caja = capa.querySelector('.lab-tutorial-caja'), cw = caja.offsetWidth, ch = caja.offsetHeight;
    // la caja va a un lado de la zona iluminada, sin salirse
    var cx = x + ww + 16, cy = y;
    if (cx + cw > rr.width - 12) cx = x - cw - 16;
    if (cx < 12) { cx = Math.min(Math.max(12, x), rr.width - cw - 12); cy = y + h + 16; if (cy + ch > rr.height - 12) cy = Math.max(12, y - ch - 16); }
    if (ww > rr.width * 0.5 && h > rr.height * 0.5) { cx = (rr.width - cw) / 2; cy = (rr.height - ch) / 2; }
    cy = Math.min(Math.max(12, cy), rr.height - ch - 12);
    caja.style.left = cx + 'px'; caja.style.top = cy + 'px';
    var b = caja.querySelector('[data-tut="sig"]'); if (b) b.focus();
  }

  function cerrar() { capa.hidden = true; capa.innerHTML = ''; LAB.almacen.guardar('tutorialVisto', true); }

  LAB.ui = LAB.ui || {};
  LAB.ui.tutorial = {
    iniciar: function (r) {
      raiz = r; capa = raiz.querySelector('.lab-tutorial');
      capa.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-tut]'); if (!b) return;
        var a = b.getAttribute('data-tut');
        if (a === 'omitir') cerrar();
        else if (a === 'atras') { i = Math.max(0, i - 1); pintar(); }
        else if (i >= PASOS.length - 1) cerrar(); else { i++; pintar(); }
      });
      document.addEventListener('keydown', function (ev) { if (!capa.hidden && ev.key === 'Escape') cerrar(); });
      w.addEventListener('resize', function () { if (!capa.hidden) pintar(); });
    },
    abrir: function () { i = 0; capa.hidden = false; pintar(); },
    quizas: function () { if (!LAB.almacen.leer('tutorialVisto', false)) this.abrir(); }
  };
})(window);
