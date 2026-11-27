/* =====================================================================================================
   FAMILIA · PLACA DE DESARROLLO (Arduino, ESP32, Raspberry Pi Pico, ESP8266…)
   -----------------------------------------------------------------------------------------------------
   Una sola familia dibuja todas las placas a partir de datos (catalogo/piezas/placas.js):
     placa: {
       w, h, color, forma: 'uno' | 'rect',  estiloPin: 'hembra' | 'pad',  logica: 5 | 3.3,
       ipin: [recomendada, máxima]  (A por pin),   i5v / i3v3: corriente máxima de esos pines,
       pines: [{ id, n, x, y, f: [...], tipo: 'io'|'5V'|'3V3'|'GND'|'VIN'|'NC'|'RST'|'AREF'|'OTRO', lado }],
       internos: [[ids unidos por dentro]],  deco: [{ t: 'usb-b'|'usb-c'|'micro-usb'|'jack'|'chip'|'led'|'texto'|'boton'|'cristal'|'antena'|'modulo-wifi', ... }]
     }
   Ids de pin: "D13", "A0" (como los usa Arduino). En ESP32/ESP8266/Pico el número es el GPIO: "D2" = GPIO2.
   El programa que corre la placa (js/simulacion) decide el modo y nivel de cada pin "io".
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, S = LAB.svg, U = LAB.util;

  function spec(d) { return d.placa; }

  function contorno(p) {
    if (p.forma === 'uno') {
      var W = p.w, H = p.h;
      return '<path d="M4 0H' + (W - 15) + 'L' + W + ' 15V' + (H - 35) + 'L' + (W - 10) + ' ' + (H - 25) + 'V' + (H - 4) +
        'Q' + (W - 10) + ' ' + H + ' ' + (W - 14) + ' ' + H + 'H4Q0 ' + H + ' 0 ' + (H - 4) + 'V4Q0 0 4 0Z" fill="' + p.color + '"/>';
    }
    return S.rect(0, 0, p.w, p.h, p.color, p.radio == null ? 4 : p.radio);
  }

  function deco(o) {
    switch (o.t) {
      case 'usb-b':
        return S.rect(o.x, o.y, 64, 48, 'url(#lab-g-metal-h)', 2) + S.rect(o.x + 8, o.y + 10, 46, 28, '#5f646c', 2);
      case 'usb-c':
        return S.rect(o.x, o.y, o.w || 30, o.h || 12, 'url(#lab-g-metal)', 5) + S.rect(o.x + 4, o.y + 3, (o.w || 30) - 8, (o.h || 12) - 6, '#2b2d31', 3);
      case 'micro-usb':
        return S.rect(o.x, o.y, o.w || 26, o.h || 18, 'url(#lab-g-metal)', 2) + S.rect(o.x + 4, o.y + 4, (o.w || 26) - 8, (o.h || 18) - 9, '#2b2d31', 1);
      case 'mini-usb':
        return S.rect(o.x, o.y, o.w || 30, o.h || 26, 'url(#lab-g-metal)', 2) + S.rect(o.x + 4, o.y + 5, (o.w || 30) - 8, (o.h || 26) - 12, '#2b2d31', 1);
      case 'jack':
        return S.rect(o.x, o.y, 56, 36, '#18181b', 3) + '<circle cx="' + (o.x + 14) + '" cy="' + (o.y + 18) + '" r="9" fill="#303036"/>';
      case 'chip':
        var s = S.rect(o.x, o.y, o.w, o.h, '#202124', 2, ' stroke="#3a3b40" stroke-width="0.6"');
        if (o.txt) s += S.texto(o.x + o.w / 2, o.y + o.h / 2 + 2, o.txt, o.tam || 5, '#bfc3c9');
        if (o.patas) {   // patas laterales de un DIP o QFP visto desde arriba
          for (var i = 6; i < o.w - 3; i += 10) s += S.rect(o.x + i - 2, o.y - 3, 4, 3, S.METAL) + S.rect(o.x + i - 2, o.y + o.h, 4, 3, S.METAL);
        }
        return s;
      case 'metal':
        return S.rect(o.x, o.y, o.w, o.h, 'url(#lab-g-metal)', 2) + (o.txt ? S.texto(o.x + o.w / 2, o.y + o.h / 2 + 2, o.txt, o.tam || 4.5, '#3b3e44') : '');
      case 'led':
        return '<rect x="' + (o.x - 3) + '" y="' + (o.y - 2) + '" width="6" height="4" fill="#e8e4d8"/>' +
          '<circle class="lab-v-led-' + o.id + '" cx="' + o.x + '" cy="' + o.y + '" r="5" fill="url(#' + S.halo(o.color || '#ffb020') + ')" opacity="0"/>' +
          (o.txt ? S.texto(o.x + (o.dx || 0), o.y + (o.dy == null ? -5 : o.dy), o.txt, 3.6, '#fff') : '');
      case 'texto':
        return S.texto(o.x, o.y, o.txt, o.tam || 6, o.color || '#fff', o.ancla, o.extra);
      case 'boton':
        return S.rect(o.x - 7, o.y - 7, 14, 14, '#c9ccd1', 2) + '<circle cx="' + o.x + '" cy="' + o.y + '" r="4.2" fill="' + (o.color || '#c33a2c') + '"/>';
      case 'cristal':
        return S.rect(o.x, o.y, o.w || 22, o.h || 9, 'url(#lab-g-metal)', 4);
      case 'antena':
        return S.trazo('M' + o.x + ' ' + o.y + 'h' + (o.w - 4) + 'v6h-' + (o.w - 8) + 'v6h' + (o.w - 8) + 'v6h-' + (o.w - 8), 1.6, '#d8b04a');
      case 'modulo-wifi':
        return S.rect(o.x, o.y, o.w, o.h, 'url(#lab-g-metal)', 2) + S.texto(o.x + o.w / 2, o.y + o.h / 2 + 2, o.txt || '', 5, '#3b3e44');
      case 'agujero':
        return '<circle cx="' + o.x + '" cy="' + o.y + '" r="5" fill="#f1efe9" stroke="#d8b04a" stroke-width="1.4"/>';
      default: return '';
    }
  }

  function etiqueta(p, info) {
    var dx = 0, dy = 0, anc = 'middle', extra = '';
    var lado = info.lado || 'abajo';
    if (lado === 'abajo') dy = 11;
    else if (lado === 'arriba') dy = -7;
    else if (lado === 'der') { dx = 7; dy = 1.6; anc = 'start'; }
    else if (lado === 'izq') { dx = -7; dy = 1.6; anc = 'end'; }
    var txt = info.n;
    if (lado === 'abajo' || lado === 'arriba') {
      // texto vertical para que quepa entre pines
      var ty = lado === 'abajo' ? p.y + 8 : p.y - 8;
      return '<text x="' + p.x + '" y="' + ty + '" font-size="4.3" fill="#fff" font-family="Arial, Helvetica, sans-serif" text-anchor="' +
        (lado === 'abajo' ? 'end' : 'start') + '" transform="rotate(-90 ' + p.x + ' ' + ty + ')" dominant-baseline="middle">' + U.esc(txt) + '</text>';
    }
    return S.texto(p.x + dx, p.y + dy, txt, 4.3, '#fff', anc, extra);
  }

  LAB.familia('placa', {
    capa: 1,
    propsBase: { programa: '', codigo: '' },

    caja: function (pz, d) { var p = spec(d); return { x: 0, y: 0, w: p.w, h: p.h }; },

    pines: function (pz, d) {
      return spec(d).pines.map(function (q) {
        return LAB.pin(q.id, q.x, q.y, q.n, q.f, { tipo: q.tipo || 'io', lado: q.lado });
      });
    },

    internos: function (pz, d) {
      var p = spec(d), grupos = (p.internos || []).slice();
      var gnd = p.pines.filter(function (q) { return q.tipo === 'GND'; }).map(function (q) { return q.id; });
      if (gnd.length > 1) grupos.push(gnd);
      return grupos;
    },

    /** Pines que sirven de referencia (0 V) para medir voltajes. */
    tierra: function (pz, d) {
      var g = spec(d).pines.filter(function (q) { return q.tipo === 'GND'; })[0];
      return g ? [g.id] : [];
    },

    dibujar: function (pz, d) {
      var p = spec(d), s = '';
      s += contorno(p);
      s += '<g opacity="0.55">' + (p.forma === 'uno' ? '' : S.rect(0, 0, p.w, p.h, 'url(#lab-g-pcb)', p.radio == null ? 4 : p.radio)) + '</g>';
      (p.deco || []).forEach(function (o) { s += deco(o); });
      // pines y sus rótulos
      var dib = p.estiloPin === 'pad' ? S.pad : (p.estiloPin === 'macho' ? S.macho : S.hembra);
      p.pines.forEach(function (q) {
        s += dib(q.x, q.y);
        if (q.n && !p.sinRotulos) s += etiqueta(q, q);
      });
      return s;
    },

    modelo: function (pz, d, ctx) {
      var p = spec(d), els = [], rt = ctx.rt || {};
      var gnd = this.tierra(pz, d)[0];
      if (!gnd) return els;
      var G = ctx.n(gnd), logica = p.logica || 5;
      p.pines.forEach(function (q) {
        var t = q.tipo || 'io';
        if (t === '5V') els.push({ t: 'V', p: ctx.n(q.id), n: G, v: q.v || 5, r: 0.15, etiqueta: q.id, fuente: true, imax: p.i5v || 0.5 });
        else if (t === '3V3') els.push({ t: 'V', p: ctx.n(q.id), n: G, v: q.v || 3.3, r: 0.8, etiqueta: q.id, fuente: true, imax: p.i3v3 || 0.05 });
        else if (t === 'io') {
          var modo = rt.modos && rt.modos[q.id];
          var rint = p.rpin || 25;
          if (modo === 'OUTPUT') {
            var v = 0;
            if (rt.tono && rt.tono[q.id]) v = logica * 0.5;
            else if (rt.servo && rt.servo[q.id] != null) v = logica * 0.075;
            // PWM: el pin conmuta de verdad entre alto y bajo; en cada paso de simulación se toma una
            // "fase" distinta, así el promedio en el tiempo es el ciclo de trabajo (un LED brilla a medias
            // aunque el promedio de voltaje no alcance su caída, como en la vida real)
            else if (rt.pwm && rt.pwm[q.id] != null) v = (LAB.sim && LAB.sim.fase < rt.pwm[q.id] / (p.pwmMax || 255)) ? logica : 0;
            else v = rt.nivel && rt.nivel[q.id] ? logica : 0;
            els.push({ t: 'V', p: ctx.n(q.id), n: G, v: v, r: rint, etiqueta: q.id, pinSalida: true });
          } else if (modo === 'INPUT_PULLUP') {
            els.push({ t: 'V', p: ctx.n(q.id), n: G, v: logica, r: 35000, etiqueta: q.id + '-pullup' });
          } else if (modo === 'INPUT_PULLDOWN') {
            els.push({ t: 'R', a: ctx.n(q.id), b: G, r: 50000 });
          }
        }
      });
      return els;
    },

    visual: function (pz, d, ctx, g) {
      var p = spec(d), rt = ctx.rt || {};
      (p.deco || []).forEach(function (o) {
        if (o.t !== 'led') return;
        var el = LAB.svg.ref(g, '.lab-v-led-' + o.id);
        if (!el) return;
        var on = 0;
        if (ctx.apagado) on = 0;
        else if (o.siempre) on = 1;
        else if (o.pin) {
          if (rt.pwm && rt.pwm[o.pin] != null) on = rt.pwm[o.pin] / 255;
          else on = rt.nivel && rt.nivel[o.pin] && rt.modos && rt.modos[o.pin] === 'OUTPUT' ? 1 : 0;
        } else if (o.serial) on = rt.serialHasta && rt.serialHasta > ctx.ahora ? 1 : 0;
        el.setAttribute('opacity', on.toFixed(2));
      });
    },

    editables: function (pz, d) {
      var opciones = [['', 'Ninguno (sin programa)']];
      Object.keys(LAB.programas).forEach(function (k) {
        var pr = LAB.programas[k];
        if (LAB.sim && LAB.sim.compatible && !LAB.sim.compatible(pr, d)) return;
        opciones.push([k, pr.nombre]);
      });
      return [
        { clave: 'programa', etiqueta: 'Programa cargado en la placa', tipo: 'select', opciones: opciones,
          // al elegir "Mi código" sin haber escrito nada, se abre el editor
          alCambiar: function (p) { if (p.props.programa === 'codigo' && !p.props.codigo && LAB.ui && LAB.ui.editor) setTimeout(function () { LAB.ui.editor.abrir(p.id); }, 0); } },
        { clave: 'codigo', etiqueta: 'Mi código', tipo: 'codigo' }
      ];
    }
  });

  /** Busca (y guarda en caché) un elemento dentro del grupo de una pieza. */
  LAB.svg.ref = function (g, sel) {
    var c = g._refs || (g._refs = {});
    if (c[sel] === undefined) c[sel] = g.querySelector(sel);
    return c[sel];
  };
})(window);
