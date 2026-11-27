/* =====================================================================================================
   FAMILIAS · SEMICONDUCTORES
   diodo · led · led-rgb · to92 (transistores, MOSFET pequeños, sensores LM35/TMP36, 78L05) ·
   to220 (reguladores, Darlington, MOSFET de potencia) · dip (circuitos integrados con muesca)
   Elementos eléctricos que generan (los resuelve js/simulacion/solver.js):
     R {a,b,r} · V {p,n,v,r} · D {a,k,vf,ron,vz} · Q {c,b,e,tipo,beta,vbe} · M {d,g,s,tipo,vth,ron} ·
     REG {ent,ref,sal,v,caida} · I {a,b,i}
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, S = LAB.svg, U = LAB.util;

  /** Revisión común de alimentación: sobrevoltaje, polaridad invertida y voltaje bajo. */
  LAB.revisarAlimentacion = function (pz, d, ctx, pinV, pinG, rango) {
    rango = rango || d.vcc;
    if (!rango || !ctx.conectado(pinV) || !ctx.conectado(pinG)) return [];
    var V = ctx.dv(pinV, pinG);
    if (V == null) return [];
    if (V < -0.5) return [{ nivel: 'error', clave: 'polaridadModulo', vars: { v: U.si(-V, 'V') } }];
    if (V > rango[1] + 0.05) return [{ nivel: 'error', clave: 'sobrevoltaje', vars: { v: U.si(V, 'V'), max: rango[1] + ' V' } }];
    if (V > 0.5 && V < rango[0] - 0.05) return [{ nivel: 'advertencia', clave: 'bajoVoltaje', vars: { v: U.si(V, 'V'), min: rango[0] + ' V' } }];
    return [];
  };

  /** Promedia el brillo en el tiempo (≈ 400 ms): con PWM el LED se ve a medias, como lo percibe el ojo. */
  function suavizar(ctx, clave, valor) {
    if (ctx.apagado) { ctx.rt['s' + clave] = 0; return 0; }
    var prev = ctx.rt['s' + clave], k = Math.min(1, (ctx.dt || 16) / 400);
    var v = prev == null ? valor : prev + (valor - prev) * k;
    ctx.rt['s' + clave] = v;
    return v;
  }
  LAB.suavizar = suavizar;

  /** Busca el primer pin cuyo nombre coincida con la expresión. */
  function pinPor(lista, re) {
    for (var i = 0; i < lista.length; i++) if (re.test(lista[i])) return lista[i];
    return null;
  }
  LAB.pinPor = pinPor;
  var RE_VCC = /^(VCC|VDD|V\+|VS|\+VS|VCC1|5V|3V3)$/i, RE_GND = /^(GND|VSS|V-|GND1)$/i;

  /* ================================================ DIODO ========================================== */
  LAB.familia('diodo', {
    capa: 1,
    caja: function () { return { x: 0, y: -6, w: 40, h: 12 }; },
    pines: function () { return [LAB.pin('a', 0, 0, 'Ánodo (+)'), LAB.pin('k', 40, 0, 'Cátodo (−), lado de la franja')]; },
    dibujar: function (pz, d) {
      var vidrio = d.vidrio, s = S.pata(0, 0, 40, 0);
      if (vidrio) {
        s += S.rect(11, -4, 18, 8, d.color || '#e0782a', 4, ' opacity="0.85"') + S.rect(13, -1, 14, 2, '#5a2a0a');
        s += S.rect(24, -4, 3, 8, '#111');
      } else {
        s += S.rect(9, -5, 22, 10, '#1d1d20', 3) + S.rect(25, -5, 3.5, 10, '#c9ccd1');
        s += S.texto(17, 1.5, d.marca || '', 3.4, '#bfc3c9');
      }
      return s;
    },
    modelo: function (pz, d, ctx) {
      return [{ t: 'D', a: ctx.n('a'), k: ctx.n('k'), vf: d.vf || 0.7, ron: d.ron || 0.3, vz: d.vz || null, etiqueta: 'D' }];
    },
    lecturas: function (pz, d, ctx) {
      var V = ctx.dv('a', 'k');
      return [['Voltaje ánodo − cátodo', U.si(V, 'V')], ['Corriente', U.si(ctx.i('D'), 'A')], ['Estado', ctx.i('D') > 1e-4 ? 'Conduce' : (d.vz && -V >= d.vz - 0.05 ? 'Conduce en zener' : 'Bloquea')]];
    },
    revisar: function (pz, d, ctx) {
      var I = Math.abs(ctx.i('D')), V = ctx.dv('a', 'k'), av = [];
      if (d.imax && I > d.imax) av.push({ nivel: 'error', clave: 'diodoCorriente', vars: { i: U.si(I, 'A'), max: U.si(d.imax, 'A') } });
      if (d.vrrm && -V > d.vrrm) av.push({ nivel: 'error', clave: 'diodoInverso', vars: { v: U.si(-V, 'V'), max: d.vrrm + ' V' } });
      return av;
    }
  });

  /* ================================================= LED =========================================== */
  function colorLed(pz) { return LAB.coloresLed[pz.props.color] || LAB.coloresLed.rojo; }

  LAB.familia('led', {
    capa: 1,
    propsBase: { color: 'rojo', tam: 5, tipo: 'normal', imax: 0.02, iabs: 0.03 },
    caja: function (pz) { var D = pz.props.tam === 10 ? 40 : pz.props.tam === 3 ? 12 : 20; return { x: 5 - D / 2 - 1, y: -30 - D / 2 - 6, w: D + 2, h: 36 + D / 2 }; },
    pines: function () { return [LAB.pin('k', 0, 0, 'Cátodo (−), pata corta, lado plano'), LAB.pin('a', 10, 0, 'Ánodo (+), pata larga')]; },
    dibujar: function (pz) {
      var c = colorLed(pz), D = pz.props.tam === 10 ? 40 : pz.props.tam === 3 ? 12 : 20, cy = -30, r = D / 2;
      var s = '';
      s += S.pata(0, 0, 0, cy + r * 0.6);                                  // cátodo, recta
      s += S.trazo('M10 0V' + (cy + 14) + 'l-3 -4V' + (cy + r * 0.6), 1.6); // ánodo, más larga y doblada
      s += '<g class="lab-v-cuerpo">';
      s += '<path d="M' + (5 - r) + ' ' + (cy + r * 0.9) + 'V' + cy + 'A' + r + ' ' + r + ' 0 0 1 ' + (5 + r) + ' ' + cy + 'V' + (cy + r * 0.9) + 'Z" fill="' + c.cuerpo + '" opacity="0.88"/>';
      s += S.rect(5 - r - 1.5, cy + r * 0.75, D + 3, 3.5, c.cuerpo, 1, ' opacity="0.95"');
      s += S.rect(5 - r - 1.5, cy + r * 0.75, 2.2, 3.5, '#000', 0, ' opacity="0.25"');   // lado plano = cátodo
      s += '<path d="M' + (5 - r) + ' ' + (cy + r * 0.9) + 'V' + cy + 'A' + r + ' ' + r + ' 0 0 1 ' + (5 + r) + ' ' + cy + 'V' + (cy + r * 0.9) + 'Z" fill="url(#lab-g-domo)"/>';
      s += '</g>';
      s += '<circle class="lab-v-luz" cx="5" cy="' + (cy - r * 0.1) + '" r="' + (D * 1.5) + '" fill="url(#' + S.halo(c.luz) + ')" opacity="0" pointer-events="none"/>';
      s += '<g class="lab-v-humo" opacity="0"><circle cx="2" cy="' + (cy - r - 4) + '" r="5" fill="#777"/><circle cx="9" cy="' + (cy - r - 9) + '" r="6" fill="#999"/><circle cx="4" cy="' + (cy - r - 15) + '" r="4" fill="#bbb"/></g>';
      return s;
    },
    modelo: function (pz, d, ctx) {
      return [{ t: 'D', a: ctx.n('a'), k: ctx.n('k'), vf: colorLed(pz).vf, ron: 12, etiqueta: 'D' }];
    },
    brillo: function (pz, ctx) {
      var I = ctx.i('D');
      if (!(I > 0.0002)) return 0;
      var b = Math.pow(U.clamp(I / 0.015, 0, 1), 0.55);
      if (pz.props.tipo === 'parpadeo') b *= (Math.floor(ctx.ahora / 450) % 2) ? 1 : 0;
      return b;
    },
    visual: function (pz, d, ctx, g) {
      var luz = S.ref(g, '.lab-v-luz'), humo = S.ref(g, '.lab-v-humo');
      if (!luz) return;
      var I = ctx.apagado ? 0 : ctx.i('D');
      var quemado = I > 0.1;
      var b = suavizar(ctx, 'b', quemado ? 0 : this.brillo(pz, ctx));
      luz.setAttribute('opacity', (b * 0.95).toFixed(2));
      humo.setAttribute('opacity', quemado ? '0.8' : '0');
    },
    lecturas: function (pz, d, ctx) {
      var I = ctx.i('D');
      return [['Corriente', U.si(Math.max(I, 0), 'A')], ['Voltaje ánodo − cátodo', U.si(ctx.dv('a', 'k'), 'V')],
        ['Caída típica (color ' + colorLed(pz).nombre.toLowerCase() + ')', colorLed(pz).vf + ' V'], ['Brillo', Math.round(this.brillo(pz, ctx) * 100) + ' %']];
    },
    revisar: function (pz, d, ctx) {
      var av = [], I = ctx.i('D'), V = ctx.dv('a', 'k'), c = colorLed(pz);
      var vs = ctx.vFuente();
      var sugerida = vs > c.vf ? U.comercial((vs - c.vf) / 0.015) : null;
      var txtR = sugerida ? U.si(sugerida, 'Ω', 3) : '';
      if (I > pz.props.iabs) {
        var conR = ctx.tocaFamilia(['a', 'k'], ['resistencia', 'resistencia-smd', 'potenciometro']);
        av.push({ nivel: 'error', clave: conR ? 'ledResistenciaBaja' : 'ledSinResistencia', vars: { i: U.si(I, 'A'), r: txtR, vs: U.si(vs, 'V') } });
      } else if (I > pz.props.imax * 1.05) {
        av.push({ nivel: 'advertencia', clave: 'ledCorrienteAlta', vars: { i: U.si(I, 'A'), r: txtR } });
      } else if (I > 0.00002 && I < 0.001 && sugerida) {
        av.push({ nivel: 'sugerencia', clave: 'ledTenue', vars: { i: U.si(I, 'A'), r: txtR } });
      }
      if (V < -0.6 && ctx.hayFuente()) {
        av.push({ nivel: -V > 5 ? 'error' : 'advertencia', clave: 'ledInvertido', vars: { v: U.si(-V, 'V') } });
      }
      return av;
    },
    editables: function () {
      var op = Object.keys(LAB.coloresLed).map(function (k) { return [k, LAB.coloresLed[k].nombre]; });
      return [{ clave: 'color', etiqueta: 'Color', tipo: 'select', opciones: op },
        { clave: 'tam', etiqueta: 'Tamaño', tipo: 'select', opciones: [[3, '3 mm'], [5, '5 mm'], [10, '10 mm']], numero: true }];
    }
  });

  /* =============================================== LED RGB ========================================= */
  var RGB = [{ id: 'R', vf: 2.0, luz: '#ff3b2f' }, { id: 'G', vf: 3.0, luz: '#4dff6a' }, { id: 'B', vf: 3.1, luz: '#4f8dff' }];
  LAB.familia('led-rgb', {
    capa: 1,
    propsBase: { comun: 'catodo' },
    caja: function () { return { x: 3, y: -45, w: 24, h: 47 }; },
    pines: function (pz) {
      var c = pz.props.comun === 'anodo' ? 'Ánodo común (+), pata más larga' : 'Cátodo común (−), pata más larga';
      return [LAB.pin('R', 0, 0, 'Rojo'), LAB.pin('C', 10, 0, c), LAB.pin('G', 20, 0, 'Verde'), LAB.pin('B', 30, 0, 'Azul')];
    },
    dibujar: function () {
      var s = S.trazo('M0 0V-14L11 -20') + S.trazo('M10 0V-20L13 -20') + S.trazo('M20 0V-14L17 -20') + S.trazo('M30 0V-14L19 -20');
      s += '<path d="M5 -20V-34A10 10 0 0 1 25 -34V-20Z" fill="#f2f2f0" opacity="0.92"/>' + S.rect(3.5, -22, 23, 3.5, '#f2f2f0', 1);
      s += '<path d="M5 -20V-34A10 10 0 0 1 25 -34V-20Z" fill="url(#lab-g-domo)"/>';
      RGB.forEach(function (c) { s += '<circle class="lab-v-luz-' + c.id + '" cx="15" cy="-32" r="30" fill="url(#' + S.halo(c.luz) + ')" opacity="0" pointer-events="none"/>'; });
      return s;
    },
    modelo: function (pz, d, ctx) {
      var C = ctx.n('C'), an = pz.props.comun === 'anodo';
      return RGB.map(function (c) {
        return an ? { t: 'D', a: C, k: ctx.n(c.id), vf: c.vf, ron: 12, etiqueta: c.id } : { t: 'D', a: ctx.n(c.id), k: C, vf: c.vf, ron: 12, etiqueta: c.id };
      });
    },
    visual: function (pz, d, ctx, g) {
      RGB.forEach(function (c) {
        var el = S.ref(g, '.lab-v-luz-' + c.id); if (!el) return;
        var I = ctx.apagado ? 0 : ctx.i(c.id);
        var b = suavizar(ctx, c.id, I > 0.0002 && I < 0.1 ? Math.pow(U.clamp(I / 0.015, 0, 1), 0.55) * 0.9 : 0);
        el.setAttribute('opacity', b.toFixed(2));
      });
    },
    lecturas: function (pz, d, ctx) {
      return RGB.map(function (c) { return ['Corriente ' + ({ R: 'rojo', G: 'verde', B: 'azul' })[c.id], U.si(Math.max(ctx.i(c.id), 0), 'A')]; });
    },
    revisar: function (pz, d, ctx) {
      var av = [], vs = ctx.vFuente();
      RGB.forEach(function (c) {
        var I = ctx.i(c.id);
        if (I > 0.03) av.push({ nivel: 'error', clave: 'rgbCanal', vars: { canal: ({ R: 'rojo', G: 'verde', B: 'azul' })[c.id], i: U.si(I, 'A'), r: vs > c.vf ? U.si(U.comercial((vs - c.vf) / 0.015), 'Ω') : '' } });
      });
      var vc = ctx.v('C'), an = pz.props.comun === 'anodo';
      if (ctx.hayFuente() && ctx.conectado('C')) {
        var otros = ['R', 'G', 'B'].filter(function (k) { return ctx.conectado(k); }).map(function (k) { return ctx.v(k); });
        if (otros.length && (an ? otros.every(function (v) { return v > vc + 1; }) : otros.every(function (v) { return v < vc - 1; })))
          av.push({ nivel: 'advertencia', clave: 'rgbComun', vars: { tipo: an ? 'ánodo común' : 'cátodo común' } });
      }
      return av;
    },
    editables: function () { return [{ clave: 'comun', etiqueta: 'Tipo', tipo: 'select', opciones: [['catodo', 'Cátodo común'], ['anodo', 'Ánodo común']] }]; }
  });

  /* ================================================ TO-92 ========================================== */
  function modeloActivo(pz, d, ctx, nombres) {
    var m = d.modelo || {}, n = function (i) { return ctx.n(nombres[i]); };
    var idx = function (k) { return nombres.indexOf(k); };
    switch (m.tipo) {
      case 'npn': case 'pnp':
        return [{ t: 'Q', tipo: m.tipo, c: ctx.n(m.c || 'C'), b: ctx.n(m.b || 'B'), e: ctx.n(m.e || 'E'), beta: m.beta || 150, vbe: m.vbe || 0.7, etiqueta: 'Q' }];
      case 'nmos': case 'pmos':
        return [{ t: 'M', tipo: m.tipo, d: ctx.n(m.d || 'D'), g: ctx.n(m.g || 'G'), s: ctx.n(m.s || 'S'), vth: m.vth || 2, vfull: m.vfull || 4.5, ron: m.ron || 0.05, etiqueta: 'M' }];
      case 'reg':
        return [{ t: 'REG', ent: ctx.n(m.ent), ref: ctx.n(m.ref), sal: ctx.n(m.sal), v: pz.props.vout != null ? pz.props.vout : m.v, caida: m.caida || 2, iq: m.iq || 0.005, etiqueta: 'REG' }];
      case 'temp': {
        // sensor analógico: Vout = offset + k·T (TMP36: 0.5 V + 10 mV/°C · LM35: 10 mV/°C)
        var V = ctx.dvPrev(m.vcc, m.gnd);
        var els = [{ t: 'R', a: ctx.n(m.vcc), b: ctx.n(m.gnd), r: 50000, etiqueta: 'Q' }];
        if (V > (m.vmin || 2.7)) els.push({ t: 'V', p: ctx.n(m.out), n: ctx.n(m.gnd), v: (m.offset || 0) + 0.01 * pz.props.temperatura, r: 100, etiqueta: 'OUT' });
        return els;
      }
      case 'consumo':
        return [{ t: 'R', a: ctx.n(m.vcc), b: ctx.n(m.gnd), r: (m.vnom || 5) / (m.i || 0.001), etiqueta: 'Q' }];
      default: return [];
    }
  }

  function lecturasActivo(pz, d, ctx) {
    var m = d.modelo || {};
    if (m.tipo === 'npn' || m.tipo === 'pnp') {
      var r = ctx.elemento('Q');
      return [['Corriente de base', U.si(r ? Math.abs(r.ib) : 0, 'A')], ['Corriente de colector', U.si(r ? Math.abs(r.ic) : 0, 'A')],
        ['Voltaje colector − emisor', U.si(Math.abs(ctx.dv(m.c || 'C', m.e || 'E')), 'V')], ['Estado', r ? r.estado : '—']];
    }
    if (m.tipo === 'nmos' || m.tipo === 'pmos') {
      var q = ctx.elemento('M');
      return [['Voltaje compuerta − fuente', U.si(ctx.dv(m.g || 'G', m.s || 'S'), 'V')], ['Corriente drenador', U.si(q ? Math.abs(q.id) : 0, 'A')], ['Estado', q ? q.estado : '—']];
    }
    if (m.tipo === 'reg') return [['Entrada', U.si(ctx.dv(m.ent, m.ref), 'V')], ['Salida', U.si(ctx.dv(m.sal, m.ref), 'V')], ['Corriente de salida', U.si(ctx.elemento('REG') ? ctx.elemento('REG').iout : 0, 'A')]];
    if (m.tipo === 'temp') return [['Temperatura simulada', pz.props.temperatura + ' °C'], ['Voltaje de salida', U.si(ctx.dv(m.out, m.gnd), 'V')]];
    return [];
  }

  function revisarActivo(pz, d, ctx) {
    var m = d.modelo || {}, av = [];
    if (m.tipo === 'npn' || m.tipo === 'pnp') {
      var r = ctx.elemento('Q');
      if (r && d.icmax && Math.abs(r.ic) > d.icmax) av.push({ nivel: 'error', clave: 'transistorCorriente', vars: { i: U.si(Math.abs(r.ic), 'A'), max: U.si(d.icmax, 'A') } });
      if (r && Math.abs(r.ib) > 0.05) av.push({ nivel: 'error', clave: 'transistorBase', vars: { i: U.si(Math.abs(r.ib), 'A') } });
    }
    if (m.tipo === 'nmos' || m.tipo === 'pmos') {
      var q = ctx.elemento('M'), vgs = Math.abs(ctx.dv(m.g || 'G', m.s || 'S'));
      if (q && q.parcial && Math.abs(q.id) > 0.05) av.push({ nivel: 'advertencia', clave: 'mosfetParcial', vars: { vgs: U.si(vgs, 'V'), nombre: d.nombre } });
      if (vgs > 20) av.push({ nivel: 'error', clave: 'mosfetVgs', vars: { v: U.si(vgs, 'V') } });
    }
    if (m.tipo === 'reg') {
      var vin = ctx.dv(m.ent, m.ref), e = ctx.elemento('REG');
      if (d.vinmax && vin > d.vinmax) av.push({ nivel: 'error', clave: 'sobrevoltaje', vars: { v: U.si(vin, 'V'), max: d.vinmax + ' V' } });
      if (e && e.sinMargen && Math.abs(vin) > 0.5) av.push({ nivel: 'advertencia', clave: 'regMargen', vars: { vin: U.si(vin, 'V'), v: m.v + ' V', caida: (m.caida || 2) + ' V' } });
      if (e && d.imax && e.iout > d.imax) av.push({ nivel: 'error', clave: 'regCorriente', vars: { i: U.si(e.iout, 'A'), max: U.si(d.imax, 'A') } });
    }
    if (m.tipo === 'temp') av = av.concat(LAB.revisarAlimentacion(pz, d, ctx, m.vcc, m.gnd, d.vcc));
    return av;
  }

  LAB.familia('to92', {
    capa: 1,
    propsBase: { temperatura: 25 },
    caja: function () { return { x: -4, y: -26, w: 28, h: 28 }; },
    pines: function (pz, d) { return d.pines.map(function (n, i) { return LAB.pin(n, i * 10, 0, (d.nombresPin && d.nombresPin[i]) || n); }); },
    dibujar: function (pz, d) {
      var s = S.pata(0, 0, 2, -10) + S.pata(10, 0, 10, -10) + S.pata(20, 0, 18, -10);
      s += '<path d="M-2 -10V-22H22V-10Q10 -6 -2 -10Z" fill="#1f1f22"/>' + S.rect(-2, -24, 24, 3, '#2b2b2f', 1);
      s += S.texto(10, -15, d.marca || '', 3.6, '#c9ccd1');
      if (d.modelo && d.modelo.tipo === 'temp') s += '<circle class="lab-v-temp" cx="10" cy="-20" r="2" fill="#ff6a3d" opacity="0"/>';
      return s;
    },
    modelo: function (pz, d, ctx) { return modeloActivo(pz, d, ctx, d.pines); },
    lecturas: lecturasActivo,
    revisar: revisarActivo,
    ajuste: { clave: 'temperatura', min: -40, max: 125, soloSi: function (d) { return d.modelo && d.modelo.tipo === 'temp'; }, etiqueta: 'Cambia la temperatura' },
    editables: function (pz, d) {
      if (d.modelo && d.modelo.tipo === 'temp') return [{ clave: 'temperatura', etiqueta: 'Temperatura del ambiente', tipo: 'rango', min: -40, max: 125, paso: 1, unidad: '°C' }];
      return [];
    }
  });

  /* ================================================ TO-220 ========================================= */
  LAB.familia('to220', {
    capa: 1,
    caja: function () { return { x: -6, y: -62, w: 32, h: 64 }; },
    pines: function (pz, d) { return d.pines.map(function (n, i) { return LAB.pin(n, i * 10, 0, (d.nombresPin && d.nombresPin[i]) || n); }); },
    dibujar: function (pz, d) {
      var s = S.pata(0, 0, 0, -14, 2.2) + S.pata(10, 0, 10, -14, 2.2) + S.pata(20, 0, 20, -14, 2.2);
      s += S.rect(-5, -60, 30, 22, 'url(#lab-g-metal)', 1) + '<circle cx="10" cy="-51" r="5" fill="#f1efe9" stroke="#8c9097" stroke-width="1"/>';
      s += S.rect(-5, -40, 30, 27, '#1f1f22', 1.5);
      s += S.texto(10, -27, d.marca || '', 4.2, '#c9ccd1');
      return s;
    },
    modelo: function (pz, d, ctx) { return modeloActivo(pz, d, ctx, d.pines); },
    lecturas: lecturasActivo,
    revisar: revisarActivo,
    editables: function (pz, d) {
      if (d.modelo && d.modelo.tipo === 'reg' && d.ajustable) return [{ clave: 'vout', etiqueta: 'Voltaje entre OUT y ADJ', tipo: 'numero', min: 1.25, max: 1.25, paso: 0.01, unidad: 'V', soloLectura: true }];
      return [];
    }
  });

  /* ================================================== DIP ========================================== */
  // d.pines: nombres en orden 1..n (pin 1 abajo a la izquierda, junto a la muesca). d.ancho: 30 (0.3") o 60.
  LAB.familia('dip', {
    capa: 1,
    caja: function (pz, d) { var n = d.pines.length / 2, an = d.ancho || 30; return { x: -6, y: -2, w: (n - 1) * 10 + 12, h: an + 4 }; },
    pines: function (pz, d) {
      var n = d.pines.length, mitad = n / 2, an = d.ancho || 30, l = [];
      for (var i = 0; i < n; i++) {
        var x = i < mitad ? i * 10 : (n - 1 - i) * 10;
        var y = i < mitad ? an : 0;
        l.push(LAB.pin(d.pines[i] + (dupl(d.pines, i) ? '_' + (i + 1) : ''), x, y, (i + 1) + ' · ' + d.pines[i], LAB.funcionesPorNombre(d.pines[i])));
      }
      return l;
    },
    dibujar: function (pz, d) {
      var n = d.pines.length / 2, an = d.ancho || 30, wd = (n - 1) * 10 + 10, s = '';
      for (var i = 0; i < n; i++) { s += S.rect(i * 10 - 2, -1, 4, 6, S.METAL) + S.rect(i * 10 - 2, an - 5, 4, 6, S.METAL); }
      s += S.rect(-5, 4, wd, an - 8, '#222326', 1.5) + S.rect(-5, 4, wd, an - 8, 'url(#lab-g-cuerpo)', 1.5, ' opacity="0.5"');
      s += '<path d="M-5 ' + (an / 2 - 4) + 'A4 4 0 0 1 -5 ' + (an / 2 + 4) + 'Z" fill="#111"/>';    // muesca
      s += '<circle cx="0" cy="' + (an - 9) + '" r="1.6" fill="#555"/>';                              // punto del pin 1
      s += S.texto(wd / 2 - 5, an / 2 + 2, d.marca || d.nombre, Math.min(5, wd / (String(d.marca || d.nombre).length * 0.75)), '#d0d3d8');
      return s;
    },
    modelo: function (pz, d, ctx) {
      var m = d.modelo || {};
      if (m.tipo && LAB.modelos[m.tipo]) return LAB.modelos[m.tipo](pz, d, ctx, m);
      var ids = this.pines(pz, d).map(function (p) { return p.id; });
      var vcc = pinPor(ids, /^(VCC|VDD|V\+|VCC1|VS)(_\d+)?$/i), gnd = pinPor(ids, /^(GND|VSS|V-)(_\d+)?$/i);
      if (!vcc || !gnd) return [];
      return [{ t: 'R', a: ctx.n(vcc), b: ctx.n(gnd), r: (d.vnom || 5) / (d.icc || 0.005), etiqueta: 'ICC' }];
    },
    internos: function (pz, d) {
      // pines repetidos con el mismo nombre (GND, VCC) están unidos por dentro
      var ids = this.pines(pz, d).map(function (p) { return p.id; }), grupos = {};
      ids.forEach(function (id) { var base = id.replace(/_\d+$/, ''); (grupos[base] = grupos[base] || []).push(id); });
      return Object.keys(grupos).filter(function (k) { return grupos[k].length > 1 && /^(GND|VCC|VDD|VSS)$/i.test(k); }).map(function (k) { return grupos[k]; });
    },
    revisar: function (pz, d, ctx) {
      var ids = this.pines(pz, d).map(function (p) { return p.id; });
      var vcc = pinPor(ids, /^(VCC|VDD|V\+|VCC1|VS)(_\d+)?$/i), gnd = pinPor(ids, /^(GND|VSS|V-)(_\d+)?$/i);
      if (!vcc || !gnd) return [];
      return LAB.revisarAlimentacion(pz, d, ctx, vcc, gnd);
    },
    lecturas: function (pz, d, ctx) {
      var ids = this.pines(pz, d).map(function (p) { return p.id; });
      var vcc = pinPor(ids, /^(VCC|VDD|V\+|VCC1|VS)(_\d+)?$/i), gnd = pinPor(ids, /^(GND|VSS|V-)(_\d+)?$/i);
      return vcc && gnd ? [['Alimentación', U.si(ctx.dv(vcc, gnd), 'V')]] : [];
    }
  });

  function dupl(lista, i) {
    var n = lista[i];
    for (var j = 0; j < lista.length; j++) if (j !== i && lista[j] === n) return true;
    return false;
  }
})(window);
