/* =====================================================================================================
   ARRANQUE · BID.lab.iniciar(elemento)
   Une todo: textos del idioma, lienzo, módulos de interfaz, modos (Práctica / Aprender), guardado
   automático en el navegador y el circuito de ejemplo.
   Cada modo (y cada lección) guarda su propio circuito: al cambiar de modo no se pierde nada.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, C = LAB.circuito, U = LAB.util;
  var raiz, modo = 'practica', ranura = 'practica';

  function traducir() {
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-t]'), function (n) { n.textContent = LAB.t(n.getAttribute('data-t')); });
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-t-titulo]'), function (n) { var s = LAB.t(n.getAttribute('data-t-titulo')); n.title = s; n.setAttribute('aria-label', s); });
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-t-ph]'), function (n) { n.placeholder = LAB.t(n.getAttribute('data-t-ph')); });
    // los íconos dentro de botones con texto o etiqueta son decorativos
    Array.prototype.forEach.call(raiz.querySelectorAll('.lab-icono:not([aria-label])'), function (n) { n.setAttribute('aria-hidden', 'true'); });
  }

  /* ----------------------------------------------- ranuras ---------------------------------------- */
  var listo = false;   // hasta terminar el arranque no se guarda (evita pisar lo guardado con un lienzo vacío)
  function guardarRanura() { if (listo) LAB.almacen.guardar('circuito.' + ranura, C.exportar()); }
  var autoguardar = U.retrasar(guardarRanura, 700);

  function cargarRanura(nueva) {
    if (LAB.sim.activo) LAB.sim.detener();
    guardarRanura();
    ranura = nueva;
    var datos = LAB.almacen.leer('circuito.' + ranura, null);
    C.cargar(datos || { piezas: [], cables: [] });
    LAB.lienzo.render();
    setTimeout(function () { LAB.lienzo.ajustar(); }, 0);
  }

  /* ------------------------------------------------ modos ----------------------------------------- */
  LAB.cambiarModo = function (m) {
    if (m === modo) return;
    modo = m;
    raiz.setAttribute('data-modo', m);
    Array.prototype.forEach.call(raiz.querySelectorAll('.lab-modos [data-modo]'), function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-modo') === m)); });
    if (m === 'aprender') {
      var ult = LAB.almacen.leer('ultimaLeccion', null);
      LAB.abrirLeccion(ult, true);
      LAB.ui.mostrarPestana('leccion');
    } else {
      LAB.lecciones.motor.cerrar();
      cargarRanura('practica');
      LAB.ui.mostrarPestana('propiedades');
    }
    LAB.almacen.guardar('modo', m);
    LAB.emit('modo', m);
  };

  /** Abre una lección (o la lista si id es null) y carga su circuito guardado. */
  LAB.abrirLeccion = function (id, alEntrar) {
    if (modo !== 'aprender') { modo = 'aprender'; raiz.setAttribute('data-modo', 'aprender'); Array.prototype.forEach.call(raiz.querySelectorAll('.lab-modos [data-modo]'), function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-modo') === 'aprender')); }); }
    var l = id ? LAB.lecciones.motor.abrir(id) : (LAB.lecciones.motor.cerrar(), null);
    LAB.almacen.guardar('ultimaLeccion', l ? l.id : null);
    cargarRanura(l ? 'leccion.' + l.id : 'aprender');
    if (l) LAB.lecciones.motor.abrir(l.id);   // reinicia los pasos ya con su circuito cargado
    if (!alEntrar) LAB.ui.mostrarPestana('leccion');
  };

  /** Propiedades sugeridas por la lección actual para un tipo (p. ej. resistencia de 470 Ω). */
  LAB.propsLeccion = function (tipo) {
    var l = LAB.lecciones.motor && LAB.lecciones.motor.actual;
    return l && l.props && l.props[tipo] ? U.clonar(l.props[tipo]) : null;
  };

  /* ------------------------------------------------ ejemplo --------------------------------------- */
  // Pila de 9 V + resistencia de 470 Ω + LED rojo en una protoboard de 400 puntos.
  LAB.cargarEjemplo = function () {
    if (LAB.sim.activo) LAB.sim.detener();
    C.cargar({
      piezas: [
        { id: 'bb1', tipo: 'protoboard-400', x: 200, y: 0, rot: 0, props: { tamano: '400', rieles: 'continuo', numeros: true } },
        { id: 'bat1', tipo: 'pila-9v', x: 240, y: 10, rot: 0, props: {} },
        { id: 'r1', tipo: 'resistencia-1-4w', x: 330, y: 70, rot: 0, props: { ohms: 470 } },
        { id: 'led1', tipo: 'led-5mm', x: 320, y: 90, rot: 0, props: { color: 'rojo' } }
      ],
      cables: [
        { id: 'w1', a: { p: 'bb1', pin: 'rs+5' }, b: { p: 'bb1', pin: 'a15' }, puntos: [], color: '#d6332b' },
        { id: 'w2', a: { p: 'bb1', pin: 'a10' }, b: { p: 'bb1', pin: 'rs-4' }, puntos: [], color: '#24242a' }
      ]
    });
    C.confirmar('ejemplo');
    setTimeout(function () { LAB.lienzo.ajustar(); }, 0);
    LAB.ui.toast(LAB.t('ui.ejemploCargado'));
  };

  /* ------------------------------------------------ inicio ---------------------------------------- */
  LAB.iniciar = function (elemento) {
    raiz = LAB.raiz = elemento;
    if (!raiz || raiz._labListo) return;
    raiz._labListo = true;
    traducir();
    LAB.lienzo.iniciar(raiz);
    LAB.ui.barra.iniciar(raiz);
    LAB.ui.biblioteca.iniciar(raiz);
    LAB.ui.propiedades.iniciar(raiz);
    LAB.ui.avisos.iniciar(raiz);
    LAB.ui.ficha.iniciar(raiz);
    LAB.ui.serial.iniciar(raiz);
    LAB.ui.leccion.iniciar(raiz);
    LAB.ui.tutorial.iniciar(raiz);
    if (LAB.ui.editor) LAB.ui.editor.iniciar(raiz);

    LAB.on('doc', autoguardar);
    w.addEventListener('pagehide', guardarRanura);

    var m = LAB.almacen.leer('modo', 'practica');
    if (m === 'aprender') { LAB.cambiarModo('aprender'); }
    else {
      var datos = LAB.almacen.leer('circuito.practica', null);
      C.cargar(datos || { piezas: [], cables: [] });
      LAB.lienzo.render();
    }
    listo = true;
    // el lienzo necesita su tamaño real para encuadrar
    w.requestAnimationFrame(function () { LAB.lienzo.ajustar(); LAB.sim.recalcular(); LAB.ui.tutorial.quizas(); });
    LAB.emit('listo');
  };
})(window);
