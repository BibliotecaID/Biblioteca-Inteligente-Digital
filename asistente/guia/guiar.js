/* guiarA(ubicacion_id): lleva al visitante a un punto (hotspot) o a una sección de la página.
   Hoy: baja a la escena final y resalta el punto (o lo abre, según config.GUIA_MODO), o baja a la sección y
   la resalta. Mañana SCAAAM la reemplaza sin tocar nada más:
       BID.asistente.guia.reemplazar(function (ubicacion, opciones) { …animación… return Promise; });
   La función recibe la ubicación completa de asistente/datos/ubicaciones.js y debe devolver una Promise
   (true = llegó). Nadie más llama a la animación: la ventanilla solo llama a guiarA().
   No cambia la lógica del recorrido: usa la máquina de estados (BID.app.machine) y los mismos botones. */
(function () {
  'use strict';

  var A = window.BID.asistente;
  var EN_INTRO = ['INTRO_COVER', 'INTRO_BOX'];
  var EN_EDIFICIO = ['TRANSITION_IN', 'BUILDING_PANEL'];

  function app() { return window.BID && window.BID.app; }

  /* Espera (sin requestAnimationFrame: funciona aunque la pestaña esté en segundo plano). */
  function esperar(condicion, ms) {
    var limite = Date.now() + ms;
    return new Promise(function (resolve) {
      (function revisar() {
        if (condicion()) resolve(true);
        else if (Date.now() > limite) resolve(false);
        else window.setTimeout(revisar, 80);
      })();
    });
  }

  function estadoEs(lista) {
    var m = app() && app().machine;
    return !!m && lista.indexOf(m.current()) !== -1;
  }

  function suave() {
    return BID.util && BID.util.reducedMotion() ? 'auto' : 'smooth';
  }

  /* Sale de la intro o del edificio abierto, como lo haría el visitante (mismos caminos que ya existen). */
  function prepararPagina() {
    var m = app().machine;
    var cerrar = document.getElementById('building-close');
    if (estadoEs(EN_INTRO)) m.go('INTRO_REOPEN', { inmediato: true });
    if (estadoEs(EN_EDIFICIO) && cerrar) cerrar.click();
    return esperar(function () {
      return !estadoEs(EN_INTRO) && !estadoEs(EN_EDIFICIO) && !estadoEs(['INTRO_REOPEN', 'TRANSITION_OUT']);
    }, A.config.GUIA_ESPERA_MAX_MS);
  }

  function resaltar(el) {
    if (!el) return;
    el.classList.add('is-hot', 'is-guiado');
    window.setTimeout(function () { el.classList.remove('is-hot', 'is-guiado'); }, A.config.GUIA_RESALTE_MS);
  }

  function enfocar(el) {
    if (!el) return;
    if (!el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT)$/.test(el.tagName)) el.setAttribute('tabindex', '-1');
    try { el.focus({ preventScroll: true }); } catch (err) { /* sin foco */ }
  }

  /* ¿Ya está abierto ese edificio? (el panel muestra su nombre) */
  function edificioAbierto(hotspotId) {
    var edificio = ((window.BID_DATA || {}).edificios || []).filter(function (e) { return e.id === hotspotId; })[0];
    var titulo = document.getElementById('panel-title');
    return !!edificio && estadoEs(['BUILDING_PANEL']) && titulo && titulo.textContent.indexOf(edificio.etiqueta) === 0;
  }

  function aPunto(u) {
    var m = app().machine;
    if (edificioAbierto(u.destino.hotspot)) {
      enfocar(document.getElementById('panel-title'));
      return Promise.resolve(true);
    }
    return prepararPagina().then(function () {
      var tour = document.getElementById('recorrido');
      var raiz = app().stage.root;
      var arriba = tour.getBoundingClientRect().top + window.scrollY;
      /* final del recorrido = escena con los puntos (salto directo: no decodifica cientos de frames) */
      window.scrollTo({ top: arriba + tour.offsetHeight - raiz.offsetHeight, behavior: 'auto' });
      return esperar(function () { return m.is('HOTSPOTS'); }, A.config.GUIA_ESPERA_MAX_MS);
    }).then(function (llego) {
      var punto = document.querySelector(u.selector);
      if (!punto) return false;
      if (A.config.GUIA_MODO === 'abrir' && llego) { punto.click(); return true; }
      resaltar(punto);
      enfocar(punto);
      return llego;
    });
  }

  function aSeccion(u) {
    return prepararPagina().then(function () {
      var el = document.querySelector(u.selector);
      var respaldo = u.respaldo ? A.buscador.estado.ubicaciones[u.respaldo] : null;
      if ((!el || el.hidden || !el.offsetParent) && respaldo) el = document.querySelector(respaldo.selector);
      if (!el) return false;
      el.scrollIntoView({ behavior: suave(), block: 'start' });
      resaltar(el);
      enfocar(el);
      return true;
    });
  }

  function porDefecto(u) {
    if (!app()) return Promise.resolve(false);
    if (estadoEs(['SUBJECT_MODULE'])) return Promise.resolve(false);
    return u.tipo === 'hotspot' ? aPunto(u) : aSeccion(u);
  }

  var actual = porDefecto;

  A.guia = {
    porDefecto: porDefecto,
    /* SCAAAM: BID.asistente.guia.reemplazar(fn). Llamar sin fn regresa al comportamiento de hoy. */
    reemplazar: function (fn) { actual = typeof fn === 'function' ? fn : porDefecto; }
  };

  /* Pública. Devuelve una Promise: true si llegó, false si la ubicación no existe o no se pudo. */
  A.guiarA = function (ubicacionId, opciones) {
    return A.cargar().then(function () {
      var u = A.buscador.estado.ubicaciones[ubicacionId];
      if (!u) {
        if (window.console) console.warn('[Asistente] guiarA: no existe la ubicación "' + ubicacionId + '"');
        return false;
      }
      return Promise.resolve(actual(u, opciones || {})).then(function (r) { return !!r; }, function () { return false; });
    });
  };
  window.guiarA = A.guiarA;
})();
