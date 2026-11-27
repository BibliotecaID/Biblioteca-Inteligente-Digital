/* Precarga de los videos de acercamiento.
   Al llegar por primera vez a la escena final (estado HOTSPOTS) pide preload="auto" para el video
   de ida de cada punto activo, así el clic arranca sin espera. Pasar el cursor por un punto ya
   adelantaba su video (js/ui/hotspots.js → onHover); esto cubre el resto.
   No se precarga antes para no competir con la lectura de los frames del recorrido.
   Con prefers-reduced-motion no se usan videos (fundido), así que no se descarga nada. */
(function () {
  'use strict';

  var BID = window.BID;
  var app = BID && BID.app;
  var hecho = false;

  if (!app || !app.machine || !app.transitions) return;

  function precargar() {
    var tm = app.transitions;
    if (hecho || BID.util.reducedMotion()) return;
    hecho = true;
    ((window.BID_DATA || {}).edificios || []).forEach(function (edificio) {
      if (edificio.activo && edificio.transicionIda && tm.isReady(edificio.transicionIda)) {
        tm.preload(edificio.transicionIda);
      }
    });
  }

  app.machine.on('HOTSPOTS', { onEnter: precargar });
  if (app.machine.is('HOTSPOTS')) precargar();
})();
