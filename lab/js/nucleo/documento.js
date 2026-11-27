/* =====================================================================================================
   DOCUMENTO DEL CIRCUITO · piezas, cables, selección, historial (deshacer/rehacer) y portapapeles
   -----------------------------------------------------------------------------------------------------
   Formato (es el mismo que se guarda en JSON):
     pieza: { id, tipo, x, y, rot, props }          tipo = id de una entrada del catálogo
     cable: { id, a, b, puntos: [{x,y}], color }     a/b = { p: idPieza, pin: idPin }  ó  { x, y } (suelto)
   Todas las coordenadas están en unidades de mundo (10 = 0.1 in) y las piezas siempre sobre la rejilla.
   Cualquier cambio termina en LAB.circuito.confirmar(), que guarda un paso de historial y emite 'doc'.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, U = LAB.util;

  var datos = { piezas: [], cables: [] };
  var mapa = {};                 // id → pieza o cable
  var historial = [], futuro = [], ultimo = null;
  var indice = null;             // "x,y" → [{ p, pin, capa }]
  var portapapeles = null;
  var seleccion = [];            // ids de piezas y cables

  function defDe(pz) { return LAB.def(pz.tipo); }

  /* ------------------------------------------------ pines ------------------------------------------- */
  /** Pines locales de una pieza (en caché hasta que cambien sus propiedades). */
  function pines(pz) {
    if (pz._pines && pz._pinesV === pz._v) return pz._pines;
    var d = defDe(pz);
    var lista = d && d._fam && d._fam.pines ? d._fam.pines(pz, d) : [];
    var porId = {};
    for (var i = 0; i < lista.length; i++) porId[lista[i].id] = lista[i];
    lista.porId = porId;
    pz._pines = lista; pz._pinesV = pz._v;
    return lista;
  }

  function aMundo(pz, x, y) {
    var r = U.rotar(x, y, pz.rot || 0);
    return { x: pz.x + r.x, y: pz.y + r.y };
  }

  function posPin(pz, idPin) {
    var p = pines(pz).porId[idPin];
    return p ? aMundo(pz, p.x, p.y) : null;
  }

  function posExtremo(e) {
    if (e && e.p) {
      var pz = mapa[e.p];
      var pos = pz && posPin(pz, e.pin);
      if (pos) return pos;
      return { x: e.x || 0, y: e.y || 0 };
    }
    return { x: e.x, y: e.y };
  }

  /* ------------------------------------------- índice espacial -------------------------------------- */
  function construirIndice() {
    indice = {};
    for (var i = 0; i < datos.piezas.length; i++) {
      var pz = datos.piezas[i], d = defDe(pz);
      var capa = d && d._fam ? (d._fam.capa || 1) : 1;
      var lista = pines(pz);
      for (var j = 0; j < lista.length; j++) {
        var m = aMundo(pz, lista[j].x, lista[j].y);
        var k = m.x + ',' + m.y;
        (indice[k] = indice[k] || []).push({ p: pz.id, pin: lista[j].id, capa: capa });
      }
    }
  }
  function idx() { if (!indice) construirIndice(); return indice; }

  /** Pines exactamente en (x, y). */
  function pinesEn(x, y) { return idx()[x + ',' + y] || []; }

  /**
   * Pin más cercano a (x, y) dentro del radio. preferir: 'arriba' (componente sobre la protoboard) o
   * 'abajo' (el orificio de la protoboard; lo usan los cables para quedarse aunque se quite el componente).
   */
  function pinCercano(x, y, radio, preferir) {
    var paso = LAB.config.rejilla, mejor = null, mejorD = Infinity;
    var gx = U.snap(x), gy = U.snap(y);
    var ind = idx();
    for (var dx = -paso; dx <= paso; dx += paso) {
      for (var dy = -paso; dy <= paso; dy += paso) {
        var px = gx + dx, py = gy + dy;
        var l = ind[px + ',' + py];
        if (!l) continue;
        var dist = Math.hypot(px - x, py - y);
        if (dist > radio || dist > mejorD + 0.01) continue;
        var cand = l[0];
        for (var i = 1; i < l.length; i++) {
          if (preferir === 'abajo' ? l[i].capa < cand.capa : l[i].capa > cand.capa) cand = l[i];
        }
        mejorD = dist;
        mejor = { p: cand.p, pin: cand.pin, x: px, y: py, todos: l };
      }
    }
    return mejor;
  }

  /* ------------------------------------------- alta y baja ------------------------------------------ */
  function nuevaPieza(tipo, x, y, props) {
    var d = LAB.def(tipo);
    if (!d) { console.warn('[lab] tipo desconocido', tipo); return null; }
    var base = (d._fam && d._fam.propsBase) ? U.clonar(d._fam.propsBase) : {};
    var pz = {
      id: U.uid('p'), tipo: tipo,
      x: U.snap(x), y: U.snap(y), rot: 0,
      props: U.mezclar(base, U.clonar(d.props), props || {}),
      _v: 1
    };
    return pz;
  }

  function registrar(o) { mapa[o.id] = o; }

  var C = LAB.circuito = {
    get piezas() { return datos.piezas; },
    get cables() { return datos.cables; },
    obj: function (id) { return mapa[id]; },
    def: defDe,
    pines: pines,
    aMundo: aMundo,
    posPin: posPin,
    posExtremo: posExtremo,
    pinesEn: pinesEn,
    pinCercano: pinCercano,

    /** Avisa que cambió la geometría (posición, rotación o pines). */
    tocarGeometria: function () { indice = null; },

    agregar: function (tipo, x, y, props) {
      var pz = nuevaPieza(tipo, x, y, props);
      if (!pz) return null;
      datos.piezas.push(pz); registrar(pz);
      indice = null;
      return pz;
    },

    agregarCable: function (a, b, color, puntos) {
      var c = { id: U.uid('w'), a: a, b: b, puntos: puntos || [], color: color || LAB.config.colorCable };
      datos.cables.push(c); registrar(c);
      return c;
    },

    /** Quita piezas y cables. Los cables pegados a una pieza borrada también se van. */
    quitar: function (ids) {
      var fuera = {};
      ids.forEach(function (id) { fuera[id] = true; });
      datos.piezas = datos.piezas.filter(function (pz) {
        if (fuera[pz.id]) { delete mapa[pz.id]; return false; }
        return true;
      });
      datos.cables = datos.cables.filter(function (c) {
        if (fuera[c.id] || (c.a.p && fuera[c.a.p]) || (c.b.p && fuera[c.b.p])) { delete mapa[c.id]; return false; }
        return true;
      });
      seleccion = seleccion.filter(function (id) { return mapa[id]; });
      indice = null;
    },

    mover: function (pz, x, y) {
      pz.x = U.snap(x); pz.y = U.snap(y);
      indice = null;
    },

    /** Gira 90° sobre el centro de su caja; la pieza queda sobre la rejilla. */
    rotar: function (pz, grados) {
      var d = defDe(pz), caja = d && d._fam.caja ? d._fam.caja(pz, d) : { x: 0, y: 0, w: 0, h: 0 };
      var cx = caja.x + caja.w / 2, cy = caja.y + caja.h / 2;
      var antes = aMundo(pz, cx, cy);
      pz.rot = (((pz.rot || 0) + (grados || 90)) % 360 + 360) % 360;
      var despues = aMundo(pz, cx, cy);
      pz.x = U.snap(pz.x + antes.x - despues.x);
      pz.y = U.snap(pz.y + antes.y - despues.y);
      indice = null;
    },

    /** Cambia una propiedad. Sube la versión para que el lienzo la vuelva a dibujar. */
    prop: function (pz, clave, valor) {
      pz.props[clave] = valor;
      pz._v = (pz._v || 0) + 1;
      indice = null;
    },

    /** Piezas cuyos pines están metidos en la protoboard (para moverlas junto con ella). */
    insertadasEn: function (bb) {
      var huecos = {}, res = [];
      pines(bb).forEach(function (p) { var m = aMundo(bb, p.x, p.y); huecos[m.x + ',' + m.y] = true; });
      datos.piezas.forEach(function (pz) {
        if (pz === bb) return;
        var d = defDe(pz);
        if (d && d._fam.capa === 0) return;   // otra protoboard
        var dentro = pines(pz).some(function (p) { var m = aMundo(pz, p.x, p.y); return huecos[m.x + ',' + m.y]; });
        if (dentro) res.push(pz);
      });
      return res;
    },

    /* --------------------------------------------- selección ---------------------------------------- */
    get seleccion() { return seleccion; },
    seleccionar: function (ids, sumar) {
      ids = ids || [];
      if (sumar) {
        ids.forEach(function (id) {
          var i = seleccion.indexOf(id);
          if (i >= 0) seleccion.splice(i, 1); else seleccion.push(id);
        });
      } else seleccion = ids.slice();
      LAB.emit('seleccion', seleccion);
    },
    seleccionadas: function () {
      return seleccion.map(function (id) { return mapa[id]; }).filter(function (o) { return o && o.tipo; });
    },

    /* ------------------------------------------- serialización -------------------------------------- */
    exportar: function () {
      return {
        formato: 'bidlab-circuito', version: 1,
        piezas: datos.piezas.map(function (pz) {
          return { id: pz.id, tipo: pz.tipo, x: pz.x, y: pz.y, rot: pz.rot || 0, props: U.clonar(pz.props) };
        }),
        cables: datos.cables.map(function (c) {
          return { id: c.id, a: U.clonar(c.a), b: U.clonar(c.b), puntos: U.clonar(c.puntos || []), color: c.color };
        })
      };
    },

    /** Carga un circuito (objeto). Ignora piezas de tipos que no existan. */
    cargar: function (obj, sinHistorial) {
      datos = { piezas: [], cables: [] }; mapa = {}; seleccion = [];
      obj = obj || {};
      (obj.piezas || []).forEach(function (p) {
        if (!LAB.def(p.tipo)) return;
        var pz = nuevaPieza(p.tipo, p.x, p.y, p.props);
        pz.id = p.id || pz.id; pz.rot = p.rot || 0;
        datos.piezas.push(pz); registrar(pz);
      });
      (obj.cables || []).forEach(function (c) {
        if ((c.a.p && !mapa[c.a.p]) || (c.b.p && !mapa[c.b.p])) return;
        var nc = { id: c.id || U.uid('w'), a: c.a, b: c.b, puntos: c.puntos || [], color: c.color || LAB.config.colorCable };
        datos.cables.push(nc); registrar(nc);
      });
      indice = null;
      if (!sinHistorial) { historial = []; futuro = []; ultimo = JSON.stringify(C.exportar()); }
      LAB.emit('seleccion', seleccion);
      LAB.emit('doc', { tipo: 'carga' });
    },

    vaciar: function () { C.cargar({ piezas: [], cables: [] }); },

    /* ------------------------------------------- historial ------------------------------------------ */
    /** Guarda un paso de historial si algo cambió y avisa a todos. */
    confirmar: function (tipo) {
      var ahora = JSON.stringify(C.exportar());
      if (ahora !== ultimo) {
        if (ultimo != null) historial.push(ultimo);
        if (historial.length > LAB.config.historialMax) historial.shift();
        futuro = [];
        ultimo = ahora;
      }
      LAB.emit('doc', { tipo: tipo || 'edicion' });
    },
    puedeDeshacer: function () { return historial.length > 0; },
    puedeRehacer: function () { return futuro.length > 0; },
    deshacer: function () {
      if (!historial.length) return;
      futuro.push(ultimo);
      ultimo = historial.pop();
      var sel = seleccion.slice();
      C.cargar(JSON.parse(ultimo), true);
      seleccion = sel.filter(function (id) { return mapa[id]; });
      LAB.emit('seleccion', seleccion);
    },
    rehacer: function () {
      if (!futuro.length) return;
      historial.push(ultimo);
      ultimo = futuro.pop();
      C.cargar(JSON.parse(ultimo), true);
    },

    /* ------------------------------------------- portapapeles --------------------------------------- */
    copiar: function () {
      var ids = {};
      seleccion.forEach(function (id) { ids[id] = true; });
      var piezas = datos.piezas.filter(function (pz) { return ids[pz.id]; });
      if (!piezas.length && !seleccion.length) return false;
      var cables = datos.cables.filter(function (c) {
        if (ids[c.id]) return true;
        return c.a.p && c.b.p && ids[c.a.p] && ids[c.b.p];
      });
      portapapeles = {
        piezas: piezas.map(function (pz) { return { id: pz.id, tipo: pz.tipo, x: pz.x, y: pz.y, rot: pz.rot, props: U.clonar(pz.props) }; }),
        cables: cables.map(function (c) {
          // un extremo pegado a algo que no se copia se vuelve suelto
          function ext(e) {
            if (e.p && !ids[e.p]) { var p = posExtremo(e); return { x: p.x, y: p.y }; }
            return U.clonar(e);
          }
          return { a: ext(c.a), b: ext(c.b), puntos: U.clonar(c.puntos), color: c.color };
        })
      };
      return true;
    },
    pegar: function (dx, dy) {
      if (!portapapeles) return [];
      dx = dx == null ? 40 : dx; dy = dy == null ? 40 : dy;
      var nuevos = {}, ids = [];
      portapapeles.piezas.forEach(function (p) {
        var pz = C.agregar(p.tipo, p.x + dx, p.y + dy, U.clonar(p.props));
        pz.rot = p.rot || 0;
        nuevos[p.id] = pz.id; ids.push(pz.id);
      });
      portapapeles.cables.forEach(function (c) {
        function ext(e) {
          if (e.p) return { p: nuevos[e.p], pin: e.pin };
          return { x: e.x + dx, y: e.y + dy };
        }
        var nc = C.agregarCable(ext(c.a), ext(c.b), c.color,
          (c.puntos || []).map(function (q) { return { x: q.x + dx, y: q.y + dy }; }));
        ids.push(nc.id);
      });
      indice = null;
      seleccion = ids;
      LAB.emit('seleccion', seleccion);
      return ids;
    }
  };
})(window);
