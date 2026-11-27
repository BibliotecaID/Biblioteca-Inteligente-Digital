/* =====================================================================================================
   FAMILIAS · PASIVOS
   resistencia (axial, con bandas reales) · resistencia-smd · potenciometro · ldr · termistor ·
   capacitor (cerámico, electrolítico, tantalio, película, multicapa, SMD, súper) · generico2 (inductor,
   ferrita, cristal, fusible, varistor…).
   Contrato de una familia (lo usan todas):
     caja(pz,d) → {x,y,w,h}   dibujar(pz,d) → svg   pines(pz,d) → [pin]   internos → [[ids]]
     modelo(pz,d,ctx) → elementos eléctricos   visual(pz,d,ctx,g)   lecturas(pz,d,ctx) → [{etiqueta,valor}]
     revisar(pz,d,ctx) → avisos   editables(pz,d) → campos   ajuste: { clave, min, max } (arrastrar en simulación)
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, S = LAB.svg, U = LAB.util;

  /* ============================================ RESISTENCIA ======================================== */
  // Medidas por potencia: separación de patas, largo y diámetro del cuerpo.
  var POT = {
    '1/8': { span: 30, L: 14, D: 6, w: 0.125 }, '1/4': { span: 40, L: 24, D: 9, w: 0.25 },
    '1/2': { span: 50, L: 32, D: 12, w: 0.5 }, '1': { span: 60, L: 40, D: 15, w: 1 }, '2': { span: 80, L: 56, D: 19, w: 2 }
  };

  function bandasDe(pz) {
    var p = pz.props;
    return LAB.colores.bandas(p.ohms, +p.bandas || 4, +p.tol || 5, +p.ppm || 100);
  }

  LAB.familia('resistencia', {
    capa: 1,
    propsBase: { ohms: 220, bandas: 4, tol: 5, ppm: 100, potencia: '1/4' },
    caja: function (pz) { var m = POT[pz.props.potencia] || POT['1/4']; return { x: 0, y: -m.D / 2 - 1, w: m.span, h: m.D + 2 }; },
    pines: function (pz) { var m = POT[pz.props.potencia] || POT['1/4']; return [LAB.pin('a', 0, 0, 'Terminal 1'), LAB.pin('b', m.span, 0, 'Terminal 2')]; },
    dibujar: function (pz) {
      var m = POT[pz.props.potencia] || POT['1/4'], p = pz.props;
      var cx = m.span / 2, x0 = cx - m.L / 2, D = m.D;
      var cemento = p.forma === 'cemento';
      var cuerpo = cemento ? '#f2f0ea' : ((+p.bandas || 4) >= 5 ? '#6f9fd8' : '#dcc196');
      var s = S.pata(0, 0, m.span, 0, D > 12 ? 2.2 : 1.6);
      if (cemento) {
        s += S.rect(x0, -D / 2, m.L, D, cuerpo, 1.5, ' stroke="#cfcac0" stroke-width="0.8"');
        s += S.texto(cx, -1, (m.w >= 1 ? m.w : '') + 'W', D * 0.28, '#333') + S.texto(cx, D * 0.32, U.si(p.ohms, 'Ω', 3).replace(' ', ''), D * 0.28, '#333');
        return s + '<rect class="lab-v-calor" x="' + x0 + '" y="' + (-D / 2) + '" width="' + m.L + '" height="' + D + '" fill="#ff4b1f" opacity="0"/>';
      }
      var cap = m.L * 0.2;
      s += '<path d="M' + (x0 + cap) + ' ' + (-D * 0.4) + 'H' + (x0 + m.L - cap) + 'Q' + (x0 + m.L - cap * 0.6) + ' ' + (-D / 2) + ' ' + (x0 + m.L - cap * 0.2) + ' ' + (-D / 2) +
        'Q' + (x0 + m.L) + ' ' + (-D / 2) + ' ' + (x0 + m.L) + ' 0Q' + (x0 + m.L) + ' ' + (D / 2) + ' ' + (x0 + m.L - cap * 0.2) + ' ' + (D / 2) +
        'Q' + (x0 + m.L - cap * 0.6) + ' ' + (D / 2) + ' ' + (x0 + m.L - cap) + ' ' + (D * 0.4) + 'H' + (x0 + cap) +
        'Q' + (x0 + cap * 0.6) + ' ' + (D / 2) + ' ' + (x0 + cap * 0.2) + ' ' + (D / 2) + 'Q' + x0 + ' ' + (D / 2) + ' ' + x0 + ' 0Q' + x0 + ' ' + (-D / 2) + ' ' + (x0 + cap * 0.2) + ' ' + (-D / 2) +
        'Q' + (x0 + cap * 0.6) + ' ' + (-D / 2) + ' ' + (x0 + cap) + ' ' + (-D * 0.4) + 'Z" fill="' + cuerpo + '"/>';
      var b = bandasDe(pz), n = b.length, pos;
      if (n === 4) pos = [0.2, 0.33, 0.46, 0.78];
      else if (n === 5) pos = [0.17, 0.28, 0.39, 0.5, 0.8];
      else pos = [0.15, 0.25, 0.35, 0.45, 0.72, 0.86];
      var bw = Math.max(1.6, m.L * 0.075);
      for (var i = 0; i < n; i++) {
        if (b[i] === 'ninguno') continue;
        var c = LAB.colores.porId[b[i]];
        var bx = x0 + m.L * pos[i] - bw / 2;
        var alto = (pos[i] < 0.22 || pos[i] > 0.78) ? D : D * 0.8;
        s += S.rect(bx, -alto / 2, bw, alto, c ? c.hex : '#000');
      }
      s += '<path d="M' + x0 + ' ' + (-D / 2) + 'H' + (x0 + m.L) + 'V' + (D / 2) + 'H' + x0 + 'Z" fill="url(#lab-g-cuerpo)" opacity="0.8" clip-path="none"/>';
      s += '<rect class="lab-v-calor" x="' + x0 + '" y="' + (-D / 2) + '" width="' + m.L + '" height="' + D + '" rx="' + (D / 2) + '" fill="#ff4b1f" opacity="0"/>';
      return s;
    },
    modelo: function (pz, d, ctx) { return [{ t: 'R', a: ctx.n('a'), b: ctx.n('b'), r: Math.max(pz.props.ohms, 0.001), etiqueta: 'R' }]; },
    potenciaW: function (pz) { return (POT[pz.props.potencia] || POT['1/4']).w; },
    lecturas: function (pz, d, ctx) {
      var I = ctx.i('R'), V = ctx.dv('a', 'b');
      return [['Voltaje entre terminales', U.si(Math.abs(V), 'V')], ['Corriente', U.si(Math.abs(I), 'A')],
        ['Potencia que disipa', U.si(Math.abs(V * I), 'W') + ' de ' + pz.props.potencia + ' W']];
    },
    revisar: function (pz, d, ctx) {
      var P = Math.abs(ctx.dv('a', 'b') * ctx.i('R')), max = this.potenciaW(pz);
      if (P > max * 2) return [{ nivel: 'error', clave: 'resQuemada', vars: { p: U.si(P, 'W'), max: pz.props.potencia } }];
      if (P > max) return [{ nivel: 'advertencia', clave: 'resCaliente', vars: { p: U.si(P, 'W'), max: pz.props.potencia } }];
      return [];
    },
    visual: function (pz, d, ctx, g) {
      var el = S.ref(g, '.lab-v-calor'); if (!el) return;
      var P = ctx.apagado ? 0 : Math.abs(ctx.dv('a', 'b') * ctx.i('R')), max = this.potenciaW(pz);
      el.setAttribute('opacity', P > max ? Math.min(0.6, 0.2 + (P / max - 1) * 0.3).toFixed(2) : '0');
    },
    editables: function (pz, d) {
      if (pz.props.forma === 'cemento') return [{ clave: 'ohms', etiqueta: 'Resistencia', tipo: 'valor', unidad: 'Ω' }];
      return [
        { tipo: 'resistencia' },
        { clave: 'potencia', etiqueta: 'Potencia', tipo: 'select', opciones: [['1/8', '1/8 W'], ['1/4', '1/4 W'], ['1/2', '1/2 W'], ['1', '1 W'], ['2', '2 W']] }
      ];
    }
  });

  /* ========================================== RESISTENCIA SMD ====================================== */
  var SMD = { '0402': [8, 4], '0603': [11, 6], '0805': [14, 8], '1206': [18, 10] };
  function codigoSmd(ohms) {
    if (ohms < 10) return String(Math.round(ohms * 10) / 10).replace('.', 'R');
    var exp = Math.floor(Math.log10(ohms)) - 1, dos = Math.round(ohms / Math.pow(10, exp));
    if (dos >= 100) { dos = Math.round(dos / 10); exp++; }
    return String(dos) + exp;
  }
  LAB.familia('resistencia-smd', {
    capa: 1,
    propsBase: { ohms: 1000, encapsulado: '0805', potencia: '1/8' },
    caja: function () { return { x: -4, y: -7, w: 28, h: 14 }; },
    pines: function () { return [LAB.pin('a', 0, 0, 'Terminal 1'), LAB.pin('b', 20, 0, 'Terminal 2')]; },
    dibujar: function (pz) {
      var t = SMD[pz.props.encapsulado] || SMD['0805'], cx = 10;
      return S.pata(0, 0, cx - t[0] / 2, 0, 1.2, '#c9a04a') + S.pata(cx + t[0] / 2, 0, 20, 0, 1.2, '#c9a04a') +
        S.rect(cx - t[0] / 2, -t[1] / 2, t[0], t[1], '#1f1f22', 0.6) +
        S.rect(cx - t[0] / 2, -t[1] / 2, t[0] * 0.18, t[1], '#c9ccd1') + S.rect(cx + t[0] / 2 - t[0] * 0.18, -t[1] / 2, t[0] * 0.18, t[1], '#c9ccd1') +
        (t[0] >= 11 ? S.texto(cx, t[1] * 0.18, codigoSmd(pz.props.ohms), t[1] * 0.5, '#e8e8e8') : '');
    },
    modelo: function (pz, d, ctx) { return [{ t: 'R', a: ctx.n('a'), b: ctx.n('b'), r: Math.max(pz.props.ohms, 0.001), etiqueta: 'R' }]; },
    lecturas: function (pz, d, ctx) { return [['Voltaje', U.si(Math.abs(ctx.dv('a', 'b')), 'V')], ['Corriente', U.si(Math.abs(ctx.i('R')), 'A')], ['Código impreso', codigoSmd(pz.props.ohms)]]; },
    editables: function () {
      return [{ clave: 'ohms', etiqueta: 'Resistencia', tipo: 'valor', unidad: 'Ω' },
        { clave: 'encapsulado', etiqueta: 'Encapsulado', tipo: 'select', opciones: [['0402', '0402'], ['0603', '0603'], ['0805', '0805'], ['1206', '1206']] }];
    }
  });

  /* ============================================ POTENCIÓMETRO ====================================== */
  LAB.familia('potenciometro', {
    capa: 1,
    propsBase: { ohms: 10000, posicion: 50, forma: 'rotativo' },
    ajuste: { clave: 'posicion', min: 0, max: 100, etiqueta: 'Gira la perilla' },
    caja: function (pz) {
      var f = pz.props.forma;
      if (f === 'deslizable') return { x: -10, y: -26, w: 70, h: 30 };
      if (f === 'trimmer') return { x: -4, y: -24, w: 28, h: 26 };
      if (f === 'multivuelta') return { x: -6, y: -26, w: 32, h: 26 };
      return { x: -10, y: -44, w: 40, h: 46 };
    },
    pines: function (pz) {
      if (pz.props.forma === 'deslizable') return [LAB.pin('1', 0, 0, 'Extremo 1'), LAB.pin('W', 20, 0, 'Cursor (central)'), LAB.pin('3', 50, 0, 'Extremo 2')];
      return [LAB.pin('1', 0, 0, 'Extremo 1'), LAB.pin('W', 10, 0, 'Cursor (central)'), LAB.pin('3', 20, 0, 'Extremo 2')];
    },
    dibujar: function (pz) {
      var f = pz.props.forma, s = '';
      if (f === 'deslizable') {
        s += S.pata(0, 0, 0, -6) + S.pata(20, 0, 20, -6) + S.pata(50, 0, 50, -6);
        s += S.rect(-8, -24, 66, 18, '#2b2d31', 2) + S.rect(-4, -16, 58, 3, '#111');
        s += '<g class="lab-v-cursor"><rect x="-3" y="-26" width="10" height="22" rx="2" fill="#d9dbe0"/><rect x="1" y="-24" width="2" height="18" fill="#9aa0a8"/></g>';
        return s;
      }
      if (f === 'trimmer') {
        s += S.pata(0, 0, 0, -4) + S.pata(10, 0, 10, -4) + S.pata(20, 0, 20, -4);
        s += S.rect(-3, -23, 26, 20, '#2a5fd6', 2) + '<circle cx="10" cy="-13" r="7" fill="#e8e8e8"/>';
        s += '<g class="lab-v-perilla" transform="rotate(0 10 -13)"><rect x="9" y="-19" width="2" height="12" fill="#555"/><rect x="4" y="-14" width="12" height="2" fill="#555"/></g>';
        return s;
      }
      if (f === 'multivuelta') {
        s += S.pata(0, 0, 0, -4) + S.pata(10, 0, 10, -4) + S.pata(20, 0, 20, -4);
        s += S.rect(-5, -24, 30, 20, '#2a5fd6', 1.5) + S.texto(10, -9, '103', 5, '#fff');
        s += '<g class="lab-v-perilla" transform="rotate(0 3 -19)"><circle cx="3" cy="-19" r="3.4" fill="#d8b04a"/><rect x="2.4" y="-22" width="1.2" height="6" fill="#7a5a10"/></g>';
        return s;
      }
      // rotativo de panel (vista superior): cuerpo metálico, eje y perilla con marca
      s += S.pata(0, 0, 0, -10) + S.pata(10, 0, 10, -10) + S.pata(20, 0, 20, -10);
      s += S.rect(-8, -14, 36, 8, '#2b2d31', 1.5);
      s += '<circle cx="10" cy="-26" r="17" fill="url(#lab-g-metal)"/>';
      s += '<g class="lab-v-perilla" transform="rotate(0 10 -26)"><circle cx="10" cy="-26" r="12" fill="#2b2d31"/><circle cx="10" cy="-26" r="11" fill="#3a3c41"/>' +
        '<rect x="9" y="-37" width="2" height="9" rx="1" fill="#f2f2f2"/></g>';
      return s;
    },
    modelo: function (pz, d, ctx) {
      var R = Math.max(pz.props.ohms, 1), k = U.clamp(pz.props.posicion / 100, 0, 1);
      return [{ t: 'R', a: ctx.n('1'), b: ctx.n('W'), r: Math.max(R * k, 0.5), etiqueta: 'R1' },
        { t: 'R', a: ctx.n('W'), b: ctx.n('3'), r: Math.max(R * (1 - k), 0.5), etiqueta: 'R2' }];
    },
    visual: function (pz, d, ctx, g) {
      var k = U.clamp(pz.props.posicion / 100, 0, 1);
      if (pz.props.forma === 'deslizable') {
        var c = S.ref(g, '.lab-v-cursor'); if (c) c.setAttribute('transform', 'translate(' + (k * 48) + ' 0)');
        return;
      }
      var p = S.ref(g, '.lab-v-perilla'); if (!p) return;
      var giro = pz.props.forma === 'multivuelta' ? k * 3600 : -135 + k * 270;
      var cx = pz.props.forma === 'multivuelta' ? '3 -19' : (pz.props.forma === 'trimmer' ? '10 -13' : '10 -26');
      p.setAttribute('transform', 'rotate(' + giro.toFixed(1) + ' ' + cx + ')');
    },
    siempreVisual: true,
    lecturas: function (pz, d, ctx) {
      return [['Posición', Math.round(pz.props.posicion) + ' %'], ['Voltaje en el cursor', U.si(ctx.v('W'), 'V')],
        ['Resistencia extremo 1 – cursor', U.si(pz.props.ohms * pz.props.posicion / 100, 'Ω')]];
    },
    editables: function () {
      return [{ clave: 'posicion', etiqueta: 'Posición de la perilla', tipo: 'rango', min: 0, max: 100, paso: 1, unidad: '%' },
        { clave: 'ohms', etiqueta: 'Resistencia total', tipo: 'valor', unidad: 'Ω' }];
    }
  });

  /* ================================================ LDR ============================================ */
  LAB.familia('ldr', {
    capa: 1,
    propsBase: { lux: 300, r10: 10000, gamma: 0.7, rOscuro: 1000000 },
    ajuste: { clave: 'lux', min: 1, max: 1000, etiqueta: 'Cambia la luz' },
    caja: function () { return { x: -6, y: -30, w: 22, h: 32 }; },
    pines: function () { return [LAB.pin('a', 0, 0, 'Terminal 1'), LAB.pin('b', 10, 0, 'Terminal 2')]; },
    resistencia: function (pz) {
      var p = pz.props;
      return U.clamp(p.r10 * Math.pow(Math.max(p.lux, 0.01) / 10, -p.gamma), 100, p.rOscuro);
    },
    dibujar: function () {
      return S.pata(0, 0, 0, -14) + S.pata(10, 0, 10, -14) +
        '<circle cx="5" cy="-21" r="10" fill="#e9e2d0" stroke="#bfb6a0" stroke-width="0.8"/>' +
        '<circle cx="5" cy="-21" r="8" fill="#c9652a"/>' +
        S.trazo('M-1 -27h12M-1 -24h12M-1 -21h12M-1 -18h12M-1 -15h12', 1.2, '#efe4c8') +
        S.trazo('M0 -27v3M10 -24v3M0 -21v3M10 -18v3', 1.2, '#efe4c8') +
        '<circle class="lab-v-luz" cx="5" cy="-21" r="14" fill="url(#' + S.halo('#fff4c2') + ')" opacity="0.3"/>';
    },
    modelo: function (pz, d, ctx) { return [{ t: 'R', a: ctx.n('a'), b: ctx.n('b'), r: this.resistencia(pz), etiqueta: 'R' }]; },
    visual: function (pz, d, ctx, g) {
      var el = S.ref(g, '.lab-v-luz'); if (el) el.setAttribute('opacity', (U.clamp(pz.props.lux / 1000, 0, 1) * 0.8).toFixed(2));
    },
    siempreVisual: true,
    lecturas: function (pz) { return [['Luz', Math.round(pz.props.lux) + ' lux'], ['Resistencia actual', U.si(this.resistencia(pz), 'Ω')]]; },
    editables: function () { return [{ clave: 'lux', etiqueta: 'Luz que recibe', tipo: 'rango', min: 1, max: 1000, paso: 1, unidad: 'lux' }]; }
  });

  /* ============================================ TERMISTOR ========================================== */
  LAB.familia('termistor', {
    capa: 1,
    propsBase: { r25: 10000, beta: 3950, temperatura: 25, tipo: 'ntc' },
    ajuste: { clave: 'temperatura', min: -20, max: 120, etiqueta: 'Cambia la temperatura' },
    caja: function () { return { x: -4, y: -26, w: 18, h: 28 }; },
    pines: function () { return [LAB.pin('a', 0, 0, 'Terminal 1'), LAB.pin('b', 10, 0, 'Terminal 2')]; },
    resistencia: function (pz) {
      var p = pz.props, T = p.temperatura + 273.15;
      if (p.tipo === 'ptc') return p.r25 * (p.temperatura < 80 ? 1 + 0.004 * (p.temperatura - 25) : Math.exp((p.temperatura - 80) * 0.25));
      return p.r25 * Math.exp(p.beta * (1 / T - 1 / 298.15));
    },
    dibujar: function (pz) {
      var col = pz.props.tipo === 'ptc' ? '#d6a21f' : '#1f6fb0';
      return S.pata(0, 0, 2, -14) + S.pata(10, 0, 8, -14) + '<ellipse cx="5" cy="-18" rx="7" ry="7.5" fill="' + col + '"/>' +
        '<ellipse cx="3" cy="-21" rx="2.5" ry="2" fill="#fff" opacity="0.35"/>' + S.texto(5, -16, pz.props.tipo === 'ptc' ? 'PTC' : '103', 3.6, '#fff');
    },
    modelo: function (pz, d, ctx) { return [{ t: 'R', a: ctx.n('a'), b: ctx.n('b'), r: this.resistencia(pz), etiqueta: 'R' }]; },
    lecturas: function (pz) { return [['Temperatura', pz.props.temperatura + ' °C'], ['Resistencia actual', U.si(this.resistencia(pz), 'Ω')]]; },
    editables: function () {
      return [{ clave: 'temperatura', etiqueta: 'Temperatura', tipo: 'rango', min: -20, max: 120, paso: 1, unidad: '°C' },
        { clave: 'r25', etiqueta: 'Resistencia a 25 °C', tipo: 'valor', unidad: 'Ω' }];
    }
  });

  /* ============================================ CAPACITOR ========================================== */
  function polarizado(pz) { return /electrolitico|tantalio|super/.test(pz.props.forma); }
  function textoCap(pz) {
    var f = pz.props.faradios;
    if (pz.props.forma === 'ceramico' || pz.props.forma === 'pelicula' || pz.props.forma === 'multicapa') return LAB.codigoCapacitor(f);
    return U.si(f, 'F', 3).replace(' ', '');
  }

  LAB.familia('capacitor', {
    capa: 1,
    propsBase: { faradios: 1e-7, vmax: 50, forma: 'ceramico' },
    caja: function (pz) {
      var f = pz.props.forma;
      if (f === 'electrolitico' || f === 'super') { var t = tamElec(pz); return { x: 5 - t.D / 2, y: -t.L - 6, w: t.D, h: t.L + 8 }; }
      return { x: -5, y: -26, w: 20, h: 28 };
    },
    pines: function (pz) {
      if (polarizado(pz)) return [LAB.pin('pos', 0, 0, 'Positivo (+), pata larga'), LAB.pin('neg', 10, 0, 'Negativo (−)')];
      return [LAB.pin('a', 0, 0, 'Terminal 1'), LAB.pin('b', 10, 0, 'Terminal 2')];
    },
    dibujar: function (pz) {
      var f = pz.props.forma, s = '', txt = textoCap(pz);
      if (f === 'electrolitico' || f === 'super') {
        var t = tamElec(pz), x = 5 - t.D / 2, y = -t.L - 5;
        s += S.pata(0, 0, 0, -5) + S.pata(10, 0, 10, -5);
        var col = f === 'super' ? '#26272b' : '#1d3f8a';
        s += S.rect(x, y, t.D, t.L, col, 3);
        s += S.rect(x + t.D * 0.68, y, t.D * 0.32, t.L, '#c9ccd4', 0);   // franja del negativo
        for (var k = 1; k < 4; k++) s += S.rect(x + t.D * 0.8, y + t.L * k / 4 - 1, t.D * 0.1, 2.2, col);
        s += S.rect(x, y, t.D, 3, '#b9bdc5', 1.5);
        s += S.rect(x, y, t.D, t.L, 'url(#lab-g-metal-h)', 3, ' opacity="0.18"');
        s += '<text x="' + (x + t.D * 0.34) + '" y="' + (y + t.L / 2) + '" font-size="' + Math.min(5, t.D * 0.22) + '" fill="#fff" text-anchor="middle" font-family="Arial" transform="rotate(-90 ' + (x + t.D * 0.34) + ' ' + (y + t.L / 2) + ')">' +
          U.esc(txt + ' ' + pz.props.vmax + 'V') + '</text>';
        return s;
      }
      s += S.pata(0, 0, 1, -10) + S.pata(10, 0, 9, -10);
      if (f === 'tantalio') {
        s += '<path d="M5 -26C14 -26 14 -10 5 -9C-4 -10 -4 -26 5 -26Z" fill="#e3b21c"/>' + S.texto(5, -20, '+', 6, '#5a3c00') + S.texto(5, -13, txt, 3.6, '#5a3c00');
      } else if (f === 'pelicula') {
        s += S.rect(-3, -24, 16, 15, '#c2362e', 2) + S.texto(5, -15, txt + 'J', 4, '#fff');
      } else if (f === 'multicapa' || f === 'smd') {
        s += '<ellipse cx="5" cy="-15" rx="6" ry="5" fill="#3a6fc4"/>' + S.texto(5, -13.5, txt, 3.4, '#fff');
      } else {
        s += '<ellipse cx="5" cy="-18" rx="9" ry="8" fill="#d68a2c"/><ellipse cx="3" cy="-21" rx="4" ry="2" fill="#fff" opacity="0.25"/>' + S.texto(5, -16, txt, 4.4, '#3b2205');
      }
      return s;
    },
    modelo: function (pz, d, ctx) {
      var a = polarizado(pz) ? 'pos' : 'a', b = polarizado(pz) ? 'neg' : 'b';
      // En corriente directa (estado estable) un capacitor es un circuito abierto.
      return [{ t: 'R', a: ctx.n(a), b: ctx.n(b), r: 1e9, etiqueta: 'C' }];
    },
    lecturas: function (pz, d, ctx) {
      var V = polarizado(pz) ? ctx.dv('pos', 'neg') : ctx.dv('a', 'b');
      return [['Voltaje', U.si(V, 'V')], ['Carga almacenada', U.si(Math.abs(V * pz.props.faradios), 'C')],
        ['Voltaje máximo', pz.props.vmax + ' V'], polarizado(pz) ? ['Polaridad', 'Sí (+ y −)'] : ['Código impreso', textoCap(pz)]];
    },
    revisar: function (pz, d, ctx) {
      var av = [], V = polarizado(pz) ? ctx.dv('pos', 'neg') : ctx.dv('a', 'b');
      if (polarizado(pz) && V < -0.5) av.push({ nivel: 'error', clave: 'capInvertido', vars: { v: U.si(-V, 'V') } });
      if (Math.abs(V) > pz.props.vmax) av.push({ nivel: 'error', clave: 'capSobrevoltaje', vars: { v: U.si(Math.abs(V), 'V'), max: pz.props.vmax } });
      else if (Math.abs(V) > pz.props.vmax * 0.8) av.push({ nivel: 'sugerencia', clave: 'capMargen', vars: { v: U.si(Math.abs(V), 'V'), max: pz.props.vmax } });
      return av;
    },
    editables: function () {
      return [{ clave: 'faradios', etiqueta: 'Capacitancia', tipo: 'valor', unidad: 'F' },
        { clave: 'vmax', etiqueta: 'Voltaje máximo', tipo: 'numero', min: 1, max: 1000, paso: 1, unidad: 'V' }];
    }
  });

  function tamElec(pz) {
    var uf = pz.props.faradios * 1e6;
    if (pz.props.forma === 'super') return { D: 30, L: 30 };
    var D = U.clamp(16 + Math.log10(Math.max(uf, 1)) * 6, 16, 40);
    return { D: D, L: U.clamp(D * 1.7, 26, 72) };
  }

  /* ===================================== GENÉRICO DE DOS TERMINALES ================================ */
  // forma: 'axial' | 'disco' | 'tubo' | 'cristal' | 'caja' | 'toroide' | 'perla'
  // modelo: { tipo: 'R', r } | { tipo: 'abierto' } | { tipo: 'fusible', r, ihold }
  LAB.familia('generico2', {
    capa: 1,
    propsBase: {},
    caja: function (pz, d) { var sp = d.span || 10; return { x: -6, y: -24, w: sp + 12, h: 26 }; },
    pines: function (pz, d) { var sp = d.span || 10; return [LAB.pin('a', 0, 0, 'Terminal 1'), LAB.pin('b', sp, 0, 'Terminal 2')]; },
    dibujar: function (pz, d) {
      var sp = d.span || 10, cx = sp / 2, col = d.color || '#555', t = d.texto || '', s = '';
      switch (d.forma) {
        case 'axial':
          return S.pata(0, 0, sp, 0) + S.rect(cx - 12, -5, 24, 10, col, 5) + S.texto(cx, 1.8, t, 4.5, '#fff');
        case 'tubo':
          return S.pata(0, 0, sp, 0) + S.rect(cx - 16, -5, 32, 10, '#dfe8ee', 2, ' opacity="0.75"') + S.rect(cx - 16, -5, 6, 10, 'url(#lab-g-metal)') +
            S.rect(cx + 10, -5, 6, 10, 'url(#lab-g-metal)') + S.pata(cx - 10, 0, cx + 10, 0, 0.8, '#8a8f96');
        case 'cristal':
          return S.pata(0, 0, 0, -6) + S.pata(sp, 0, sp, -6) + S.rect(cx - 14, -18, 28, 12, 'url(#lab-g-metal)', 6) + S.texto(cx, -10, t, 4.2, '#333');
        case 'caja':
          return S.pata(0, 0, 0, -6) + S.pata(sp, 0, sp, -6) + S.rect(cx - 11, -22, 22, 16, col, 2) + S.texto(cx, -12, t, 4.2, '#fff');
        case 'toroide':
          return S.pata(0, 0, 0, -8) + S.pata(sp, 0, sp, -8) + '<circle cx="' + cx + '" cy="-16" r="10" fill="none" stroke="#b5651d" stroke-width="5"/>' +
            '<circle cx="' + cx + '" cy="-16" r="10" fill="none" stroke="#3a3a3a" stroke-width="2" stroke-dasharray="1.2 1.2"/>';
        case 'perla':
          return S.pata(0, 0, sp, 0) + S.rect(cx - 7, -5, 14, 10, '#3d3d40', 3);
        default:   // disco
          s += S.pata(0, 0, 1, -8) + S.pata(sp, 0, sp - 1, -8);
          s += '<circle cx="' + cx + '" cy="-16" r="9" fill="' + col + '"/>' + S.texto(cx, -14, t, 4.2, '#fff');
          return s;
      }
    },
    modelo: function (pz, d, ctx) {
      var m = d.modelo || { tipo: 'abierto' };
      if (m.tipo === 'R' || m.tipo === 'fusible') return [{ t: 'R', a: ctx.n('a'), b: ctx.n('b'), r: m.r || 0.05, etiqueta: 'R' }];
      return [{ t: 'R', a: ctx.n('a'), b: ctx.n('b'), r: 1e9, etiqueta: 'R' }];
    },
    revisar: function (pz, d, ctx) {
      var m = d.modelo || {};
      if (m.tipo === 'fusible' && Math.abs(ctx.i('R')) > m.ihold) return [{ nivel: 'advertencia', clave: 'fusible', vars: { i: U.si(Math.abs(ctx.i('R')), 'A'), max: U.si(m.ihold, 'A') } }];
      return [];
    },
    lecturas: function (pz, d, ctx) { return [['Voltaje', U.si(ctx.dv('a', 'b'), 'V')], ['Corriente', U.si(Math.abs(ctx.i('R')), 'A')]]; },
    // la bocina (d.sonido) suena con tone() como el buzzer pasivo
    visual: function (pz, d, ctx) {
      if (!d.sonido) return;
      var f = 0;
      if (!ctx.apagado && Math.abs(ctx.dv('a', 'b')) > 0.3) {
        var l = ctx.placaEn('a').concat(ctx.placaEn('b'));
        for (var i = 0; i < l.length; i++) if (l[i].rt && l[i].rt.tono && l[i].rt.tono[l[i].id]) { f = l[i].rt.tono[l[i].id]; break; }
      }
      if (LAB.sonido) LAB.sonido.poner(pz.id, f);
    }
  });
})(window);
