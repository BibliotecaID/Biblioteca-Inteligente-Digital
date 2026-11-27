/* Aparición al entrar en pantalla: los bloques de la hoja suben y funden una sola vez.
   Marca con .reveal los elementos [data-reveal] y las tarjetas generadas (pasos, bloques, edificios)
   y les pone .is-in cuando entran. El aspecto vive en css/base.css (con movimiento reducido solo funde).
   Va al final de index.html para encontrar también lo que dibujan los otros módulos.
   Sin IntersectionObserver no hace nada: todo se ve desde el principio. */
(function () {
  'use strict';

  var nodos;
  var observador;

  if (!window.IntersectionObserver) return;

  nodos = document.querySelectorAll('[data-reveal], .hoja .paso, .hoja .bloque, .hoja .edificios__item');
  if (!nodos.length) return;

  observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      if (!entrada.isIntersecting) return;
      entrada.target.classList.add('is-in');
      observador.unobserve(entrada.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  Array.prototype.forEach.call(nodos, function (nodo) {
    var posicion = 0;
    var hermano = nodo;
    /* Escalonado corto entre hermanos (máximo 4 pasos) para que una fila no entre de golpe. */
    while ((hermano = hermano.previousElementSibling)) posicion += 1;
    nodo.classList.add('reveal');
    nodo.style.setProperty('--reveal-i', String(posicion % 4));
    observador.observe(nodo);
  });

  document.documentElement.classList.add('has-reveal');
})();
