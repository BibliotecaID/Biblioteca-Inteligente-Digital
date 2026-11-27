/* Sección de información: se dibuja completa desde data/contenido.js.
   - informacion.vista → imagen de "Acerca" (una vista de data/transiciones.js); sin ella, una sola columna.
   - índice → un enlace por sección con contenido.
   - estilo 'paso' → tarjeta numerada (01, 02, 03…).
   - resto        → bloque con texto o con items { subtitulo, texto | lista }.
   - Una sección sin contenido no se dibuja (ni deja hueco). */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  function conTexto(valor) {
    return typeof valor === 'string' && valor.trim().length > 0;
  }

  function itemConContenido(item) {
    return !!item && (conTexto(item.texto) || (item.lista && item.lista.length > 0));
  }

  function tieneContenido(seccion) {
    if (!seccion) return false;
    if (conTexto(seccion.texto)) return true;
    return !!(seccion.items && seccion.items.some(itemConContenido));
  }

  BID.renderInfo = function (contenido) {
    var util = BID.util;
    var info = (contenido && contenido.informacion) || {};
    var secciones = ((contenido && contenido.secciones) || []).filter(tieneContenido);
    var etiquetaEl = document.getElementById('info-label');
    var tituloEl = document.getElementById('info-title');
    var pasosEl = document.getElementById('info-pasos');
    var bloquesEl = document.getElementById('info-bloques');
    var vacioEl = document.getElementById('info-empty');
    var acercaEl = document.getElementById('info-acerca');
    var mediaEl = document.getElementById('info-media');
    var mediaImg = document.getElementById('info-media-img');
    var indiceEl = document.getElementById('info-indice');
    var vista = info.vista ? ((window.BID_DATA || {}).vistas || {})[info.vista] : null;
    var mediaUrl = vista ? BID.assets.url('imagenes', vista.still) : null;
    var numero = 0;
    var pasos = 0;
    var bloques = 0;

    if (etiquetaEl && conTexto(info.etiqueta)) etiquetaEl.textContent = info.etiqueta;
    if (tituloEl && conTexto(info.titulo)) tituloEl.textContent = info.titulo;

    /* Imagen de "Acerca": una vista de data/transiciones.js (informacion.vista). Sin imagen, una columna. */
    if (mediaEl && mediaImg && mediaUrl) {
      mediaImg.src = mediaUrl;
      mediaImg.alt = vista.nombre || '';
      mediaEl.hidden = false;
    } else if (acercaEl) {
      acercaEl.classList.add('acerca--solo');
    }

    /* Índice: un enlace por sección con contenido; baja suave hasta su tarjeta. */
    function enlaceIndice(seccion) {
      var enlace = util.el('a', { 'class': 'indice__link', 'href': '#info-' + seccion.id, 'text': seccion.titulo || '' });
      enlace.addEventListener('click', function (ev) {
        var destino = document.getElementById('info-' + seccion.id);
        if (!destino) return;
        ev.preventDefault();
        destino.scrollIntoView({ behavior: util.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
      });
      return util.el('li', null, [enlace]);
    }

    if (indiceEl) {
      secciones.forEach(function (seccion) {
        if (conTexto(seccion.titulo)) indiceEl.appendChild(enlaceIndice(seccion));
      });
      indiceEl.hidden = indiceEl.children.length < 2;
    }

    function cuerpo(seccion, claseBase) {
      var nodos = [];
      if (conTexto(seccion.texto)) {
        nodos.push(util.el('p', { 'class': claseBase + '__text', 'text': seccion.texto }));
      }
      (seccion.items || []).filter(itemConContenido).forEach(function (item) {
        var hijos = [];
        if (conTexto(item.subtitulo)) hijos.push(util.el('h4', { 'class': claseBase + '__sub', 'text': item.subtitulo }));
        if (conTexto(item.texto)) hijos.push(util.el('p', { 'class': claseBase + '__text', 'text': item.texto }));
        if (item.lista && item.lista.length) {
          hijos.push(util.el('ul', { 'class': 'chips' }, item.lista.map(function (entrada) {
            return util.el('li', { 'class': 'chips__item', 'text': entrada });
          })));
        }
        nodos.push(util.el('div', { 'class': claseBase + '__item' }, hijos));
      });
      return nodos;
    }

    secciones.forEach(function (seccion) {
      var hijos;
      if (seccion.estilo === 'paso') {
        numero += 1;
        hijos = [
          util.el('span', { 'class': 'paso__num', 'aria-hidden': 'true', 'text': (numero < 10 ? '0' : '') + numero }),
          util.el('h3', { 'class': 'paso__title', 'text': seccion.titulo || '' })
        ].concat(cuerpo(seccion, 'paso'));
        pasosEl.appendChild(util.el('li', { 'class': 'paso', 'id': 'info-' + seccion.id }, hijos));
        pasos += 1;
      } else {
        hijos = [util.el('h3', { 'class': 'bloque__title', 'text': seccion.titulo || '' })].concat(cuerpo(seccion, 'bloque'));
        bloquesEl.appendChild(util.el('article', { 'class': 'bloque', 'id': 'info-' + seccion.id }, hijos));
        bloques += 1;
      }
    });

    pasosEl.hidden = pasos === 0;
    bloquesEl.hidden = bloques === 0;
    if (vacioEl) vacioEl.hidden = pasos + bloques > 0;

    return { pasos: pasos, bloques: bloques };
  };
})();
