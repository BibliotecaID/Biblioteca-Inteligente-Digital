/* Intro: portada a pantalla completa → 4 tiras verticales (clip-path: inset con radio) → reapertura.
   Las tres fases son estados (INTRO_COVER, INTRO_BOX, INTRO_REOPEN) y su aspecto vive en
   css/intro.css con html[data-state]. Este módulo solo pone la imagen en las 4 tiras, lista los
   destinos, ajusta el rótulo gigante al ancho, cablea los botones y avisa cuándo terminó la reapertura.
   Las tiras usan el mismo encuadre que el primer fotograma del recorrido (object-fit: cover, centro). */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  BID.createIntro = function (opts) {
    opts = opts || {};

    var cfg = BID.config;
    var util = BID.util;
    var DATA = window.BID_DATA || {};
    var root = document.getElementById('intro');
    var marco = document.getElementById('intro-frame');
    var imgs = Array.prototype.slice.call(marco.querySelectorAll('.intro__img'));
    var tiras = marco.querySelectorAll('.intro__strip');
    var ultimaTira = tiras.length ? tiras[tiras.length - 1] : marco;
    var img = imgs[0] || null;
    var miniatura = document.getElementById('intro-thumb');
    var rotulo = document.getElementById('intro-mega');
    var destinosEl = document.getElementById('intro-destinos');
    var iniciarBtn = document.getElementById('intro-start');
    var saltarBtn = document.getElementById('intro-skip');
    /* Misma imagen que el reposo del stage (el primer frame del recorrido): al quitar la intro no hay salto.
       Si ese frame no existe se usa la foto fija de la vista. */
    var vista = (DATA.vistas || {})[opts.vista] || null;
    var foto = vista ? BID.assets.url('imagenes', vista.still) : null;
    var url = BID.assets.vistaUrl(opts.vista);

    function conRespaldo(nodo) {
      nodo.addEventListener('error', function () {
        if (foto && nodo.getAttribute('src') !== foto) nodo.src = foto;
      });
      nodo.src = url;
    }

    if (url) {
      imgs.forEach(function (tira) {
        tira.addEventListener('load', function () { tira.classList.add('is-loaded'); });
        conRespaldo(tira);
      });
      if (miniatura) conRespaldo(miniatura);
    } else {
      imgs.forEach(function (tira) { tira.hidden = true; });
      if (miniatura) miniatura.hidden = true;
      marco.classList.add('is-placeholder');
    }

    /* Destinos apilados: las etiquetas de data/edificios.js (máximo 5 para no desbordar la columna). */
    if (destinosEl) {
      (DATA.edificios || []).slice(0, 5).forEach(function (edificio) {
        if (edificio && edificio.etiqueta) destinosEl.appendChild(util.el('li', { 'text': edificio.etiqueta }));
      });
      destinosEl.hidden = !destinosEl.children.length;
    }

    /* Rótulo gigante: ocupa el ancho de la ventana con cualquier fuente (la de Google o la del sistema). */
    function ajustarRotulo() {
      var caja = rotulo ? rotulo.parentNode : null;
      var ancho;
      var base;
      if (!caja || rotulo.hidden || root.hidden) return;
      caja.style.fontSize = '';
      ancho = rotulo.getBoundingClientRect().width;
      base = parseFloat(window.getComputedStyle(caja).fontSize);
      if (!ancho || !base) return;
      caja.style.fontSize = Math.min(base * (root.clientWidth * 0.94) / ancho, window.innerHeight * 0.46).toFixed(1) + 'px';
    }

    ajustarRotulo();
    window.addEventListener('resize', ajustarRotulo);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarRotulo);

    iniciarBtn.addEventListener('click', function () {
      if (opts.onStart) opts.onStart();
    });

    if (saltarBtn) {
      saltarBtn.hidden = !cfg.SKIP_INTRO_BUTTON;
      saltarBtn.addEventListener('click', function () {
        if (opts.onSkip) opts.onSkip();
      });
    }

    return {
      /* Llama a cb cuando la imagen de portada ya se ve (o no existe). Nunca espera más de 3 s. */
      whenReady: function (cb) {
        var hecho = false;
        function listo() {
          if (hecho) return;
          hecho = true;
          cb();
        }
        if (!url || !img || (img.complete && img.naturalWidth)) { listo(); return; }
        img.addEventListener('load', listo, { once: true });
        img.addEventListener('error', listo, { once: true });
        window.setTimeout(listo, 3000);
      },

      /* Resuelve cuando las tiras terminaron de juntarse a pantalla completa (la última es la que más tarda). */
      reopen: function (inmediato) {
        return new Promise(function (resolve) {
          var hecho = false;
          var reloj = 0;
          function fin(ev) {
            if (hecho) return;
            if (ev && (ev.target !== ultimaTira || ev.propertyName !== 'clip-path')) return;
            hecho = true;
            marco.removeEventListener('transitionend', fin);
            window.clearTimeout(reloj);
            resolve();
          }
          if (inmediato || util.reducedMotion()) { resolve(); return; }
          marco.addEventListener('transitionend', fin);
          reloj = window.setTimeout(function () { fin(null); }, cfg.INTRO_ANIM_MS + 400);
        });
      },

      remove: function () {
        root.hidden = true;
        window.removeEventListener('resize', ajustarRotulo);
      }
    };
  };
})();
