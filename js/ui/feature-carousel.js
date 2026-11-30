/* Carrusel 3D de características, al final de la hoja (antes del pie).
   Datos: caracteristicas.items de data/contenido.js ({ id, titulo, texto, imagen }).
   Cada tarjeta recibe --i (su lugar en el círculo) y el carrusel --n (cuántas son); la geometría vive en
   css/info.css (bloque "Características"). Gira solo con CSS; aquí solo:
     - se dibujan las tarjetas (sin innerHTML),
     - el giro corre únicamente mientras la sección está en pantalla (ahorra GPU en este equipo),
     - el botón Pausar / Reanudar (contenido que se mueve más de 5 s necesita pausa: WCAG 2.2.2).
   Con movimiento reducido el CSS lo vuelve una cuadrícula plana y el botón se oculta.
   Sin items, la sección queda oculta. */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};
  var DATA = window.BID_DATA || {};

  function conTexto(valor) {
    return typeof valor === 'string' && valor.trim().length > 0;
  }

  function tarjeta(item, indice) {
    var util = BID.util;
    var url = conTexto(item.imagen) ? BID.assets.url('imagenes', item.imagen) : null;
    var hijos = [];

    if (url) {
      var img = util.el('img', {
        'class': 'fcard__img', 'src': url, 'alt': '', 'loading': 'lazy', 'decoding': 'async', 'draggable': 'false'
      });
      /* encuadre: qué parte de la foto queda a la vista cuando no cabe completa (object-position). */
      if (conTexto(item.encuadre)) img.style.objectPosition = item.encuadre;
      hijos.push(img);
    }
    hijos.push(util.el('div', { 'class': 'fcard__body' }, [
      util.el('h3', { 'class': 'fcard__title', 'text': item.titulo }),
      conTexto(item.texto) ? util.el('p', { 'class': 'fcard__text', 'text': item.texto }) : null
    ]));

    var li = util.el('li', { 'class': 'fcard' + (url ? '' : ' fcard--sin-foto') }, hijos);
    li.style.setProperty('--i', String(indice));
    return li;
  }

  function iniciar() {
    var datos = (DATA.contenido && DATA.contenido.caracteristicas) || {};
    var items = (datos.items || []).filter(function (item) { return item && conTexto(item.titulo); });
    var seccion = document.getElementById('caracteristicas');
    var titulo = document.getElementById('caracteristicas-title');
    var lista = document.getElementById('caracteristicas-lista');
    var boton = document.getElementById('caracteristicas-pausa');
    var etiqueta = document.getElementById('caracteristicas-pausa-texto');
    var pausadoPorUsuario = false;
    var enPantalla = false;

    if (!seccion || !lista) return;
    if (!items.length) { seccion.hidden = true; return; }

    if (titulo && conTexto(datos.titulo)) titulo.textContent = datos.titulo;
    lista.style.setProperty('--n', String(items.length));
    items.forEach(function (item, i) { lista.appendChild(tarjeta(item, i)); });
    seccion.hidden = false;

    function aplicar() {
      seccion.classList.toggle('is-girando', enPantalla && !pausadoPorUsuario);
    }

    if (boton) {
      boton.addEventListener('click', function () {
        pausadoPorUsuario = !pausadoPorUsuario;
        boton.setAttribute('aria-pressed', pausadoPorUsuario ? 'true' : 'false');
        if (etiqueta) etiqueta.textContent = pausadoPorUsuario ? 'Reanudar' : 'Pausar';
        aplicar();
      });
    }

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entradas) {
        enPantalla = entradas[0].isIntersecting;
        aplicar();
      }, { threshold: 0 }).observe(seccion);
    } else {
      enPantalla = true;
      aplicar();
    }
  }

  iniciar();
})();
