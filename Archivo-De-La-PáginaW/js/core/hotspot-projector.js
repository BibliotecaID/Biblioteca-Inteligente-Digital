/* Proyección de puntos: convierte coordenadas en % del medio (imagen o video) a píxeles del
   contenedor, compensando object-fit: cover, y al revés (para calibrar con ?debug=1).
     media: { w, h }  dimensiones naturales (naturalWidth/Height o videoWidth/Height)
     caja:  { w, h }  tamaño del contenedor en px
     pos:   { x, y }  object-position como fracción 0..1 (por defecto 0.5, 0.5) */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  function cover(media, caja, pos) {
    var escala = Math.max(caja.w / media.w, caja.h / media.h);
    var ancho = media.w * escala;
    var alto = media.h * escala;
    var px = pos && typeof pos.x === 'number' ? pos.x : 0.5;
    var py = pos && typeof pos.y === 'number' ? pos.y : 0.5;
    return {
      escala: escala,
      ancho: ancho,
      alto: alto,
      x: (caja.w - ancho) * px,
      y: (caja.h - alto) * py
    };
  }

  BID.hotspotProjector = {
    cover: cover,

    /* punto en % del medio → px del contenedor */
    project: function (punto, media, caja, pos) {
      var c = cover(media, caja, pos);
      var x = c.x + (punto.x / 100) * c.ancho;
      var y = c.y + (punto.y / 100) * c.alto;
      return { x: x, y: y, visible: x >= 0 && x <= caja.w && y >= 0 && y <= caja.h };
    },

    /* px del contenedor → % del medio */
    unproject: function (px, media, caja, pos) {
      var c = cover(media, caja, pos);
      return {
        x: ((px.x - c.x) / c.ancho) * 100,
        y: ((px.y - c.y) / c.alto) * 100
      };
    }
  };
})();
