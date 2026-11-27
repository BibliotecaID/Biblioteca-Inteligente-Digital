/* Banda "Edificios" de la hoja de información: una tarjeta vertical por edificio de data/edificios.js,
   con la foto de su vista (data/transiciones.js), nombre, semestres y flecha (o "Próximamente").
   Una tarjeta activa regresa al recorrido (final de la zona de pausa) y entra al edificio con
   machine.go('TRANSITION_IN', { edificio }): la misma entrada que usan los puntos.
   No toca la lógica de main.js, solo se engancha a BID.app. */
(function () {
  'use strict';

  var BID = window.BID;
  var DATA = window.BID_DATA || {};
  var seccion = document.getElementById('edificios');
  var rejilla = document.getElementById('edificios-grid');
  var tour = document.getElementById('recorrido');
  var util;
  var app;
  var turno = 0;
  var total = 0;

  if (!BID || !BID.app || !seccion || !rejilla || !tour) return;

  util = BID.util;
  app = BID.app;

  function fotoDe(edificio) {
    var vista = (DATA.vistas || {})[edificio.id];
    return vista ? BID.assets.url('imagenes', vista.still) : null;
  }

  /* Scroll donde el stage sigue fijo y la cámara ya está en la panorámica de los puntos. */
  function finDelRecorrido() {
    return tour.getBoundingClientRect().top + window.scrollY + tour.offsetHeight - app.stage.root.offsetHeight;
  }

  function cancelar() {
    turno += 1;
  }

  /* Si el usuario toma el scroll durante el viaje, se cancela la entrada. */
  window.addEventListener('wheel', cancelar, { passive: true });
  window.addEventListener('touchstart', cancelar, { passive: true });
  window.addEventListener('keydown', function (ev) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].indexOf(ev.key) !== -1) cancelar();
  });

  function abrir(edificio) {
    var miTurno = ++turno;
    var destino = finDelRecorrido();
    var limite = Date.now() + 2500;

    function entrar() {
      if (miTurno !== turno) return;
      if (app.machine.is('HOTSPOTS')) app.machine.go('TRANSITION_IN', { edificio: edificio });
    }

    function esperar() {
      if (miTurno !== turno) return;
      if (Math.abs(window.scrollY - destino) < 2 && app.machine.is('HOTSPOTS')) { entrar(); return; }
      if (Date.now() > limite) {
        window.scrollTo(0, destino);
        window.requestAnimationFrame(entrar);
        return;
      }
      window.requestAnimationFrame(esperar);
    }

    if (util.reducedMotion()) window.scrollTo(0, destino);
    else window.scrollTo({ top: destino, behavior: 'smooth' });
    window.requestAnimationFrame(esperar);
  }

  (DATA.edificios || []).forEach(function (edificio) {
    var detalle;
    var url;
    var hijos;
    var tarjeta;
    if (!edificio || !edificio.id) return;

    detalle = edificio.detalle || edificio.semestres || '';
    url = fotoDe(edificio);
    hijos = [
      url ? util.el('img', { 'class': 'ecard__img', 'src': url, 'alt': '', 'loading': 'lazy', 'decoding': 'async' }) : null,
      util.el('span', { 'class': 'ecard__scrim', 'aria-hidden': 'true' }),
      edificio.activo
        ? util.el('span', { 'class': 'ecard__go', 'aria-hidden': 'true' }, [util.el('span', { 'class': 'ico-flecha' })])
        : util.el('span', { 'class': 'ecard__soon', 'text': 'Próximamente' }),
      util.el('span', { 'class': 'ecard__body' }, [
        util.el('span', { 'class': 'ecard__name', 'text': edificio.etiqueta || '' }),
        detalle ? util.el('span', { 'class': 'ecard__meta', 'text': detalle }) : null
      ])
    ];

    if (edificio.activo) {
      tarjeta = util.el('button', { 'class': 'ecard', 'type': 'button', 'data-id': edificio.id }, hijos);
      tarjeta.addEventListener('click', function () { abrir(edificio); });
    } else {
      tarjeta = util.el('div', { 'class': 'ecard', 'data-id': edificio.id }, hijos);
    }

    rejilla.appendChild(util.el('li', { 'class': 'edificios__item' }, [tarjeta]));
    total += 1;
  });

  seccion.hidden = total === 0;
})();
