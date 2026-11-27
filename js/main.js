/* Arranque: arma la máquina de estados, crea los módulos y los conecta.
   Flujo: INTRO_COVER → INTRO_BOX → INTRO_REOPEN → SCROLL_TOUR ⇄ HOTSPOTS
          → TRANSITION_IN → BUILDING_PANEL → TRANSITION_OUT → HOTSPOTS
          BUILDING_PANEL ⇄ SUBJECT_MODULE (materia que abre un módulo, js/ui/subject-module.js)
   Reservados (enabled:false): CORRIDOR_TRANSITION, CLASSROOM_PANEL, SUBJECT_PAGE.
   Para extender: BID.app.machine.on('ESTADO', { onEnter, onExit }) desde un módulo nuevo. */
(function () {
  'use strict';

  var BID = window.BID;
  var DATA = window.BID_DATA || {};
  var cfg = BID.config;
  var util = BID.util;
  var html = document.documentElement;

  var EN_INTRO = ['INTRO_COVER', 'INTRO_BOX', 'INTRO_REOPEN'];
  var EN_EDIFICIO = ['TRANSITION_IN', 'BUILDING_PANEL', 'TRANSITION_OUT'];

  var progreso = 0;
  var edificioActual = null;
  var ultimoFoco = null;
  var corrida = 0;
  var debugEl = document.getElementById('debug');
  var debugCoords = '';
  var pista = document.getElementById('scroll-hint');
  var pistaVista = false;
  var cerrarBtn = document.getElementById('building-close');
  var infoEl = document.getElementById('informacion');

  var machine;
  var stage;
  var tm;
  var hotspots;
  var panel;
  var intro;
  var header;

  /* --- Siempre se empieza en la portada --------------------------------------------------- */
  try { window.history.scrollRestoration = 'manual'; } catch (err) { /* navegador sin soporte */ }
  window.scrollTo(0, 0);

  html.style.setProperty('--scroll-length', String(cfg.SCROLL_LENGTH_VH));
  html.style.setProperty('--crossfade', cfg.CROSSFADE_MS + 'ms');
  html.style.setProperty('--intro-ms', cfg.INTRO_ANIM_MS + 'ms');

  /* --- Datos → DOM genérico ---------------------------------------------------------------- */
  /* [data-texto="proyecto.nombre"] se llena desde data/contenido.js; vacío = se oculta. */
  function leerRuta(objeto, ruta) {
    return ruta.split('.').reduce(function (acc, clave) {
      return acc && acc[clave] != null ? acc[clave] : null;
    }, objeto);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-texto]'), function (nodo) {
    var valor = leerRuta(DATA.contenido || {}, nodo.getAttribute('data-texto'));
    if (typeof valor === 'string' && valor.trim()) nodo.textContent = valor;
    else nodo.hidden = true;
  });

  /* img[data-logo="IPN"]: toma el archivo real de data/assets.js; si falta, se oculta su contenedor. */
  Array.prototype.forEach.call(document.querySelectorAll('img[data-logo]'), function (img) {
    var nombres = img.getAttribute('data-logo').split('|');
    var url = null;
    var i;
    for (i = 0; i < nombres.length && !url; i++) url = BID.assets.url('logos', nombres[i]);
    if (url) {
      img.src = url;
    } else {
      util.warn('Falta el logo "' + nombres[0] + '".');
      (img.closest('[data-logo-box]') || img).hidden = true;
    }
  });

  (function () {
    var favicon = document.getElementById('favicon');
    var url = BID.assets.url('logos', 'CECyT17-Sin-Fondo') || BID.assets.url('logos', 'CECyT17');
    if (favicon && url) favicon.href = url;
  })();

  /* [data-flag="CHATBOT"]: contenedores de slots, ocultos mientras su flag sea false. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-flag]'), function (nodo) {
    nodo.hidden = !cfg[nodo.getAttribute('data-flag')];
  });

  BID.renderInfo(DATA.contenido || {});

  /* --- Máquina de estados ------------------------------------------------------------------- */
  machine = BID.createStateMachine({
    states: {
      INTRO_COVER: { to: ['INTRO_BOX', 'INTRO_REOPEN'] },
      INTRO_BOX: { to: ['INTRO_REOPEN'] },
      INTRO_REOPEN: { to: ['SCROLL_TOUR'] },
      SCROLL_TOUR: { to: ['HOTSPOTS'] },
      HOTSPOTS: { to: ['SCROLL_TOUR', 'TRANSITION_IN'] },
      TRANSITION_IN: { to: ['BUILDING_PANEL', 'TRANSITION_OUT'] },
      BUILDING_PANEL: { to: ['TRANSITION_OUT', 'CORRIDOR_TRANSITION', 'SUBJECT_MODULE'] },
      TRANSITION_OUT: { to: ['HOTSPOTS'] },
      /* Materia con "modulo" (p. ej. el laboratorio de electrónica): pantalla completa; "Volver" regresa
         al panel del mismo edificio. Lo maneja js/ui/subject-module.js. */
      SUBJECT_MODULE: { to: ['BUILDING_PANEL'] },
      /* Slots reservados: existen, pero no se puede entrar hasta habilitarlos. */
      CORRIDOR_TRANSITION: { enabled: false, to: ['CLASSROOM_PANEL', 'BUILDING_PANEL'] },
      CLASSROOM_PANEL: { enabled: false, to: ['SUBJECT_PAGE', 'CORRIDOR_TRANSITION'] },
      SUBJECT_PAGE: { enabled: false, to: ['CLASSROOM_PANEL'] }
    }
  });

  machine.subscribe(function (estado) {
    html.setAttribute('data-state', estado);
    pintarDebug();
  });

  /* --- Módulos -------------------------------------------------------------------------------- */
  stage = BID.createStage({
    onProgress: alProgreso,
    onMediaReady: function () {
      if (hotspots) hotspots.layout();
    }
  });

  tm = BID.createTransitionManager({
    lista: DATA.transiciones || [],
    capa: document.getElementById('stage-autos'),
    stage: stage
  });

  hotspots = BID.createHotspots({
    edificios: DATA.edificios || [],
    stage: stage,
    onActivate: function (edificio, boton) {
      /* Durante una transición el estado ya no es HOTSPOTS: los clics repetidos se ignoran. */
      if (!machine.is('HOTSPOTS') || !edificio.activo) return;
      ultimoFoco = boton || null;
      machine.go('TRANSITION_IN', { edificio: edificio });
    },
    onHover: function (edificio) {
      if (edificio.transicionIda) tm.preload(edificio.transicionIda);
    }
  });

  panel = BID.createBuildingPanel({
    canStart: function () { return machine.isEnabled('CORRIDOR_TRANSITION'); },
    onStart: function (edificio) { machine.go('CORRIDOR_TRANSITION', { edificio: edificio }); },
    canOpenSubject: function (materia) {
      if (materia.modulo) return !!(BID.modulos && BID.modulos.existe(materia.modulo));
      return machine.isEnabled('SUBJECT_PAGE');
    },
    onOpenSubject: function (materia, edificio) {
      machine.go(materia.modulo ? 'SUBJECT_MODULE' : 'SUBJECT_PAGE', { materia: materia, edificio: edificio });
    }
  });

  intro = BID.createIntro({
    vista: stage.firstView,
    onStart: function () { machine.go('INTRO_REOPEN'); },
    onSkip: terminarIntro
  });

  header = BID.createHeader({ onAction: accionMenu });
  header.setActive('inicio');

  /* --- Intro ---------------------------------------------------------------------------------- */
  machine.on('INTRO_COVER', {
    onEnter: function () {
      BID.scrollLock.lock('intro');
      intro.whenReady(function () {
        window.setTimeout(function () {
          if (machine.is('INTRO_COVER')) machine.go('INTRO_BOX');
        }, cfg.INTRO_AUTO_DELAY_MS);
      });
    }
  });

  machine.on('INTRO_REOPEN', {
    onEnter: function (payload) {
      intro.reopen(!!(payload && payload.inmediato)).then(function () {
        machine.go('SCROLL_TOUR');
      });
    }
  });

  machine.on('SCROLL_TOUR', {
    onEnter: function (payload, anterior) {
      if (anterior !== 'INTRO_REOPEN') return;
      intro.remove();
      BID.scrollLock.unlock('intro');
      stage.refresh();
      mostrarPista();
    }
  });

  function terminarIntro() {
    if (machine.is('INTRO_COVER') || machine.is('INTRO_BOX')) machine.go('INTRO_REOPEN', { inmediato: true });
  }

  /* --- Pista "Desliza para explorar" ------------------------------------------------------------ */
  function ocultarPista() {
    if (window.scrollY < 8) return;
    window.removeEventListener('scroll', ocultarPista);
    pista.classList.remove('is-visible');
    window.setTimeout(function () { pista.hidden = true; }, 400);
  }

  function mostrarPista() {
    if (pistaVista || !pista) return;
    pistaVista = true;
    pista.hidden = false;
    void pista.offsetWidth;
    pista.classList.add('is-visible');
    window.addEventListener('scroll', ocultarPista, { passive: true });
  }

  /* --- Recorrido ⇄ puntos ------------------------------------------------------------------------ */
  function alProgreso(p, enPausa) {
    progreso = p;
    if (enPausa) {
      if (machine.is('SCROLL_TOUR')) machine.go('HOTSPOTS');
    } else if (machine.is('HOTSPOTS')) {
      machine.go('SCROLL_TOUR');
    }
    pintarDebug();
  }

  machine.on('HOTSPOTS', {
    onEnter: function (payload, anterior) {
      if (anterior === 'TRANSITION_OUT') {
        stage.resume();
        BID.scrollLock.unlock('edificio');
        edificioActual = null;
      }
      hotspots.show();
      if (anterior === 'TRANSITION_OUT' && ultimoFoco) {
        try { ultimoFoco.focus({ preventScroll: true }); } catch (err) { /* el punto ya no existe */ }
        ultimoFoco = null;
      }
    },
    onExit: function () {
      hotspots.hide();
    }
  });

  /* --- Visita a un edificio ------------------------------------------------------------------------ */
  machine.on('TRANSITION_IN', {
    onEnter: function (payload) {
      var miCorrida = ++corrida;
      edificioActual = payload.edificio;
      stage.snapToPause();
      BID.scrollLock.lock('edificio');
      stage.suspend();
      try { cerrarBtn.focus({ preventScroll: true }); } catch (err) { /* sin foco programático */ }
      /* El panel entra PANEL_BEFORE_VIDEO_END_MS antes de que acabe el video (el video sigue debajo y
         termina en la foto frontal). Sin video, o si el aviso no llega, entra al terminar. */
      function abrirPanel() {
        if (miCorrida !== corrida || !machine.is('TRANSITION_IN')) return;
        machine.go('BUILDING_PANEL', { edificio: edificioActual });
      }
      tm.play(edificioActual.transicionIda, {
        to: edificioActual.id,
        onNearEnd: abrirPanel,
        nearEndMs: cfg.PANEL_BEFORE_VIDEO_END_MS
      }).then(abrirPanel);
    }
  });

  machine.on('BUILDING_PANEL', {
    onEnter: function (payload) { panel.open(payload.edificio); },
    onExit: function () { panel.close(); }
  });

  machine.on('TRANSITION_OUT', {
    onEnter: function (payload) {
      var miCorrida = ++corrida;
      if (payload && payload.cancelar) {
        terminarSalida(true);
        return;
      }
      tm.play(edificioActual ? edificioActual.transicionRegreso : null, { to: stage.pauseView, fadeMs: cfg.FADE_FAST_MS }).then(function () {
        if (miCorrida !== corrida || !machine.is('TRANSITION_OUT')) return;
        terminarSalida(false);
      });
    }
  });

  /* rapido = cancelación: corta cualquier video y funde a la panorámica en FADE_FAST_MS (< 600 ms). */
  function terminarSalida(rapido) {
    corrida += 1;
    if (rapido) {
      tm.cancel();
      stage.setView(stage.pauseView, cfg.FADE_FAST_MS);
    }
    machine.go('HOTSPOTS');
  }

  /* X, Esc e Inicio siempre funcionan, también a mitad de una transición. */
  function salirDeEdificio(rapido) {
    if (machine.is('TRANSITION_IN')) machine.go('TRANSITION_OUT', { cancelar: true });
    else if (machine.is('BUILDING_PANEL')) machine.go('TRANSITION_OUT', { cancelar: !!rapido });
    else if (machine.is('TRANSITION_OUT')) terminarSalida(true);
  }

  cerrarBtn.addEventListener('click', function () {
    salirDeEdificio(false);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && machine.isAny(EN_EDIFICIO)) {
      ev.preventDefault();
      salirDeEdificio(false);
    }
  });

  /* --- Menú ---------------------------------------------------------------------------------------- */
  function accionMenu(item) {
    var suave = util.reducedMotion() ? 'auto' : 'smooth';
    var destino;
    if (machine.isAny(EN_EDIFICIO)) salirDeEdificio(true);
    terminarIntro();
    if (item.accion === 'seccion') {
      destino = document.getElementById(item.destino);
      if (!destino) return;
      destino.scrollIntoView({ behavior: suave, block: 'start' });
      try { destino.focus({ preventScroll: true }); } catch (err) { /* sección no enfocable */ }
    } else {
      /* Inicio: vuelve arriba sin repetir la intro. */
      window.scrollTo({ top: 0, behavior: suave });
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-ir-a]'), function (enlace) {
    enlace.addEventListener('click', function (ev) {
      ev.preventDefault();
      accionMenu({ accion: 'seccion', destino: enlace.getAttribute('data-ir-a') });
    });
  });

  if (infoEl && window.IntersectionObserver) {
    new IntersectionObserver(function (entradas) {
      header.setActive(entradas[0].isIntersecting ? 'informacion' : 'inicio');
    }, { rootMargin: '-45% 0px -45% 0px' }).observe(infoEl);
  }

  /* --- Enrutamiento por hash: RESERVADO (los ids ya son estables) ------------------------------------ */
  BID.router = {
    enabled: cfg.HASH_ROUTING,
    /* '#edificio-3' → { tipo: 'edificio', id } · '#id-de-materia' → { tipo: 'materia', id, edificio } */
    resolver: function (hash) {
      var id = String(hash || '').replace(/^#/, '');
      var resultado = null;
      if (!id) return null;
      (DATA.edificios || []).forEach(function (edificio) {
        if (edificio.id === id) resultado = { tipo: 'edificio', id: id };
        (edificio.materias || []).forEach(function (materia) {
          if (materia && materia.id === id) resultado = { tipo: 'materia', id: id, edificio: edificio.id };
        });
      });
      return resultado;
    }
  };

  /* --- Debug (?debug=1) -------------------------------------------------------------------------------- */
  function pintarDebug() {
    if (!cfg.DEBUG || !debugEl || !machine) return;
    debugEl.textContent = 'estado: ' + machine.current() + '\nscroll: ' + progreso.toFixed(3) +
      stage.frameInfo().map(function (f) {
        return '\nframe: ' + f.frame + ' / ' + f.total + ' (pedido ' + f.pedido + ' · leídos ' + f.leidos + ' · decodificar ' + f.decodMs + ' ms · listos ' + f.enCache + ')';
      }).join('') +
      (debugCoords ? '\n' + debugCoords : '');
  }

  function validar() {
    var materias = [];
    var faltantes = [];

    (DATA.transiciones || []).forEach(function (tr) {
      if (tr.type === 'scrub') {
        if (!(DATA.secuencias || {})[tr.secuencia]) util.warn('Tramo de scroll sin secuencia de frames: ' + tr.id);
      } else if (!tr.reservado && !tm.isReady(tr.id)) {
        faltantes.push(tr.src);
      }
    });
    if (faltantes.length) util.warn('Videos que aún no existen (se usan fundidos):', faltantes);

    Object.keys(DATA.vistas || {}).forEach(function (id) {
      if (!BID.assets.vistaUrl(id)) util.warn('Vista sin imagen: ' + id + ' (' + DATA.vistas[id].still + ')');
    });

    (DATA.edificios || []).forEach(function (edificio) {
      var h = edificio.hotspot;
      if (!h || typeof h.x !== 'number' || typeof h.y !== 'number') util.warn('Punto sin coordenadas: ' + edificio.id);
      if (!(DATA.vistas || {})[edificio.id]) util.warn('Edificio sin vista en data/transiciones.js: ' + edificio.id);
      (edificio.materias || []).forEach(function (materia) { materias.push(materia); });
    });

    [
      ['transiciones', DATA.transiciones],
      ['edificios', DATA.edificios],
      ['materias', materias],
      ['secciones', (DATA.contenido || {}).secciones],
      ['menú', cfg.MENU]
    ].forEach(function (par) {
      var repetidos = util.repetidos(par[1]);
      if (repetidos.length) util.warn('Ids repetidos en ' + par[0] + ':', repetidos);
    });

    if (window.console && console.table) console.table(DATA.slots || []);
  }

  if (cfg.DEBUG && debugEl) {
    debugEl.hidden = false;
    /* Clic sobre la escena final: imprime las coordenadas en % del último frame (para hotspot:{x,y}). */
    stage.root.addEventListener('click', function (ev) {
      var caja = stage.root.getBoundingClientRect();
      var media = stage.getViewSize(stage.pauseView) || { w: caja.width, h: caja.height };
      var pt = BID.hotspotProjector.unproject({ x: ev.clientX - caja.left, y: ev.clientY - caja.top }, media, { w: caja.width, h: caja.height });
      debugCoords = 'hotspot: { x: ' + pt.x.toFixed(1) + ', y: ' + pt.y.toFixed(1) + ' }';
      if (window.console) console.log('[BID] ' + debugCoords);
      pintarDebug();
    });
    validar();
  }

  BID.app = { machine: machine, stage: stage, transitions: tm, hotspots: hotspots, panel: panel, intro: intro, header: header };

  /* --- En marcha ------------------------------------------------------------------------------------------ */
  machine.go('INTRO_COVER');

  window.addEventListener('pageshow', function () {
    if (machine.isAny(EN_INTRO)) window.scrollTo(0, 0);
  });
})();
