/* =====================================================================================================
   FAMILIAS · ACTUADORES
   motor (DC de juguete, TT con reductor, N20, 12/24 V, vibración, ventilador, bomba, solenoide,
   electroimán, válvula, Peltier, calentador) · servo · buzzer (activo y pasivo) · paso (motor paso a paso)
   Las cargas inductivas (d.inductiva = true) piden diodo de protección en la revisión.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, S = LAB.svg, U = LAB.util;

  /* ================================================ MOTOR ========================================== */
  function dibujoMotor(f) {
    var s = '';
    switch (f) {
      case 'tt':
        s += S.rect(-70, -64, 70, 40, '#f2c230', 3) + S.rect(-70, -64, 70, 40, 'url(#lab-g-cuerpo)', 3, ' opacity="0.6"');
        s += S.rect(-110, -58, 42, 28, 'url(#lab-g-metal)', 6);
        s += '<g class="lab-v-giro" transform="rotate(0 -28 -44)"><circle cx="-28" cy="-44" r="9" fill="#f7f7f7"/><rect x="-30" y="-53" width="4" height="18" fill="#ddd"/><rect x="-37" y="-46" width="18" height="4" fill="#ddd"/></g>';
        return { s: s, x1: -100, y1: -36, x2: -100, y2: -52 };
      case 'n20':
        s += S.rect(-60, -38, 30, 22, 'url(#lab-g-metal)', 3) + S.rect(-30, -36, 18, 18, '#d8b04a', 1);
        s += '<g class="lab-v-giro" transform="rotate(0 -6 -27)"><rect x="-12" y="-28" width="12" height="2.6" fill="#999"/><circle cx="-6" cy="-27" r="2" fill="#777"/></g>';
        return { s: s, x1: -60, y1: -30, x2: -60, y2: -24 };
      case 'vibracion':
        s += '<circle cx="-30" cy="-30" r="16" fill="url(#lab-g-metal)"/><circle cx="-30" cy="-30" r="10" fill="#8c9097"/>';
        s += '<g class="lab-v-giro" transform="rotate(0 -30 -30)"><path d="M-30 -30L-22 -36A10 10 0 0 1 -22 -24Z" fill="#555"/></g>';
        return { s: s, x1: -18, y1: -20, x2: -40, y2: -18 };
      case 'ventilador':
        s += S.rect(-100, -96, 80, 80, '#1d1d20', 8) + '<circle cx="-60" cy="-56" r="34" fill="#2b2d31"/>';
        s += '<g class="lab-v-giro" transform="rotate(0 -60 -56)">';
        for (var k = 0; k < 7; k++) s += '<path d="M-60 -56Q-50 -86 -38 -80Q-46 -66 -60 -56Z" fill="#46484f" transform="rotate(' + (k * 51.4) + ' -60 -56)"/>';
        s += '<circle cx="-60" cy="-56" r="10" fill="#1d1d20"/></g>';
        return { s: s, x1: -24, y1: -24, x2: -28, y2: -20 };
      case 'bomba':
        s += S.rect(-90, -60, 60, 40, '#24242a', 6) + S.rect(-36, -50, 22, 10, '#3a3c42', 2) + S.rect(-100, -46, 14, 12, '#3a3c42', 2);
        s += '<g class="lab-v-giro" transform="rotate(0 -60 -40)"><circle cx="-60" cy="-40" r="10" fill="#3a3c42"/><rect x="-61" y="-50" width="2" height="20" fill="#6a6c72"/></g>';
        return { s: s, x1: -40, y1: -22, x2: -46, y2: -22 };
      case 'solenoide': case 'electroiman': case 'valvula':
        s += S.rect(-90, -64, 60, 40, f === 'valvula' ? '#3a3c42' : 'url(#lab-g-metal)', 3) + S.rect(-80, -60, 40, 32, '#b5651d', 2);
        s += S.trazo('M-80 -56h40M-80 -50h40M-80 -44h40M-80 -38h40M-80 -32h40', 0.8, '#7a3d10');
        s += '<g class="lab-v-empuje">' + (f === 'electroiman' ? '' : S.rect(-30, -50, 22, 6, 'url(#lab-g-metal)', 1)) + '</g>';
        return { s: s, x1: -66, y1: -24, x2: -54, y2: -24 };
      case 'peltier': case 'calentador':
        s += S.rect(-100, -80, 70, 70, f === 'peltier' ? '#e8e6df' : '#6f6f73', 2);
        s += S.texto(-65, -42, f === 'peltier' ? 'TEC1-12706' : 'Calentador', 6, '#333');
        s += '<rect class="lab-v-calor" x="-100" y="-80" width="70" height="70" fill="#ff4b1f" opacity="0"/>';
        return { s: s, x1: -40, y1: -12, x2: -50, y2: -12 };
      default:   // motor DC de juguete (130) o de 12/24 V
        s += S.rect(-96, -50, 70, 42, 'url(#lab-g-metal)', 10) + S.rect(-30, -38, 8, 18, '#d8dade', 2);
        s += S.rect(-96, -50, 14, 42, '#2b2d31', 5);
        s += '<g class="lab-v-giro" transform="rotate(0 -14 -29)"><rect x="-22" y="-30.5" width="16" height="3" fill="#888"/><rect x="-15.5" y="-38" width="3" height="18" rx="1" fill="#d6332b"/></g>';
        return { s: s, x1: -88, y1: -8, x2: -88, y2: -16 };
    }
  }

  LAB.familia('motor', {
    capa: 1,
    propsBase: { vnom: 6, irun: 0.2 },
    caja: function (pz, d) {
      var c = { tt: [-112, -66, 114, 68], n20: [-62, -40, 64, 42], vibracion: [-48, -48, 50, 50], ventilador: [-102, -98, 104, 100], bomba: [-102, -62, 104, 64],
        solenoide: [-92, -66, 94, 68], electroiman: [-92, -66, 94, 68], valvula: [-92, -66, 94, 68], peltier: [-102, -82, 104, 84], calentador: [-102, -82, 104, 84] }[d.forma] || [-98, -52, 100, 54];
      return { x: c[0], y: c[1], w: c[2], h: c[3] };
    },
    pines: function () { return [LAB.pin('1', 0, 0, 'Terminal 1'), LAB.pin('2', 0, 10, 'Terminal 2')]; },
    dibujar: function (pz, d) {
      var m = dibujoMotor(d.forma), s = m.s;
      s += S.trazo('M' + m.x1 + ' ' + m.y1 + 'C' + m.x1 + ' 0 -20 0 0 0', 2, '#d6332b');
      s += S.trazo('M' + m.x2 + ' ' + m.y2 + 'C' + m.x2 + ' 12 -20 10 0 10', 2, '#24242a');
      s += S.rect(-3, -2.5, 6, 5, S.METAL, 1) + S.rect(-3, 7.5, 6, 5, S.METAL, 1);
      return s;
    },
    modelo: function (pz, d, ctx) {
      return [{ t: 'R', a: ctx.n('1'), b: ctx.n('2'), r: Math.max(+pz.props.vnom / Math.max(+pz.props.irun, 0.001), 0.2), etiqueta: 'M' }];
    },
    visual: function (pz, d, ctx, g) {
      var V = ctx.apagado ? 0 : ctx.dv('1', '2'), k = V / pz.props.vnom;
      var rt = ctx.rt;
      if (Math.abs(k) < 0.15) k = 0;   // con muy poco voltaje no arranca
      var giro = S.ref(g, '.lab-v-giro');
      if (giro) {
        rt.ang = ((rt.ang || 0) + k * 0.9 * (ctx.dt || 16)) % 360;
        var tr = giro.getAttribute('transform') || '';
        giro.setAttribute('transform', tr.replace(/rotate\([^ ]+/, 'rotate(' + rt.ang.toFixed(1)));
      }
      var emp = S.ref(g, '.lab-v-empuje');
      if (emp) emp.setAttribute('transform', 'translate(' + (Math.abs(k) > 0.5 ? -14 : 0) + ' 0)');
      var cal = S.ref(g, '.lab-v-calor');
      if (cal) cal.setAttribute('opacity', U.clamp(Math.abs(k) * 0.5, 0, 0.5).toFixed(2));
    },
    lecturas: function (pz, d, ctx) {
      var V = ctx.dv('1', '2'), I = ctx.i('M');
      var l = [['Voltaje', U.si(V, 'V')], ['Corriente', U.si(Math.abs(I), 'A')], ['Potencia', U.si(Math.abs(V * I), 'W')]];
      if (d.rpm) l.push(['Velocidad aproximada', Math.round(d.rpm * Math.max(0, Math.abs(V) / pz.props.vnom)) + ' rpm' + (V < 0 ? ' (sentido contrario)' : '')]);
      return l;
    },
    revisar: function (pz, d, ctx) {
      var av = [], V = Math.abs(ctx.dv('1', '2'));
      var pinPlaca = ctx.placaEn('1').concat(ctx.placaEn('2')).filter(function (x) { return x.tipo === 'io'; })[0];
      if (pinPlaca) av.push({ nivel: 'error', clave: 'motorEnPin', vars: { pin: pinPlaca.nombre } });
      if (V > pz.props.vnom * 1.5) av.push({ nivel: 'advertencia', clave: 'motorSobrevoltaje', vars: { v: U.si(V, 'V'), max: pz.props.vnom + ' V' } });
      return av;
    },
    editables: function () {
      return [{ clave: 'vnom', etiqueta: 'Voltaje nominal', tipo: 'numero', min: 1, max: 48, paso: 0.5, unidad: 'V' },
        { clave: 'irun', etiqueta: 'Corriente de trabajo', tipo: 'numero', min: 0.005, max: 20, paso: 0.01, unidad: 'A' }];
    }
  });

  /* ================================================ SERVO ========================================== */
  LAB.familia('servo', {
    capa: 1,
    propsBase: { angulo: 90 },
    caja: function (pz, d) { var g = d.grande; return { x: g ? -150 : -120, y: g ? -90 : -70, w: g ? 152 : 122, h: g ? 112 : 92 }; },
    pines: function () { return [LAB.pin('GND', 0, 0, 'Tierra (café)', ['GND']), LAB.pin('VCC', 0, 10, 'Alimentación (rojo)', ['VCC']), LAB.pin('SIG', 0, 20, 'Señal (naranja)')]; },
    dibujar: function (pz, d) {
      var g = d.grande, W = g ? 80 : 64, H = g ? 40 : 32, x0 = g ? -150 : -120, y0 = g ? -60 : -46;
      var cx = x0 + H / 2 + 4, cy = y0 + H / 2;
      var s = S.rect(x0 - 8, y0 + H / 2 - 4, W + 16, 8, d.color || '#2a5fd6', 2);
      s += S.rect(x0, y0, W, H, d.color || '#2a5fd6', 3) + S.rect(x0, y0, W, H, 'url(#lab-g-cuerpo)', 3, ' opacity="0.6"');
      s += S.texto(x0 + W * 0.68, y0 + H / 2 + 2, d.marca || 'SG90', 5, '#fff');
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (H * 0.36) + '" fill="' + (d.color || '#2a5fd6') + '" stroke="#00000033"/>';
      s += '<g class="lab-v-brazo" transform="rotate(0 ' + cx + ' ' + cy + ')"><path d="M' + (cx - 4) + ' ' + cy + 'L' + (cx - 2.5) + ' ' + (cy - H * 1.05) + 'A2.5 2.5 0 0 1 ' + (cx + 2.5) + ' ' + (cy - H * 1.05) + 'L' + (cx + 4) + ' ' + cy + 'Z" fill="#f4f4f4" stroke="#ccc" stroke-width="0.6"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="#f4f4f4" stroke="#ccc" stroke-width="0.6"/><circle cx="' + cx + '" cy="' + cy + '" r="1.6" fill="#999"/></g>';
      var xs = x0 + W;
      s += S.trazo('M' + xs + ' ' + (cy - 3) + 'C' + (xs + 20) + ' ' + (cy - 3) + ' -22 0 -6 0', 2, '#7a4a24');
      s += S.trazo('M' + xs + ' ' + cy + 'C' + (xs + 20) + ' ' + cy + ' -22 10 -6 10', 2, '#d6332b');
      s += S.trazo('M' + xs + ' ' + (cy + 3) + 'C' + (xs + 20) + ' ' + (cy + 3) + ' -22 20 -6 20', 2, '#f08c2a');
      s += S.rect(-8, -5, 12, 30, '#1d1d20', 1.5);
      return s;
    },
    modelo: function (pz, d, ctx) {
      var mov = ctx.rt.moviendo;
      return [{ t: 'R', a: ctx.n('VCC'), b: ctx.n('GND'), r: 5 / (mov ? (d.imov || 0.15) : (d.ireposo || 0.008)), etiqueta: 'S' }];
    },
    objetivo: function (pz, ctx) {
      var l = ctx.placaEn('SIG');
      for (var i = 0; i < l.length; i++) if (l[i].rt && l[i].rt.servo && l[i].rt.servo[l[i].id] != null) return l[i].rt.servo[l[i].id];
      return null;
    },
    visual: function (pz, d, ctx, g) {
      var rt = ctx.rt;
      if (rt.ang == null) rt.ang = pz.props.angulo;
      var V = ctx.apagado ? 0 : ctx.dv('VCC', 'GND');
      var obj = ctx.apagado ? null : this.objetivo(pz, ctx);
      rt.moviendo = false;
      if (obj != null && V > 3.8) {
        if (d.continuo) { rt.ang = (rt.ang + (obj - 90) * 0.02 * (ctx.dt || 16)) % 360; rt.moviendo = Math.abs(obj - 90) > 3; }
        else {
          var dif = obj - rt.ang, paso = 0.6 * (ctx.dt || 16);
          if (Math.abs(dif) > 0.5) { rt.ang += U.clamp(dif, -paso, paso); rt.moviendo = true; }
        }
      }
      var b = S.ref(g, '.lab-v-brazo'); if (!b) return;
      var tr = b.getAttribute('transform');
      b.setAttribute('transform', tr.replace(/rotate\([^ ]+/, 'rotate(' + (rt.ang - 90).toFixed(1)));
    },
    lecturas: function (pz, d, ctx) {
      var obj = this.objetivo(pz, ctx);
      return [['Ángulo', Math.round(ctx.rt.ang != null ? ctx.rt.ang : pz.props.angulo) + '°'], ['Ángulo pedido por la placa', obj == null ? 'Sin señal' : Math.round(obj) + '°'],
        ['Alimentación', U.si(ctx.dv('VCC', 'GND'), 'V')], ['Consumo', U.si(Math.abs(ctx.i('S')), 'A')]];
    },
    revisar: function (pz, d, ctx) {
      var av = [], V = ctx.dv('VCC', 'GND');
      if (ctx.conectado('VCC') && ctx.conectado('GND')) {
        if (V < -0.5) av.push({ nivel: 'error', clave: 'polaridadModulo', vars: { v: U.si(-V, 'V') } });
        else if (V > (d.vmax || 6) + 0.2) av.push({ nivel: 'error', clave: 'sobrevoltaje', vars: { v: U.si(V, 'V'), max: (d.vmax || 6) + ' V' } });
        else if (V > 0.5 && V < 4.2) av.push({ nivel: 'advertencia', clave: 'bajoVoltaje', vars: { v: U.si(V, 'V'), min: '4.8 V' } });
      }
      if (ctx.conectado('VCC') && !ctx.conectado('SIG')) av.push({ nivel: 'sugerencia', clave: 'servoSinSenal', vars: {} });
      var deCinco = ctx.placaEn('VCC').filter(function (x) { return x.tipo === '5V'; })[0];
      if (deCinco && d.grande) av.push({ nivel: 'advertencia', clave: 'servoGrande', vars: { nombre: d.nombre } });
      var io = ctx.placaEn('VCC').filter(function (x) { return x.tipo === 'io'; })[0];
      if (io) av.push({ nivel: 'error', clave: 'motorEnPin', vars: { pin: io.nombre } });
      return av;
    },
    editables: function () { return [{ clave: 'angulo', etiqueta: 'Ángulo inicial', tipo: 'rango', min: 0, max: 180, paso: 1, unidad: '°' }]; }
  });

  /* ================================================ BUZZER ========================================= */
  LAB.familia('buzzer', {
    capa: 1,
    caja: function () { return { x: -14, y: -42, w: 38, h: 44 }; },
    pines: function () { return [LAB.pin('+', 0, 0, 'Positivo (+), pata larga'), LAB.pin('-', 10, 0, 'Negativo (−)')]; },
    dibujar: function (pz, d) {
      var s = S.pata(0, 0, 0, -8) + S.pata(10, 0, 10, -8);
      s += '<circle cx="5" cy="-22" r="16" fill="#1d1d20"/><circle cx="5" cy="-22" r="16" fill="url(#lab-g-domo)" opacity="0.4"/><circle cx="5" cy="-22" r="3" fill="#050506"/>';
      s += S.texto(-5, -30, '+', 7, '#ddd');
      if (d.activo) s += S.rect(-6, -10, 22, 3, '#f2f2f2', 1);
      s += '<g class="lab-v-sonido" opacity="0" fill="none" stroke="#f2c230" stroke-width="1.4"><path d="M24 -32Q30 -22 24 -12"/><path d="M29 -36Q37 -22 29 -8"/><path d="M-14 -32Q-20 -22 -14 -12"/></g>';
      return s;
    },
    modelo: function (pz, d, ctx) { return [{ t: 'R', a: ctx.n('+'), b: ctx.n('-'), r: d.activo ? 166 : 1000, etiqueta: 'B' }]; },
    frecuencia: function (pz, d, ctx) {
      var V = ctx.dv('+', '-');
      if (d.activo) return V > 2.5 ? (d.f || 2300) : 0;
      var l = ctx.placaEn('+').concat(ctx.placaEn('-'));
      for (var i = 0; i < l.length; i++) if (l[i].rt && l[i].rt.tono && l[i].rt.tono[l[i].id]) return Math.abs(V) > 0.5 ? l[i].rt.tono[l[i].id] : 0;
      return 0;
    },
    visual: function (pz, d, ctx, g) {
      var f = ctx.apagado ? 0 : this.frecuencia(pz, d, ctx);
      var el = S.ref(g, '.lab-v-sonido');
      if (el) el.setAttribute('opacity', f ? (0.5 + 0.5 * Math.sin(ctx.ahora / 60)).toFixed(2) : '0');
      if (LAB.sonido) LAB.sonido.poner(pz.id, f);
    },
    lecturas: function (pz, d, ctx) { var f = this.frecuencia(pz, d, ctx); return [['Voltaje', U.si(ctx.dv('+', '-'), 'V')], ['Sonido', f ? Math.round(f) + ' Hz' : 'En silencio']]; },
    revisar: function (pz, d, ctx) {
      if (!d.activo && ctx.dv('+', '-') > 2.5 && !this.frecuencia(pz, d, ctx)) return [{ nivel: 'sugerencia', clave: 'buzzerPasivo', vars: {} }];
      if (ctx.dv('+', '-') < -1) return [{ nivel: 'advertencia', clave: 'polaridadInvertida', vars: { nombre: 'buzzer' } }];
      return [];
    }
  });

  /* =========================================== MOTOR PASO A PASO =================================== */
  LAB.familia('paso', {
    capa: 1,
    caja: function (pz, d) { var n = d.pines.length; return { x: -100, y: -80, w: 102, h: Math.max(90, n * 10 + 20) }; },
    pines: function (pz, d) { return d.pines.map(function (n, i) { return LAB.pin(n, 0, i * 10, n); }); },
    dibujar: function (pz, d) {
      var s = '', cols = d.colores || [];
      if (d.forma === 'nema') s += S.rect(-100, -80, 70, 70, '#2b2d31', 6) + S.rect(-90, -70, 50, 50, 'url(#lab-g-metal)', 25) + '<circle cx="-65" cy="-45" r="5" fill="#ddd"/>';
      else s += '<circle cx="-62" cy="-40" r="34" fill="url(#lab-g-metal)"/><rect x="-96" y="-48" width="10" height="16" fill="#2a5fd6"/><circle cx="-62" cy="-52" r="5" fill="#d8b04a"/>';
      s += S.texto(-62, d.forma === 'nema' ? 0 : 6, d.marca || '', 5.5, '#555');
      d.pines.forEach(function (n, i) { s += S.trazo('M-40 ' + (-20 + i * 3) + 'C-20 ' + (-20 + i * 3) + ' -20 ' + (i * 10) + ' -6 ' + (i * 10), 1.8, cols[i] || '#888'); });
      s += S.rect(-8, -5, 12, d.pines.length * 10, '#f2f0ea', 1.5);
      return s;
    },
    lecturas: function () { return [['Simulación', 'Próximamente: giro por pasos']]; }
  });
})(window);
