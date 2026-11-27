/* =====================================================================================================
   FAMILIAS · MÓDULOS E INTERFAZ
   modulo (tarjeta genérica con header: sensores, pantallas, comunicación, drivers, relevadores…) ·
   boton · interruptor · siete-seg · barra-led
   La familia "modulo" se arma 100 % con datos (ver catalogo/piezas/*.js, función M):
     modulo: { cuerpo:{x,y,w,h}, color, titulo, pines:[{id,x,y,n}], deco:[{t,...}], vcc:[min,max],
               logica: 5|3.3, i: consumo (A), salidas: { PIN: { tipo:'analog'|'digital', prop, invertir, umbral } },
               modelo: { tipo: 'puente-h'|'rele'|'regulador', ... } }
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, S = LAB.svg, U = LAB.util;

  var RE_V = /^(VCC|VDD|5V|3V3|3\.3V|V\+|\+|VIN|\+5V|VBAT|BAT\+|IN\+|VS|\+VS|VM)$/i;
  var RE_G = /^(GND|G|-|V-|IN-|BAT-|0V)$/i;

  function ids(d) { return d.modulo.pines.map(function (p) { return p.id; }); }
  function pinV(d) { return d.modulo.pinVcc || LAB.pinPor(ids(d), RE_V); }
  function pinG(d) { return d.modulo.pinGnd || LAB.pinPor(ids(d), RE_G); }

  /* ------------------------------------------- decoraciones ---------------------------------------- */
  function deco(o, m) {
    var c = m.cuerpo, x = o.x != null ? o.x : c.x + c.w / 2, y = o.y != null ? o.y : c.y + c.h * 0.45;
    var ww = o.w || Math.min(c.w * 0.5, 40), h = o.h || Math.min(c.h * 0.5, 30), s = '', i;
    switch (o.t) {
      case 'chip': return S.rect(x - ww / 2, y - h / 2, ww, h, '#1f1f22', 1.5) + (o.txt ? S.texto(x, y + 1.8, o.txt, o.tam || 4, '#bfc3c9') : '');
      case 'metal': return S.rect(x - ww / 2, y - h / 2, ww, h, 'url(#lab-g-metal)', 2) + (o.txt ? S.texto(x, y + 1.8, o.txt, o.tam || 4.5, '#3b3e44') : '');
      case 'mq':
        s += '<circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 18) + '" fill="url(#lab-g-metal)"/><circle cx="' + x + '" cy="' + y + '" r="' + ((o.r || 18) - 4) + '" fill="#8c9097"/>';
        for (i = -2; i <= 2; i++) s += S.pata(x - 12, y + i * 4, x + 12, y + i * 4, 0.6, '#5c6067') + S.pata(x + i * 4, y - 12, x + i * 4, y + 12, 0.6, '#5c6067');
        return s;
      case 'ultra':
        [-1, 1].forEach(function (k) {
          var cx = x + k * 26;
          s += '<circle cx="' + cx + '" cy="' + y + '" r="17" fill="url(#lab-g-metal)"/><circle cx="' + cx + '" cy="' + y + '" r="12" fill="#2b2d31"/>';
          for (var j = -1; j <= 1; j++) s += S.pata(cx - 9, y + j * 4, cx + 9, y + j * 4, 0.6, '#4a4d54');
        });
        return s + S.texto(x - 26, y + 26, 'T', 5, '#fff') + S.texto(x + 26, y + 26, 'R', 5, '#fff');
      case 'pir': return '<circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 22) + '" fill="#f4f4f2"/><circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 22) + '" fill="url(#lab-g-domo)"/>' +
        S.trazo('M' + (x - 14) + ' ' + y + 'h28M' + x + ' ' + (y - 14) + 'v28', 0.6, '#d8d8d4');
      case 'domo': return '<circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 6) + '" fill="' + (o.color || '#f4f4f2') + '"/><circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 6) + '" fill="url(#lab-g-domo)"/>';
      case 'sensor': return S.rect(x - (o.w || 8) / 2, y - (o.h || 8) / 2, o.w || 8, o.h || 8, o.color || '#2b2d31', 1) + (o.ventana ? '<circle cx="' + x + '" cy="' + y + '" r="' + (o.w || 8) * 0.25 + '" fill="#6b5a3a"/>' : '');
      case 'lcd': {
        var cols = o.cols || 16, filas = o.filas || 2, cw = 5.2, chh = 8.6;
        var Wl = cols * cw + 14, Hl = filas * chh + 12;
        var verde = o.color !== 'azul';
        s += S.rect(x - Wl / 2 - 6, y - Hl / 2 - 6, Wl + 12, Hl + 12, '#1d1d20', 2);
        s += '<rect class="lab-v-fondo" x="' + (x - Wl / 2) + '" y="' + (y - Hl / 2) + '" width="' + Wl + '" height="' + Hl + '" fill="' + (verde ? '#8fb33a' : '#2a5fd6') + '" opacity="0.55"/>';
        for (i = 0; i < filas; i++) {
          s += '<text class="lab-v-lcd-' + i + '" x="' + (x - Wl / 2 + 7) + '" y="' + (y - Hl / 2 + 6 + (i + 1) * chh - 1.5) + '" font-size="7.4" fill="' + (verde ? '#1c2a0a' : '#e9f1ff') +
            '" font-family="Consolas, \'Courier New\', monospace" textLength="' + (cols * cw) + '" lengthAdjust="spacingAndGlyphs" xml:space="preserve"></text>';
        }
        return s;
      }
      case 'oled': case 'tft': {
        var Wo = o.w || 46, Ho = o.h || 26, fondo = o.t === 'tft' ? '#0d1a2a' : '#050506';
        s += S.rect(x - Wo / 2 - 3, y - Ho / 2 - 3, Wo + 6, Ho + 6, '#26272b', 2) + '<rect class="lab-v-fondo" x="' + (x - Wo / 2) + '" y="' + (y - Ho / 2) + '" width="' + Wo + '" height="' + Ho + '" fill="' + fondo + '"/>';
        for (i = 0; i < (o.filas || 3); i++) s += '<text class="lab-v-lcd-' + i + '" x="' + (x - Wo / 2 + 3) + '" y="' + (y - Ho / 2 + 8 + i * 8) + '" font-size="6.4" fill="' + (o.tinta || '#7fd7ff') + '" font-family="Consolas, monospace" xml:space="preserve"></text>';
        return s;
      }
      case 'epaper': return S.rect(x - ww / 2, y - h / 2, ww, h, '#e8e6df', 1) + S.texto(x, y + 2, 'e-paper', 5, '#555');
      case 'rele':
        for (i = 0; i < (o.n || 1); i++) {
          var rx = x - ((o.n || 1) - 1) * 18 + i * 36;
          s += S.rect(rx - 15, y - 18, 30, 36, '#2a5fd6', 2) + S.texto(rx, y - 2, 'SRD-05VDC', 3.4, '#fff') + S.texto(rx, y + 6, '10A 250VAC', 2.8, '#dbe6ff');
          s += '<circle class="lab-v-k' + i + '" cx="' + (rx + 11) + '" cy="' + (y + 22) + '" r="2.2" fill="#ff3b2f" opacity="0.15"/>';
        }
        return s;
      case 'bornera':
        for (i = 0; i < (o.n || 2); i++) {
          var bx = (o.x || 0) + i * 10 * (o.dir === 'v' ? 0 : 1), by = (o.y || 0) + i * 10 * (o.dir === 'v' ? 1 : 0);
          s += S.rect(bx - 5, by - 5, 10, 10, o.color || '#2f8f5a', 0.5) + '<circle cx="' + bx + '" cy="' + by + '" r="3" fill="url(#lab-g-metal)"/>' + S.pata(bx - 2, by - 2, bx + 2, by + 2, 0.8, '#555');
        }
        return s;
      case 'pot': return S.rect(x - 6, y - 6, 12, 12, '#2a5fd6', 1.5) + '<circle cx="' + x + '" cy="' + y + '" r="4" fill="#e8e8e8"/>' + S.pata(x - 2.5, y, x + 2.5, y, 1, '#666');
      case 'led': return '<rect x="' + (x - 2.5) + '" y="' + (y - 1.5) + '" width="5" height="3" fill="#e8e4d8"/><circle class="lab-v-pwr" cx="' + x + '" cy="' + y + '" r="4.5" fill="url(#' + S.halo(o.color || '#ff3b2f') + ')" opacity="0"/>';
      case 'antena': return S.trazo('M' + x + ' ' + y + 'h' + (ww - 4) + 'v5h-' + (ww - 8) + 'v5h' + (ww - 8) + 'v5h-' + (ww - 8), 1.4, '#d8b04a');
      case 'antena-ext': return S.rect(x - 2, y - (o.h || 40), 4, o.h || 40, '#1d1d20', 2) + S.rect(x - 4, y - 6, 8, 8, 'url(#lab-g-metal)', 1);
      case 'resorte': return S.trazo('M' + x + ' ' + y + 'l4 -3l-8 -3l8 -3l-8 -3l8 -3l-8 -3l8 -3l-8 -3l4 -2', 1.2, '#d8b04a');
      case 'sd': return S.rect(x - ww / 2, y - h / 2, ww, h, 'url(#lab-g-metal)', 2) + S.rect(x - ww / 2 + 4, y - h / 2 + 4, ww - 8, h * 0.6, '#2b2d31', 1) + S.texto(x, y + h * 0.35, o.txt || 'micro SD', 4, '#3b3e44');
      case 'cristal': return S.rect(x - 9, y - 4, 18, 8, 'url(#lab-g-metal)', 4);
      case 'disipador':
        s += S.rect(x - ww / 2, y - h / 2, ww, h, '#1d1d20', 1);
        for (i = 0; i < 7; i++) s += S.rect(x - ww / 2 + 2 + i * (ww - 4) / 7, y - h / 2, (ww - 4) / 14, h, '#3a3c42');
        return s;
      case 'boton': return S.rect(x - 6, y - 6, 12, 12, '#c9ccd1', 1.5) + '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="' + (o.color || '#2b2d31') + '"/>';
      case 'ir': return '<circle cx="' + (x - 7) + '" cy="' + y + '" r="5" fill="#e8f0ff" opacity="0.9"/><circle cx="' + (x + 7) + '" cy="' + y + '" r="5" fill="#1d1d20"/>';
      case 'matriz':   // o.k: número de matriz dentro del módulo (el MAX7219 más cercano a DIN es el 0)
        s += S.rect(x - 34, y - 34, 68, 68, '#1d1d20', 2);
        for (i = 0; i < 64; i++) s += '<circle class="lab-v-mx' + (o.k || 0) + '-' + i + '" cx="' + (x - 28 + (i % 8) * 8) + '" cy="' + (y - 28 + Math.floor(i / 8) * 8) + '" r="3" fill="#3a2020"/>';
        return s;
      case 'neopixel':
        for (i = 0; i < (o.n || 8); i++) s += S.rect(x - (o.n || 8) * 6 + i * 12 + 1, y - 5, 10, 10, '#f2f0ea', 1) + '<circle class="lab-v-px' + i + '" cx="' + (x - (o.n || 8) * 6 + i * 12 + 6) + '" cy="' + y + '" r="2.6" fill="#ddd"/>';
        return s;
      case 'anillo': {   // NeoPixel en círculo
        var ra = o.r || 22, na = o.n || 12;
        s += '<circle cx="' + x + '" cy="' + y + '" r="' + (ra + 6) + '" fill="#1d1d20"/><circle cx="' + x + '" cy="' + y + '" r="' + (ra - 6) + '" fill="#f1efe9"/>';
        for (i = 0; i < na; i++) {
          var aa = -Math.PI / 2 + i * 2 * Math.PI / na, px = x + ra * Math.cos(aa), py = y + ra * Math.sin(aa);
          s += S.rect(px - 4, py - 4, 8, 8, '#f2f0ea', 1) + '<circle class="lab-v-px' + i + '" cx="' + px.toFixed(2) + '" cy="' + py.toFixed(2) + '" r="2.4" fill="#ddd"/>';
        }
        return s;
      }
      case 'digitos': {   // display de n dígitos de 7 segmentos (TM1637, MAX7219); dosPuntos: el ":" de reloj
        var nd = o.n || 4, Wd = o.w || 76, Hd = o.h || 30, dw = Wd / nd, esc = Math.min((dw - 2) / 31, (Hd - 4) / 41), x0d = x - Wd / 2, y0d = y - Hd / 2;
        s += S.rect(x0d - 2, y0d - 2, Wd + 4, Hd + 4, '#141416', 1.5);
        for (i = 0; i < nd; i++) {
          s += '<g transform="translate(' + (x0d + i * dw + (dw - 31 * esc) / 2).toFixed(2) + ' ' + (y0d + (Hd - 41 * esc) / 2).toFixed(2) + ') scale(' + esc.toFixed(3) + ')">';
          Object.keys(SEG).forEach(function (k) { if (k === 'dp' && !o.punto) return; s += '<path d="' + SEG[k] + '" fill="#3a2a2a"/><path class="lab-v-dg' + i + '-' + k + '" d="' + SEG[k] + '" fill="#ff3b2f" opacity="0"/>'; });
          s += '</g>';
        }
        if (o.dosPuntos) {
          var cxp = x0d + dw * Math.floor(nd / 2);
          s += '<circle class="lab-v-dgc" cx="' + cxp.toFixed(2) + '" cy="' + (y - Hd * 0.16).toFixed(2) + '" r="1.3" fill="#ff3b2f" opacity="0"/><circle class="lab-v-dgc" cx="' + cxp.toFixed(2) + '" cy="' + (y + Hd * 0.16).toFixed(2) + '" r="1.3" fill="#ff3b2f" opacity="0"/>';
        }
        return s;
      }
      case 'teclado': {
        var fil = o.filas || 4, col = o.cols || 4, t = o.teclas || '123A456B789C*0#D';
        for (i = 0; i < fil * col; i++) {
          var kx = x - col * 9 + (i % col) * 18 + 9, ky = y - fil * 9 + Math.floor(i / col) * 18 + 9;
          s += S.rect(kx - 7, ky - 7, 14, 14, '#2a2c31', 2) + S.texto(kx, ky + 2.2, t[i] || '', 6, '#fff');
        }
        return s;
      }
      case 'joystick': return '<circle cx="' + x + '" cy="' + y + '" r="20" fill="#2b2d31"/><circle cx="' + x + '" cy="' + y + '" r="12" fill="#1d1d20"/><circle class="lab-v-palanca" cx="' + x + '" cy="' + y + '" r="8" fill="#444"/>';
      case 'rueda': return '<circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 14) + '" fill="#2b2d31"/><circle cx="' + x + '" cy="' + y + '" r="' + ((o.r || 14) * 0.45) + '" fill="#8c9097"/>';
      case 'jack': return S.rect(x - 10, y - 8, 20, 16, '#18181b', 2) + '<circle cx="' + x + '" cy="' + y + '" r="4" fill="#3a3a3a"/>';
      case 'usb': return S.rect(x - 8, y - 4, 16, 8, 'url(#lab-g-metal)', 2);
      case 'bobina': return '<circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 14) + '" fill="#b5651d"/><circle cx="' + x + '" cy="' + y + '" r="' + ((o.r || 14) * 0.4) + '" fill="#2b2d31"/>';
      case 'flecha': return S.trazo('M' + (x - 8) + ' ' + y + 'h16m-4 -4l4 4l-4 4', 1.2, '#fff');
      case 'texto': return S.texto(x, y, o.txt, o.tam || 5, o.color || '#fff');
      case 'agujero': return '<circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 3.5) + '" fill="#f1efe9" stroke="#d8b04a" stroke-width="1"/>';
      default: return '';
    }
  }

  /* ================================================ MÓDULO ========================================= */
  LAB.familia('modulo', {
    capa: 1,
    caja: function (pz, d) { var c = d.modulo.cuerpo; return { x: c.x, y: c.y, w: c.w, h: c.h }; },
    pines: function (pz, d) {
      return d.modulo.pines.map(function (p) { return LAB.pin(p.id, p.x, p.y, p.n || p.id, LAB.funcionesPorNombre(p.n || p.id)); });
    },
    internos: function (pz, d) {
      // pines con el mismo rótulo (dos GND, dos VCC…) están unidos dentro del módulo
      var porNombre = {}, grupos = (d.modulo.internos || []).slice();
      d.modulo.pines.forEach(function (p) { (porNombre[p.n] = porNombre[p.n] || []).push(p.id); });
      Object.keys(porNombre).forEach(function (k) { if (porNombre[k].length > 1) grupos.push(porNombre[k]); });
      return grupos;
    },
    tierra: function (pz, d) { var g = pinG(d); return g && d.modulo.esFuente ? [g] : []; },
    dibujar: function (pz, d) {
      var m = d.modulo, c = m.cuerpo, s = '';
      s += S.rect(c.x, c.y, c.w, c.h, m.color || '#1f5fa8', m.radio == null ? 3 : m.radio);
      s += S.rect(c.x, c.y, c.w, c.h, 'url(#lab-g-pcb)', m.radio == null ? 3 : m.radio);
      if (m.agujeros !== false && c.w > 40 && c.h > 30) {
        s += deco({ t: 'agujero', x: c.x + 5, y: c.y + 5 }, m) + deco({ t: 'agujero', x: c.x + c.w - 5, y: c.y + 5 }, m);
      }
      (m.deco || []).forEach(function (o) { s += deco(o, m); });
      if (m.titulo) s += S.texto(m.tx != null ? m.tx : c.x + c.w / 2, m.ty != null ? m.ty : c.y + 9, m.titulo, m.tamTitulo || 5, m.tinta || '#fff', 'middle', ' font-weight="700"');
      var tipo = m.tipoPin || 'macho';
      m.pines.forEach(function (p) {
        if (tipo === 'bornera') s += deco({ t: 'bornera', x: p.x, y: p.y, n: 1, color: m.colorBornera }, m);
        else if (tipo === 'pad') s += S.pad(p.x, p.y);
        else s += S.macho(p.x, p.y);
        if (m.rotulos !== false) {
          var ty = p.y + (p.rot === 'abajo' ? 8 : -7);
          s += '<text x="' + p.x + '" y="' + ty + '" font-size="3.9" fill="' + (m.tinta || '#fff') + '" font-family="Arial, Helvetica, sans-serif" text-anchor="' +
            (p.rot === 'abajo' ? 'end' : 'start') + '" transform="rotate(-90 ' + p.x + ' ' + ty + ')" dominant-baseline="middle">' + U.esc(p.n || p.id) + '</text>';
        }
      });
      return s;
    },
    modelo: function (pz, d, ctx) {
      var m = d.modulo, els = [], V = pinV(d), G = pinG(d);
      if (m.modelo && LAB.modelos[m.modelo.tipo]) els = els.concat(LAB.modelos[m.modelo.tipo](pz, d, ctx, m.modelo));
      // resistencias internas fijas: [[pinA, pinB, ohms]] (divisores, shunts de medición…)
      (m.resistencias || []).forEach(function (r, i) { els.push({ t: 'R', a: ctx.n(r[0]), b: ctx.n(r[1]), r: r[2], etiqueta: 'RI' + i }); });
      if (V && G && m.i) {
        var vnom = m.vcc ? (m.vcc[0] + m.vcc[1]) / 2 : 5;
        els.push({ t: 'R', a: ctx.n(V), b: ctx.n(G), r: vnom / m.i, etiqueta: 'ICC' });
      }
      if (V && G && m.salidas) {
        var vcc = ctx.dvPrev(V, G);
        if (vcc > (m.vcc ? m.vcc[0] * 0.8 : 2.5)) {
          Object.keys(m.salidas).forEach(function (k) {
            var o = m.salidas[k], val = +pz.props[o.prop || 'valor'], rango = o.rango || [0, 100];
            var f = U.clamp((val - rango[0]) / (rango[1] - rango[0]), 0, 1), v;
            if (o.tipo === 'digital') { var on = val >= (o.umbral != null ? o.umbral : (rango[0] + rango[1]) / 2); if (o.invertir) on = !on; v = on ? vcc : 0; }
            else v = (o.invertir ? 1 - f : f) * vcc;
            els.push({ t: 'V', p: ctx.n(k), n: ctx.n(G), v: v, r: o.tipo === 'digital' ? 500 : 1000, etiqueta: 'S-' + k });
          });
        }
      }
      return els;
    },
    visual: function (pz, d, ctx, g) {
      var m = d.modulo, V = pinV(d), G = pinG(d);
      var on = !ctx.apagado && V && G && ctx.dv(V, G) > (m.vcc ? m.vcc[0] * 0.8 : 2.5);
      var pwr = S.ref(g, '.lab-v-pwr');
      if (pwr) pwr.setAttribute('opacity', on ? '0.9' : '0');
      if (m.modelo && m.modelo.tipo === 'rele' && ctx.rt.activos) {
        ctx.rt.activos.forEach(function (a, i) { var k = S.ref(g, '.lab-v-k' + i); if (k) k.setAttribute('opacity', a && on ? '1' : '0.15'); });
      }
      if (m.pantalla) {
        var lineas = on ? this.textoPantalla(pz, d, ctx) : [];
        var fondo = S.ref(g, '.lab-v-fondo');
        if (fondo) fondo.setAttribute('opacity', on ? '0.95' : '0.55');
        for (var i = 0; i < (m.pantalla.filas || 2); i++) {
          var t = S.ref(g, '.lab-v-lcd-' + i);
          if (t) { var txt = lineas[i] || ''; if (t.textContent !== txt) t.textContent = txt; }
        }
      }
    },
    /** Texto que el programa de la placa mandó a la pantalla (si el bus está bien conectado). */
    textoPantalla: function (pz, d, ctx) {
      var m = d.modulo, bus = m.pantalla.bus || 'i2c';
      var pinBus = bus === 'i2c' ? LAB.pinPor(ids(d), /^SDA$/i) : LAB.pinPor(ids(d), /^(RS|DIN|MOSI|SDA)$/i);
      if (!pinBus) return [];
      var l = ctx.placaEn(pinBus);
      for (var i = 0; i < l.length; i++) {
        var ok = bus !== 'i2c' || l[i].f.indexOf('SDA') >= 0;
        if (ok && l[i].rt && l[i].rt.lcd) return l[i].rt.lcd;
      }
      return [];
    },
    lecturas: function (pz, d, ctx) {
      var m = d.modulo, V = pinV(d), G = pinG(d), l = [];
      if (V && G) l.push(['Alimentación', U.si(ctx.dv(V, G), 'V') + (m.vcc ? ' (acepta ' + m.vcc[0] + '–' + m.vcc[1] + ' V)' : '')]);
      if (m.i) l.push(['Consumo típico', U.si(m.i, 'A')]);
      if (m.salidas) Object.keys(m.salidas).forEach(function (k) { l.push(['Salida ' + k, U.si(ctx.dv(k, G), 'V')]); });
      if (m.logica) l.push(['Nivel lógico', m.logica === 3.3 ? '3.3 V (no tolera 5 V)' : m.logica + ' V']);
      return l;
    },
    revisar: function (pz, d, ctx) {
      var m = d.modulo, V = pinV(d), G = pinG(d), av = [];
      if (V && G) av = av.concat(LAB.revisarAlimentacion(pz, d, ctx, V, G, m.vcc));
      if (m.logica === 3.3 && G) {
        m.pines.forEach(function (p) {
          if (p.id === V || p.id === G || RE_V.test(p.n || p.id) || RE_G.test(p.n || p.id)) return;
          if (ctx.conectado(p.id) && ctx.dv(p.id, G) > 3.7) av.push({ nivel: 'error', clave: 'logica33', vars: { pin: p.n || p.id, v: U.si(ctx.dv(p.id, G), 'V') } });
        });
      }
      return av;
    },
    editables: function (pz, d) {
      var m = d.modulo, l = (m.editables || []).slice();
      return l;
    }
  });

  /* ================================================ BOTÓN ========================================== */
  function presionado(pz, rt) { var p = !!(pz.props.fijo || (rt && rt.presionado)); return pz.props.nc ? !p : p; }

  LAB.familia('boton', {
    capa: 1,
    propsBase: { fijo: false, color: '#c33a2c' },
    caja: function (pz, d) { return d.patas === 4 ? { x: -4, y: -4, w: 28, h: 38 } : { x: -6, y: -26, w: 32, h: 28 }; },
    pines: function (pz, d) {
      if (d.patas === 4) return [LAB.pin('1a', 0, 0, 'Pata 1 (unida a 1b)'), LAB.pin('2a', 20, 0, 'Pata 2 (unida a 2b)'), LAB.pin('1b', 0, 30, 'Pata 1b'), LAB.pin('2b', 20, 30, 'Pata 2b')];
      return [LAB.pin('1a', 0, 0, 'Terminal 1'), LAB.pin('2a', 20, 0, 'Terminal 2')];
    },
    internos: function (pz, d) { return d.patas === 4 ? [['1a', '1b'], ['2a', '2b']] : []; },
    dibujar: function (pz, d) {
      var s = '';
      if (d.patas === 4) {
        s += S.pata(0, 0, 3, 5) + S.pata(20, 0, 17, 5) + S.pata(0, 30, 3, 25) + S.pata(20, 30, 17, 25);
        s += S.rect(-2, 3, 24, 24, '#2b2d31', 2) + S.rect(0, 5, 20, 20, '#3a3c41', 1.5);
        s += '<circle cx="2" cy="7" r="1" fill="#777"/><circle cx="18" cy="7" r="1" fill="#777"/><circle cx="2" cy="23" r="1" fill="#777"/><circle cx="18" cy="23" r="1" fill="#777"/>';
        s += '<circle class="lab-v-tecla" cx="10" cy="15" r="6.5" fill="' + (d.color || pz.props.color) + '"/>';
        return s;
      }
      s += S.pata(0, 0, 3, -8) + S.pata(20, 0, 17, -8);
      if (d.forma === 'seta') return s + S.rect(-4, -14, 28, 8, '#f2c230', 1) + '<circle class="lab-v-tecla" cx="10" cy="-18" r="12" fill="#d6332b"/>';
      if (d.forma === 'final') return s + S.rect(-4, -20, 28, 12, '#1d1d20', 1) + S.trazo('M-2 -20L24 -27', 2, '#c9ccd1') + '<circle cx="24" cy="-27" r="2.5" fill="#c9ccd1" class="lab-v-tecla"/>';
      return s + S.rect(-3, -20, 26, 12, '#2b2d31', 2) + '<circle class="lab-v-tecla" cx="10" cy="-17" r="7" fill="' + (d.color || pz.props.color) + '"/>';
    },
    modelo: function (pz, d, ctx) { return [{ t: 'R', a: ctx.n('1a'), b: ctx.n('2a'), r: presionado(pz, ctx.rt) ? 0.05 : 1e9, etiqueta: 'SW', interruptor: true }]; },
    visual: function (pz, d, ctx, g) {
      var t = S.ref(g, '.lab-v-tecla'); if (!t) return;
      t.setAttribute('opacity', presionado(pz, ctx.rt) !== !!pz.props.nc ? '0.6' : '1');
    },
    siempreVisual: true,
    interactuar: {
      abajo: function (pz, rt) { rt.presionado = true; return true; },
      arriba: function (pz, rt) { rt.presionado = false; return true; }
    },
    lecturas: function (pz, d, ctx) { return [['Estado', presionado(pz, ctx.rt) ? 'Cerrado (deja pasar corriente)' : 'Abierto'], ['Cómo usarlo', 'Durante la simulación, mantenlo presionado con el cursor o el dedo']]; },
    editables: function () { return [{ clave: 'fijo', etiqueta: 'Dejarlo presionado', tipo: 'check' }]; }
  });

  /* ============================================== INTERRUPTOR ====================================== */
  LAB.familia('interruptor', {
    capa: 1,
    propsBase: { pos: 0 },
    caja: function (pz, d) { return d.forma === 'dip' ? { x: -6, y: -2, w: d.n * 10 + 2, h: 34 } : { x: -8, y: -26, w: 36, h: 28 }; },
    pines: function (pz, d) {
      if (d.forma === 'dip') { var l = []; for (var i = 0; i < d.n; i++) { l.push(LAB.pin('a' + (i + 1), i * 10, 30, 'Interruptor ' + (i + 1) + ' (lado A)')); l.push(LAB.pin('b' + (i + 1), i * 10, 0, 'Interruptor ' + (i + 1) + ' (lado B)')); } return l; }
      if (d.polos === 1) return [LAB.pin('1', 0, 0, 'Terminal 1'), LAB.pin('2', 20, 0, 'Terminal 2')];
      return [LAB.pin('1', 0, 0, 'Posición 1'), LAB.pin('C', 10, 0, 'Común (central)'), LAB.pin('2', 20, 0, 'Posición 2')];
    },
    dibujar: function (pz, d) {
      var s = '';
      if (d.forma === 'dip') {
        for (var i = 0; i < d.n; i++) s += S.rect(i * 10 - 2, -1, 4, 5, S.METAL) + S.rect(i * 10 - 2, 26, 4, 5, S.METAL);
        s += S.rect(-5, 3, d.n * 10, 24, '#c2362e', 1.5);
        for (var j = 0; j < d.n; j++) s += S.rect(j * 10 - 3, 7, 6, 16, '#f2f0ea', 0.8) + '<rect class="lab-v-dip' + j + '" x="' + (j * 10 - 2.5) + '" y="16" width="5" height="6" fill="#2b2d31"/>';
        return s;
      }
      s += S.pata(0, 0, 0, -8) + (d.polos === 1 ? '' : S.pata(10, 0, 10, -8)) + S.pata(20, 0, 20, -8);
      if (d.forma === 'palanca') return s + S.rect(-6, -20, 32, 12, 'url(#lab-g-metal)', 2) + '<g class="lab-v-palanca"><rect x="8" y="-34" width="4" height="16" rx="2" fill="#d9dbe0"/></g>';
      if (d.forma === 'balancin') return s + S.rect(-6, -22, 32, 14, '#1d1d20', 2) + '<g class="lab-v-palanca"><rect x="-2" y="-21" width="12" height="12" fill="#d6332b"/></g>';
      return s + S.rect(-6, -18, 32, 10, '#2b2d31', 1.5) + '<g class="lab-v-palanca"><rect x="0" y="-24" width="8" height="8" rx="1" fill="#e8e8e8"/></g>';
    },
    modelo: function (pz, d, ctx) {
      if (d.forma === 'dip') {
        var els = [], est = pz.props.estados || [];
        for (var i = 0; i < d.n; i++) els.push({ t: 'R', a: ctx.n('a' + (i + 1)), b: ctx.n('b' + (i + 1)), r: est[i] ? 0.05 : 1e9, etiqueta: 'SW' + i, interruptor: true });
        return els;
      }
      var p = +pz.props.pos;
      if (d.polos === 1) return [{ t: 'R', a: ctx.n('1'), b: ctx.n('2'), r: p ? 0.05 : 1e9, etiqueta: 'SW', interruptor: true }];
      return [{ t: 'R', a: ctx.n('C'), b: ctx.n('1'), r: p ? 1e9 : 0.05, etiqueta: 'SW1', interruptor: true }, { t: 'R', a: ctx.n('C'), b: ctx.n('2'), r: p ? 0.05 : 1e9, etiqueta: 'SW2', interruptor: true }];
    },
    visual: function (pz, d, ctx, g) {
      if (d.forma === 'dip') {
        var est = pz.props.estados || [];
        for (var i = 0; i < d.n; i++) { var r = S.ref(g, '.lab-v-dip' + i); if (r) r.setAttribute('y', est[i] ? '8' : '16'); }
        return;
      }
      var p = S.ref(g, '.lab-v-palanca'); if (!p) return;
      var on = +pz.props.pos;
      p.setAttribute('transform', d.forma === 'palanca' ? 'rotate(' + (on ? 25 : -25) + ' 10 -20)' : (d.forma === 'balancin' ? 'translate(' + (on ? 10 : 0) + ' 0)' : 'translate(' + (on ? 12 : 0) + ' 0)'));
    },
    siempreVisual: true,
    interactuar: {
      abajo: function (pz, rt, local, d) {
        if (d.forma === 'dip') {
          var i = U.clamp(Math.round(local.x / 10), 0, d.n - 1), est = (pz.props.estados || []).slice();
          est[i] = !est[i];
          LAB.circuito.prop(pz, 'estados', est);
        } else LAB.circuito.prop(pz, 'pos', +pz.props.pos ? 0 : 1);
        return true;
      }
    },
    lecturas: function (pz, d) {
      if (d.forma === 'dip') return [['Encendidos', (pz.props.estados || []).map(function (e, i) { return e ? i + 1 : null; }).filter(Boolean).join(', ') || 'Ninguno']];
      return [['Posición', +pz.props.pos ? (d.polos === 1 ? 'Encendido' : 'Común con 2') : (d.polos === 1 ? 'Apagado' : 'Común con 1')], ['Cómo usarlo', 'Durante la simulación, haz clic sobre él']];
    },
    editables: function (pz, d) { return d.forma === 'dip' ? [] : [{ clave: 'pos', etiqueta: 'Encendido / posición 2', tipo: 'check', numero: true }]; }
  });

  /* ======================================== DISPLAY DE 7 SEGMENTOS ================================= */
  var SEG = {
    a: 'M8 3h18l-3 3h-12z', b: 'M27 4l-2.4 15l-3 -2l2 -11z', c: 'M24.4 21l-2.4 15l-2 -3l1.6 -10z', d: 'M3 38h18l-3 -3h-12z',
    e: 'M2.6 36l2.4 -15l2.4 2l-2 10z', f: 'M5.4 19l2.4 -15l2.4 2.6l-2 10.4z', g: 'M6 20l2.6 -2h14l2 2l-2.6 2h-14z', dp: 'M26 36a2 2 0 1 0 0.1 0z'
  };
  LAB.familia('siete-seg', {
    capa: 1,
    propsBase: { comun: 'catodo', color: 'rojo' },
    caja: function () { return { x: -6, y: -4, w: 52, h: 68 }; },
    pines: function () {
      var top = ['g', 'f', 'COM1', 'a', 'b'], bot = ['e', 'd', 'COM2', 'c', 'dp'], l = [];
      top.forEach(function (n, i) { l.push(LAB.pin(n, i * 10, 0, n === 'COM1' ? 'Común' : 'Segmento ' + n)); });
      bot.forEach(function (n, i) { l.push(LAB.pin(n, i * 10, 60, n === 'COM2' ? 'Común' : 'Segmento ' + n)); });
      return l;
    },
    internos: function () { return [['COM1', 'COM2']]; },
    dibujar: function (pz) {
      var c = (LAB.coloresLed[pz.props.color] || LAB.coloresLed.rojo).luz, s = '';
      for (var i = 0; i < 5; i++) s += S.rect(i * 10 - 1.5, -2, 3, 6, S.METAL) + S.rect(i * 10 - 1.5, 56, 3, 6, S.METAL);
      s += S.rect(-5, 3, 50, 54, '#1d1d20', 2) + '<g transform="translate(4 10) scale(1.05)">';
      Object.keys(SEG).forEach(function (k) { s += '<path d="' + SEG[k] + '" fill="#3a2a2a"/><path class="lab-v-seg-' + k + '" d="' + SEG[k] + '" fill="' + c + '" opacity="0"/>'; });
      return s + '</g>';
    },
    modelo: function (pz, d, ctx) {
      var C = ctx.n('COM1'), an = pz.props.comun === 'anodo', vf = (LAB.coloresLed[pz.props.color] || LAB.coloresLed.rojo).vf;
      return Object.keys(SEG).map(function (k) { return an ? { t: 'D', a: C, k: ctx.n(k), vf: vf, ron: 15, etiqueta: k } : { t: 'D', a: ctx.n(k), k: C, vf: vf, ron: 15, etiqueta: k }; });
    },
    visual: function (pz, d, ctx, g) {
      Object.keys(SEG).forEach(function (k) {
        var el = S.ref(g, '.lab-v-seg-' + k); if (!el) return;
        var I = ctx.apagado ? 0 : ctx.i(k);
        el.setAttribute('opacity', I > 0.0002 && I < 0.1 ? Math.pow(U.clamp(I / 0.01, 0.1, 1), 0.5).toFixed(2) : '0');
      });
    },
    revisar: function (pz, d, ctx) {
      var av = [];
      Object.keys(SEG).forEach(function (k) { if (ctx.i(k) > 0.03) av.push({ nivel: 'error', clave: 'segmentoSinR', vars: { seg: k } }); });
      return av.slice(0, 1);
    },
    editables: function () {
      return [{ clave: 'comun', etiqueta: 'Tipo', tipo: 'select', opciones: [['catodo', 'Cátodo común'], ['anodo', 'Ánodo común']] },
        { clave: 'color', etiqueta: 'Color', tipo: 'select', opciones: [['rojo', 'Rojo'], ['verde', 'Verde'], ['azul', 'Azul'], ['amarillo', 'Amarillo'], ['blanco', 'Blanco']] }];
    }
  });

  /* ============================================ BARRA DE 10 LEDS =================================== */
  LAB.familia('barra-led', {
    capa: 1,
    caja: function () { return { x: -6, y: -2, w: 102, h: 34 }; },
    pines: function () {
      var l = [];
      for (var i = 0; i < 10; i++) { l.push(LAB.pin('A' + (i + 1), i * 10, 30, 'Ánodo LED ' + (i + 1))); l.push(LAB.pin('K' + (i + 1), i * 10, 0, 'Cátodo LED ' + (i + 1))); }
      return l;
    },
    dibujar: function () {
      var s = '';
      for (var i = 0; i < 10; i++) s += S.rect(i * 10 - 1.5, -1, 3, 5, S.METAL) + S.rect(i * 10 - 1.5, 26, 3, 5, S.METAL);
      s += S.rect(-5, 3, 100, 24, '#1d1d20', 1.5);
      for (var j = 0; j < 10; j++) s += S.rect(j * 10 - 3, 7, 6, 16, '#3a2020', 0.5) + '<rect class="lab-v-b' + j + '" x="' + (j * 10 - 3) + '" y="7" width="6" height="16" rx="0.5" fill="#ff3b2f" opacity="0"/>';
      return s;
    },
    modelo: function (pz, d, ctx) { var l = []; for (var i = 1; i <= 10; i++) l.push({ t: 'D', a: ctx.n('A' + i), k: ctx.n('K' + i), vf: 2, ron: 15, etiqueta: 'L' + i }); return l; },
    visual: function (pz, d, ctx, g) {
      for (var i = 0; i < 10; i++) { var el = S.ref(g, '.lab-v-b' + i); var I = ctx.apagado ? 0 : ctx.i('L' + (i + 1)); if (el) el.setAttribute('opacity', I > 0.0002 && I < 0.1 ? '0.95' : '0'); }
    }
  });
})(window);
