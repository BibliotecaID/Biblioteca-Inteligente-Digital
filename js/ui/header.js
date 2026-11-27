/* Encabezado: menú en pastilla generado desde BID.config.MENU (agregar un ítem = agregar un objeto).
   La visibilidad por estado (portada, intro, recorrido) se resuelve en CSS con html[data-state]. */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  BID.createHeader = function (opts) {
    opts = opts || {};

    var util = BID.util;
    var lista = document.getElementById('menu-list');
    var enlaces = {};

    (BID.config.MENU || []).forEach(function (item) {
      var enlace = util.el('a', {
        'class': 'menu__link',
        'href': '#' + (item.destino || 'recorrido'),
        'data-id': item.id,
        'text': item.etiqueta
      });
      enlace.addEventListener('click', function (ev) {
        ev.preventDefault();
        if (opts.onAction) opts.onAction(item);
      });
      lista.appendChild(util.el('li', null, [enlace]));
      enlaces[item.id] = enlace;
    });

    return {
      setActive: function (id) {
        Object.keys(enlaces).forEach(function (clave) {
          if (clave === id) enlaces[clave].setAttribute('aria-current', 'true');
          else enlaces[clave].removeAttribute('aria-current');
        });
      }
    };
  };
})();
