/* TransitionManager: registro declarativo (data/transiciones.js) + reproducción cancelable.
   - play(id) devuelve una Promise que SIEMPRE resuelve (nunca lanza):
       { id, completed, aborted, mode: 'video' | 'fade' | 'none' }
   - Un video está listo si su nombre base aparece en data/assets.js; si no, se hace un fundido
     entre el still de origen y el de destino.
   - Solo corre una transición a la vez; cancel() la aborta (AbortController) sin trabar nada.
   - Cada transición es una pieza independiente con su propio <video> (preload="metadata"). */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  BID.createTransitionManager = function (opts) {
    var cfg = BID.config;
    var util = BID.util;
    var stage = opts.stage;
    var capa = opts.capa;
    var porId = {};
    var videos = {};
    var enCurso = null;

    (opts.lista || []).forEach(function (tr) {
      if (tr && tr.id != null) porId[tr.id] = tr;
    });

    function get(id) {
      return porId[id] || null;
    }

    function isReady(id) {
      var tr = porId[id];
      return !!(tr && BID.assets.has('videos', tr.src));
    }

    function ensureVideo(id) {
      var tr = porId[id];
      var url;
      var v;
      if (videos[id]) return videos[id];
      if (!tr || !capa) return null;
      url = BID.assets.url('videos', tr.src);
      if (!url) return null;
      v = document.createElement('video');
      v.className = 'stage__auto';
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('aria-hidden', 'true');
      v.setAttribute('data-transicion', id);
      v.tabIndex = -1;
      v.preload = 'metadata';
      v.src = url;
      capa.appendChild(v);
      videos[id] = v;
      return v;
    }

    /* Se llama al pasar el cursor por un punto: adelanta la carga del video de ida. */
    function preload(id) {
      var v = ensureVideo(id);
      if (v && v.preload !== 'auto') {
        v.preload = 'auto';
        if (v.readyState < 2) v.load();
      }
    }

    function cancel() {
      var corrida = enCurso;
      if (corrida) {
        enCurso = null;
        corrida.controller.abort();
      }
    }

    /* options: { to: vista de respaldo si el id no está registrado, fadeMs: duración del fundido,
                  onNearEnd: fn que se llama UNA vez cuando al video le quedan nearEndMs (tiempo real,
                  ya con la velocidad aplicada). Solo con video; con fundido no se llama. } */
    function play(id, options) {
      var tr = porId[id] || null;
      var destino;
      var fadeMs;
      var controller;
      var signal;
      var corrida;

      options = options || {};
      cancel();

      destino = tr ? tr.to : options.to;
      fadeMs = options.fadeMs != null ? options.fadeMs : cfg.FADE_MS;
      controller = new AbortController();
      signal = controller.signal;
      corrida = { id: id, controller: controller };
      enCurso = corrida;

      return new Promise(function (resolve) {
        function terminar(resultado) {
          if (enCurso === corrida) enCurso = null;
          resultado.id = id;
          resolve(resultado);
        }

        function fundido() {
          var abortado = false;
          function alAbortar() {
            abortado = true;
            terminar({ completed: false, aborted: true, mode: 'fade' });
          }
          if (!destino) {
            terminar({ completed: false, aborted: false, mode: 'none' });
            return;
          }
          if (signal.aborted) {
            terminar({ completed: false, aborted: true, mode: 'fade' });
            return;
          }
          signal.addEventListener('abort', alAbortar, { once: true });
          stage.setView(destino, fadeMs).then(function () {
            if (abortado) return;
            signal.removeEventListener('abort', alAbortar);
            terminar({ completed: true, aborted: false, mode: 'fade' });
          });
        }

        function conVideo(v) {
          var hecho = false;
          var avisado = !options.onNearEnd;
          var reloj = 0;
          var promesa;

          /* Aviso de "casi termina" (p. ej. para abrir el panel antes del último fotograma). */
          function revisarCasiFin() {
            var restanteMs;
            if (avisado || hecho || !isFinite(v.duration)) return;
            restanteMs = (v.duration - v.currentTime) / (v.playbackRate || 1) * 1000;
            if (restanteMs > (options.nearEndMs || 0)) return;
            avisado = true;
            v.removeEventListener('timeupdate', revisarCasiFin);
            options.onNearEnd();
          }

          function limpiar() {
            window.clearTimeout(reloj);
            v.removeEventListener('timeupdate', revisarCasiFin);
            v.removeEventListener('playing', alReproducir);
            v.removeEventListener('ended', alTerminar);
            v.removeEventListener('error', aFundido);
            signal.removeEventListener('abort', alAbortar);
          }

          function detener() {
            try { v.pause(); } catch (err) { /* nada que detener */ }
            v.classList.remove('is-visible');
          }

          function alAbortar() {
            if (hecho) return;
            hecho = true;
            limpiar();
            detener();
            terminar({ completed: false, aborted: true, mode: 'video' });
          }

          /* El video no arrancó (error, bloqueo o tardó demasiado): se resuelve con fundido. */
          function aFundido() {
            if (hecho) return;
            hecho = true;
            limpiar();
            detener();
            fundido();
          }

          /* El still de origen hace de poster hasta que el video pinta su primer frame.
             'playing' puede llegar antes de que ese frame esté en pantalla: con
             requestVideoFrameCallback la capa aparece justo cuando ya hay imagen (sin destello negro). */
          function alReproducir() {
            window.clearTimeout(reloj);
            if (v.requestVideoFrameCallback) {
              v.requestVideoFrameCallback(function () {
                if (!hecho) v.classList.add('is-visible');
              });
            } else {
              v.classList.add('is-visible');
            }
          }

          function alTerminar() {
            if (hecho) return;
            hecho = true;
            limpiar();
            stage.setView(destino, 0).then(function () {
              v.classList.remove('is-visible');
              return util.wait(cfg.CROSSFADE_MS);
            }).then(function () {
              terminar({ completed: true, aborted: false, mode: 'video' });
            });
          }

          signal.addEventListener('abort', alAbortar);
          v.addEventListener('playing', alReproducir);
          v.addEventListener('ended', alTerminar);
          v.addEventListener('error', aFundido);
          if (!avisado) v.addEventListener('timeupdate', revisarCasiFin);
          reloj = window.setTimeout(aFundido, cfg.VIDEO_READY_TIMEOUT_MS);

          v.preload = 'auto';
          /* Velocidad: la de la transición ("velocidad") o la general (VIDEO_PLAYBACK_RATE). */
          v.defaultPlaybackRate = v.playbackRate = tr.velocidad > 0 ? tr.velocidad : (cfg.VIDEO_PLAYBACK_RATE > 0 ? cfg.VIDEO_PLAYBACK_RATE : 1);
          if (v.readyState >= 1) {
            try { v.currentTime = 0; } catch (err) { /* empieza donde esté */ }
          }
          promesa = v.play();
          if (promesa && promesa.catch) promesa.catch(aFundido);
        }

        var v;
        if (!tr) util.warn('Transición no registrada: "' + id + '". Se usa fundido.');
        if (signal.aborted) {
          terminar({ completed: false, aborted: true, mode: 'none' });
          return;
        }
        v = tr && isReady(id) && !util.reducedMotion() ? ensureVideo(id) : null;
        if (v) conVideo(v); else fundido();
      });
    }

    /* Todas las transiciones automáticas que ya tienen video quedan con preload="metadata". */
    Object.keys(porId).forEach(function (id) {
      if (porId[id].type === 'auto' && isReady(id)) ensureVideo(id);
    });

    return {
      get: get,
      isReady: isReady,
      preload: preload,
      play: play,
      cancel: cancel,
      isPlaying: function () { return enCurso !== null; },
      list: function () { return Object.keys(porId).map(function (id) { return porId[id]; }); }
    };
  };
})();
