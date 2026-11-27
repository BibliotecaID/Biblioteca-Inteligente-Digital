/* Visor de guías de materia (materias/*.html) dentro de la Biblioteca.
   Da de alta en BID.modulos cada módulo de data/modulos.js que tenga "pagina". La primera vez que se abre,
   pone la guía en el <iframe class="guia__marco"> de su bloque en index.html (así el recorrido no carga
   las guías al arrancar). Lo carga js/ui/subject-module.js; si se carga otra vez para otra guía, vuelve a
   dar de alta lo mismo sin efecto. Las guías son HTML independientes: también abren solas con doble clic. */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};
  var defs = (window.BID_DATA || {}).modulos || {};

  if (!BID.modulos) return;

  Object.keys(defs).forEach(function (id) {
    var def = defs[id];
    if (!def || !def.pagina) return;

    /* data-cargas del marco: la 1.ª carga es la guía; más de una = se navegó dentro del marco (p. ej. al escape
       room de escape-rooms/, que no tiene enlace de regreso). En file:// no se puede leer la URL del marco, por
       eso se cuentan. El contador vive en el marco porque este archivo se vuelve a cargar con cada guía. */
    BID.modulos.registrar(id, {
      iniciar: function (cont, info) {
        var marco = cont.querySelector('.guia__marco');
        if (!marco || marco.getAttribute('src')) return;
        marco.setAttribute('data-cargas', '0');
        marco.addEventListener('load', function () {
          marco.setAttribute('data-cargas', String(+marco.getAttribute('data-cargas') + 1));
        });
        marco.src = encodeURI(info.carpeta + def.pagina);
      },
      cerrar: function (cont, info) {
        /* Al salir desde el escape room, la próxima vez la materia abre otra vez en su guía. */
        var marco = cont.querySelector('.guia__marco');
        if (!marco || +marco.getAttribute('data-cargas') <= 1) return;
        marco.setAttribute('data-cargas', '0');
        marco.src = encodeURI(info.carpeta + def.pagina);
      },
      abrir: function (cont) {
        /* El foco va a "Volver"; dentro de la guía se navega con Tab. */
        var volver = cont.querySelector('[data-modulo-volver]');
        if (volver) {
          try { volver.focus({ preventScroll: true }); } catch (err) { /* sin foco programático */ }
        }
      }
    });
  });
})();
