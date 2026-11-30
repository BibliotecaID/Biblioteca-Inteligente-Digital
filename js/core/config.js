/* Configuración, feature flags y utilidades compartidas. Crea el namespace global BID.
   Sin ES modules ni fetch: todo funciona abriendo index.html con doble clic (file://). */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};
  var DATA = window.BID_DATA = window.BID_DATA || {};

  var config = {
    /* --- Feature flags ------------------------------------------------------------------ */
    SKIP_INTRO_BUTTON: false,   // muestra el botón "Saltar intro"
    SCROLL_LENGTH_VH: 600,      // altura del recorrido en dvh: más alto = más scroll por frame (avance más fino)
    INTRO_AUTO_DELAY_MS: 1500,  // espera antes de reducir la portada a recuadro
    CROSSFADE_MS: 150,          // fundido entre imagen fija y frames o video (nunca entre dos frames)
    CHATBOT: true,              // asistente (ventanilla del avión): asistente/README.md. false = se oculta
    COUNTER: false,
    RA: false,
    RV: false,
    HASH_ROUTING: false,
    DEBUG: false,               // también se activa con ?debug=1

    /* --- Tiempos ------------------------------------------------------------------------ */
    INTRO_ANIM_MS: 900,         // recuadro ⇄ pantalla completa
    FADE_MS: 600,               // fundido entre stills cuando no hay video
    FADE_FAST_MS: 280,          // regreso/cancelación (siempre < 600 ms)
    SCRUB_SMOOTHING_MS: 180,    // inercia del scroll: más alto = movimiento más continuo entre "clics" de la rueda
    VIDEO_READY_TIMEOUT_MS: 2500,
    VIDEO_PLAYBACK_RATE: 1.5,   // velocidad de los videos automáticos (1 = normal, 1.5 = 50 % más rápido).
                                // Una transición puede fijar la suya con "velocidad" en data/transiciones.js.
    PANEL_BEFORE_VIDEO_END_MS: 2500, // el panel lateral del edificio entra esto antes de que acabe el video
                                     // de acercamiento (tiempo real). 0 = al terminar el video.

    /* --- Secuencia de frames del recorrido (js/core/frame-sequence.js) --------------------- */
    FRAME_LOAD_PARALLEL: 6,     // frames que se leen de disco a la vez
    FRAME_WARM_AHEAD: 120,      // en reposo: frames que se dejan decodificados por delante de lo que se ve…
    FRAME_WARM_BEHIND: 24,      // …y por detrás. Más alto = más scroll fluido tras una pausa (memoria que el sistema puede recuperar)
    FRAME_BLEND_MS: 90,         // mezcla corta cuando el equipo tuvo que saltarse frames. 0 = corte directo

    /* --- Menú del encabezado (agregar un ítem = agregar un objeto) ------------------------ */
    MENU: [
      { id: 'inicio', etiqueta: 'Inicio', accion: 'inicio' },
      { id: 'informacion', etiqueta: 'Información', accion: 'seccion', destino: 'informacion' }
    ],

    /* --- Escritorio primero; breakpoints declarados para la versión móvil (sin implementar) */
    MIN_WIDTH_PX: 1024,
    BREAKPOINTS: { movil: 640, tableta: 768, escritorio: 1024 },

    /* Ruta de index.html a las carpetas de assets. Desde el 27-nov-2026 viven DENTRO de esta carpeta
       (img/, logos/, videos/, frames/: copias de las carpetas originales) para poder subirla sola. */
    ASSETS_BASE: ''
  };

  try {
    if (new URLSearchParams(window.location.search).get('debug') === '1') config.DEBUG = true;
  } catch (err) { /* sin URLSearchParams: se queda el valor del flag */ }

  BID.config = config;

  /* --- Utilidades ----------------------------------------------------------------------- */
  function nfc(texto) {
    texto = String(texto == null ? '' : texto);
    return texto.normalize ? texto.normalize('NFC') : texto;
  }

  function clamp(valor, min, max) {
    return valor < min ? min : valor > max ? max : valor;
  }

  function tiene(objeto, clave) {
    return Object.prototype.hasOwnProperty.call(objeto, clave);
  }

  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  BID.util = {
    nfc: nfc,
    clamp: clamp,

    reducedMotion: function () {
      return !!(mqReduce && mqReduce.matches);
    },

    wait: function (ms) {
      return new Promise(function (resolve) {
        if (!ms) resolve(); else window.setTimeout(resolve, ms);
      });
    },

    warn: function () {
      if (window.console && console.warn) {
        console.warn.apply(console, ['[BID]'].concat(Array.prototype.slice.call(arguments)));
      }
    },

    /* Crea un elemento. props: { class, text, ...atributos }. Nunca usa innerHTML. */
    el: function (tag, props, hijos) {
      var nodo = document.createElement(tag);
      var clave;
      var i;
      if (props) {
        for (clave in props) {
          if (!tiene(props, clave) || props[clave] == null || props[clave] === false) continue;
          if (clave === 'class') nodo.className = props[clave];
          else if (clave === 'text') nodo.textContent = props[clave];
          else nodo.setAttribute(clave, props[clave] === true ? '' : props[clave]);
        }
      }
      if (hijos) {
        for (i = 0; i < hijos.length; i++) {
          if (hijos[i]) nodo.appendChild(hijos[i]);
        }
      }
      return nodo;
    },

    /* "Edificio 3 · Semestres 5 y 6" / "Hangar · Taller de aeronáutica" */
    etiquetaEdificio: function (edificio) {
      var detalle = edificio.detalle || edificio.semestres;
      return detalle ? edificio.etiqueta + ' · ' + detalle : edificio.etiqueta;
    },

    /* Devuelve los ids repetidos de una lista de objetos con "id". */
    repetidos: function (lista) {
      var vistos = {};
      var repetidos = [];
      (lista || []).forEach(function (item) {
        if (!item || item.id == null) return;
        if (tiene(vistos, item.id) && repetidos.indexOf(item.id) === -1) repetidos.push(item.id);
        vistos[item.id] = true;
      });
      return repetidos;
    }
  };

  /* --- Assets: resuelve nombres base contra data/assets.js -------------------------------- */
  function buscarClave(tipo, base) {
    var mapa = (DATA.assets && DATA.assets[tipo]) || {};
    var buscado = nfc(base);
    var clave;
    if (tiene(mapa, buscado)) return buscado;
    for (clave in mapa) {
      if (tiene(mapa, clave) && nfc(clave) === buscado) return clave;
    }
    return null;
  }

  BID.assets = {
    /* tipo: 'imagenes' | 'logos' | 'videos' (los frames no pasan por aquí: ver frameUrl) */
    has: function (tipo, base) {
      return !!base && buscarClave(tipo, base) !== null;
    },

    /* URL relativa lista para src (con encodeURI por los acentos), o null si el asset no existe. */
    url: function (tipo, base) {
      var clave;
      var carpeta;
      if (!base || !DATA.assets) return null;
      clave = buscarClave(tipo, base);
      carpeta = (DATA.assets.carpetas || {})[tipo];
      if (clave === null || !carpeta) return null;
      return encodeURI(config.ASSETS_BASE + carpeta + '/' + DATA.assets[tipo][clave]);
    },

    /* URL de un frame de una secuencia de data/transiciones.js (secuencias). numero: el del archivo
       (1 = frame_0001) o 'ultimo'. null si la secuencia no existe o el número queda fuera. */
    frameUrl: function (secuenciaId, numero) {
      var s = (DATA.secuencias || {})[secuenciaId];
      var n;
      var texto;
      if (!s || !s.total) return null;
      n = numero === 'ultimo' ? s.primero + s.total - 1 : numero;
      if (typeof n !== 'number' || n < s.primero || n > s.primero + s.total - 1) return null;
      texto = String(n);
      while (texto.length < s.digitos) texto = '0' + texto;
      return encodeURI(config.ASSETS_BASE + s.carpeta + '/' + s.prefijo + texto + '.' + s.extension);
    },

    /* Imagen de reposo de una vista: su frame de secuencia si lo declara (misma imagen que deja el
       scroll, sin salto) y, si no, su foto fija. */
    vistaUrl: function (vistaId) {
      var vista = (DATA.vistas || {})[vistaId];
      var url = null;
      if (!vista) return null;
      if (vista.frame) url = BID.assets.frameUrl(vista.frame.secuencia, vista.frame.numero);
      return url || BID.assets.url('imagenes', vista.still);
    }
  };

  /* --- Bloqueo de scroll: una clase en <html> (overflow hidden + scrollbar-gutter estable) -- */
  var bloqueos = {};

  BID.scrollLock = {
    lock: function (motivo) {
      bloqueos[motivo] = true;
      document.documentElement.classList.add('is-locked');
    },
    unlock: function (motivo) {
      delete bloqueos[motivo];
      if (!Object.keys(bloqueos).length) document.documentElement.classList.remove('is-locked');
    },
    isLocked: function () {
      return Object.keys(bloqueos).length > 0;
    }
  };
})();
