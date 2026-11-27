/* Fila de tarjetas de edificios sobre la panorámica derecha (estado HOTSPOTS).
   Es la misma lista de data/edificios.js que los puntos, en formato legible: mini punto, nombre,
   semestres y flecha (o "Próximamente"). Una tarjeta activa entra al edificio igual que su punto:
   machine.go('TRANSITION_IN', { edificio }). No toca la lógica de main.js, solo se engancha a BID.app.
   Al pasar el cursor o enfocar una tarjeta se resalta su punto en la foto (clase is-hot). */
(function () {
  'use strict';

  var BID = window.BID;
  var DATA = window.BID_DATA || {};
  var root = document.getElementById('building-dock');
  var lista = document.getElementById('dock-list');
  var capaPuntos = document.getElementById('hotspots');
  var util;
  var app;
  var tarjetas = {};
  var visitado = null;
  var total = 0;

  if (!BID || !BID.app || !root || !lista) return;

  util = BID.util;
  app = BID.app;

  function punto(id) {
    var puntos = capaPuntos ? capaPuntos.querySelectorAll('.hotspot') : [];
    var i;
    for (i = 0; i < puntos.length; i++) {
      if (puntos[i].getAttribute('data-id') === id) return puntos[i];
    }
    return null;
  }

  (DATA.edificios || []).forEach(function (edificio) {
    var detalle;
    var boton;
    if (!edificio || !edificio.id) return;

    detalle = edificio.detalle || edificio.semestres || '';
    boton = util.el('button', {
      'class': 'dock__card',
      'type': 'button',
      'data-id': edificio.id,
      'aria-disabled': edificio.activo ? null : 'true'
    }, [
      /* Mini punto (mismo dibujo que el hotspot de la foto): dice qué tarjeta es qué punto. */
      util.el('span', { 'class': 'dock__pin', 'aria-hidden': 'true' }),
      util.el('span', { 'class': 'dock__text' }, [
        util.el('span', { 'class': 'dock__name', 'text': edificio.etiqueta || '' }),
        detalle ? util.el('span', { 'class': 'dock__meta', 'text': detalle }) : null
      ]),
      edificio.activo
        ? util.el('span', { 'class': 'dock__go', 'aria-hidden': 'true' }, [util.el('span', { 'class': 'ico-flecha' })])
        : util.el('span', { 'class': 'dock__soon', 'text': 'Próximamente' })
    ]);

    boton.addEventListener('click', function () {
      /* Durante una transición el estado ya no es HOTSPOTS: los clics repetidos se ignoran. */
      if (!edificio.activo || !app.machine.is('HOTSPOTS')) return;
      app.machine.go('TRANSITION_IN', { edificio: edificio });
    });

    function resaltar(si) {
      var p = punto(edificio.id);
      if (p) p.classList.toggle('is-hot', si);
      if (si && edificio.activo && edificio.transicionIda && app.transitions && app.transitions.preload) {
        app.transitions.preload(edificio.transicionIda);
      }
    }
    boton.addEventListener('pointerenter', function () { resaltar(true); });
    boton.addEventListener('pointerleave', function () { resaltar(false); });
    boton.addEventListener('focus', function () { resaltar(true); });
    boton.addEventListener('blur', function () { resaltar(false); });

    lista.appendChild(util.el('li', null, [boton]));
    tarjetas[edificio.id] = boton;
    total += 1;
  });

  if (!total) return;
  root.hidden = false;

  app.machine.on('TRANSITION_IN', {
    onEnter: function (payload) {
      visitado = payload && payload.edificio ? payload.edificio.id : null;
    }
  });

  app.machine.on('HOTSPOTS', {
    onEnter: function (payload, anterior) {
      var tarjeta = visitado ? tarjetas[visitado] : null;
      var enfocado = document.activeElement;
      root.inert = false;
      /* Al volver de un edificio: si main.js no devolvió el foco a un punto, va a la tarjeta del edificio. */
      if (anterior === 'TRANSITION_OUT' && tarjeta && !(enfocado && enfocado.classList && enfocado.classList.contains('hotspot'))) {
        try { tarjeta.focus({ preventScroll: true }); } catch (err) { /* sin foco programático */ }
      }
      visitado = null;
    },
    onExit: function () {
      root.inert = true;
      Object.keys(tarjetas).forEach(function (id) {
        var p = punto(id);
        if (p) p.classList.remove('is-hot');
      });
    }
  });

  if (app.machine.is('HOTSPOTS')) root.inert = false;
})();
