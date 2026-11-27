/* =====================================================================================================
   LIENZO · dibujo SVG, zoom, desplazamiento, arrastre, cables, pellizco y atajos de teclado
   -----------------------------------------------------------------------------------------------------
   Capas (de abajo hacia arriba): protoboards → piezas → cables → interfaz (selección, cable en curso,
   resaltados). Solo se vuelve a dibujar lo que cambió: cada pieza guarda la versión con que se dibujó.
   Interacción con Pointer Events (ratón, pluma y dedo con el mismo código).
   - Clic en un pin u orificio: empieza un cable. Clic en otro pin: lo termina. Clic en el vacío: dobla.
   - Arrastrar una pieza: la mueve (las que están en una protoboard se mueven con ella).
   - Arrastrar el fondo o con dos dedos: desplaza. Rueda o pellizco: zoom.
   - Con la simulación en marcha: los botones se presionan y los sensores se ajustan arrastrando.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, C = LAB.circuito, U = LAB.util, S = LAB.svg;
  var NS = 'http://www.w3.org/2000/svg';

  var svg, mundo, capaBB, capaPiezas, capaCables, capaUI, capaResalte, fondo, tooltip, escena;
  var vista = { x: 0, y: 0, s: 1 };
  var mapa = {};                               // id de pieza → <g>
  var modo = null, est = {};                   // estado de la interacción en curso
  var punteros = {};                           // pointerId → {x, y} (para pellizco)
  var cableEnCurso = null;                     // { inicio, puntos: [], cursor }
  var hoverPin = null, espacio = false;
  var colorCable = LAB.almacen.leer('colorCable', LAB.config.colorCable);

  function el(tag, attrs) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }

  /* ============================================ COORDENADAS ======================================= */
  function aMundo(cx, cy) {
    var r = svg.getBoundingClientRect();
    return { x: (cx - r.left - vista.x) / vista.s, y: (cy - r.top - vista.y) / vista.s };
  }
  function aPantalla(x, y) { return { x: x * vista.s + vista.x, y: y * vista.s + vista.y }; }
  function aplicarVista() {
    mundo.setAttribute('transform', 'translate(' + vista.x.toFixed(2) + ' ' + vista.y.toFixed(2) + ') scale(' + vista.s.toFixed(4) + ')');
    svg.classList.toggle('lab-lejos', vista.s < 0.45);
    LAB.emit('vista', vista);
  }
  function zoomEn(cx, cy, factor) {
    var r = svg.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
    var s2 = U.clamp(vista.s * factor, LAB.config.zoomMin, LAB.config.zoomMax);
    vista.x = px - (px - vista.x) * (s2 / vista.s);
    vista.y = py - (py - vista.y) * (s2 / vista.s);
    vista.s = s2;
    aplicarVista();
  }

  /* =============================================== DIBUJO ========================================= */
  function cajaMundo(pz) {
    var d = C.def(pz), c = d._fam.caja ? d._fam.caja(pz, d) : { x: 0, y: 0, w: 20, h: 20 };
    var pts = [[c.x, c.y], [c.x + c.w, c.y], [c.x, c.y + c.h], [c.x + c.w, c.y + c.h]].map(function (p) { return C.aMundo(pz, p[0], p[1]); });
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    return { x: Math.min.apply(null, xs), y: Math.min.apply(null, ys), x2: Math.max.apply(null, xs), y2: Math.max.apply(null, ys) };
  }

  function trazoCable(pts) {
    if (pts.length === 2) {
      var a = pts[0], b = pts[1], largo = Math.hypot(b.x - a.x, b.y - a.y), cae = Math.min(26, largo * 0.14);
      return 'M' + a.x + ' ' + a.y + 'C' + a.x + ' ' + (a.y + cae) + ' ' + b.x + ' ' + (b.y + cae) + ' ' + b.x + ' ' + b.y;
    }
    // Catmull-Rom → Bézier: pasa suave por cada punto de doblez
    var d = 'M' + pts[0].x + ' ' + pts[0].y;
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, t = 0.18;
      d += 'C' + (p1.x + (p2.x - p0.x) * t).toFixed(1) + ' ' + (p1.y + (p2.y - p0.y) * t).toFixed(1) + ' ' +
        (p2.x - (p3.x - p1.x) * t).toFixed(1) + ' ' + (p2.y - (p3.y - p1.y) * t).toFixed(1) + ' ' + p2.x + ' ' + p2.y;
    }
    return d;
  }
  function oscurecer(hex) {
    var n = parseInt(hex.replace('#', ''), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgb(' + Math.round(r * 0.55) + ',' + Math.round(g * 0.55) + ',' + Math.round(b * 0.55) + ')';
  }
  function puntosCable(c) { return [C.posExtremo(c.a)].concat(c.puntos || [], [C.posExtremo(c.b)]); }

  function dibujarCables() {
    var sel = {};
    C.seleccion.forEach(function (id) { sel[id] = true; });
    var s = '';
    C.cables.forEach(function (c) {
      var pts = puntosCable(c), d = trazoCable(pts), col = c.color || '#d6332b';
      s += '<g class="lab-cable' + (sel[c.id] ? ' lab-cable-sel' : '') + '" data-cable="' + c.id + '">' +
        '<path d="' + d + '" fill="none" stroke="' + oscurecer(col) + '" stroke-width="4.6" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity="0.25" stroke-width="1" stroke-linecap="round" transform="translate(-0.6 -0.6)"/>' +
        '<path class="lab-cable-toque" d="' + d + '" fill="none" stroke="transparent" stroke-width="12"/>';
      [pts[0], pts[pts.length - 1]].forEach(function (p) { s += '<rect x="' + (p.x - 2) + '" y="' + (p.y - 2) + '" width="4" height="4" rx="1" fill="#b8bcc2" stroke="#6e737b" stroke-width="0.5"/>'; });
      s += '</g>';
    });
    capaCables.innerHTML = s;
  }

  function dibujarUI() {
    var s = '';
    C.seleccion.forEach(function (id) {
      var o = C.obj(id); if (!o) return;
      if (o.tipo) {
        var d = C.def(o), c = d._fam.caja(o, d);
        s += '<rect class="lab-sel" x="' + (c.x - 4) + '" y="' + (c.y - 4) + '" width="' + (c.w + 8) + '" height="' + (c.h + 8) + '" rx="4" transform="translate(' + o.x + ' ' + o.y + ') rotate(' + (o.rot || 0) + ')"/>';
      } else {
        var pts = puntosCable(o);
        pts.forEach(function (p, i) {
          var ext = i === 0 ? 'a' : i === pts.length - 1 ? 'b' : null;
          s += '<circle class="lab-asa' + (ext ? '' : ' lab-asa-doblez') + '" data-asa="' + (ext || ('p' + (i - 1))) + '" data-de="' + o.id + '" cx="' + p.x + '" cy="' + p.y + '" r="' + (ext ? 4.5 : 3.6) + '"/>';
        });
      }
    });
    if (cableEnCurso) {
      var pts2 = [cableEnCurso.desde].concat(cableEnCurso.puntos, [cableEnCurso.cursor]);
      s += '<path class="lab-cable-nuevo" d="' + trazoCable(pts2) + '" stroke="' + colorCable + '"/>';
    }
    if (hoverPin) {
      // resalta todos los orificios unidos al pin bajo el cursor (enseña cómo conecta la protoboard)
      var red = LAB.sim.red, n = red.red(hoverPin.p, hoverPin.pin);
      if (n >= 0) {
        var l = red.pines(n);
        for (var i = 0; i < l.length && i < 300; i++) {
          var q = l[i], pp = C.posPin(q.pz, q.pin);
          if (pp) s += '<rect class="lab-red" x="' + (pp.x - 3) + '" y="' + (pp.y - 3) + '" width="6" height="6" rx="1"/>';
        }
      }
      s += '<circle class="lab-pin-hover" cx="' + hoverPin.x + '" cy="' + hoverPin.y + '" r="5"/>';
    }
    capaUI.innerHTML = s;
  }

  function dibujarPiezas() {
    var vivos = {};
    C.piezas.forEach(function (pz) {
      vivos[pz.id] = true;
      var d = C.def(pz), g = mapa[pz.id];
      var capa = d._fam.capa === 0 ? capaBB : capaPiezas;
      if (!g) {
        g = el('g', { 'class': 'lab-pieza', 'data-id': pz.id });
        capa.appendChild(g); mapa[pz.id] = g;
      }
      if (g._pz !== pz || g._v !== pz._v) {
        g.innerHTML = d._fam.dibujar(pz, d);
        g._pz = pz; g._v = pz._v; g._refs = null;
        visualUna(pz, d, g, !LAB.sim.activo, 0);
      }
      var tr = 'translate(' + pz.x + ' ' + pz.y + ')' + (pz.rot ? ' rotate(' + pz.rot + ')' : '');
      if (g._tr !== tr) { g.setAttribute('transform', tr); g._tr = tr; }
    });
    Object.keys(mapa).forEach(function (id) { if (!vivos[id]) { mapa[id].remove(); delete mapa[id]; } });
  }

  function render() { if (!svg) return; dibujarPiezas(); dibujarCables(); dibujarUI(); }
  var pedirRender = U.porCuadro(render);
  var pedirUI = U.porCuadro(function () { dibujarUI(); });

  function visualUna(pz, d, g, apagado, dt) {
    if (!d._fam.visual) return;
    try { d._fam.visual(pz, d, LAB.sim.ctxPieza(pz, { apagado: apagado, dt: dt }), g); } catch (e) { console.error('[lab] visual', pz.tipo, e); }
  }

  /* ============================================ INTERACCIÓN ======================================= */
  function radioPin(pin) {
    var pz = pin && C.obj(pin.p), d = pz && C.def(pz);
    return d && d._fam.capa === 0 ? 4.6 : 6.5;
  }
  function pinBajo(p, preferir) {
    var pin = C.pinCercano(p.x, p.y, 6.5, preferir);
    if (pin && Math.hypot(pin.x - p.x, pin.y - p.y) > radioPin(pin)) return null;
    return pin;
  }
  function piezaDe(target) { var g = target && target.closest && target.closest('[data-id]'); return g ? C.obj(g.getAttribute('data-id')) : null; }
  function cableDe(target) { var g = target && target.closest && target.closest('[data-cable]'); return g ? C.obj(g.getAttribute('data-cable')) : null; }

  function ajusteDe(pz) {
    var d = C.def(pz), f = d._fam;
    if (f.ajuste && (!f.ajuste.soloSi || f.ajuste.soloSi(d))) return f.ajuste;
    if (d.modulo && d.modulo.ajuste) return d.modulo.ajuste;
    return null;
  }

  function alBajar(ev) {
    if (ev.pointerType === 'mouse' && ev.button === 2) { if (cableEnCurso) cancelarCable(); return; }
    svg.setPointerCapture(ev.pointerId);
    punteros[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    var ids = Object.keys(punteros);
    if (ids.length === 2) {   // pellizco
      var a = punteros[ids[0]], b = punteros[ids[1]];
      modo = 'pellizco';
      est = { dist: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, vx: vista.x, vy: vista.y, s: vista.s };
      return;
    }
    var p = aMundo(ev.clientX, ev.clientY);
    est = { x0: ev.clientX, y0: ev.clientY, p0: p, movido: false };
    if (ev.button === 1 || espacio) { modo = 'pan'; est.vx = vista.x; est.vy = vista.y; return; }

    if (cableEnCurso) {
      var fin = pinBajo(p, 'abajo');
      if (fin) terminarCable(fin);
      else { cableEnCurso.puntos.push({ x: U.snap(p.x), y: U.snap(p.y) }); pedirUI(); }
      modo = 'cablePendiente';
      return;
    }

    var pz = piezaDe(ev.target), asa = ev.target.getAttribute && ev.target.getAttribute('data-asa');

    if (LAB.sim.activo) {
      if (pz) {
        var d = C.def(pz), f = d._fam;
        if (C.seleccion.indexOf(pz.id) < 0) C.seleccionar([pz.id]);
        if (f.interactuar && f.interactuar.abajo) {
          var r = U.rotar(p.x - pz.x, p.y - pz.y, -(pz.rot || 0));
          if (f.interactuar.abajo(pz, LAB.sim.rt(pz.id), r, d)) { modo = 'interaccion'; est.pz = pz; pedirRender(); return; }
        }
        var aj = ajusteDe(pz);
        if (aj) { modo = 'ajuste'; est.pz = pz; est.aj = aj; est.v0 = +pz.props[aj.clave]; return; }
      }
      modo = 'pan'; est.vx = vista.x; est.vy = vista.y;
      return;
    }

    if (asa) {
      var cab = C.obj(ev.target.getAttribute('data-de'));
      modo = asa === 'a' || asa === 'b' ? 'extremo' : 'doblez';
      est.cable = cab; est.asa = asa;
      return;
    }
    var pin = pinBajo(p, 'abajo');
    var sobrePieza = pz && C.def(pz)._fam.capa !== 0;
    // en una pieza normal, el pin gana solo si está muy cerca; en la protoboard, siempre
    if (pin && (!sobrePieza || Math.hypot(pin.x - p.x, pin.y - p.y) < 4.5)) {
      empezarCable(pin);
      modo = 'cableArrastre';
      return;
    }
    if (pz) {
      if (ev.shiftKey || ev.ctrlKey || ev.metaKey) C.seleccionar([pz.id], true);
      else if (C.seleccion.indexOf(pz.id) < 0) C.seleccionar([pz.id]);
      prepararArrastre();
      modo = 'arrastre';
      return;
    }
    var cab2 = cableDe(ev.target);
    if (cab2) { C.seleccionar([cab2.id], ev.shiftKey); modo = 'nada'; return; }
    if (!ev.shiftKey) C.seleccionar([]);
    modo = 'pan'; est.vx = vista.x; est.vy = vista.y;
  }

  function prepararArrastre() {
    var mover = {}, lista = [];
    C.seleccionadas().forEach(function (pz) {
      if (mover[pz.id]) return;
      mover[pz.id] = true; lista.push(pz);
      if (C.def(pz)._fam.capa === 0) C.insertadasEn(pz).forEach(function (o) { if (!mover[o.id]) { mover[o.id] = true; lista.push(o); } });
    });
    est.piezas = lista.map(function (pz) { return { pz: pz, x: pz.x, y: pz.y }; });
    // cables con extremos sueltos o dobleces: se mueven si sus dos extremos van con la selección
    est.cables = C.cables.filter(function (c) {
      var va = c.a.p ? mover[c.a.p] : false, vb = c.b.p ? mover[c.b.p] : false;
      return (va || !c.a.p) && (vb || !c.b.p) && (va || vb);
    }).map(function (c) { return { c: c, a: U.clonar(c.a), b: U.clonar(c.b), puntos: U.clonar(c.puntos || []) }; });
  }

  function alMover(ev) {
    if (punteros[ev.pointerId]) punteros[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    var p = aMundo(ev.clientX, ev.clientY);
    if (!modo || modo === 'cablePendiente' || modo === 'nada') {
      actualizarHover(p, ev);
      if (cableEnCurso) { var f = pinBajo(p, 'abajo'); cableEnCurso.cursor = f ? { x: f.x, y: f.y } : { x: U.snap(p.x, 5), y: U.snap(p.y, 5) }; pedirUI(); }
      return;
    }
    var dx = ev.clientX - est.x0, dy = ev.clientY - est.y0;
    if (Math.abs(dx) + Math.abs(dy) > 4) est.movido = true;
    switch (modo) {
      case 'pellizco': {
        var ids = Object.keys(punteros); if (ids.length < 2) return;
        var a = punteros[ids[0]], b = punteros[ids[1]];
        var dist = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        var s2 = U.clamp(est.s * dist / est.dist, LAB.config.zoomMin, LAB.config.zoomMax);
        var r = svg.getBoundingClientRect(), px = est.cx - r.left, py = est.cy - r.top;
        vista.s = s2;
        vista.x = px - (px - est.vx) * (s2 / est.s) + (cx - est.cx);
        vista.y = py - (py - est.vy) * (s2 / est.s) + (cy - est.cy);
        aplicarVista();
        return;
      }
      case 'pan': vista.x = est.vx + dx; vista.y = est.vy + dy; aplicarVista(); return;
      case 'arrastre': {
        var mx = U.snap(dx / vista.s), my = U.snap(dy / vista.s);
        est.piezas.forEach(function (o) { C.mover(o.pz, o.x + mx, o.y + my); });
        est.cables.forEach(function (o) {
          if (!o.c.a.p) o.c.a = { x: o.a.x + mx, y: o.a.y + my };
          if (!o.c.b.p) o.c.b = { x: o.b.x + mx, y: o.b.y + my };
          o.c.puntos = o.puntos.map(function (q) { return { x: q.x + mx, y: q.y + my }; });
        });
        pedirRender();
        return;
      }
      case 'cableArrastre': {
        var fin = pinBajo(p, 'abajo');
        cableEnCurso.cursor = fin ? { x: fin.x, y: fin.y } : { x: U.snap(p.x, 5), y: U.snap(p.y, 5) };
        actualizarHover(p, ev);
        pedirUI();
        return;
      }
      case 'extremo': {
        var q = pinBajo(p, 'abajo'), pos = q ? { x: q.x, y: q.y } : { x: U.snap(p.x), y: U.snap(p.y) };
        est.cable[est.asa] = q ? { p: q.p, pin: q.pin } : pos;
        pedirRender();
        return;
      }
      case 'doblez': {
        var idx = +est.asa.slice(1);
        est.cable.puntos[idx] = { x: U.snap(p.x), y: U.snap(p.y) };
        pedirRender();
        return;
      }
      case 'ajuste': {
        var aj = est.aj, rango = aj.max - aj.min;
        var v = U.clamp(est.v0 + (dx - dy) * rango / 240, aj.min, aj.max);
        v = rango > 20 ? Math.round(v) : Math.round(v * 10) / 10;
        if (v !== +est.pz.props[aj.clave]) { C.prop(est.pz, aj.clave, v); pedirRender(); LAB.emit('propsVivas', est.pz); }
        mostrarTooltip(ev.clientX, ev.clientY, (aj.etiqueta || 'Valor') + ': <b>' + v + '</b>');
        return;
      }
    }
  }

  function alSubir(ev) {
    delete punteros[ev.pointerId];
    try { svg.releasePointerCapture(ev.pointerId); } catch (e) { /* nada */ }
    var p = aMundo(ev.clientX, ev.clientY), m = modo;
    modo = null;
    switch (m) {
      case 'pellizco': modo = Object.keys(punteros).length ? 'nada' : null; return;
      case 'arrastre': if (est.movido) C.confirmar('mover'); return;
      case 'cableArrastre': {
        if (!est.movido) { modo = 'cablePendiente'; return; }   // clic: queda en modo "clic a clic"
        var fin = pinBajo(p, 'abajo');
        if (fin) terminarCable(fin); else { cableEnCurso.puntos.push({ x: U.snap(p.x), y: U.snap(p.y) }); modo = 'cablePendiente'; }
        return;
      }
      case 'cablePendiente': modo = cableEnCurso ? 'cablePendiente' : null; return;
      case 'extremo': case 'doblez': C.confirmar('cable'); return;
      case 'interaccion': {
        var f = C.def(est.pz)._fam;
        if (f.interactuar.arriba) f.interactuar.arriba(est.pz, LAB.sim.rt(est.pz.id));
        else C.confirmar('interaccion');
        pedirRender();
        return;
      }
      case 'ajuste': ocultarTooltip(); C.confirmar('ajuste'); return;
      case 'pan':
        if (!est.movido && LAB.sim.activo) { var pz = piezaDe(ev.target); C.seleccionar(pz ? [pz.id] : []); }
        return;
    }
  }

  function alDobleClic(ev) {
    if (LAB.sim.activo) return;
    var asa = ev.target.getAttribute && ev.target.getAttribute('data-asa');
    if (asa && asa[0] === 'p') {   // quitar doblez
      var c = C.obj(ev.target.getAttribute('data-de'));
      c.puntos.splice(+asa.slice(1), 1); C.confirmar('cable'); pedirRender(); return;
    }
    var cab = cableDe(ev.target);
    if (cab) {
      var p = aMundo(ev.clientX, ev.clientY), pts = puntosCable(cab), mejor = 0, md = Infinity;
      for (var i = 0; i < pts.length - 1; i++) {
        var mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2, dd = Math.hypot(mx - p.x, my - p.y);
        if (dd < md) { md = dd; mejor = i; }
      }
      cab.puntos = cab.puntos || [];
      cab.puntos.splice(mejor, 0, { x: U.snap(p.x), y: U.snap(p.y) });
      C.seleccionar([cab.id]); C.confirmar('cable'); pedirRender();
    }
  }

  function actualizarHover(p, ev) {
    var pin = pinBajo(p, 'arriba');
    var clave = pin ? pin.p + '|' + pin.pin : '';
    if (clave !== (hoverPin ? hoverPin.p + '|' + hoverPin.pin : '')) { hoverPin = pin; pedirUI(); }
    if (pin) mostrarTooltip(ev.clientX, ev.clientY, textoPin(pin));
    else ocultarTooltip();
    svg.style.cursor = pin ? 'crosshair' : '';
  }

  function textoPin(pin) {
    var pz = C.obj(pin.p), d = C.def(pz), info = C.pines(pz).porId[pin.pin];
    var s = '<b>' + U.esc(info.nombre) + '</b>';
    if (d._fam.capa !== 0) s += '<span>' + U.esc(d.nombre) + '</span>';
    if (info.f && info.f.length) s += '<span class="lab-tooltip-f">' + info.f.map(U.esc).join(' · ') + '</span>';
    var ctx = LAB.sim.ctxPieza(pz), red = LAB.sim.red, n = red.red(pz.id, pin.pin), res = LAB.sim.resultado;
    if (res && n >= 0 && res.isla[n] >= 0 && res.islas[res.isla[n]].fuente) {
      s += '<span class="lab-tooltip-v">' + U.si(ctx.v(pin.pin), 'V') + '</span>';
      if (d.familia === 'placa') { var e = ctx.elemento(pin.pin); if (e && e.i != null && Math.abs(e.i) > 1e-5) s += '<span class="lab-tooltip-v">' + U.si(Math.abs(e.i), 'A') + '</span>'; }
    }
    return s;
  }

  function mostrarTooltip(cx, cy, html) {
    var r = escena.getBoundingClientRect();
    tooltip.innerHTML = html;
    tooltip.hidden = false;
    var x = cx - r.left + 14, y = cy - r.top + 14;
    if (x + tooltip.offsetWidth > r.width - 8) x = cx - r.left - tooltip.offsetWidth - 10;
    if (y + tooltip.offsetHeight > r.height - 8) y = cy - r.top - tooltip.offsetHeight - 10;
    tooltip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  }
  function ocultarTooltip() { if (tooltip) tooltip.hidden = true; }

  /* ================================================ CABLES ======================================== */
  function empezarCable(pin) {
    C.seleccionar([]);
    cableEnCurso = { inicio: { p: pin.p, pin: pin.pin }, desde: { x: pin.x, y: pin.y }, puntos: [], cursor: { x: pin.x, y: pin.y } };
    escena.classList.add('lab-dibujando');
    pedirUI();
  }
  function terminarCable(fin) {
    var c = cableEnCurso;
    cableEnCurso = null;
    escena.classList.remove('lab-dibujando');
    modo = null;
    if (!c || (fin.p === c.inicio.p && fin.pin === c.inicio.pin) || (fin.x === c.desde.x && fin.y === c.desde.y && !c.puntos.length)) { pedirUI(); return; }
    var nuevo = C.agregarCable(c.inicio, { p: fin.p, pin: fin.pin }, colorCable, c.puntos);
    C.seleccionar([nuevo.id]);
    C.confirmar('cable');
    pedirRender();
  }
  function cancelarCable() { cableEnCurso = null; modo = null; escena.classList.remove('lab-dibujando'); pedirUI(); }

  /* ================================================ TECLADO ======================================= */
  function enCampo(ev) { var t = ev.target; return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }

  function alTeclado(ev) {
    if (enCampo(ev) || !LAB.raiz || !LAB.raiz.isConnected) return;
    // incrustado en la Biblioteca: con el laboratorio oculto o inerte los atajos no hacen nada
    if (!LAB.raiz.getClientRects().length || LAB.raiz.closest('[inert]')) return;
    if (document.querySelector('dialog[open]')) return;
    var k = ev.key, ctrl = ev.ctrlKey || ev.metaKey;
    if (k === ' ' && (ev.target === document.body || svg.contains(ev.target))) { espacio = true; ev.preventDefault(); }
    if (ctrl && (k === 'z' || k === 'Z')) { ev.preventDefault(); if (ev.shiftKey) C.rehacer(); else C.deshacer(); return; }
    if (ctrl && (k === 'y' || k === 'Y')) { ev.preventDefault(); C.rehacer(); return; }
    if (ctrl && (k === 'c' || k === 'C')) { if (C.copiar()) { ev.preventDefault(); LAB.emit('aviso-ui', LAB.t('ui.copiado')); } return; }
    if (ctrl && (k === 'v' || k === 'V')) { if (LAB.sim.activo) return; ev.preventDefault(); if (C.pegar().length) { C.confirmar('pegar'); pedirRender(); } return; }
    if (ctrl && (k === 'd' || k === 'D')) { if (LAB.sim.activo) return; ev.preventDefault(); if (C.copiar() && C.pegar().length) { C.confirmar('duplicar'); pedirRender(); } return; }
    if (ctrl && (k === 's' || k === 'S')) { ev.preventDefault(); LAB.emit('accion', 'guardar'); return; }
    if (ctrl) return;
    if (k === 'Escape') { if (cableEnCurso) cancelarCable(); else C.seleccionar([]); return; }
    if (LAB.sim.activo && k !== '+' && k !== '-' && k !== '0') return;
    if (k === 'r' || k === 'R') { rotarSeleccion(ev.shiftKey ? -90 : 90); return; }
    if (k === 'Delete' || k === 'Backspace') { ev.preventDefault(); borrarSeleccion(); return; }
    if (k === '+' || k === '=') { zoomCentro(1.2); return; }
    if (k === '-' || k === '_') { zoomCentro(1 / 1.2); return; }
    if (k === '0') { ajustar(); return; }
    var flechas = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] };
    if (flechas[k] && C.seleccionadas().length) {
      ev.preventDefault();
      est = {}; prepararArrastre();
      est.piezas.forEach(function (o) { C.mover(o.pz, o.x + flechas[k][0], o.y + flechas[k][1]); });
      C.confirmar('mover'); pedirRender();
    }
  }

  function rotarSeleccion(g) {
    var l = C.seleccionadas(); if (!l.length) return;
    l.forEach(function (pz) { C.rotar(pz, g); });
    C.confirmar('rotar'); pedirRender();
  }
  function borrarSeleccion() {
    if (!C.seleccion.length) return;
    C.quitar(C.seleccion.slice());
    C.confirmar('borrar'); pedirRender();
  }
  function zoomCentro(f) { var r = svg.getBoundingClientRect(); zoomEn(r.left + r.width / 2, r.top + r.height / 2, f); }

  /** Encuadra todo el circuito (o el centro si está vacío). */
  function ajustar(soloIds) {
    var r = svg.getBoundingClientRect();
    var piezas = soloIds ? soloIds.map(C.obj).filter(function (o) { return o && o.tipo; }) : C.piezas;
    if (!piezas.length || !r.width) { vista = { x: r.width / 2, y: r.height / 2, s: 1.4 }; aplicarVista(); return; }
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    piezas.forEach(function (pz) { var b = cajaMundo(pz); x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x2); y2 = Math.max(y2, b.y2); });
    var m = soloIds ? 120 : 60;
    var s = U.clamp(Math.min((r.width - m) / (x2 - x1 || 1), (r.height - m) / (y2 - y1 || 1)), LAB.config.zoomMin, soloIds ? 2.5 : 2.2);
    vista.s = s;
    vista.x = r.width / 2 - ((x1 + x2) / 2) * s;
    vista.y = r.height / 2 - ((y1 + y2) / 2) * s;
    aplicarVista();
  }

  /* ============================================ RESALTAR (avisos) ================================= */
  function resaltar(aviso) {
    capaResalte.innerHTML = '';
    var s = '';
    (aviso.piezas || []).forEach(function (id) {
      var pz = C.obj(id); if (!pz) return;
      var d = C.def(pz), c = d._fam.caja(pz, d);
      s += '<rect class="lab-resalte lab-resalte-' + aviso.nivel + '" x="' + (c.x - 8) + '" y="' + (c.y - 8) + '" width="' + (c.w + 16) + '" height="' + (c.h + 16) + '" rx="8" transform="translate(' + pz.x + ' ' + pz.y + ') rotate(' + (pz.rot || 0) + ')"/>';
    });
    (aviso.cables || []).forEach(function (id) {
      var c = C.obj(id); if (!c) return;
      s += '<path class="lab-resalte lab-resalte-' + aviso.nivel + '" d="' + trazoCable(puntosCable(c)) + '" fill="none"/>';
    });
    capaResalte.innerHTML = s;
    if (aviso.piezas && aviso.piezas.length) {
      var pz0 = C.obj(aviso.piezas[0]);
      if (pz0) {
        var b = cajaMundo(pz0), r = svg.getBoundingClientRect(), cx = (b.x + b.x2) / 2, cy = (b.y + b.y2) / 2;
        var sp = aPantalla(cx, cy);
        if (sp.x < 40 || sp.y < 40 || sp.x > r.width - 40 || sp.y > r.height - 40) { vista.x = r.width / 2 - cx * vista.s; vista.y = r.height / 2 - cy * vista.s; aplicarVista(); }
      }
    }
    clearTimeout(resaltar._t);
    resaltar._t = setTimeout(function () { capaResalte.innerHTML = ''; }, 3200);
  }

  /* ================================================ EXPORTAR ====================================== */
  function exportarPNG(nombre) {
    if (!C.piezas.length) return false;
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    C.piezas.forEach(function (pz) { var b = cajaMundo(pz); x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x2); y2 = Math.max(y2, b.y2); });
    C.cables.forEach(function (c) { puntosCable(c).forEach(function (p) { x1 = Math.min(x1, p.x); y1 = Math.min(y1, p.y + 30); x2 = Math.max(x2, p.x); y2 = Math.max(y2, p.y + 30); }); });
    var m = 30; x1 -= m; y1 -= m; x2 += m; y2 += m;
    var ancho = x2 - x1, alto = y2 - y1, escala = Math.min(3, 2400 / Math.max(ancho, alto));
    var copia = '<svg xmlns="' + NS + '" viewBox="' + x1 + ' ' + y1 + ' ' + ancho + ' ' + alto + '" width="' + Math.round(ancho * escala) + '" height="' + Math.round(alto * escala) + '">' +
      '<defs>' + document.getElementById('lab-defs').innerHTML + '</defs>' +
      '<rect x="' + x1 + '" y="' + y1 + '" width="' + ancho + '" height="' + alto + '" fill="#e9e7e2"/>' +
      capaBB.outerHTML + capaPiezas.outerHTML + capaCables.outerHTML + '</svg>';
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = Math.round(ancho * escala); cv.height = Math.round(alto * escala);
      cv.getContext('2d').drawImage(img, 0, 0);
      cv.toBlob(function (b) { if (b) U.descargar(nombre || 'circuito.png', b); }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(copia);
    return true;
  }

  /* ================================================== INICIO ====================================== */
  function iniciar(raiz) {
    escena = raiz.querySelector('.lab-escena');
    svg = raiz.querySelector('.lab-lienzo');
    tooltip = raiz.querySelector('.lab-tooltip');
    svg.innerHTML = '<defs id="lab-defs">' + S.defsBase +
      '<pattern id="lab-g-rejilla" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="0.9" class="lab-punto-rejilla"/></pattern></defs>' +
      '<g class="lab-mundo"><rect class="lab-fondo" x="-20000" y="-20000" width="40000" height="40000" fill="url(#lab-g-rejilla)"/>' +
      '<g class="lab-capa-bb"></g><g class="lab-capa-piezas"></g><g class="lab-capa-cables"></g><g class="lab-capa-resalte"></g><g class="lab-capa-ui"></g></g>';
    mundo = svg.querySelector('.lab-mundo');
    fondo = svg.querySelector('.lab-fondo');
    capaBB = svg.querySelector('.lab-capa-bb');
    capaPiezas = svg.querySelector('.lab-capa-piezas');
    capaCables = svg.querySelector('.lab-capa-cables');
    capaResalte = svg.querySelector('.lab-capa-resalte');
    capaUI = svg.querySelector('.lab-capa-ui');

    svg.addEventListener('pointerdown', alBajar);
    svg.addEventListener('pointermove', alMover);
    svg.addEventListener('pointerup', alSubir);
    svg.addEventListener('pointercancel', alSubir);
    svg.addEventListener('pointerleave', function () { if (!modo) { hoverPin = null; ocultarTooltip(); pedirUI(); } });
    svg.addEventListener('dblclick', alDobleClic);
    svg.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    svg.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var f = Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0015));
      zoomEn(ev.clientX, ev.clientY, f);
    }, { passive: false });
    document.addEventListener('keydown', alTeclado);
    document.addEventListener('keyup', function (ev) { if (ev.key === ' ') espacio = false; });

    LAB.on('doc', pedirRender);
    LAB.on('seleccion', pedirUI);
    LAB.on('sim', function (e) { if (!e.activo) actualizarVisual(true, 0); });
    LAB.on('estadoSim', function () { if (cableEnCurso) cancelarCable(); pedirRender(); });
    w.addEventListener('resize', U.retrasar(function () { LAB.emit('vista', vista); }, 100));
    aplicarVista();
  }

  function actualizarVisual(apagado, dt) {
    C.piezas.forEach(function (pz) {
      var g = mapa[pz.id], d = C.def(pz);
      if (g && d._fam.visual) visualUna(pz, d, g, apagado, dt);
    });
  }

  LAB.lienzo = {
    iniciar: iniciar,
    render: pedirRender,
    actualizarVisual: actualizarVisual,
    ajustar: ajustar,
    zoom: zoomCentro,
    get vista() { return vista; },
    /** Agrega una pieza del catálogo centrada en un punto de la pantalla (o en el centro de la vista). */
    soltar: function (tipo, cx, cy, props) {
      var r = svg.getBoundingClientRect();
      if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
      var p = aMundo(cx, cy), d = LAB.def(tipo);
      if (!d) return null;
      var tmp = { props: U.mezclar({}, d._fam.propsBase || {}, d.props, props || {}), rot: 0 };
      var c = d._fam.caja ? d._fam.caja(tmp, d) : { x: 0, y: 0, w: 0, h: 0 };
      var pz = C.agregar(tipo, p.x - c.x - c.w / 2, p.y - c.y - c.h / 2, props);
      if (!pz) return null;
      if (LAB.sim.activo === false && d.familia === 'placa' && LAB.programaPorDefecto) pz.props.programa = LAB.programaPorDefecto(d) || '';
      C.seleccionar([pz.id]);
      C.confirmar('agregar');
      pedirRender();
      return pz;
    },
    rotar: rotarSeleccion,
    borrar: borrarSeleccion,
    resaltar: resaltar,
    exportarPNG: exportarPNG,
    get colorCable() { return colorCable; },
    set colorCable(c) {
      colorCable = c;
      LAB.almacen.guardar('colorCable', c);
      var sel = C.seleccion.map(C.obj).filter(function (o) { return o && !o.tipo; });
      if (sel.length) { sel.forEach(function (o) { o.color = c; }); C.confirmar('color'); pedirRender(); }
    },
    aPantalla: aPantalla,
    cajaMundo: cajaMundo
  };
})(window);
