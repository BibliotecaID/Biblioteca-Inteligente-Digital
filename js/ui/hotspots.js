/* Puntos sobre la escena final del recorrido (último frame). Se generan desde data/edificios.js
   (no son 4 fijos). Cada punto es un <button> enfocable con aria-label; la etiqueta visible
   (hotspot.etiqueta) aparece solo al pasar el cursor o enfocar. Un punto con activo:false todavía
   no abre nada: se activa cuando exista su video de acercamiento (data/transiciones.js).
   La posición es hotspot:{x,y} en % del frame; hotspot-projector.js la convierte a píxeles
   compensando el recorte de pantalla y se recalcula al redimensionar. */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  BID.createHotspots = function (opts) {
    var util = BID.util;
    var proyector = BID.hotspotProjector;
    var capa = document.getElementById('hotspots');
    var stage = opts.stage;
    var items = [];

    (opts.edificios || []).forEach(function (edificio) {
      var h = edificio.hotspot;
      var titulo;
      var boton;
      if (!h || typeof h.x !== 'number' || typeof h.y !== 'number') return;

      titulo = util.etiquetaEdificio(edificio);
      boton = util.el('button', {
        'class': 'hotspot' + (edificio.activo ? '' : ' hotspot--off'),
        'type': 'button',
        'data-id': edificio.id,
        'aria-label': edificio.activo ? titulo : titulo + '. Próximamente',
        'aria-disabled': edificio.activo ? null : 'true'
      }, [
        util.el('span', { 'class': 'hotspot__dot', 'aria-hidden': 'true' }),
        util.el('span', { 'class': 'hotspot__label', 'aria-hidden': 'true', 'text': h.etiqueta || titulo })
      ]);

      boton.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (!edificio.activo) return;
        if (opts.onActivate) opts.onActivate(edificio, boton);
      });

      function adelantar() {
        if (edificio.activo && opts.onHover) opts.onHover(edificio);
      }
      boton.addEventListener('pointerenter', adelantar);
      boton.addEventListener('focus', adelantar);

      capa.appendChild(boton);
      items.push({ edificio: edificio, boton: boton });
    });

    function layout() {
      var w = capa.clientWidth;
      var h = capa.clientHeight;
      var media;
      if (!w || !h) return;
      media = stage.getViewSize(stage.pauseView) || { w: w, h: h };
      items.forEach(function (item) {
        var pt = proyector.project(item.edificio.hotspot, media, { w: w, h: h });
        item.boton.style.transform = 'translate(' + pt.x.toFixed(1) + 'px, ' + pt.y.toFixed(1) + 'px)';
        item.boton.classList.toggle('hotspot--left', pt.x < w * 0.16);
        item.boton.classList.toggle('hotspot--right', pt.x > w * 0.84);
        item.boton.classList.toggle('hotspot--below', pt.y < h * 0.22);
      });
    }

    if (window.ResizeObserver) new ResizeObserver(layout).observe(capa);
    else window.addEventListener('resize', layout);

    capa.inert = true;
    layout();

    return {
      layout: layout,

      show: function () {
        layout();
        capa.inert = false;
        capa.classList.add('is-visible');
      },

      hide: function () {
        capa.inert = true;
        capa.classList.remove('is-visible');
      },

      count: function () { return items.length; }
    };
  };
})();
