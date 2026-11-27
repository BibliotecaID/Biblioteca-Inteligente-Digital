/* Panel de edificio: subpágina que entra desde la derecha (y sale por la derecha).
   Todo se llena con el objeto del edificio (data/edificios.js):
   - explicacion vacía → no se muestra.
   - materias vacía → mensaje neutro; al agregar un objeto aparece su tarjeta sin tocar código.
   - "Comenzar" (pasillo al salón) queda oculto hasta que exista transicionSalon y su estado. */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  BID.createBuildingPanel = function (opts) {
    opts = opts || {};

    var util = BID.util;
    var panel = document.getElementById('building-panel');
    var hoja = panel.querySelector('.panel__sheet');
    var etiquetaEl = document.getElementById('panel-label');
    var tituloEl = document.getElementById('panel-title');
    var textoEl = document.getElementById('panel-text');
    var semestresEl = document.getElementById('panel-semestres');
    var listaEl = document.getElementById('panel-materias');
    var vacioEl = document.getElementById('panel-empty');
    var comenzarBtn = document.getElementById('panel-start');
    var actual = null;
    var relojCierre = 0;
    /* Materias desplegadas (id → true). Se conservan al ir a un tema y volver con "Volver a las materias";
       se olvidan al abrir otro edificio. */
    var desplegadas = {};
    var edificioDesplegado = null;

    function textoTemas(materia) {
      /* Materia que abre un módulo (data/modulos.js): su tarjeta dice qué es ("Laboratorio virtual"). */
      var modulo = materia.modulo && ((window.BID_DATA || {}).modulos || {})[materia.modulo];
      var n = materia.temas ? materia.temas.length : 0;
      if (modulo && modulo.etiqueta) return modulo.etiqueta;
      if (!n) return 'Temas próximamente';
      return n === 1 ? '1 tema' : n + ' temas';
    }

    /* 1 → "1.er semestre", 2 → "2.º semestre", 3 → "3.er semestre"… */
    function tituloSemestre(n) {
      return n + (n === 1 || n === 3 ? '.er' : '.º') + ' semestre';
    }

    /* Temas que se pueden abrir por sí mismos (materia SIN modulo cuyos temas traen modulo). */
    function temasAbribles(materia) {
      if (materia.modulo || !materia.temas || !opts.canOpenSubject) return [];
      return materia.temas.filter(function (t) { return t && t.modulo && opts.canOpenSubject(t); });
    }

    /* Tarjeta que se despliega: botón con aria-expanded y, debajo, la lista numerada de temas
       en el orden de data/edificios.js. Cada tema abre su módulo como si fuera una materia. */
    function tarjetaConTemas(materia, nivel, temas) {
      var abierta = !!desplegadas[materia.id];
      var idLista = 'temas-' + materia.id;
      /* El encabezado envuelve al botón (un botón solo admite texto en línea: por eso son <span>). */
      var boton = util.el('button', {
        'class': 'materia materia--temas',
        'type': 'button',
        'aria-expanded': abierta ? 'true' : 'false',
        'aria-controls': idLista
      }, [
        util.el('span', { 'class': 'materia__arrow', 'aria-hidden': 'true' }, [util.el('span', { 'class': 'ico-flecha ico-flecha--der' })]),
        util.el('span', { 'class': 'materia__name', 'text': materia.nombre || '' }),
        materia.descripcion ? util.el('span', { 'class': 'materia__desc', 'text': materia.descripcion }) : null,
        util.el('span', { 'class': 'materia__meta', 'text': textoTemas(materia) })
      ]);
      var titulo = util.el(nivel || 'h4', { 'class': 'materia-grupo__titulo' }, [boton]);
      var lista = util.el('ol', { 'class': 'temas', 'id': idLista }, temas.map(function (tema, i) {
        var enlace = util.el('a', { 'class': 'tema', 'href': '#' + tema.id }, [
          util.el('span', { 'class': 'tema__num', 'aria-hidden': 'true', 'text': String(i + 1) }),
          util.el('span', { 'class': 'tema__nombre', 'text': tema.nombre || '' }),
          util.el('span', { 'class': 'tema__arrow', 'aria-hidden': 'true' }, [util.el('span', { 'class': 'ico-flecha' })])
        ]);
        enlace.addEventListener('click', function (ev) {
          ev.preventDefault();
          if (opts.onOpenSubject) opts.onOpenSubject(tema, actual);
        });
        return util.el('li', null, [enlace]);
      }));
      lista.hidden = !abierta;
      boton.addEventListener('click', function () {
        var abrir = boton.getAttribute('aria-expanded') !== 'true';
        boton.setAttribute('aria-expanded', abrir ? 'true' : 'false');
        lista.hidden = !abrir;
        if (abrir) desplegadas[materia.id] = true;
        else delete desplegadas[materia.id];
      });
      return util.el('li', { 'class': 'materia-grupo' }, [titulo, lista]);
    }

    /* nivel: 'h4' en la lista única (hangar); 'h5' dentro de una sección de semestre (que ya es h4). */
    function tarjeta(materia, nivel) {
      var temas = temasAbribles(materia);
      if (temas.length) return tarjetaConTemas(materia, nivel, temas);
      var enlazable = opts.canOpenSubject ? opts.canOpenSubject(materia) : false;
      var cuerpo = [
        util.el('span', { 'class': 'materia__arrow', 'aria-hidden': 'true' }, [util.el('span', { 'class': 'ico-flecha' })]),
        util.el(nivel || 'h4', { 'class': 'materia__name', 'text': materia.nombre || '' }),
        materia.descripcion ? util.el('p', { 'class': 'materia__desc', 'text': materia.descripcion }) : null,
        util.el('p', { 'class': 'materia__meta', 'text': textoTemas(materia) })
      ];
      var nodo;
      if (enlazable) {
        nodo = util.el('a', { 'class': 'materia', 'href': '#' + materia.id }, cuerpo);
        nodo.addEventListener('click', function (ev) {
          ev.preventDefault();
          if (opts.onOpenSubject) opts.onOpenSubject(materia, actual);
        });
      } else {
        nodo = util.el('article', { 'class': 'materia' }, cuerpo);
      }
      return util.el('li', null, [nodo]);
    }

    function llenar(edificio) {
      var materias = edificio.materias || [];
      var detalle = edificio.detalle || edificio.semestres || '';

      etiquetaEl.textContent = detalle;
      etiquetaEl.hidden = !detalle;
      tituloEl.textContent = edificio.etiqueta || '';

      textoEl.textContent = edificio.explicacion || '';
      textoEl.hidden = !(edificio.explicacion && edificio.explicacion.trim());

      materias = materias.filter(Boolean);
      var semestres = edificio.semestresPanel || [];
      listaEl.textContent = '';
      semestresEl.textContent = '';

      if (semestres.length) {
        /* Una sección por semestre; las materias van a la sección de su campo "semestre". */
        semestres.forEach(function (n) {
          var propias = materias.filter(function (m) { return m.semestre === n; });
          var contenido = propias.length
            ? util.el('ul', { 'class': 'materias' }, propias.map(function (m) { return tarjeta(m, 'h5'); }))
            : util.el('p', { 'class': 'semestre__vacio', 'text': 'Próximamente' });
          semestresEl.appendChild(util.el('section', { 'class': 'semestre' }, [
            util.el('h4', { 'class': 'semestre__titulo', 'text': tituloSemestre(n) }),
            contenido
          ]));
        });
        /* Materia sin semestre válido: no se pierde, va en la lista única debajo de las secciones. */
        materias.forEach(function (m) {
          if (semestres.indexOf(m.semestre) === -1) listaEl.appendChild(tarjeta(m));
        });
        semestresEl.hidden = false;
        listaEl.hidden = listaEl.childElementCount === 0;
        vacioEl.hidden = true;
      } else {
        materias.forEach(function (materia) {
          listaEl.appendChild(tarjeta(materia));
        });
        semestresEl.hidden = true;
        listaEl.hidden = materias.length === 0;
        vacioEl.hidden = materias.length !== 0;
      }

      comenzarBtn.hidden = !(edificio.transicionSalon && opts.canStart && opts.canStart(edificio));
    }

    comenzarBtn.addEventListener('click', function () {
      if (actual && opts.onStart) opts.onStart(actual);
    });

    return {
      open: function (edificio) {
        window.clearTimeout(relojCierre);
        actual = edificio;
        if (!edificio || edificio.id !== edificioDesplegado) desplegadas = {};
        edificioDesplegado = edificio ? edificio.id : null;
        llenar(edificio);
        panel.hidden = false;
        panel.inert = false;
        hoja.scrollTop = 0;
        void panel.offsetWidth;
        panel.classList.add('is-open');
      },

      close: function () {
        panel.classList.remove('is-open');
        panel.inert = true;
        window.clearTimeout(relojCierre);
        relojCierre = window.setTimeout(function () {
          if (!panel.classList.contains('is-open')) panel.hidden = true;
        }, 600);
        actual = null;
      },

      current: function () { return actual; }
    };
  };
})();
