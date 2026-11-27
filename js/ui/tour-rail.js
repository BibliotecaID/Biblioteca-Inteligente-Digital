/* Riel de ruta del recorrido: paradas numeradas (01 — 02 — 03), avance del scroll entre paradas y
   nombre de la vista actual. Todo sale de data/transiciones.js (tramos 'scrub' y nombres de vistas).
   Es solo lectura: no cambia estados ni toca el stage; lee BID.app.stage.progress() mientras hay scroll.
   La visibilidad por estado (SCROLL_TOUR y HOTSPOTS) está en css/tour.css. */
(function () {
  'use strict';

  var BID = window.BID;
  var DATA = window.BID_DATA || {};
  var root = document.getElementById('tour-rail');
  var paradasEl = document.getElementById('rail-stops');
  var nombresEl = document.getElementById('rail-names');
  var util;
  var stage;
  var segs;
  var vistas;
  var paradas = [];
  var nombres = [];
  var rellenos = [];
  var actual = -1;
  var ultimo = -1;
  var quietos = 0;
  var raf = 0;

  if (!BID || !BID.app || !root || !paradasEl || !nombresEl) return;

  util = BID.util;
  stage = BID.app.stage;
  vistas = DATA.vistas || {};
  segs = (DATA.transiciones || []).filter(function (t) {
    return t && t.type === 'scrub' && t.tramo && t.tramo.length === 2;
  }).sort(function (x, y) { return x.tramo[0] - y.tramo[0]; });

  if (!segs.length) return;

  function numero(i) {
    return (i < 9 ? '0' : '') + (i + 1);
  }

  [segs[0].from].concat(segs.map(function (seg) { return seg.to; })).forEach(function (vistaId, i) {
    var relleno;
    var parada = util.el('li', { 'class': 'rail__stop', 'text': numero(i) });
    var nombre = util.el('span', { 'class': 'rail__name', 'text': (vistas[vistaId] && vistas[vistaId].nombre) || '' });
    if (i > 0) {
      relleno = util.el('span', { 'class': 'rail__fill' });
      paradasEl.appendChild(util.el('li', { 'class': 'rail__track' }, [relleno]));
      rellenos.push(relleno);
    }
    paradasEl.appendChild(parada);
    nombresEl.appendChild(nombre);
    paradas.push(parada);
    nombres.push(nombre);
  });

  function pintar(p) {
    var indice = 0;
    segs.forEach(function (seg, i) {
      var a = seg.tramo[0];
      var b = seg.tramo[1];
      var local = b > a ? util.clamp((p - a) / (b - a), 0, 1) : 1;
      rellenos[i].style.transform = 'scaleX(' + local.toFixed(4) + ')';
      /* Misma regla que el stage: la vista cambia a la mitad de cada tramo. */
      if (local >= 0.5) indice = i + 1;
    });
    if (indice === actual) return;
    actual = indice;
    paradas.forEach(function (parada, i) {
      parada.classList.toggle('is-done', i < indice);
      parada.classList.toggle('is-current', i === indice);
    });
    nombres.forEach(function (nombre, i) {
      nombre.classList.toggle('is-current', i === indice);
    });
  }

  /* El progreso del stage va suavizado: se sigue leyendo unos frames después del último cambio. */
  function tick() {
    var p = stage.progress();
    raf = 0;
    if (p !== ultimo) {
      ultimo = p;
      quietos = 0;
      pintar(p);
    } else {
      quietos += 1;
    }
    if (quietos < 30) raf = window.requestAnimationFrame(tick);
  }

  function kick() {
    quietos = 0;
    if (!raf) raf = window.requestAnimationFrame(tick);
  }

  root.hidden = false;
  pintar(stage.progress());
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  BID.app.machine.subscribe(kick);
})();
