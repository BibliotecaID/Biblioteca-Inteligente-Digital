/* =====================================================================================================
   NÚCLEO · Laboratorio de Electrónica Virtual (Biblioteca Inteligente Digital · CECyT 17)
   -----------------------------------------------------------------------------------------------------
   Primer script que se carga. Crea el namespace BID.lab y todo lo que comparten los demás módulos:
   configuración, utilidades, eventos, idiomas, almacenamiento local, carga diferida de scripts y los
   registros donde cada archivo del catálogo, la simulación o las lecciones se "da de alta".

   Reglas de la casa:
   - Scripts clásicos (IIFE). Nada de import/export ni fetch: así abre con doble clic (file://).
   - Todo cuelga de window.BID.lab para no chocar con la página donde se incruste.
   - Las clases CSS empiezan con "lab-" y las variables CSS con "--lab-".
   ===================================================================================================== */
(function (w) {
  'use strict';

  var BID = w.BID = w.BID || {};
  var LAB = BID.lab = BID.lab || {};

  LAB.version = '0.1.0';

  /* ---------------------------------------------------------------------------------------------------
     CONFIGURACIÓN (valores que se pueden cambiar sin tocar el resto del código)
     --------------------------------------------------------------------------------------------------- */
  LAB.config = {
    idioma: 'es',
    rejilla: 10,                 // 10 unidades = 0.1 in (2.54 mm), el paso de una protoboard
    zoomMin: 0.2,
    zoomMax: 5,
    tickMs: 50,                  // cada cuánto avanza la simulación (20 veces por segundo)
    revisionMs: 250,             // cada cuánto se vuelve a revisar el circuito
    historialMax: 120,           // pasos de deshacer
    prefijoAlmacen: 'bidlab.',   // claves de localStorage
    rutaBase: '',                // si se incrusta en otra carpeta, ruta hacia la carpeta del laboratorio (con / final)
    colorCable: '#d6332b',
    coloresCable: [
      { id: 'rojo', hex: '#d6332b' }, { id: 'negro', hex: '#24242a' }, { id: 'azul', hex: '#2a6fd6' },
      { id: 'verde', hex: '#2f9e44' }, { id: 'amarillo', hex: '#f2c230' }, { id: 'naranja', hex: '#f08c2a' },
      { id: 'blanco', hex: '#eeeeee' }, { id: 'morado', hex: '#8a4fd6' }, { id: 'cafe', hex: '#8b5a2b' },
      { id: 'gris', hex: '#8c8f96' }
    ],
    // Orden y nombre de las categorías de la biblioteca
    categorias: [
      { id: 'placas', nombre: 'Placas' },
      { id: 'protoboards', nombre: 'Protoboards' },
      { id: 'resistencias', nombre: 'Resistencias y potenciómetros' },
      { id: 'capacitores', nombre: 'Capacitores, inductores y cristales' },
      { id: 'diodos', nombre: 'Diodos y LEDs' },
      { id: 'transistores', nombre: 'Transistores y MOSFET' },
      { id: 'integrados', nombre: 'Circuitos integrados' },
      { id: 'alimentacion', nombre: 'Baterías y fuentes' },
      { id: 'reguladores', nombre: 'Reguladores y convertidores' },
      { id: 'carga', nombre: 'Carga y protección' },
      { id: 'potencia', nombre: 'Controladores de motor y relevadores' },
      { id: 'actuadores', nombre: 'Motores y actuadores' },
      { id: 'sensores', nombre: 'Sensores' },
      { id: 'pantallas', nombre: 'Pantallas' },
      { id: 'comunicacion', nombre: 'Comunicación y audio' },
      { id: 'mecanico', nombre: 'Botones, interruptores y conectores' },
      { id: 'instrumentos', nombre: 'Instrumentos' }
    ]
  };

  /* ---------------------------------------------------------------------------------------------------
     REGISTROS: cada archivo se da de alta aquí. Agregar un componente nunca obliga a tocar otro archivo.
     --------------------------------------------------------------------------------------------------- */
  LAB.familias = {};    // id → { dibujar, pines, modelo, ... }  (cómo se ve y se comporta un tipo de pieza)
  LAB.catalogo = [];    // entradas del catálogo, en orden de alta
  LAB.porId = {};       // id de entrada → entrada
  LAB.modelos = {};     // modelos eléctricos reutilizables (puente H, regulador, módulo genérico…)
  LAB.programas = {};   // programas de placa (imitan un sketch de Arduino)
  LAB.lecciones = [];   // lecciones del modo Aprender
  LAB.reglas = [];      // reglas globales de la revisión del circuito
  LAB.fichas = {};      // fichas "¿cómo funciona?" (se cargan bajo demanda)
  LAB.idiomas = LAB.idiomas || {};

  LAB.familia = function (id, def) {
    def.id = id;
    LAB.familias[id] = def;
    return def;
  };

  /** Da de alta una o varias entradas del catálogo. Cada entrada: { id, familia, nombre, categoria, ... } */
  LAB.piezas = function (lista) {
    for (var i = 0; i < lista.length; i++) {
      var e = lista[i];
      if (LAB.porId[e.id]) { console.warn('[lab] pieza repetida:', e.id); continue; }
      e.props = e.props || {};
      LAB.catalogo.push(e);
      LAB.porId[e.id] = e;
    }
  };

  LAB.modelo = function (id, fn) { LAB.modelos[id] = fn; };
  LAB.programa = function (id, def) { def.id = id; LAB.programas[id] = def; };
  LAB.leccion = function (def) { LAB.lecciones.push(def); };
  LAB.regla = function (def) { LAB.reglas.push(def); };

  /** Entrada del catálogo + su familia. Devuelve null si el tipo no existe. */
  LAB.def = function (tipo) {
    var e = LAB.porId[tipo];
    if (!e) return null;
    if (!e._fam) e._fam = LAB.familias[e.familia];
    return e;
  };

  /* ---------------------------------------------------------------------------------------------------
     UTILIDADES
     --------------------------------------------------------------------------------------------------- */
  var cont = 0;
  var U = LAB.util = {
    uid: function (pref) { cont++; return (pref || 'x') + Date.now().toString(36).slice(-4) + cont.toString(36); },
    clamp: function (v, a, b) { return v < a ? a : (v > b ? b : v); },
    snap: function (v, paso) { paso = paso || LAB.config.rejilla; return Math.round(v / paso) * paso; },
    clonar: function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); },
    mezclar: function (dest) {
      for (var i = 1; i < arguments.length; i++) {
        var src = arguments[i];
        if (!src) continue;
        for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) dest[k] = src[k];
      }
      return dest;
    },
    esc: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
    /** Rota un punto local según la rotación de la pieza (0, 90, 180, 270). */
    rotar: function (x, y, rot) {
      switch (((rot % 360) + 360) % 360) {
        case 90: return { x: -y, y: x };
        case 180: return { x: -x, y: -y };
        case 270: return { x: y, y: -x };
        default: return { x: x, y: y };
      }
    },
    /** Normaliza texto para búsquedas: minúsculas y sin acentos. */
    normal: function (s) {
      return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    },
    /** Formatea con prefijos SI: 4700 → "4.7 k". */
    si: function (v, unidad, dec) {
      if (v == null || isNaN(v)) return '—';
      if (!isFinite(v)) return '∞ ' + (unidad || '');
      dec = dec == null ? 3 : dec;
      var a = Math.abs(v);
      var pref = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
      if (a === 0) return '0 ' + (unidad || '');
      for (var i = 0; i < pref.length; i++) {
        if (a >= pref[i][0] * 0.9995) {
          var n = v / pref[i][0];
          return Number(n.toPrecision(dec)).toString() + ' ' + pref[i][1] + (unidad || '');
        }
      }
      return Number((v / 1e-12).toPrecision(dec)) + ' p' + (unidad || '');
    },
    /** Interpreta "4.7k", "4k7", "220", "1M", "100n", "10u", "10µF", "2.2 mA" → número. NaN si no se entiende. */
    leerValor: function (txt) {
      if (typeof txt === 'number') return txt;
      var s = String(txt || '').trim().replace(/\s+/g, '').replace(',', '.')
        .replace(/(ohms?|Ω|F|H|V|A|W|Hz)$/i, '');
      if (!s) return NaN;
      var mult = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9, R: 1 };
      var m = s.match(/^(\d+)([pnuµmkKMGR])(\d+)$/);            // notación 4k7
      if (m) return parseFloat(m[1] + '.' + m[3]) * mult[m[2]];
      m = s.match(/^(-?\d*\.?\d+(?:e-?\d+)?)([pnuµmkKMGR]?)$/);
      if (!m) return NaN;
      return parseFloat(m[1]) * (m[2] ? mult[m[2]] : 1);
    },
    /** Serie E12/E24: redondea hacia el valor comercial inmediato superior. */
    comercial: function (v, serie) {
      var E = serie === 24
        ? [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1]
        : [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
      if (!(v > 0)) return v;
      var dec = Math.pow(10, Math.floor(Math.log10(v)));
      var n = v / dec;
      for (var i = 0; i < E.length; i++) if (E[i] >= n - 1e-9) return E[i] * dec;
      return 10 * dec;
    },
    /** Llama a fn como mucho una vez por cuadro de animación. */
    porCuadro: function (fn) {
      var pedido = false;
      return function () {
        if (pedido) return;
        pedido = true;
        w.requestAnimationFrame(function () { pedido = false; fn(); });
      };
    },
    retrasar: function (fn, ms) {
      var t = null;
      return function () {
        var a = arguments, self = this;
        clearTimeout(t);
        t = setTimeout(function () { fn.apply(self, a); }, ms);
      };
    },
    /** Crea un elemento HTML: el('button', { class: 'x', 'aria-label': 'y' }, 'texto') */
    el: function (tag, attrs, html) {
      var n = document.createElement(tag);
      if (attrs) for (var k in attrs) if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, attrs[k]);
      if (html != null) n.innerHTML = html;
      return n;
    },
    descargar: function (nombre, contenido, tipo) {
      var blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo || 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = nombre;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    }
  };

  /* ---------------------------------------------------------------------------------------------------
     EVENTOS (bus muy simple). Eventos usados: 'doc' (cambió el circuito), 'seleccion', 'sim' (cuadro de
     simulación), 'simInicio' (la simulación va a empezar), 'estadoSim', 'avisos', 'modo', 'leccion', 'serial',
     'serialEntrada' (texto del cuadro del monitor), 'serialBaudios', 'listo'.
     --------------------------------------------------------------------------------------------------- */
  var oyentes = {};
  LAB.on = function (ev, fn) { (oyentes[ev] = oyentes[ev] || []).push(fn); };
  LAB.off = function (ev, fn) {
    var l = oyentes[ev]; if (!l) return;
    var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1);
  };
  LAB.emit = function (ev, dato) {
    var l = oyentes[ev]; if (!l) return;
    for (var i = 0; i < l.length; i++) {
      try { l[i](dato); } catch (err) { console.error('[lab] error en evento', ev, err); }
    }
  };

  /* ---------------------------------------------------------------------------------------------------
     IDIOMAS. Los textos de la interfaz viven en idiomas/<código>.js. t('clave', {n: 3}) → texto.
     --------------------------------------------------------------------------------------------------- */
  LAB.t = function (clave, vars) {
    var tabla = LAB.idiomas[LAB.config.idioma] || LAB.idiomas.es || {};
    var s = tabla[clave];
    if (s == null) s = (LAB.idiomas.es && LAB.idiomas.es[clave]) || clave;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return s;
  };

  /* ---------------------------------------------------------------------------------------------------
     ALMACENAMIENTO LOCAL. Siempre dentro de try/catch: puede fallar en modo privado.
     --------------------------------------------------------------------------------------------------- */
  LAB.almacen = {
    leer: function (clave, porDefecto) {
      try {
        var v = w.localStorage.getItem(LAB.config.prefijoAlmacen + clave);
        return v == null ? porDefecto : JSON.parse(v);
      } catch (e) { return porDefecto; }
    },
    guardar: function (clave, valor) {
      try { w.localStorage.setItem(LAB.config.prefijoAlmacen + clave, JSON.stringify(valor)); return true; }
      catch (e) { return false; }
    },
    borrar: function (clave) {
      try { w.localStorage.removeItem(LAB.config.prefijoAlmacen + clave); } catch (e) { /* nada */ }
    }
  };

  /* ---------------------------------------------------------------------------------------------------
     CARGA DIFERIDA. Inserta un <script> (funciona en file://, a diferencia de fetch).
     --------------------------------------------------------------------------------------------------- */
  var cargados = {};
  LAB.cargarScript = function (ruta, listo) {
    var src = LAB.config.rutaBase + ruta;
    if (cargados[src] === true) { if (listo) listo(true); return; }
    if (cargados[src]) { cargados[src].push(listo); return; }
    cargados[src] = [listo];
    var s = document.createElement('script');
    s.src = encodeURI(src);
    s.onload = s.onerror = function (ev) {
      var cbs = cargados[src];
      cargados[src] = ev.type === 'load' ? true : undefined;
      for (var i = 0; i < cbs.length; i++) if (cbs[i]) cbs[i](ev.type === 'load');
    };
    document.head.appendChild(s);
  };
})(window);
