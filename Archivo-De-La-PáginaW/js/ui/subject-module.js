/* Módulos de materia (estado SUBJECT_MODULE).
   Una materia con "modulo" (data/edificios.js) abre a pantalla completa una aplicación que vive en su
   propia carpeta; hoy, la materia "Electrónica" del Hangar abre el laboratorio de lab/.
   Flujo: BUILDING_PANEL → SUBJECT_MODULE → (botón "Volver") → BUILDING_PANEL del mismo edificio.
   - El marcado del módulo ya está en index.html, oculto. Sus scripts (data/modulos.js) se cargan la
     PRIMERA vez que se abre, en orden y como <script> clásicos: el recorrido no paga ese peso al arrancar.
   - El módulo se da de alta con BID.modulos.registrar(id, { iniciar, abrir, cerrar }); cada función
     recibe (contenedor, { id, carpeta }).
   - Cualquier elemento con [data-modulo-volver] dentro del bloque regresa a las materias. Si el módulo
     no trae uno, se agrega un botón flotante.
   - Mientras está abierto, el resto de la página queda inerte y sin scroll. Esc no lo cierra a propósito:
     el laboratorio usa Esc para cancelar cables y cerrar menús.
   No toca la lógica de main.js: se engancha con BID.app.machine.on(...). */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};
  var DATA = window.BID_DATA || {};
  var defs = DATA.modulos || {};
  var adaptadores = {};
  var cargas = {};          // id → { estado: 'cargando' | 'listo' | 'error', espera: [fn] }
  var iniciados = {};
  var conVolver = {};       // contenedores con el clic de "Volver" ya conectado
  var abierto = null;       // { id, cont, materia, edificio }
  var inertes = [];
  var relojCierre = 0;
  var ultimaMateria = null;
  var machine;
  var util;

  function tiene(objeto, clave) {
    return Object.prototype.hasOwnProperty.call(objeto, clave);
  }

  function contenedorDe(id) {
    return tiene(defs, id) ? document.getElementById(defs[id].contenedor) : null;
  }

  BID.modulos = {
    /* true si el módulo está declarado en data/modulos.js y su bloque existe en index.html. */
    existe: function (id) {
      return !!(id && contenedorDe(id));
    },
    def: function (id) {
      return id && tiene(defs, id) ? defs[id] : null;
    },
    registrar: function (id, adaptador) {
      adaptadores[id] = adaptador || {};
    }
  };

  if (!BID.app || !BID.app.machine) return;
  machine = BID.app.machine;
  util = BID.util;

  /* --- Carga diferida: todos los <script> a la vez, ejecutados en orden (async = false) ---------- */
  function cargar(id, listo) {
    var def = defs[id];
    var c = cargas[id];
    var lista;
    var pendientes;
    var fallo = null;

    if (c && c.estado !== 'cargando') { listo(c.estado === 'error' ? c.error : null); return; }
    if (c) { c.espera.push(listo); return; }
    c = cargas[id] = { estado: 'cargando', espera: [listo], error: null };
    lista = def.scripts || [];
    pendientes = lista.length;

    function terminar() {
      c.error = fallo || (tiene(adaptadores, id) ? null : 'el módulo no se dio de alta (BID.modulos.registrar)');
      c.estado = c.error ? 'error' : 'listo';
      c.espera.splice(0).forEach(function (fn) { fn(c.error); });
    }

    if (!pendientes) { terminar(); return; }
    lista.forEach(function (ruta) {
      var s = document.createElement('script');
      s.src = encodeURI(def.carpeta + ruta);
      s.async = false;
      s.onload = function () { if (--pendientes === 0) terminar(); };
      s.onerror = function () {
        fallo = fallo || 'no se encontró ' + def.carpeta + ruta;
        if (--pendientes === 0) terminar();
      };
      document.body.appendChild(s);
    });
  }

  /* Llama una función del adaptador; devuelve el error si la hubo (nunca lo deja escapar). */
  function llamar(id, metodo) {
    var a = adaptadores[id];
    if (!a || typeof a[metodo] !== 'function') return null;
    try {
      a[metodo](contenedorDe(id), { id: id, carpeta: defs[id].carpeta });
      return null;
    } catch (err) {
      util.warn('Error en el módulo "' + id + '" (' + metodo + '):', err);
      return err;
    }
  }

  /* --- Estado de carga o de error (capa propia sobre el módulo) ------------------------------------ */
  function mostrarEstado(cont, def, tipo) {
    var capa = cont.querySelector('.modulo__estado');
    if (!capa) {
      capa = util.el('div', { 'class': 'modulo__estado', 'role': 'status' });
      cont.insertBefore(capa, cont.firstChild);
    }
    capa.textContent = '';
    capa.hidden = !tipo;
    if (tipo === 'cargando') cont.setAttribute('aria-busy', 'true');
    else cont.removeAttribute('aria-busy');
    if (!tipo) return;
    capa.setAttribute('data-tipo', tipo);
    capa.appendChild(util.el('p', { 'class': 'modulo__estado-titulo', 'text': def.titulo || '' }));
    capa.appendChild(util.el('p', {
      'class': 'modulo__estado-texto',
      'text': tipo === 'error' ? 'No se pudo abrir. Vuelve a cargar la página e inténtalo de nuevo.' : 'Cargando…'
    }));
    if (tipo === 'error') {
      capa.appendChild(util.el('button', { 'class': 'btn btn--light modulo__estado-volver', 'type': 'button', 'data-modulo-volver': true }, [
        document.createTextNode('Volver a las materias')
      ]));
    }
  }

  /* --- "Volver" ------------------------------------------------------------------------------------ */
  function volver() {
    if (!abierto || !machine.is('SUBJECT_MODULE')) return;
    machine.go('BUILDING_PANEL', { edificio: abierto.edificio });
  }

  function conectarVolver(id, cont) {
    if (conVolver[id]) return;
    conVolver[id] = true;
    if (!cont.querySelector('[data-modulo-volver]')) {
      cont.appendChild(util.el('button', {
        'class': 'btn btn--light modulo__volver',
        'type': 'button',
        'data-modulo-volver': true
      }, [document.createTextNode('Volver a las materias')]));
    }
    cont.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-modulo-volver]') : null;
      if (!b || !cont.contains(b)) return;
      ev.preventDefault();
      volver();
    });
  }

  /* --- El resto de la página, inerte mientras el módulo está abierto -------------------------------- */
  function inertarFondo(cont) {
    inertes = [];
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el === cont || el.inert || el.tagName === 'SCRIPT') return;
      el.inert = true;
      inertes.push(el);
    });
  }

  function liberarFondo() {
    inertes.forEach(function (el) { el.inert = false; });
    inertes = [];
  }

  /* --- Estado SUBJECT_MODULE ------------------------------------------------------------------------ */
  function abrir(payload) {
    var materia = payload && payload.materia;
    var id = materia && materia.modulo;
    var def = BID.modulos.def(id);
    var cont = contenedorDe(id);

    if (!def || !cont) {
      util.warn('Módulo sin declarar o sin bloque en index.html: ' + id);
      machine.go('BUILDING_PANEL', { edificio: payload && payload.edificio });
      return;
    }

    window.clearTimeout(relojCierre);
    abierto = { id: id, cont: cont, materia: materia, edificio: payload.edificio };
    ultimaMateria = materia;
    BID.scrollLock.lock('modulo');
    inertarFondo(cont);
    conectarVolver(id, cont);

    /* La primera vez sale de [hidden]; después, de "dormido" (ver css/subject-module.css). */
    if (cont.hidden) {
      cont.hidden = false;
      void cont.offsetWidth;
    }
    cont.classList.remove('is-dormido');
    cont.inert = false;
    cont.classList.add('is-open');
    try { cont.focus({ preventScroll: true }); } catch (err) { /* sin foco programático */ }

    if (iniciados[id]) {
      llamar(id, 'abrir');
      return;
    }

    mostrarEstado(cont, def, 'cargando');
    cargar(id, function (error) {
      /* Si se salió mientras cargaba, se inicia la próxima vez que se abra. */
      if (!abierto || abierto.id !== id) return;
      if (!error) {
        error = llamar(id, 'iniciar');
        if (error) cargas[id] = { estado: 'error', espera: [], error: error };
        else iniciados[id] = true;
      }
      if (error) {
        util.warn('No se pudo abrir el módulo "' + id + '":', error);
        mostrarEstado(cont, def, 'error');
        return;
      }
      mostrarEstado(cont, def, null);
      llamar(id, 'abrir');
    });
  }

  function cerrar() {
    var a = abierto;
    if (!a) return;
    abierto = null;
    if (iniciados[a.id]) llamar(a.id, 'cerrar');
    a.cont.classList.remove('is-open');
    a.cont.inert = true;
    liberarFondo();
    BID.scrollLock.unlock('modulo');
    window.clearTimeout(relojCierre);
    relojCierre = window.setTimeout(function () {
      if (!a.cont.classList.contains('is-open')) a.cont.classList.add('is-dormido');
    }, 400);
  }

  machine.on('SUBJECT_MODULE', {
    onEnter: abrir,
    onExit: cerrar
  });

  /* De regreso en el panel, el foco vuelve a la tarjeta de la materia o al tema abierto (main.js ya abrió
     el panel; la materia del tema sigue desplegada). Se busca en todo el panel: con semestresPanel las
     tarjetas están en #panel-semestres, no en #panel-materias. */
  machine.on('BUILDING_PANEL', {
    onEnter: function (payload, anterior) {
      var tarjeta;
      if (anterior !== 'SUBJECT_MODULE' || !ultimaMateria) return;
      tarjeta = document.querySelector('#building-panel a[href="#' + (window.CSS && CSS.escape ? CSS.escape(ultimaMateria.id) : ultimaMateria.id) + '"]');
      ultimaMateria = null;
      if (tarjeta) {
        try { tarjeta.focus({ preventScroll: true }); } catch (err) { /* la tarjeta ya no existe */ }
      }
    }
  });
})();
