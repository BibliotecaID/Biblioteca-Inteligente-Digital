/* =====================================================================================================
   FAMILIA · LÓGICA DIGITAL (chips 74HC y CD40) Y SEÑALES DE PULSOS
   -----------------------------------------------------------------------------------------------------
   Antes estos chips solo consumían corriente. Ahora funcionan:
   - LAB.logica.chips: el comportamiento de cada chip (puro, sin el simulador; se prueba aparte):
       { entradas, flancos (entradas que actúan al cambiar), nuevo() → estado, flanco(estado, pin, nivel, ent),
         estatico(estado, ent) (entradas que actúan por nivel), salidas(estado, ent) → { pin: 0 | 1 | null } }
     ent(pin) da el nivel lógico (0/1) de una entrada.
   - Modelo eléctrico 'logica' (para la familia dip): pone sus salidas como fuentes de voltaje y procesa
     flancos que llegan del circuito (un botón, otro chip). Uso en el catálogo: modelo: { tipo: 'logica', chip: '595' }.
   - LAB.logica.flancoPlaca(pz, pin, nivel): el código de una placa cambió un pin; los chips conectados a esa red
     reaccionan al instante (así shiftOut llena un 74HC595 aunque el circuito se calcule 20 veces por segundo).
   - LAB.logica.nivelPlaca(pz, pin): nivel de la red si la maneja otra salida o un chip (lectura inmediata).
   - LAB.logica.senales(pz, pin): pulsos que llegan a ese pin (eco del HC-SR04, sensor de flujo, PWM, tone).
   - Modelo 'pulsos' (sensor de flujo YF-S201): onda cuadrada proporcional al valor del sensor.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;
  var L = LAB.logica = {};
  var CHIPS = L.chips = {};

  function bits(ent, nombres) { var v = 0; nombres.forEach(function (n, i) { v |= (ent(n) ? 1 : 0) << i; }); return v; }
  var LETRAS8 = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

  /* ================================================ CHIPS ========================================== */
  // 74HC595: registro de desplazamiento con latch. SER entra en QA al subir SRCLK; RCLK copia a las salidas.
  CHIPS['595'] = {
    entradas: ['SER', 'SRCLK', 'RCLK', 'SRCLR', 'OE'], flancos: ['SRCLK', 'RCLK', 'SRCLR'],
    nuevo: function () { return { sr: 0, st: 0 }; },
    flanco: function (s, pin, v, ent) {
      if (pin === 'SRCLR') { if (!v) s.sr = 0; return; }
      if (!v) return;
      if (pin === 'SRCLK') s.sr = ent('SRCLR') ? ((s.sr << 1) | ent('SER')) & 255 : 0;
      else s.st = s.sr;
    },
    estatico: function (s, ent) { if (!ent('SRCLR')) s.sr = 0; },
    salidas: function (s, ent) {
      var o = {}, activas = !ent('OE');
      ['QA', 'QB', 'QC', 'QD', 'QE', 'QF', 'QG', 'QH'].forEach(function (p, i) { o[p] = activas ? (s.st >> i) & 1 : null; });
      o["QH'"] = (s.sr >> 7) & 1;
      return o;
    }
  };

  // 74HC165: carga paralela (SH/LD en bajo) y salida en serie por QH (primero H).
  CHIPS['165'] = {
    entradas: LETRAS8.concat(['SER', 'CLK', 'CLKINH', 'SH/LD']), flancos: ['CLK', 'SH/LD'],
    nuevo: function () { return { sr: 0 }; },
    flanco: function (s, pin, v, ent) {
      // la carga es por nivel (mientras SH/LD está en bajo): al bajar y al subir queda lo de las entradas
      if (pin === 'SH/LD') { s.sr = bits(ent, LETRAS8); return; }
      if (v && ent('SH/LD') && !ent('CLKINH')) s.sr = ((s.sr << 1) | ent('SER')) & 255;
    },
    estatico: function (s, ent) { if (!ent('SH/LD')) s.sr = bits(ent, LETRAS8); },
    salidas: function (s) { var qh = (s.sr >> 7) & 1; return { QH: qh, "QH'": qh ? 0 : 1 }; }
  };

  // CD4017: contador de décadas, una salida encendida a la vez (Q0…Q9).
  CHIPS['4017'] = {
    entradas: ['CLK', 'CLKINH', 'RST'], flancos: ['CLK', 'RST'],
    nuevo: function () { return { c: 0 }; },
    flanco: function (s, pin, v, ent) {
      if (pin === 'RST') { if (v) s.c = 0; return; }
      if (v && !ent('CLKINH') && !ent('RST')) s.c = (s.c + 1) % 10;
    },
    estatico: function (s, ent) { if (ent('RST')) s.c = 0; },
    salidas: function (s) { var o = { CO: s.c < 5 ? 1 : 0 }; for (var i = 0; i < 10; i++) o['Q' + i] = i === s.c ? 1 : 0; return o; }
  };

  // CD4060: contador binario de 14 etapas; cuenta al bajar PHI1 (aquí sin su oscilador RC).
  CHIPS['4060'] = {
    entradas: ['PHI1', 'RST'], flancos: ['PHI1', 'RST'],
    nuevo: function () { return { c: 0 }; },
    flanco: function (s, pin, v, ent) {
      if (pin === 'RST') { if (v) s.c = 0; return; }
      if (!v && !ent('RST')) s.c = (s.c + 1) & 16383;
    },
    estatico: function (s, ent) { if (ent('RST')) s.c = 0; },
    salidas: function (s) { var o = {}; [4, 5, 6, 7, 8, 9, 10, 12, 13, 14].forEach(function (n) { o['Q' + n] = (s.c >> (n - 1)) & 1; }); return o; }
  };

  // 74HC74: dos flip-flops D con preset y clear (activos en bajo).
  CHIPS['7474'] = {
    entradas: ['1D', '1CLK', '1PRE', '1CLR', '2D', '2CLK', '2PRE', '2CLR'], flancos: ['1CLK', '2CLK', '1PRE', '1CLR', '2PRE', '2CLR'],
    nuevo: function () { return { q1: 0, q2: 0 }; },
    flanco: function (s, pin, v, ent) {
      var k = pin[0];
      if (/PRE$/.test(pin)) { if (!v) s['q' + k] = 1; return; }
      if (/CLR$/.test(pin)) { if (!v) s['q' + k] = 0; return; }
      if (v && ent(k + 'PRE') && ent(k + 'CLR')) s['q' + k] = ent(k + 'D');
    },
    estatico: function (s, ent) { ['1', '2'].forEach(function (k) { if (!ent(k + 'PRE')) s['q' + k] = 1; else if (!ent(k + 'CLR')) s['q' + k] = 0; }); },
    salidas: function (s) { return { '1Q': s.q1, "1Q'": s.q1 ? 0 : 1, '2Q': s.q2, "2Q'": s.q2 ? 0 : 1 }; }
  };

  // Compuertas (combinacionales)
  function compuertas(n, fn) {
    return { salidas: function (s, ent) { var o = {}; for (var g = 1; g <= n; g++) o[g + 'Y'] = fn(ent(g + 'A'), ent(g + 'B')) ? 1 : 0; return o; } };
  }
  CHIPS['00'] = compuertas(4, function (a, b) { return !(a && b); });
  CHIPS['08'] = compuertas(4, function (a, b) { return a && b; });
  CHIPS['04'] = compuertas(6, function (a) { return !a; });
  CHIPS['14'] = compuertas(6, function (a) { return !a; });

  // 74HC138: decodificador 3 a 8 con salidas activas en bajo.
  CHIPS['138'] = {
    salidas: function (s, ent) {
      var o = {}, on = ent('G1') && !ent('G2A') && !ent('G2B'), sel = bits(ent, ['A', 'B', 'C']);
      for (var i = 0; i < 8; i++) o['Y' + i] = on && i === sel ? 0 : 1;
      return o;
    }
  };

  // CD4511: BCD a 7 segmentos con latch (LE), prueba de lámpara (LT) y apagado (BI). 6 y 9 sin "cola", como el chip.
  var SEG4511 = [0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7C, 0x07, 0x7F, 0x67];
  CHIPS['4511'] = {
    entradas: ['A', 'B', 'C', 'D', 'LE'], flancos: ['LE'],
    nuevo: function () { return { v: 0 }; },
    flanco: function (s, pin, v, ent) { if (v) s.v = bits(ent, ['A', 'B', 'C', 'D']); },   // al subir LE se guarda el número
    estatico: function (s, ent) { if (!ent('LE')) s.v = bits(ent, ['A', 'B', 'C', 'D']); },
    salidas: function (s, ent) {
      var patron = !ent('LT') ? 0x7F : (!ent('BI') || s.v > 9 ? 0 : SEG4511[s.v]), o = {};
      ['a', 'b', 'c', 'd', 'e', 'f', 'g'].forEach(function (p, i) { o[p] = (patron >> i) & 1; });
      return o;
    }
  };

  // 74HC4051: multiplexor analógico (Z se une a Y0…Y7 según S0–S2, con E en bajo).
  CHIPS['4051'] = {
    salidas: function () { return {}; },
    analogico: function (s, ent) { return ent('E') ? [] : [['Z', 'Y' + bits(ent, ['S0', 'S1', 'S2'])]]; }
  };

  /* ============================================== RED LÓGICA ======================================= */
  var C = function () { return LAB.circuito; };
  function red() { return LAB.sim && LAB.sim.red; }
  function volt(n) { return LAB.sim && n >= 0 ? LAB.sim.volt(n) : 0; }
  /** Modelo lógico de un chip suelto (d.modelo) o de un módulo (d.modulo.modelo: MAX7219, ULN2003, A4988…). */
  function modeloDe(d) { var mo = d && (d.modelo || (d.modulo && d.modulo.modelo)); return mo && mo.tipo === 'logica' ? mo : null; }
  function esLogica(d) { var mo = modeloDe(d); return mo && CHIPS[mo.chip]; }
  L.modeloDe = modeloDe;
  L.tiempo = null;   // tiempo de la placa que está leyendo (los chips que cambian con el tiempo, como el encoder)

  function pinesChip(pz, d) {
    if (d._pinesLogica) return d._pinesLogica;
    var ch = esLogica(d);
    if (ch && ch.alim) return (d._pinesLogica = ch.alim);   // nombres propios (MCP3008: VDD y DGND)
    var ids = d.modulo ? d.modulo.pines.map(function (p) { return p.id; }) : LAB.familias.dip.pines(pz, d).map(function (p) { return p.id; });
    var vcc = (d.modulo && d.modulo.pinVcc) || ids.filter(function (x) { return /^(VCC|VDD|\+|5V)(_\d+)?$/.test(x); })[0];
    var gnd = (d.modulo && d.modulo.pinGnd) || ids.filter(function (x) { return /^(GND|VSS)(_\d+)?$/.test(x); })[0];
    return (d._pinesLogica = { vcc: vcc, gnd: gnd });
  }
  L.pinesChip = pinesChip;
  function alimentacion(pz, d) {
    var R = red(), p = pinesChip(pz, d), ch = esLogica(d);
    if (ch && ch.sinAlimentacion) return 5;   // ULN2003: sus entradas manejan los transistores directamente
    if (!R || !p.vcc || !p.gnd) return 0;
    var V = volt(R.red(pz.id, p.vcc)) - volt(R.red(pz.id, p.gnd));
    return ch && ch.vEntrada && V > 1.8 ? ch.vEntrada : V;   // entradas con optoacoplador (TB6600): umbral propio
  }
  function estado(pz, chip) {
    var rt = LAB.sim.rt(pz.id);
    return rt.chip || (rt.chip = chip.nuevo ? chip.nuevo() : {});
  }
  function foto(chip, ent) { var f = {}; (chip.entradas || []).forEach(function (p) { f[p] = ent(p); }); return function (p) { return f[p] != null ? f[p] : ent(p); }; }

  /** Nivel lógico de una red si la maneja algo digital (pin de salida de una placa o salida de un chip). */
  function nivelRed(n, visita) {
    var R = red();
    if (!R || n == null || n < 0) return null;
    var lista = R.pines(n);
    for (var i = 0; i < lista.length; i++) {
      var q = lista[i], d = C().def(q.pz);
      if (!d) continue;
      if (d.familia === 'placa') {
        var rt = LAB.sim.rt(q.pz.id);
        if (rt.logico && rt.logico[q.pin] != null && rt.modos && rt.modos[q.pin] === 'OUTPUT') return rt.logico[q.pin];
      } else if (esLogica(d) && !(visita && visita[q.pz.id])) {
        var o = salidaChip(q.pz, d, q.pin, visita);
        if (o != null) return o;
      }
    }
    return null;
  }
  function entradaRed(pz, d, V, visita) {
    var R = red(), gnd = R.red(pz.id, pinesChip(pz, d).gnd);
    return function (p) {
      var n = R.red(pz.id, p), lv = nivelRed(n, visita);
      if (lv != null) return lv;
      return volt(n) - volt(gnd) > V / 2 ? 1 : 0;
    };
  }
  function salidaChip(pz, d, pin, visita) {
    var chip = CHIPS[modeloDe(d).chip], V = alimentacion(pz, d);
    if (!(V > 1.8)) return null;
    visita = visita || {};
    visita[pz.id] = true;
    var s = estado(pz, chip), ent = entradaRed(pz, d, V, visita);
    if (chip.estatico) chip.estatico(s, ent);
    var o = chip.salidas(s, ent, L.tiempo != null ? L.tiempo : LAB.sim.ahora, pz);
    delete visita[pz.id];
    // salida débil ({ v, r }: el alto del PCF8574): no fija el nivel, lo decide el circuito
    return o[pin] == null || typeof o[pin] === 'object' ? null : o[pin];
  }

  /** t: tiempo de la placa que lee (ms), para chips cuyas salidas cambian con el tiempo. */
  L.nivelPlaca = function (pz, pin, t) {
    var R = red();
    if (!R) return null;
    L.tiempo = t == null ? null : t;
    try { return nivelRed(R.red(pz.id, pin), {}); } finally { L.tiempo = null; }
  };

  /** Un pin de una placa cambió: los chips con un reloj en esa red reaccionan (con las entradas de antes del flanco). */
  L.flancoPlaca = function (pz, pin, v) {
    var R = red(); if (!R) return;
    var n = R.red(pz.id, pin); if (n < 0) return;
    var oyentes = [];
    R.pines(n).forEach(function (q) {
      var d = C().def(q.pz), chip = esLogica(d);
      if (chip && chip.flancos && chip.flancos.indexOf(q.pin) >= 0) oyentes.push({ pz: q.pz, d: d, chip: chip, pin: q.pin });
    });
    if (!oyentes.length) return;
    oyentes.forEach(function (o) { var V = alimentacion(o.pz, o.d); if (V > 1.8) o.ent = foto(o.chip, entradaRed(o.pz, o.d, V, {})); });
    oyentes.forEach(function (o) {
      if (!o.ent) return;
      var rt = LAB.sim.rt(o.pz.id);
      rt.ult = rt.ult || {};
      if (rt.ult[o.pin] === v) return;
      rt.ult[o.pin] = v;
      o.chip.flanco(estado(o.pz, o.chip), o.pin, v, o.ent, o.pz);
    });
  };

  /* -------------------------------------------- modelo eléctrico ----------------------------------- */
  LAB.modelo('logica', function (pz, d, ctx, m) {
    var chip = CHIPS[m.chip], p = pinesChip(pz, d), els = [];
    if (!chip || (!p.vcc && !chip.sinAlimentacion) || !p.gnd) return els;
    var G = ctx.n(p.gnd), V = chip.sinAlimentacion ? 5 : ctx.dvPrev(p.vcc, p.gnd);
    if (!chip.sinAlimentacion && !d.modulo) els.push({ t: 'R', a: ctx.n(p.vcc), b: G, r: 5000, etiqueta: 'ICC' });   // ≈ 1 mA (los módulos ya traen su consumo)
    if (!(V > 1.8)) return els;
    if (chip.vEntrada) V = chip.vEntrada;
    var rt = ctx.rt, s = rt.chip || (rt.chip = chip.nuevo ? chip.nuevo() : {});
    var R = red(), visita = {};
    visita[pz.id] = true;
    var ent = function (pin) {
      var lv = R ? nivelRed(R.red(pz.id, pin), visita) : null;
      if (lv != null) return lv;
      return ctx.dvPrev(pin, p.gnd) > V / 2 ? 1 : 0;
    };
    rt.ult = rt.ult || {};
    (chip.flancos || []).forEach(function (pin) {
      var lv = ent(pin);
      if (rt.ult[pin] === undefined) { rt.ult[pin] = lv; return; }
      if (lv !== rt.ult[pin]) { var f = foto(chip, ent); rt.ult[pin] = lv; chip.flanco(s, pin, lv, f, pz); }
    });
    if (chip.estatico) chip.estatico(s, ent);
    var o = chip.salidas(s, ent, LAB.sim.ahora, pz);
    Object.keys(o).forEach(function (pin) {
      var x = o[pin]; if (x == null) return;
      var debil = typeof x === 'object';
      els.push({ t: 'V', p: ctx.n(pin), n: G, v: (debil ? x.v : x) ? V : 0, r: debil ? (x.r || 20000) : (chip.rSalida || 60), etiqueta: 'O' + pin });
    });
    if (chip.analogico) chip.analogico(s, ent).forEach(function (par, i) { els.push({ t: 'R', a: ctx.n(par[0]), b: ctx.n(par[1]), r: 80, etiqueta: 'SW' + i }); });
    return els;
  });

  /* ------------------------------------------------ señales ---------------------------------------- */
  var SONARES = { 'hc-sr04': 'VCC', 'jsn-sr04t': '5V' };

  /** Onda cuadrada de un sensor de pulsos (YF-S201): m = { pin, vcc, gnd, hzPor } (pulsos por segundo por unidad del valor). */
  LAB.modelo('pulsos', function (pz, d, ctx, m) {
    var V = ctx.dvPrev(m.vcc, m.gnd);
    if (!(V > 3)) return [];
    var hz = (+pz.props.valor || 0) * m.hzPor, t = LAB.sim ? LAB.sim.ahora : 0;
    var alto = hz > 0 && ((t / 1000 * hz) % 1) < 0.5;
    return [{ t: 'V', p: ctx.n(m.pin), n: ctx.n(m.gnd), v: alto ? V : 0, r: 1000, etiqueta: 'P' }];
  });

  L.senales = function (pz, pin) {
    var R = red(); if (!R) return [];
    var n = R.red(pz.id, pin); if (n < 0) return [];
    var out = [];
    R.pines(n).forEach(function (q) {
      var d = C().def(q.pz); if (!d) return;
      if (SONARES[d.id] && q.pin === 'ECHO') {
        var nt = R.red(q.pz.id, 'TRIG'), trig = [];
        if (nt >= 0) C().pines(pz).forEach(function (pp) { if (R.red(pz.id, pp.id) === nt) trig.push(pp.id); });
        var aj = d.modulo.ajuste || { min: 2, max: 400 };
        out.push({ tipo: 'sonar', trig: trig, dist: +q.pz.props.valor, min: aj.min, max: aj.max,
          alimentado: volt(R.red(q.pz.id, SONARES[d.id])) - volt(R.red(q.pz.id, 'GND')) > 4 });
      } else if (d.modulo && d.modulo.modelo && d.modulo.modelo.tipo === 'pulsos' && q.pin === d.modulo.modelo.pin) {
        var mm = d.modulo.modelo, on = volt(R.red(q.pz.id, mm.vcc)) - volt(R.red(q.pz.id, mm.gnd)) > 3;
        out.push({ tipo: 'pulsos', hz: on ? (+q.pz.props.valor || 0) * mm.hzPor : 0, duty: 0.5 });
      } else if (esLogica(d) && esLogica(d).senal) {   // cambios con hora exacta (encoder KY-040): para las interrupciones
        var sg = esLogica(d).senal(estado(q.pz, esLogica(d)), q.pin, q.pz);
        if (sg) out.push(sg);
      } else if (d.familia === 'placa') {
        var rt = LAB.sim.rt(q.pz.id);
        if (rt.tono && rt.tono[q.pin]) out.push({ tipo: 'pulsos', hz: rt.tono[q.pin], duty: 0.5 });
        else if (rt.pwm && rt.pwm[q.pin] != null && rt.modos && rt.modos[q.pin] === 'OUTPUT' && LAB.arduino) {
          var P = LAB.arduino.perfil(d), num = parseInt(q.pin.slice(1), 10);
          out.push({ tipo: 'pwm', hz: P.pwmRapido.indexOf(num) >= 0 ? P.pwmHz * 2 : P.pwmHz, duty: rt.pwm[q.pin] / 255 });
        }
      }
    });
    return out;
  };
})(window);
