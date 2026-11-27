/* Stage: el escenario sticky del recorrido.
   Capas (de abajo hacia arriba): 2 imágenes fijas para fundidos → frames del scroll → videos automáticos.
   - El progreso de scroll p∈[0,1] se suaviza con interpolación en un bucle rAF que solo corre
     mientras hay scroll; al soltar, la imagen queda en el frame exacto de esa posición.
   - Cada tramo 'scrub' de data/transiciones.js recorre una secuencia de frames (js/core/frame-sequence.js);
     después del último tramo empieza la zona de pausa: el último frame queda fijo y ahí viven los puntos.
   - La capa de frames solo se muestra con un frame ya a la vista; CROSSFADE_MS es solo imagen fija ⇄ frames.
   - Sin secuencia o con prefers-reduced-motion: fundido entre las imágenes fijas de origen y destino.
   - Mientras se visita un edificio (suspend) la capa de frames se oculta: debajo queda la misma imagen
     como vista de reposo y los videos de acercamiento (TransitionManager) trabajan sobre ella. */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  BID.createStage = function (opts) {
    opts = opts || {};

    var cfg = BID.config;
    var util = BID.util;
    var DATA = window.BID_DATA || {};
    var vistas = DATA.vistas || {};
    var secuencias = DATA.secuencias || {};

    var root = document.getElementById('stage');
    var tour = document.getElementById('recorrido');
    var scrubLayer = document.getElementById('stage-scrub');
    var statusEl = document.getElementById('stage-status');
    var capas = [document.getElementById('still-a'), document.getElementById('still-b')];

    var frente = 0;
    var vistaActual = null;
    var turnoVista = 0;
    var precargadas = {};
    var sinFrame = {};     // vistas cuyo frame de secuencia no existe: usan su foto fija

    var reducido = util.reducedMotion();

    var pObjetivo = 0;
    var pSuave = 0;
    var raf = 0;
    var ultimoTs = 0;
    var suspendido = false;
    var visible = -1;      // índice del tramo cuya capa de frames se ve; -1 = solo imagen fija
    var tourTop = 0;
    var tourTramo = 1;

    var segs = (DATA.transiciones || []).filter(function (t) {
      return t && t.type === 'scrub' && t.tramo && t.tramo.length === 2;
    }).map(function (t) {
      return { id: t.id, from: t.from, to: t.to, a: t.tramo[0], b: t.tramo[1], secuencia: t.secuencia, capa: null, frames: null };
    }).sort(function (x, y) { return x.a - y.a; });

    var pauseFrom = segs.length ? segs[segs.length - 1].b : 0;
    var pauseView = segs.length ? segs[segs.length - 1].to : 'panoramica-derecha';
    var firstView = segs.length ? segs[0].from : pauseView;

    /* --- Imágenes fijas ---------------------------------------------------------------------- */
    /* Una vista reposa sobre su frame de secuencia; si ese archivo no existe, sobre su foto fija. */
    function urlVista(vistaId) {
      var vista = vistas[vistaId];
      if (vista && sinFrame[vistaId]) return BID.assets.url('imagenes', vista.still);
      return BID.assets.vistaUrl(vistaId);
    }

    Object.keys(vistas).forEach(function (vistaId) {
      var url = urlVista(vistaId);
      var img;
      if (!url) {
        util.warn('Falta la imagen de la vista "' + vistaId + '": se usa un fondo neutro.');
        return;
      }
      img = new Image();
      img.decoding = 'async';
      img.onload = function () {
        if (opts.onMediaReady) opts.onMediaReady(vistaId);
      };
      img.onerror = function () {
        var foto = BID.assets.url('imagenes', vistas[vistaId].still);
        if (sinFrame[vistaId] || !vistas[vistaId].frame || !foto) return;
        sinFrame[vistaId] = true;
        img.src = foto;
        if (vistaActual === vistaId) {
          vistaActual = null;
          setView(vistaId, 0);
        }
      };
      img.src = url;
      precargadas[vistaId] = img;
    });

    /* Cambia la imagen de reposo. ms = 0 → corte directo; ms > 0 → la capa nueva funde encima. */
    function setView(vistaId, ms) {
      var turno;
      var url;
      var nueva;
      var vieja;
      if (vistaId === vistaActual) return Promise.resolve();
      turno = ++turnoVista;
      vistaActual = vistaId;
      url = urlVista(vistaId);
      nueva = capas[1 - frente];
      vieja = capas[frente];
      ms = ms || 0;

      return new Promise(function (resolve) {
        function intercambiar() {
          if (turno !== turnoVista) { resolve(); return; }
          nueva.style.transition = 'none';
          nueva.style.opacity = '0';
          nueva.style.zIndex = '2';
          vieja.style.zIndex = '1';
          void nueva.offsetWidth;
          nueva.style.transition = ms ? 'opacity ' + ms + 'ms ease' : 'none';
          nueva.style.opacity = '1';
          frente = 1 - frente;
          if (statusEl && vistas[vistaId]) statusEl.textContent = vistas[vistaId].nombre || '';
          if (!ms) {
            vieja.style.transition = 'none';
            vieja.style.opacity = '0';
            resolve();
            return;
          }
          window.setTimeout(function () {
            if (turno === turnoVista) {
              vieja.style.transition = 'none';
              vieja.style.opacity = '0';
            }
            resolve();
          }, ms);
        }

        if (!url) {
          nueva.removeAttribute('src');
          nueva.classList.add('is-placeholder');
          intercambiar();
          return;
        }
        nueva.classList.remove('is-placeholder');
        if (nueva.getAttribute('src') === url && nueva.complete) {
          /* Cancelación a mitad de un fundido: la capa de abajo ya muestra el destino,
             así que basta con desvanecer la de arriba desde su opacidad actual (sin salto). */
          if (ms && nueva.style.opacity === '1') {
            vieja.style.transition = 'opacity ' + ms + 'ms ease';
            vieja.style.opacity = '0';
            frente = 1 - frente;
            if (statusEl && vistas[vistaId]) statusEl.textContent = vistas[vistaId].nombre || '';
            window.setTimeout(resolve, ms);
            return;
          }
          intercambiar();
          return;
        }
        nueva.src = url;
        if (nueva.decode) nueva.decode().then(intercambiar, intercambiar);
        else { nueva.onload = intercambiar; nueva.onerror = intercambiar; }
      });
    }

    /* --- Frames del scroll: una capa (pila de <img>) por tramo ---------------------------------- */
    function usable(seg) {
      return !!(seg && seg.frames && !seg.frames.failed());
    }

    if (!reducido) {
      segs.forEach(function (seg) {
        var def = secuencias[seg.secuencia];
        var copia = { id: seg.secuencia };
        var capa;
        if (!def || !def.total) {
          util.warn('El tramo "' + seg.id + '" no tiene secuencia de frames: usa fundido entre imágenes.');
          return;
        }
        Object.keys(def).forEach(function (clave) { copia[clave] = def[clave]; });
        capa = util.el('div', { 'class': 'stage__frames', 'aria-hidden': 'true' });
        scrubLayer.appendChild(capa);
        seg.capa = capa;
        seg.frames = BID.createFrameSequence(copia, capa, kick);
      });
    }

    /* directo = sin fundido (entre dos capas, o al ocultar/mostrar sobre la misma imagen fija). */
    function mostrarSeg(siguiente, directo) {
      visible = siguiente;
      segs.forEach(function (seg, i) {
        if (!seg.capa) return;
        seg.capa.style.transition = directo ? 'none' : '';
        seg.capa.classList.toggle('is-visible', i === siguiente);
      });
      if (directo) {
        void root.offsetWidth;
        segs.forEach(function (seg) {
          if (seg.capa) seg.capa.style.transition = '';
        });
      }
    }

    /* Avance dentro de un tramo (0 a 1) para un progreso de scroll p. */
    function localEn(seg, p) {
      return seg.b > seg.a ? util.clamp((p - seg.a) / (seg.b - seg.a), 0, 1) : 1;
    }

    /* --- Progreso → imagen --------------------------------------------------------------------- */
    function render() {
      var p = pSuave;
      var idx = -1;
      var local = 0;
      var enPausa;
      var asentado = true;
      var seg;
      var quiero;
      var i;

      if (suspendido) return;

      for (i = 0; i < segs.length; i++) {
        seg = segs[i];
        if (i === 0 || p >= seg.a) {
          idx = i;
          local = localEn(seg, p);
        }
      }
      enPausa = segs.length === 0 || p >= pauseFrom - 0.0005;

      if (idx === -1) {
        setView(pauseView, 0);
      } else {
        seg = segs[idx];
        /* Cada secuencia recibe dónde va el scroll suavizado y dónde quedará (para adelantarse). */
        for (i = 0; i < segs.length; i++) {
          if (usable(segs[i])) segs[i].frames.setProgress(localEn(segs[i], p), localEn(segs[i], pObjetivo));
        }
        if (usable(seg)) {
          seg.frames.paint();
          asentado = seg.frames.settled();
        }
        /* En la zona de pausa la capa sigue visible con el último frame. Si aún no hay frame a la
           vista se conserva lo que ya se ve (imagen fija o la capa del tramo anterior). */
        quiero = usable(seg) && seg.frames.hasFrame() ? idx : usable(seg) ? visible : -1;
        if (quiero !== visible) mostrarSeg(quiero, visible !== -1 && quiero !== -1);
        setView(local < 0.5 ? seg.from : seg.to, visible !== -1 ? 0 : cfg.FADE_MS);
      }

      if (opts.onProgress) opts.onProgress(p, enPausa && asentado);
    }

    function tick(ts) {
      var dt = ultimoTs ? Math.min(64, ts - ultimoTs) : 16;
      var diferencia = pObjetivo - pSuave;
      raf = 0;
      ultimoTs = ts;
      if (reducido || Math.abs(diferencia) < 0.0002) pSuave = pObjetivo;
      else pSuave += diferencia * (1 - Math.exp(-dt / cfg.SCRUB_SMOOTHING_MS));
      render();
      if (!suspendido && pSuave !== pObjetivo) raf = window.requestAnimationFrame(tick);
      else ultimoTs = 0;
    }

    /* También lo llama la secuencia cuando cambia el frame visible. */
    function kick() {
      if (!raf) raf = window.requestAnimationFrame(tick);
    }

    function medir() {
      tourTop = tour.getBoundingClientRect().top + window.scrollY;
      tourTramo = Math.max(1, tour.offsetHeight - root.offsetHeight);
    }

    function leerProgreso() {
      if (!segs.length) return 1;
      return util.clamp((window.scrollY - tourTop) / tourTramo, 0, 1);
    }

    function alScroll() {
      pObjetivo = leerProgreso();
      kick();
    }

    function alRedimensionar() {
      medir();
      alScroll();
    }

    window.addEventListener('scroll', alScroll, { passive: true });
    window.addEventListener('resize', alRedimensionar);

    setView(firstView, 0);
    medir();

    return {
      root: root,
      pauseFrom: pauseFrom,
      pauseView: pauseView,
      firstView: firstView,
      setView: setView,

      currentView: function () { return vistaActual; },
      progress: function () { return pSuave; },

      /* Dimensiones naturales de la imagen de una vista (para proyectar los puntos). */
      getViewSize: function (vistaId) {
        var img = precargadas[vistaId];
        return img && img.naturalWidth ? { w: img.naturalWidth, h: img.naturalHeight } : null;
      },

      /* Mientras se visita un edificio el recorrido no toca la imagen y la capa de frames se oculta
         (debajo queda la vista de reposo, que es el mismo frame). */
      suspend: function () {
        suspendido = true;
        mostrarSeg(-1, true);
      },
      resume: function () {
        suspendido = false;
        medir();
        pObjetivo = leerProgreso();
        pSuave = pObjetivo;
        kick();
      },

      refresh: alRedimensionar,

      /* Si el usuario ya bajó hacia la información, regresa al final de la zona de pausa. */
      snapToPause: function () {
        var max;
        medir();
        max = tourTop + tourTramo;
        if (window.scrollY > max) window.scrollTo(0, max);
      },

      /* Para ?debug=1: frame que se ve en cada tramo ({ frame, pedido, total, leidos, errores, decodMs }). */
      frameInfo: function () {
        return segs.filter(usable).map(function (seg) { return seg.frames.info(); });
      }
    };
  };
})();
