/* Indicador del ítem activo del menú: una pastilla guinda detrás de los enlaces que se desliza al nuevo
   ítem cuando header.js cambia aria-current (al bajar a "Información" o volver a "Inicio").
   Solo se anima transform: la pastilla son tres piezas (tapa izquierda, cuerpo y tapa derecha); las
   tapas se trasladan y el cuerpo se traslada y se estira con scaleX, así las puntas redondas nunca se
   deforman aunque los ítems midan distinto. El texto es blanco sobre el material y sobre el guinda,
   por eso basta con poner la pastilla debajo.
   Solo presentación: no cambia estados ni el comportamiento del menú (header.js y main.js siguen igual).
   Sin este módulo, el CSS pinta el ítem activo directo (css/header.css). */
(function () {
  'use strict';

  var util = window.BID && window.BID.util;
  var lista = document.getElementById('menu-list');
  var nav = lista ? lista.parentNode : null;
  var BASE = 100;   /* ancho de referencia del cuerpo en px (scaleX lo lleva al ancho real) */
  var indicador;
  var izq;
  var cuerpo;
  var der;
  var listo = false;

  if (!util || !lista || !nav || !window.MutationObserver || !lista.children.length) return;

  izq = util.el('span', { 'class': 'menu__indicador-tapa' });
  cuerpo = util.el('span', { 'class': 'menu__indicador-cuerpo' });
  der = util.el('span', { 'class': 'menu__indicador-tapa' });
  /* <li> porque vive dentro del <ul> del menú; aria-hidden lo deja fuera del conteo de ítems. */
  indicador = util.el('li', { 'class': 'menu__indicador', 'aria-hidden': 'true' }, [izq, cuerpo, der]);
  cuerpo.style.width = BASE + 'px';
  lista.insertBefore(indicador, lista.firstChild);
  nav.classList.add('has-indicador');

  /* Lee la caja del ítem activo (solo al cambiar de ítem, al redimensionar y al cargar la fuente). */
  function pintar() {
    var activo = lista.querySelector('[aria-current="true"]');
    var caja;
    var item;
    var x;
    var w;
    var h;
    if (!activo) {
      indicador.style.opacity = '0';
      return;
    }
    caja = lista.getBoundingClientRect();
    item = activo.getBoundingClientRect();
    h = item.height;
    if (!caja.width || !h) return;
    x = item.left - caja.left - lista.clientLeft;
    w = Math.max(item.width, h);
    indicador.style.opacity = '';
    izq.style.width = der.style.width = h + 'px';
    izq.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
    der.style.transform = 'translateX(' + (x + w - h).toFixed(1) + 'px)';
    cuerpo.style.transform = 'translateX(' + (x + h / 2).toFixed(1) + 'px) scaleX(' + ((w - h) / BASE).toFixed(4) + ')';
  }

  /* Sin animación: la primera vez y al redimensionar (no hay nada que "viaje"). */
  function pintarAlInstante() {
    indicador.classList.add('is-instant');
    pintar();
    void indicador.offsetWidth;
    indicador.classList.remove('is-instant');
  }

  new MutationObserver(function () {
    if (listo) pintar(); else pintarAlInstante();
  }).observe(lista, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });

  window.addEventListener('resize', pintarAlInstante);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pintarAlInstante);

  pintarAlInstante();
  listo = true;
})();
