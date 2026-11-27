/* =====================================================================================================
   FAMILIAS · FUENTES DE ENERGÍA
   bateria (9 V, AA, AAA, CR2032, LiPo, 18650, plomo-ácido, power bank, panel solar, USB, adaptador) ·
   fuente-lab (fuente de laboratorio con límite de corriente)
   Todas tienen dos pines juntos: "+" arriba y "−" 10 unidades abajo, para entrar directo en los rieles.
   Cada batería tiene voltaje, capacidad (mAh), corriente máxima y resistencia interna editables.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, S = LAB.svg, U = LAB.util;

  function cuerpo(pz) {
    var p = pz.props, f = p.forma, s = '', n = p.celdas || 1;
    switch (f) {
      case '9v':
        s += S.rect(-150, -30, 100, 60, '#2b2d31', 4) + S.rect(-150, -30, 34, 60, '#c79a2a', 4) + S.rect(-120, -30, 6, 60, '#2b2d31');
        s += S.rect(-150, -30, 100, 60, 'url(#lab-g-cuerpo)', 4) + S.texto(-85, 4, '9V', 13, '#fff', 'middle', ' font-weight="700"');
        s += S.rect(-50, -16, 8, 10, 'url(#lab-g-metal)', 2) + S.rect(-50, 6, 8, 10, 'url(#lab-g-metal)', 2);
        s += S.rect(-44, -20, 10, 40, '#1a1a1c', 2);
        return { s: s, sx: -34, sy: -6, nx: -34, ny: 10 };
      case 'aa': case 'aaa': {
        var cw = f === 'aa' ? 26 : 22, ch = f === 'aa' ? 92 : 80, W = n * (cw + 3) + 8, x0 = -40 - W;
        s += S.rect(x0, -ch / 2 - 6, W, ch + 12, '#1d1d20', 4);
        for (var i = 0; i < n; i++) {
          var cx = x0 + 6 + i * (cw + 3), arriba = i % 2 === 0;
          s += S.rect(cx, -ch / 2, cw, ch, '#2c2c30', 3) + S.rect(cx, arriba ? -ch / 2 : ch / 2 - ch * 0.28, cw, ch * 0.28, '#c79a2a', 3);
          s += S.rect(cx + cw * 0.32, arriba ? -ch / 2 - 3 : ch / 2, cw * 0.36, 3, 'url(#lab-g-metal)');
          s += S.rect(cx, -ch / 2, cw, ch, 'url(#lab-g-metal-h)', 3, ' opacity="0.16"');
          s += '<text x="' + (cx + cw / 2) + '" y="6" font-size="6" fill="#fff" text-anchor="middle" font-family="Arial" transform="rotate(-90 ' + (cx + cw / 2) + ' 4)">' + (f === 'aa' ? 'AA 1.5V' : 'AAA') + '</text>';
        }
        return { s: s, sx: -40, sy: -10, nx: -40, ny: 10 };
      }
      case 'coin':
        s += S.rect(-130, -42, 86, 84, '#1d1d20', 8) + '<circle cx="-87" cy="0" r="36" fill="url(#lab-g-metal)"/>';
        s += S.texto(-87, 3, 'CR2032', 9, '#3b3e44') + S.texto(-87, 15, '3V', 8, '#3b3e44');
        return { s: s, sx: -44, sy: -8, nx: -44, ny: 8 };
      case 'lipo':
        s += S.rect(-150, -34, 100, 68, '#c9ccd1', 4) + S.rect(-150, -34, 100, 68, 'url(#lab-g-metal)', 4, ' opacity="0.5"');
        s += S.rect(-140, -20, 80, 40, '#2a6fd6', 2) + S.texto(-100, -4, 'LiPo ' + p.voltaje + 'V', 8, '#fff') + S.texto(-100, 9, p.mah + ' mAh', 7, '#fff');
        s += S.rect(-52, -8, 10, 16, '#f2f0ea', 1);
        return { s: s, sx: -42, sy: -3, nx: -42, ny: 3 };
      case '18650':
        s += S.rect(-190, -22, 150, 44, '#1d1d20', 4) + S.rect(-184, -17, 134, 34, '#2f8f5a', 8) + S.rect(-184, -17, 134, 34, 'url(#lab-g-cuerpo)', 8);
        s += S.texto(-117, 4, '18650 ' + p.voltaje + 'V', 9, '#fff');
        return { s: s, sx: -40, sy: -10, nx: -40, ny: 10 };
      case 'plomo':
        s += S.rect(-200, -50, 150, 100, '#202124', 4) + S.rect(-200, -50, 150, 14, '#2c2d31', 4);
        s += S.rect(-190, -58, 16, 10, '#d6332b', 2) + S.rect(-76, -58, 16, 10, '#24242a', 2);
        s += S.texto(-125, 8, p.voltaje + 'V', 16, '#e8e8e8', 'middle', ' font-weight="700"') + S.texto(-125, 26, (p.mah / 1000) + ' Ah', 9, '#bbb');
        return { s: s, sx: -182, sy: -58, nx: -68, ny: -58, largo: true };
      case 'banco':
        s += S.rect(-170, -36, 120, 72, '#3a3c42', 12) + S.rect(-58, -10, 10, 20, 'url(#lab-g-metal)', 1);
        s += S.texto(-110, -4, 'Power bank', 9, '#fff') + S.texto(-110, 10, p.mah + ' mAh · 5V', 7, '#ccc');
        return { s: s, sx: -48, sy: -4, nx: -48, ny: 4 };
      case 'solar':
        s += S.rect(-190, -60, 140, 120, '#1c3f7a', 3);
        for (var gx = 0; gx < 4; gx++) for (var gy = 0; gy < 4; gy++) s += S.rect(-186 + gx * 34, -56 + gy * 28.5, 32, 26.5, '#2457a8', 1);
        s += S.texto(-120, 72, 'Panel solar ' + p.voltaje + 'V', 8, '#555');
        return { s: s, sx: -50, sy: -6, nx: -50, ny: 6 };
      case 'usb':
        s += S.rect(-130, -18, 60, 36, '#2b2d31', 5) + S.rect(-70, -11, 24, 22, 'url(#lab-g-metal)', 1) + S.texto(-100, 3, 'USB 5V', 8, '#fff');
        return { s: s, sx: -46, sy: -4, nx: -46, ny: 4 };
      default:   // adaptador de pared con jack
        s += S.rect(-170, -34, 70, 68, '#24242a', 6) + S.texto(-135, 2, p.voltaje + 'V', 11, '#fff') + S.texto(-135, 16, U.si(p.imax, 'A'), 7, '#bbb');
        s += S.trazo('M-100 0C-80 0 -80 0 -60 0', 4, '#18181b') + S.rect(-62, -5, 18, 10, '#18181b', 2);
        return { s: s, sx: -44, sy: -2, nx: -44, ny: 2 };
    }
  }

  LAB.familia('bateria', {
    capa: 1,
    propsBase: { forma: '9v', voltaje: 9, mah: 500, imax: 1, rint: 1.5, celdas: 1 },
    caja: function (pz) {
      var f = pz.props.forma;
      var anchos = { '9v': 150, aa: 50 + (pz.props.celdas || 1) * 29, aaa: 50 + (pz.props.celdas || 1) * 25, coin: 132, lipo: 152, '18650': 192, plomo: 202, banco: 172, solar: 192, usb: 132 };
      var altos = { '9v': [-32, 64], aa: [-54, 108], aaa: [-48, 96], coin: [-44, 88], lipo: [-36, 72], '18650': [-24, 48], plomo: [-60, 112], banco: [-38, 76], solar: [-62, 140], usb: [-20, 40] };
      var wv = anchos[f] || 172, h = altos[f] || [-36, 72];
      return { x: -wv, y: h[0], w: wv + 4, h: Math.max(h[1], 24) };
    },
    pines: function () { return [LAB.pin('+', 0, 0, 'Positivo (+)', ['VCC']), LAB.pin('-', 0, 10, 'Negativo (−)', ['GND'])]; },
    tierra: function () { return ['-']; },
    dibujar: function (pz) {
      var c = cuerpo(pz), s = c.s;
      if (c.largo) {
        s += S.trazo('M' + c.sx + ' ' + c.sy + 'C' + c.sx + ' -110 -20 -60 0 0', 2.6, '#d6332b');
        s += S.trazo('M' + c.nx + ' ' + c.ny + 'C' + c.nx + ' -90 -20 -40 0 10', 2.6, '#24242a');
      } else {
        s += S.trazo('M' + c.sx + ' ' + c.sy + 'C' + (c.sx + 18) + ' ' + c.sy + ' -16 0 0 0', 2.6, '#d6332b');
        s += S.trazo('M' + c.nx + ' ' + c.ny + 'C' + (c.nx + 18) + ' ' + c.ny + ' -16 10 0 10', 2.6, '#24242a');
      }
      s += S.rect(-3, -2.5, 6, 5, S.METAL, 1) + S.rect(-3, 7.5, 6, 5, S.METAL, 1);
      return s;
    },
    modelo: function (pz, d, ctx) {
      var p = pz.props;
      return [{ t: 'V', p: ctx.n('+'), n: ctx.n('-'), v: +p.voltaje, r: Math.max(+p.rint, 0.005), etiqueta: 'BAT', fuente: true, imax: +p.imax }];
    },
    duracionH: function (pz, I) { return I > 1e-5 ? (pz.props.mah / 1000) / I : Infinity; },
    lecturas: function (pz, d, ctx) {
      var I = ctx.i('BAT'), V = ctx.dv('+', '-'), h = this.duracionH(pz, I);
      return [['Voltaje en terminales', U.si(V, 'V')], ['Corriente que entrega', U.si(Math.max(I, 0), 'A')],
        ['Potencia', U.si(Math.max(I, 0) * V, 'W')], ['Duración estimada', duracionTxt(h)]];
    },
    revisar: function (pz, d, ctx) {
      var I = ctx.i('BAT'), p = pz.props, av = [];
      if (I > p.imax) av.push({ nivel: 'error', clave: 'bateriaCorriente', vars: { i: U.si(I, 'A'), max: U.si(p.imax, 'A'), dur: duracionTxt(this.duracionH(pz, I)) } });
      else if (I > p.imax * 0.7) av.push({ nivel: 'advertencia', clave: 'bateriaLimite', vars: { i: U.si(I, 'A'), max: U.si(p.imax, 'A') } });
      var h = this.duracionH(pz, I);
      if (I > 0.001 && h < 1 && I <= p.imax) av.push({ nivel: 'sugerencia', clave: 'bateriaDuracion', vars: { dur: duracionTxt(h), mah: p.mah } });
      if (I < -0.001) av.push({ nivel: 'advertencia', clave: 'bateriaCargando', vars: { i: U.si(-I, 'A') } });
      return av;
    },
    editables: function (pz) {
      var l = [
        { clave: 'voltaje', etiqueta: 'Voltaje nominal', tipo: 'numero', min: 0.1, max: 60, paso: 0.1, unidad: 'V' },
        { clave: 'mah', etiqueta: 'Capacidad', tipo: 'numero', min: 1, max: 200000, paso: 10, unidad: 'mAh' },
        { clave: 'imax', etiqueta: 'Corriente máxima', tipo: 'numero', min: 0.001, max: 200, paso: 0.01, unidad: 'A' },
        { clave: 'rint', etiqueta: 'Resistencia interna', tipo: 'numero', min: 0.005, max: 100, paso: 0.01, unidad: 'Ω' }
      ];
      if (pz.props.forma === 'aa' || pz.props.forma === 'aaa') l.unshift({ clave: 'celdas', etiqueta: 'Pilas en el portapilas', tipo: 'select', opciones: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [6, '6']], numero: true, alCambiar: function (pz2) { pz2.props.voltaje = +(pz2.props.celdas * (pz2.props.vcelda || 1.5)).toFixed(2); pz2.props.rint = +(pz2.props.celdas * (pz2.props.rcelda || 0.15)).toFixed(3); } });
      return l;
    }
  });

  function duracionTxt(h) {
    if (!isFinite(h)) return 'Sin consumo';
    if (h < 1 / 60) return Math.max(1, Math.round(h * 3600)) + ' s';
    if (h < 1) return Math.round(h * 60) + ' min';
    if (h < 48) return (Math.round(h * 10) / 10) + ' h';
    return Math.round(h / 24) + ' días';
  }
  LAB.duracionTxt = duracionTxt;

  /* ======================================== FUENTE DE LABORATORIO ================================== */
  LAB.familia('fuente-lab', {
    capa: 1,
    propsBase: { voltaje: 5, ilim: 1 },
    caja: function () { return { x: -150, y: -70, w: 156, h: 100 }; },
    pines: function () { return [LAB.pin('+', 0, 0, 'Salida positiva (+)', ['VCC']), LAB.pin('-', 0, 10, 'Salida negativa (−)', ['GND'])]; },
    tierra: function () { return ['-']; },
    dibujar: function (pz) {
      var s = S.rect(-150, -70, 120, 96, '#d9dbe0', 5) + S.rect(-150, -70, 120, 12, '#2b2d31', 5);
      s += S.texto(-90, -61, 'FUENTE DC', 6, '#fff');
      s += S.rect(-142, -52, 104, 30, '#14171b', 2);
      s += '<text class="lab-v-pantalla-v" x="-96" y="-31" font-size="14" fill="#ff5a3c" text-anchor="end" font-family="Consolas, monospace">' + Number(pz.props.voltaje).toFixed(2) + '</text>' + S.texto(-92, -31, 'V', 7, '#ff5a3c', 'start');
      s += '<text class="lab-v-pantalla-a" x="-50" y="-31" font-size="9" fill="#4cff7a" text-anchor="end" font-family="Consolas, monospace">0.000</text>' + S.texto(-48, -31, 'A', 6, '#4cff7a', 'start');
      s += '<circle cx="-120" cy="2" r="9" fill="#3a3c41"/><circle cx="-90" cy="2" r="9" fill="#3a3c41"/>';
      s += S.texto(-120, 18, 'VOLT', 4.5, '#444') + S.texto(-90, 18, 'CORR', 4.5, '#444');
      s += '<circle cx="-56" cy="-6" r="6" fill="#d6332b"/><circle cx="-56" cy="12" r="6" fill="#24242a"/>';
      s += S.trazo('M-50 -6C-30 -6 -16 0 0 0', 2.6, '#d6332b') + S.trazo('M-50 12C-30 12 -16 10 0 10', 2.6, '#24242a');
      s += S.rect(-3, -2.5, 6, 5, S.METAL, 1) + S.rect(-3, 7.5, 6, 5, S.METAL, 1);
      return s;
    },
    modelo: function (pz, d, ctx) {
      return [{ t: 'V', p: ctx.n('+'), n: ctx.n('-'), v: +pz.props.voltaje, r: 0.01, ilim: +pz.props.ilim, etiqueta: 'BAT', fuente: true, imax: +pz.props.ilim * 1.01 }];
    },
    visual: function (pz, d, ctx, g) {
      var a = S.ref(g, '.lab-v-pantalla-a'), v = S.ref(g, '.lab-v-pantalla-v');
      if (!a) return;
      var I = ctx.apagado ? 0 : Math.max(ctx.i('BAT'), 0);
      a.textContent = I.toFixed(3);
      v.textContent = (ctx.apagado ? +pz.props.voltaje : Math.max(ctx.dv('+', '-'), 0)).toFixed(2);
    },
    lecturas: function (pz, d, ctx) {
      var e = ctx.elemento('BAT');
      return [['Voltaje de salida', U.si(ctx.dv('+', '-'), 'V')], ['Corriente', U.si(Math.max(ctx.i('BAT'), 0), 'A')], ['Modo', e && e.limitando ? 'Limitando corriente (CC)' : 'Voltaje constante (CV)']];
    },
    revisar: function (pz, d, ctx) {
      var e = ctx.elemento('BAT');
      return e && e.limitando ? [{ nivel: 'advertencia', clave: 'fuenteLimite', vars: { i: U.si(+pz.props.ilim, 'A') } }] : [];
    },
    editables: function () {
      return [{ clave: 'voltaje', etiqueta: 'Voltaje', tipo: 'rango', min: 0, max: 30, paso: 0.1, unidad: 'V' },
        { clave: 'ilim', etiqueta: 'Límite de corriente', tipo: 'rango', min: 0.01, max: 5, paso: 0.01, unidad: 'A' }];
    }
  });
})(window);
