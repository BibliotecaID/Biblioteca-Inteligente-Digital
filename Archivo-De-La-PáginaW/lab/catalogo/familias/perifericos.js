/* =====================================================================================================
   PERIFÉRICOS · LO QUE LAS PIEZAS HACEN CUANDO LAS MANEJA EL CÓDIGO (Fase 3)
   -----------------------------------------------------------------------------------------------------
   Extiende familias existentes sin reescribirlas (envuelve sus funciones):
   - Datos: direcciones I2C de fábrica (LAB.perif.I2C), valores extra de los sensores (humedad,
     aceleración…) que aparecen como deslizadores en Propiedades, número de LEDs de cada NeoPixel.
   - Pantallas: dibuja lo que cada librería guardó en el estado de SU pieza (rt.pantalla de la LCD con
     sus caracteres propios, rt.digitos del TM1637, rt.pixeles de los NeoPixel y los registros del
     MAX7219, que es un chip lógico: recibe los bits por DIN/CLK/CS).
   - Chips lógicos nuevos: MAX7219, ULN2003/ULN2803 (y el módulo para el 28BYJ-48, que además hace
     girar el motor conectado), drivers A4988, DRV8825, TMC2209 y TB6600 (STEP/DIR), encoder KY-040.
   - Interacción durante la simulación: teclas del teclado matricial, girar y presionar el encoder.
   - Motores paso a paso y brushless: giran según su driver.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, U = LAB.util;
  var P = LAB.perif = {};
  var CH = LAB.logica.chips, NS = 'http://www.w3.org/2000/svg';

  /* ================================================ DATOS ========================================== */
  function rango(a, b) { var l = []; for (var i = a; i <= b; i++) l.push(i); return l; }
  /** Direcciones I2C posibles (la primera es la de fábrica). */
  P.I2C = {
    'lcd-16x2-i2c': [0x27, 0x3F], 'lcd-20x4-i2c': [0x27, 0x3F], 'oled-096-i2c': [0x3C, 0x3D], 'oled-13-i2c': [0x3C, 0x3D],
    'rtc-ds1307': [0x68], 'rtc-ds3231': [0x68], 'ds3231-chip': [0x68], 'rtc-pcf8563': [0x51],
    'mpu6050': [0x68, 0x69], 'mpu9250': [0x68, 0x69], 'adxl345': [0x53, 0x1D], 'hmc5883l': [0x1E], 'qmc5883l': [0x0D],
    'bmp180': [0x77], 'bmp280': [0x76, 0x77], 'bme280': [0x76, 0x77], 'bme680': [0x77, 0x76], 'sht31': [0x44, 0x45], 'aht10': [0x38, 0x39],
    'bh1750': [0x23, 0x5C], 'tsl2561': [0x39, 0x29, 0x49], 'veml6070': [0x38], 'apds9960': [0x39], 'tcs34725': [0x29], 'paj7620': [0x73],
    'vl53l0x': [0x29], 'vl53l1x': [0x29], 'ina219': [0x40, 0x41, 0x44, 0x45], 'ina226': [0x40, 0x41, 0x44, 0x45], 'as5600': [0x36],
    'mlx90614': [0x5A], 'amg8833': [0x69, 0x68], 'ccs811': [0x5A, 0x5B], 'sgp30': [0x58], 'bno055': [0x28, 0x29], 'lsm9ds1': [0x6B],
    'max30102': [0x57], 'pca9685': rango(0x40, 0x47), 'pcf8574': rango(0x20, 0x27), 'mcp23017': rango(0x20, 0x27)
  };
  P.leds = function (tipo) { return { 'neopixel-tira-8': 8, 'neopixel-anillo-12': 12 }[tipo] || 8; };

  // Valores extra de los sensores: [clave, etiqueta, mín, máx, paso, unidad, por defecto]
  var T = function (def) { return ['valor', 'Temperatura', -40, 85, 0.1, '°C', def == null ? 25 : def]; };
  var HUM = ['humedad', 'Humedad', 0, 100, 0.5, '%', 50], PRES = ['valor', 'Presión', 300, 1100, 1, 'hPa', 1013], TEMP2 = ['temp', 'Temperatura', -40, 85, 0.1, '°C', 25];
  var ACC = [['ax', 'Aceleración X', -2, 2, 0.01, 'g', 0], ['ay', 'Aceleración Y', -2, 2, 0.01, 'g', 0], ['az', 'Aceleración Z', -2, 2, 0.01, 'g', 1]];
  var GIR = [['gx', 'Giro X', -250, 250, 1, '°/s', 0], ['gy', 'Giro Y', -250, 250, 1, '°/s', 0], ['gz', 'Giro Z', -250, 250, 1, '°/s', 0]];
  P.valores = {
    dht11: [['humedad', 'Humedad', 20, 90, 1, '%', 50]], dht22: [HUM],
    ds18b20: [['valor', 'Temperatura', -55, 125, 0.5, '°C', 25]],
    sht31: [T(), HUM], aht10: [T(), HUM], bmp180: [PRES, TEMP2], bmp280: [TEMP2], bme280: [PRES, TEMP2, HUM], bme680: [PRES, TEMP2, HUM],
    mpu6050: ACC.concat(GIR, [['temp', 'Temperatura', -40, 85, 0.5, '°C', 25]]), mpu9250: ACC.concat(GIR), adxl345: ACC,
    hmc5883l: [['rumbo', 'Rumbo (hacia dónde apunta)', 0, 359, 1, '°', 0]], qmc5883l: [['rumbo', 'Rumbo (hacia dónde apunta)', 0, 359, 1, '°', 0]],
    vl53l1x: [['valor', 'Distancia', 4, 400, 1, 'cm', 50]], as5600: [['valor', 'Ángulo del imán', 0, 359, 1, '°', 0]],
    max6675: [['valor', 'Temperatura del termopar', 0, 1024, 0.25, '°C', 25]], max31855: [['valor', 'Temperatura del termopar', -200, 1350, 0.25, '°C', 25]],
    mlx90614: [['amb', 'Temperatura ambiente', -40, 125, 0.1, '°C', 25]],
    'seguidor-3': [['l1', 'Línea bajo L', 0, 1, 1, '', 0], ['l2', 'Línea bajo C', 0, 1, 1, '', 1], ['l3', 'Línea bajo R', 0, 1, 1, '', 0]],
    'seguidor-5': [1, 2, 3, 4, 5].map(function (i) { return ['l' + i, 'Línea bajo S' + i, 0, 1, 1, '', i === 3 ? 1 : 0]; }),
    'qtr-8a': [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return ['l' + i, 'Línea bajo el sensor ' + i, 0, 100, 1, '%', i === 4 || i === 5 ? 90 : 5]; })
  };
  /** Valor de un sensor (propiedad de la pieza o su valor por defecto). */
  P.valor = function (dev, clave) {
    var v = dev.props ? dev.props[clave] : null;
    if (v != null && v !== '' && !isNaN(+v)) return +v;
    var l = P.valores[dev.tipo] || [];
    for (var i = 0; i < l.length; i++) if (l[i][0] === clave) return l[i][6];
    return 0;
  };
  function hex(n) { return '0x' + (n < 16 ? '0' : '') + n.toString(16).toUpperCase(); }

  /* -------------------------------------------- alimentación --------------------------------------- */
  var RE_V = /^(VCC|VDD|VIN|5V|3V3|3\.3V|\+|V\+|\+5V|VM)$/i, RE_G = /^(GND|VSS|G|-|0V)$/i;
  P.alimentado = function (pz, d) {
    if (!LAB.sim || !LAB.sim.red || !LAB.circuito) return true;
    var pines = LAB.circuito.pines(pz).map(function (p) { return p.id; });
    var v = (d.modulo && d.modulo.pinVcc) || pines.filter(function (x) { return RE_V.test(x); })[0];
    var g = (d.modulo && d.modulo.pinGnd) || pines.filter(function (x) { return RE_G.test(x); })[0];
    if (!v || !g) return true;
    var R = LAB.sim.red, dv = LAB.sim.volt(R.red(pz.id, v)) - LAB.sim.volt(R.red(pz.id, g));
    var vcc = (d.modulo && d.modulo.vcc) || d.vcc;
    return dv > (vcc ? vcc[0] * 0.8 : 2.5);
  };

  /* ============================================== CHIPS ============================================ */
  // MAX7219: 16 bits por dispositivo (el más reciente queda en el más cercano a DIN). Al subir CS, cada
  // uno guarda su palabra: registro (bits 11-8) y dato (bits 7-0). Arranca apagado (shutdown), como el real.
  function max7219(n) {
    return {
      entradas: ['DIN', 'CLK', 'CS'], flancos: ['CLK', 'CS'],
      nuevo: function () {
        var s = { sr: [], d: [] }, i;
        for (i = 0; i < 16 * n; i++) s.sr.push(0);
        for (i = 0; i < n; i++) s.d.push({ dig: [0, 0, 0, 0, 0, 0, 0, 0], dec: 0, int: 0, lim: 0, on: 0, prueba: 0 });
        return s;
      },
      flanco: function (s, pin, v, ent) {
        if (pin === 'CLK') { if (v && !ent('CS')) { s.sr.unshift(ent('DIN')); s.sr.length = 16 * n; } return; }
        if (pin !== 'CS' || !v) return;
        for (var k = 0; k < n; k++) {
          var x = 0;
          for (var i = 0; i < 16; i++) x |= (s.sr[16 * k + i] ? 1 : 0) << i;
          var reg = (x >> 8) & 15, dato = x & 255, D = s.d[k];
          if (reg >= 1 && reg <= 8) D.dig[reg - 1] = dato;
          else if (reg === 9) D.dec = dato;
          else if (reg === 10) D.int = dato & 15;
          else if (reg === 11) D.lim = dato & 7;
          else if (reg === 12) D.on = dato & 1;
          else if (reg === 15) D.prueba = dato & 1;
        }
        s.n = (s.n || 0) + 1;
      },
      salidas: function (s) { return { DOUT: s.sr[16 * n - 1] ? 1 : 0 }; }
    };
  }
  CH.max7219 = max7219(1);
  CH.max7219x4 = max7219(4);

  // ULN2003/2803: cada entrada en alto conecta su salida a GND (colector abierto).
  function uln(n, modulo) {
    var ins = [], outs = [];
    for (var i = 1; i <= n; i++) { ins.push('IN' + i); outs.push('OUT' + i); }
    return {
      entradas: ins, flancos: modulo ? ins : [], sinAlimentacion: true, rSalida: 3,
      nuevo: function () { return {}; },
      flanco: function (s, pin, v, ent, pz) { if (pz) girarUnipolar(pz, outs, ins.map(function (p) { return p === pin ? v : ent(p); })); },
      salidas: function (s, ent) { var o = {}; ins.forEach(function (p, k) { o[outs[k]] = ent(p) ? 0 : null; }); return o; }
    };
  }
  CH.uln2003 = uln(7); CH.uln2803 = uln(8); CH.uln2003m = uln(4, true);

  /* Motor unipolar (28BYJ-48): cada combinación de bobinas da la dirección del campo (8 posiciones de 45°);
     el rotor la sigue por el camino corto. Dos bobinas opuestas a la vez no dan giro (el motor vibra). */
  var cacheMot = {};
  function motoresEn(pz, outs) {
    var R = LAB.sim && LAB.sim.red, c = cacheMot[pz.id];
    if (!R) return [];
    if (c && c.R === R) return c.l;
    var por = {};
    outs.forEach(function (pin, j) {
      var n = R.red(pz.id, pin); if (n < 0) return;
      R.pines(n).forEach(function (q) {
        var d2 = LAB.circuito.def(q.pz);
        if (d2 && d2.familia === 'paso' && /^IN\d$/.test(q.pin)) { var e = por[q.pz.id] || (por[q.pz.id] = { pz: q.pz, bob: {} }); e.bob[+q.pin.slice(2)] = j; }
      });
    });
    var l = Object.keys(por).map(function (k) { return por[k]; });
    cacheMot[pz.id] = { R: R, l: l };
    return l;
  }
  function girarUnipolar(pz, outs, patron) {
    motoresEn(pz, outs).forEach(function (m) {
      var R = LAB.sim.red, b = [0, 0, 0, 0, 0];
      for (var k = 1; k <= 4; k++) b[k] = m.bob[k] != null && patron[m.bob[k]] ? 1 : 0;
      var rt = LAB.sim.rt(m.pz.id), vm = LAB.sim.volt(R.red(m.pz.id, 'VCC')) - LAB.sim.volt(R.red(pz.id, 'GND'));
      if (!(vm > 3)) return;
      var x = b[1] - b[3], y = b[2] - b[4];
      if (!x && !y) return;
      var idx = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
      if (rt.campo == null) { rt.campo = idx; rt.pasos = rt.pasos || 0; return; }
      var dlt = (idx - rt.campo + 8) % 8;
      if (dlt > 4) dlt -= 8;
      if (dlt === 4) { rt.vibra = (rt.vibra || 0) + 1; return; }
      rt.pasos = (rt.pasos || 0) + dlt; rt.campo = idx;
    });
  }

  // Drivers STEP/DIR: cada subida de STEP mueve un micropaso (EN en alto lo desactiva).
  function driver(op) {
    return {
      entradas: [op.step, op.dir, op.en].concat(op.ms), flancos: [op.step], vEntrada: op.vEntrada,
      nuevo: function () { return { pos: 0, grados: 0, micro: 1, n: 0 }; },
      flanco: function (s, pin, v, ent, pz) {
        if (!v || ent(op.en)) return;
        if (pz && LAB.sim && LAB.sim.red) {
          var R = LAB.sim.red, vm = LAB.sim.volt(R.red(pz.id, op.vmot)) - LAB.sim.volt(R.red(pz.id, 'GND'));
          if (!(vm > op.vmin)) { s.sinMotor = true; return; }
          s.sinMotor = false;
        }
        var k = 0; op.ms.forEach(function (p, i) { if (ent(p)) k |= 1 << i; });
        s.micro = op.tabla[k] || op.tabla[0];
        var dir = ent(op.dir) ? 1 : -1;
        s.pos += dir; s.grados += dir * 1.8 / s.micro; s.n++;
      },
      salidas: function () { return {}; }
    };
  }
  CH.a4988 = driver({ step: 'STEP', dir: 'DIR', en: 'EN', ms: ['MS1', 'MS2', 'MS3'], tabla: { 0: 1, 1: 2, 2: 4, 3: 8, 7: 16 }, vmot: 'VMOT', vmin: 6 });
  CH.drv8825 = driver({ step: 'STEP', dir: 'DIR', en: 'EN', ms: ['M0', 'M1', 'M2'], tabla: { 0: 1, 1: 2, 2: 4, 3: 8, 4: 16, 5: 32, 6: 32, 7: 32 }, vmot: 'VMOT', vmin: 8 });
  CH.tmc2209 = driver({ step: 'STEP', dir: 'DIR', en: 'EN', ms: ['MS1', 'MS2'], tabla: { 0: 8, 1: 32, 2: 64, 3: 16 }, vmot: 'VM', vmin: 4.5 });
  CH.tb6600 = driver({ step: 'PUL+', dir: 'DIR+', en: 'ENA+', ms: [], tabla: { 0: 1 }, vmot: 'VCC', vmin: 8, vEntrada: 5 });

  // PCF8574: el código escribe un byte por I2C (lib-sensores.js lo guarda en rt.chip.latch). Un 0 conecta el
  // pin a GND con fuerza; un 1 es una resistencia débil a VCC (así el mismo pin sirve para leer un botón).
  CH.pcf8574 = {
    entradas: [], flancos: [],
    nuevo: function () { return { latch: 255 }; },
    salidas: function (s) { var o = {}; for (var i = 0; i < 8; i++) o['P' + i] = (s.latch >> i) & 1 ? { v: 1, r: 25000 } : 0; return o; }
  };
  // MCP3008: ADC de 10 bits por SPI (bit de inicio, SGL, D2-D0; el resultado sale en DOUT al bajar CLK)
  CH.mcp3008 = {
    entradas: ['CS', 'CLK', 'DIN'], flancos: ['CS', 'CLK'], alim: { vcc: 'VDD', gnd: 'DGND' },
    nuevo: function () { return { k: -1, cfg: 0, val: 0, out: null }; },
    flanco: function (s, pin, v, ent, pz) {
      if (pin === 'CS') { s.k = -1; s.cfg = 0; s.out = v ? null : 0; return; }
      if (ent('CS')) return;
      if (v) {
        if (s.k < 0) { if (ent('DIN')) s.k = 0; return; }
        s.k++;
        if (s.k <= 4) { s.cfg = ((s.cfg << 1) | ent('DIN')) & 15; if (s.k === 4) s.val = canalMcp(pz, s.cfg & 7); }
      } else if (s.k >= 0) { var n = s.k + 1; s.out = n >= 7 && n <= 16 ? (s.val >> (16 - n)) & 1 : 0; }
    },
    salidas: function (s) { return { DOUT: s.out }; }
  };
  function canalMcp(pz, ch) {
    if (!pz || !LAB.sim || !LAB.sim.red) return 0;
    var R = LAB.sim.red, v = function (p) { return LAB.sim.volt(R.red(pz.id, p)); }, g = v('AGND'), ref = v('VREF') - g;
    if (!(ref > 0.1)) return 0;
    return Math.max(0, Math.min(1023, Math.floor((v('CH' + ch) - g) / ref * 1024)));
  }

  // Encoder KY-040: cada "clic" de giro es un ciclo de cuadratura de 8 ms (CLK y DT desfasados).
  var CW = [[0, 1], [0, 0], [1, 0], [1, 1]], CCW = [[1, 0], [0, 0], [0, 1], [1, 1]];
  function faseEncoder(s, t) {
    for (var i = s.clics.length - 1; i >= 0; i--) {
      var c = s.clics[i];
      if (t >= c.t0 + 8) break;
      if (t >= c.t0) return (c.dir > 0 ? CW : CCW)[Math.floor((t - c.t0) / 2)];
    }
    return [1, 1];
  }
  CH.ky040 = {
    entradas: [], flancos: [],
    nuevo: function () { return { clics: [] }; },
    salidas: function (s, ent, t) { var f = faseEncoder(s, t || 0); return { CLK: f[0], DT: f[1] }; },
    senal: function (s, pin) {
      if (pin !== 'CLK' && pin !== 'DT') return null;
      var k = pin === 'CLK' ? 0 : 1, cambios = [];
      s.clics.forEach(function (c) {
        var seq = c.dir > 0 ? CW : CCW, ant = 1;
        for (var i = 0; i < 4; i++) { if (seq[i][k] !== ant) cambios.push({ t: c.t0 + i * 2, v: seq[i][k] }); ant = seq[i][k]; }
      });
      return { tipo: 'eventos', cambios: cambios };
    }
  };
  function girarEncoder(rt, dir) {
    var s = rt.chip || (rt.chip = CH.ky040.nuevo()), ult = s.clics[s.clics.length - 1];
    var t0 = (LAB.sim && LAB.sim.ahora || 0) + 5;
    if (ult && t0 < ult.t0 + 12) t0 = ult.t0 + 12;
    s.clics.push({ t0: t0, dir: dir });
    if (s.clics.length > 40) s.clics.shift();
    rt.giro = (rt.giro || 0) + dir;
  }

  /* ============================================ DIBUJO ============================================= */
  function ref(g, sel) {
    var c = g.__perif || (g.__perif = {});
    if (!c[sel] || !c[sel].isConnected) c[sel] = g.querySelector(sel);
    return c[sel];
  }
  function nuevoEl(g, tag, at) {
    var e = document.createElementNS(NS, tag);
    Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); });
    g.appendChild(e);
    return e;
  }
  function decoDe(d, t) { var l = (d.modulo && d.modulo.deco) || []; for (var i = 0; i < l.length; i++) if (l[i].t === t) return l[i]; return null; }
  function encendido(pz, d, ctx) {
    if (ctx.apagado) return false;
    var m = d.modulo, ids = m.pines.map(function (p) { return p.id; });
    var V = m.pinVcc || LAB.pinPor(ids, /^(VCC|VDD|5V|3V3|VIN|\+|V\+|\+5V)$/i), G = m.pinGnd || LAB.pinPor(ids, /^(GND|G|-)$/i);
    return !!(V && G && ctx.dv(V, G) > (m.vcc ? m.vcc[0] * 0.8 : 2.5));
  }

  /* ---------- LCD de texto: caracteres de la ROM y los propios (createChar) punto por punto ---------- */
  var ROM = { 92: '¥', 126: '→', 127: '←', 223: '°', 255: '█' };
  function letra(c) { if (c < 16) return ' '; if (ROM[c]) return ROM[c]; return c >= 32 && c < 127 ? String.fromCharCode(c) : '▯'; }
  function pintarLCD(pz, d, ctx, g, on) {
    var o = decoDe(d, 'lcd'), est = ctx.rt.pantalla;
    if (!o) return;
    var capa = ref(g, '.lab-v-cg') || nuevoEl(g, 'path', { 'class': 'lab-v-cg', fill: o.color === 'azul' ? '#e9f1ff' : '#1c2a0a' });
    var parp = est && est.cursor && est.cursor.parpadeo ? Math.floor((ctx.ahora || 0) / 500) % 2 : 0;
    var clave = on && est ? est.n + '|' + parp + '|' + est.luz : 'off';
    if (g.__lcd === clave) return;
    g.__lcd = clave;
    var fondo = ref(g, '.lab-v-fondo');
    if (fondo && on && est) fondo.setAttribute('opacity', est.luz ? '0.95' : '0.6');
    if (!on || !est || est.error) { capa.setAttribute('d', ''); return; }
    var cols = o.cols || 16, filas = o.filas || 2, cw = 5.2, chh = 8.6, Wl = cols * cw + 14, Hl = filas * chh + 12;
    var x0 = o.x - Wl / 2 + 7, y0 = o.y - Hl / 2 + 6, path = '';
    function punto(x, y, ww, hh) { path += 'M' + x.toFixed(2) + ' ' + y.toFixed(2) + 'h' + ww + 'v' + hh + 'h-' + ww + 'z'; }
    (est.celdas || []).forEach(function (fila, f) {
      fila.forEach(function (k, c) {
        if (k >= 16 || c >= cols || f >= filas) return;
        var bits = est.cg[k & 7] || [];
        for (var r = 0; r < 8; r++) for (var b = 0; b < 5; b++) if ((bits[r] >> (4 - b)) & 1) punto(x0 + c * cw + b * 0.92 + 0.2, y0 + f * chh + 0.4 + r * 0.95, 0.82, 0.86);
      });
    });
    var cur = est.cursor;
    if (cur && cur.f < filas && cur.c < cols) {
      if (cur.parpadeo && !parp) { for (var r = 0; r < 8; r++) punto(x0 + cur.c * cw + 0.2, y0 + cur.f * chh + 0.4 + r * 0.95, 4.6, 0.86); }
      else punto(x0 + cur.c * cw + 0.2, y0 + cur.f * chh + 0.4 + 7 * 0.95, 4.6, 0.86);
    }
    capa.setAttribute('d', path);
  }

  /* ---------------------------------------- dígitos de 7 segmentos --------------------------------- */
  var SEGS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'];
  function pintarDigitos(g, n, segs, colon, nivel) {
    var clave = segs.join(',') + '|' + colon + '|' + nivel;
    if (g.__dg === clave) return;
    g.__dg = clave;
    for (var i = 0; i < n; i++) SEGS.forEach(function (k, b) { var el = ref(g, '.lab-v-dg' + i + '-' + k); if (el) el.setAttribute('opacity', nivel && (segs[i] >> b) & 1 ? nivel.toFixed(2) : '0'); });
    var cs = g.querySelectorAll('.lab-v-dgc');
    for (var j = 0; j < cs.length; j++) cs[j].setAttribute('opacity', colon && nivel ? nivel.toFixed(2) : '0');
  }
  // MAX7219 sin decodificar: bit 7 = DP, bits 6…0 = A B C D E F G. Con decodificación (código B): 0-9 - E H L P y blanco.
  var CODIGO_B = [0x7E, 0x30, 0x6D, 0x79, 0x33, 0x5B, 0x5F, 0x70, 0x7F, 0x7B, 0x01, 0x4F, 0x37, 0x0E, 0x67, 0x00];
  function deMax(v) { var o = 0; for (var k = 0; k < 7; k++) if ((v >> (6 - k)) & 1) o |= 1 << k; return o | (v & 0x80); }

  function pintarMax(pz, d, ctx, g, on) {
    var s = ctx.rt.chip;
    if (decoDe(d, 'digitos')) {
      var D = s && s.d[0], segs = [];
      for (var i = 0; i < 8; i++) {
        var dig = 7 - i, v = 0;   // DIG0 es el de la derecha
        if (D && D.on && on) {
          if (D.prueba) v = 0xFF;
          else if (dig <= D.lim) v = D.dec & (1 << dig) ? deMax(CODIGO_B[D.dig[dig] & 15] | (D.dig[dig] & 0x80)) : deMax(D.dig[dig]);
        }
        segs.push(v);
      }
      pintarDigitos(g, 8, segs, false, D ? 0.45 + 0.55 * (D.int + 1) / 16 : 0);
      return;
    }
    var clave = on && s ? s.n + '|' + JSON.stringify(s.d.map(function (x) { return [x.on, x.prueba, x.lim, x.int]; })) : 'off';
    if (g.__mx === clave) return;
    g.__mx = clave;
    ((d.modulo && d.modulo.deco) || []).forEach(function (o) {
      if (o.t !== 'matriz') return;
      var k = o.k || 0, Dm = s && s.d[k];
      for (var i = 0; i < 64; i++) {
        var el = ref(g, '.lab-v-mx' + k + '-' + i); if (!el) continue;
        var f = Math.floor(i / 8), c = i % 8;
        var luz = on && Dm && Dm.on && (Dm.prueba || (f <= Dm.lim && (Dm.dig[f] >> (7 - c)) & 1));
        el.setAttribute('fill', luz ? '#ff3b2f' : '#3a2020');
        el.setAttribute('opacity', luz ? (0.5 + 0.5 * (Dm.int + 1) / 16).toFixed(2) : '1');
      }
    });
  }

  /* ---------------------------------------------- NeoPixel ----------------------------------------- */
  function colorVisible(p) {
    var mx = Math.max(p[0], p[1], p[2]);
    if (!mx) return '#ddd';
    var k = 255 * Math.pow(mx / 255, 0.45) / mx;
    return 'rgb(' + Math.round(p[0] * k) + ',' + Math.round(p[1] * k) + ',' + Math.round(p[2] * k) + ')';
  }
  function pintarPixeles(pz, d, ctx, g, on) {
    var px = ctx.rt.pixeles, clave = on && px ? ctx.rt.pixN : 'off';
    if (g.__px === clave) return;
    g.__px = clave;
    for (var i = 0; i < P.leds(d.id); i++) { var el = ref(g, '.lab-v-px' + i); if (el) el.setAttribute('fill', on && px && px[i] ? colorVisible(px[i]) : '#ddd'); }
  }

  /* ------------------------------------------- TM1637 ---------------------------------------------- */
  function pintarTM(pz, d, ctx, g, on) {
    var D = ctx.rt.digitos;
    if (!D || !on || !D.on) { pintarDigitos(g, 4, [0, 0, 0, 0], false, 0); return; }
    pintarDigitos(g, 4, D.seg.map(function (x) { return x & 0x7F; }), !!(D.seg[1] & 0x80), 0.35 + 0.65 * (D.brillo + 1) / 8);
  }

  /* ---------------------------------------------- OLED --------------------------------------------- */
  // La imagen de 1 bit se pinta en un canvas pequeño y se muestra como <image> (solo cuando cambia).
  function pintarOLED(pz, d, ctx, g, on) {
    var o = decoDe(d, 'oled'), est = ctx.rt.oled;
    if (!o) return;
    var Wo = o.w || 46, Ho = o.h || 26;
    var img = ref(g, '.lab-v-oled') || nuevoEl(g, 'image', { 'class': 'lab-v-oled', x: o.x - Wo / 2, y: o.y - Ho / 2, width: Wo, height: Ho, preserveAspectRatio: 'none', style: 'image-rendering: pixelated' });
    var clave = on && est && est.on ? est.n : 'off';
    if (g.__oled === clave) return;
    g.__oled = clave;
    if (clave === 'off') { img.setAttribute('href', ''); img.setAttribute('visibility', 'hidden'); return; }
    var cv = g.__cv || (g.__cv = document.createElement('canvas'));
    cv.width = est.w; cv.height = est.h;
    var c2 = cv.getContext('2d'), im = c2.createImageData(est.w, est.h), tinta = /^#([0-9a-f]{6})$/i.exec(o.tinta || '#7fd7ff');
    var r = parseInt(tinta[1].slice(0, 2), 16), gg = parseInt(tinta[1].slice(2, 4), 16), b = parseInt(tinta[1].slice(4, 6), 16), alfa = est.tenue ? 150 : 255;
    for (var i = 0; i < est.buf.length; i++) {
      if (!(est.buf[i] ^ (est.inv ? 1 : 0))) continue;
      im.data[i * 4] = r; im.data[i * 4 + 1] = gg; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = alfa;
    }
    c2.putImageData(im, 0, 0);
    img.setAttribute('href', cv.toDataURL());
    img.setAttribute('visibility', 'visible');
  }

  /* ------------------------------------ teclado y encoder ------------------------------------------ */
  function teclaEn(d, local) {
    var o = decoDe(d, 'teclado'); if (!o) return null;
    var fil = o.filas || 4, col = o.cols || 4, c = Math.floor((local.x - (o.x - col * 9)) / 18), f = Math.floor((local.y - (o.y - fil * 9)) / 18);
    return c >= 0 && c < col && f >= 0 && f < fil ? f * col + c : null;
  }
  function pintarTecla(pz, d, ctx, g) {
    var o = decoDe(d, 'teclado'); if (!o) return;
    var sel = ref(g, '.lab-v-tsel') || nuevoEl(g, 'rect', { 'class': 'lab-v-tsel', width: 14, height: 14, rx: 2, fill: '#ffffff', opacity: 0 });
    var t = ctx.rt.tecla, col = o.cols || 4, fil = o.filas || 4;
    if (t == null) { sel.setAttribute('opacity', '0'); return; }
    sel.setAttribute('x', o.x - col * 9 + (t % col) * 18 + 2);
    sel.setAttribute('y', o.y - fil * 9 + Math.floor(t / col) * 18 + 2);
    sel.setAttribute('opacity', '0.45');
  }
  function pintarPerilla(pz, d, ctx, g) {
    var o = decoDe(d, 'rueda'); if (!o) return;
    var r = o.r || 12, l = ref(g, '.lab-v-perilla') || nuevoEl(g, 'line', { 'class': 'lab-v-perilla', x1: o.x, y1: o.y, x2: o.x, y2: o.y - r * 0.85, stroke: '#e8e8e8', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
    l.setAttribute('transform', 'rotate(' + ((ctx.rt.giro || 0) * 18) + ' ' + o.x + ' ' + o.y + ')');
    l.setAttribute('stroke', ctx.rt.presionado ? '#ff3b2f' : '#e8e8e8');
  }

  /* ========================================= FAMILIA MÓDULO ======================================== */
  var fm = LAB.familias && LAB.familias.modulo;
  if (fm) {
    var textoBase = fm.textoPantalla, visualBase = fm.visual, modeloBase = fm.modelo, editBase = fm.editables, lectBase = fm.lecturas;
    fm.textoPantalla = function (pz, d, ctx) {
      var est = ctx.rt && ctx.rt.pantalla;
      if (est) return est.error ? [] : (est.celdas || []).map(function (f) { return f.map(letra).join(''); });
      return textoBase.call(this, pz, d, ctx);
    };
    fm.visual = function (pz, d, ctx, g) {
      visualBase.call(this, pz, d, ctx, g);
      var id = d.id;
      if (decoDe(d, 'lcd') && d.modulo.pantalla) pintarLCD(pz, d, ctx, g, encendido(pz, d, ctx));
      else if (decoDe(d, 'oled')) pintarOLED(pz, d, ctx, g, encendido(pz, d, ctx));
      else if (id === 'tm1637') pintarTM(pz, d, ctx, g, encendido(pz, d, ctx));
      else if (/^max7219-|^matriz-32x8$/.test(id)) pintarMax(pz, d, ctx, g, encendido(pz, d, ctx));
      else if (/^neopixel-/.test(id)) pintarPixeles(pz, d, ctx, g, encendido(pz, d, ctx));
      else if (/^teclado-/.test(id)) pintarTecla(pz, d, ctx, g);
      else if (id === 'encoder-ky040') pintarPerilla(pz, d, ctx, g);
    };
    fm.modelo = function (pz, d, ctx) {
      var els = modeloBase.call(this, pz, d, ctx), rt = ctx.rt, l;
      if (/^teclado-/.test(d.id) && rt && rt.tecla != null) {
        var o = decoDe(d, 'teclado'), col = (o && o.cols) || 4;
        els.push({ t: 'R', a: ctx.n('R' + (Math.floor(rt.tecla / col) + 1)), b: ctx.n('C' + (rt.tecla % col + 1)), r: 0.05, etiqueta: 'K', interruptor: true });
      }
      if (d.id === 'encoder-ky040' && rt && rt.presionado) els.push({ t: 'R', a: ctx.n('SW'), b: ctx.n('GND'), r: 0.05, etiqueta: 'SW', interruptor: true });
      // seguidores de línea: cada canal da su salida (TCRT5000: bajo = superficie blanca; con línea negra, alto)
      if ((l = P.valores[d.id]) && /^seguidor-|^qtr-8a$/.test(d.id)) {
        var V = ctx.dvPrev('VCC', 'GND'), canales = d.id === 'seguidor-3' ? ['L', 'C', 'R'] : d.id === 'seguidor-5' ? ['S1', 'S2', 'S3', 'S4', 'S5'] : ['1', '2', '3', '4', '5', '6', '7', '8'];
        if (V > 2.5) canales.forEach(function (c, i) {
          var v = P.valor({ props: pz.props, tipo: d.id }, l[i][0]), x = d.id === 'qtr-8a' ? v / 100 : (v ? 1 : 0);
          els.push({ t: 'V', p: ctx.n(c), n: ctx.n('GND'), v: x * V, r: 1000, etiqueta: 'CH' + i });
        });
      }
      // módulo MOSFET IRF520: SIG en alto (≥ 4 V) deja pasar corriente de V- a GND (la carga va de V+ a V-)
      if (d.id === 'modulo-mosfet-irf520') {
        var vg = ctx.dvPrev('SIG', 'GND');
        els.push({ t: 'R', a: ctx.n('V-'), b: ctx.n('GND'), r: vg > 4.5 ? 0.3 : (vg > 3 ? 3 : 1e8), etiqueta: 'Q' });   // el IRF520 apenas conduce con 3.3 V
        if (ctx.rt) ctx.rt.conduce = vg > 3;
      }
      return els;
    };
    fm.editables = function (pz, d) {
      var l = (editBase ? editBase.call(this, pz, d) : []).slice(), dirs = P.I2C[d.id];
      if (dirs && dirs.length > 1) {
        if (pz.props.dirI2C == null) pz.props.dirI2C = String(dirs[0]);
        l.push({ clave: 'dirI2C', etiqueta: 'Dirección I2C', tipo: 'select', opciones: dirs.map(function (a) { return [String(a), hex(a)]; }) });
      }
      (P.valores[d.id] || []).forEach(function (v) {
        if (l.some(function (x) { return x.clave === v[0]; })) return;
        if (pz.props[v[0]] == null) pz.props[v[0]] = v[6];
        l.push(v[3] === 1 && v[2] === 0 && !v[5] ? { clave: v[0], etiqueta: v[1], tipo: 'check', numero: true } : { clave: v[0], etiqueta: v[1], tipo: 'rango', min: v[2], max: v[3], paso: v[4], unidad: v[5] });
      });
      return l;
    };
    fm.lecturas = function (pz, d, ctx) {
      var l = lectBase.call(this, pz, d, ctx), dirs = P.I2C[d.id], rt = ctx.rt;
      if (dirs) l.push(['Dirección I2C', hex(pz.props.dirI2C != null ? +pz.props.dirI2C : dirs[0])]);
      if (/^teclado-/.test(d.id)) l.push(['Cómo usarlo', 'Durante la simulación, mantén presionada una tecla con el cursor o el dedo']);
      if (d.id === 'encoder-ky040') l.push(['Cómo usarlo', 'Durante la simulación: clic a la derecha de la perilla gira a la derecha, a la izquierda gira al revés; en el centro, presiona su botón'], ['Clics girados', String(rt && rt.giro || 0)]);
      if (rt && rt.chip && rt.chip.grados != null) l.push(['Pasos recibidos', String(rt.chip.n)], ['Micropasos', '1/' + rt.chip.micro]);
      return l;
    };
    fm.interactuar = {
      abajo: function (pz, rt, local, d) {
        if (/^teclado-/.test(d.id)) { var t = teclaEn(d, local); if (t == null) return false; rt.tecla = t; return true; }
        if (d.id === 'encoder-ky040') {
          var o = decoDe(d, 'rueda'), r = (o && o.r) || 12, dx = local.x - o.x, dy = local.y - o.y;
          if (Math.abs(dx) > r * 2.2 || Math.abs(dy) > r * 2.2) return false;
          if (Math.abs(dx) <= r * 0.45 && Math.abs(dy) <= r * 0.45) rt.presionado = true;
          else girarEncoder(rt, dx > 0 ? 1 : -1);
          return true;
        }
        return false;
      },
      arriba: function (pz, rt) { rt.tecla = null; rt.presionado = false; return true; }
    };
  }

  /* ======================================== OTRAS FAMILIAS ========================================= */
  // DS18B20 (TO-92): su temperatura se ajusta en Propiedades
  var f92 = LAB.familias && LAB.familias.to92;
  if (f92) {
    var e92 = f92.editables;
    f92.editables = function (pz, d) {
      var l = (e92 ? e92.call(this, pz, d) : []).slice();
      (P.valores[d.id] || []).forEach(function (v) { if (pz.props[v[0]] == null) pz.props[v[0]] = v[6]; l.push({ clave: v[0], etiqueta: v[1], tipo: 'rango', min: v[2], max: v[3], paso: v[4], unidad: v[5] }); });
      return l;
    };
  }

  // Motores paso a paso y brushless
  var fp = LAB.familias && LAB.familias.paso;
  if (fp) {
    var DRIVERS = /^(a4988|drv8825|tmc2209|tb6600)$/;
    var driverDe = function (pz) {
      var R = LAB.sim && LAB.sim.red; if (!R) return null;
      var n = R.red(pz.id, 'A+'); if (n < 0) return null;
      var l = R.pines(n);
      for (var i = 0; i < l.length; i++) { var mo = LAB.logica.modeloDe(LAB.circuito.def(l[i].pz)); if (mo && DRIVERS.test(mo.chip)) return LAB.sim.rt(l[i].pz.id).chip || null; }
      return null;
    };
    var escDe = function (pz) {
      var R = LAB.sim && LAB.sim.red; if (!R) return null;
      var n = R.red(pz.id, 'A'); if (n < 0) return null;
      var l = R.pines(n).filter(function (q) { return LAB.circuito.def(q.pz).id === 'esc-30a'; })[0];
      if (!l) return null;
      var bat = LAB.sim.volt(R.red(l.pz.id, 'BAT+')) - LAB.sim.volt(R.red(l.pz.id, 'BAT-'));
      if (!(bat > 6)) return { sinBateria: true };
      var sig = R.red(l.pz.id, 'SIG'), placas = sig < 0 ? [] : R.pines(sig).filter(function (q) { return LAB.circuito.def(q.pz).familia === 'placa'; });
      for (var i = 0; i < placas.length; i++) {
        var rt = LAB.sim.rt(placas[i].pz.id), pin = placas[i].pin;
        if (rt.servo && rt.servo[pin] != null) {
          var us = rt.servoUs && rt.servoUs[pin] != null ? rt.servoUs[pin] : 1000 + rt.servo[pin] / 180 * 1000;   // 1000 µs parado · 2000 µs máximo
          return { acel: U.clamp((us - 1050) / 950, 0, 1) };
        }
      }
      return { acel: 0 };
    };
    var ejeDe = function (d) { return d.forma === 'nema' ? { x: -65, y: -45, r: 20 } : (d.id === 'motor-brushless' ? { x: -62, y: -40, r: 26 } : { x: -62, y: -52, r: 9 }); };
    fp.modelo = function (pz, d, ctx) {
      if (d.id !== 'motor-28byj48') return [];
      return [1, 2, 3, 4].map(function (k) { return { t: 'R', a: ctx.n('VCC'), b: ctx.n('IN' + k), r: 60, etiqueta: 'B' + k }; });   // ≈ 60 Ω por bobina (versión de 5 V)
    };
    fp.angulo = function (pz, d, ctx) {
      var rt = ctx.rt;
      if (d.id === 'motor-brushless') {
        var e = escDe(pz); rt.esc = e;
        if (e && e.acel) rt.angB = ((rt.angB || 0) + e.acel * 2.2 * (ctx.dt || 16)) % 360;
        return rt.angB || 0;
      }
      if (d.forma === 'nema') { var dr = driverDe(pz); rt.drv = dr; return dr ? dr.grados : 0; }
      return (rt.pasos || 0) / 4096 * 360;
    };
    fp.visual = function (pz, d, ctx, g) {
      var e = ejeDe(d), a = ctx.apagado ? (ctx.rt.angUlt || 0) : fp.angulo(pz, d, ctx);
      ctx.rt.angUlt = a;
      var l = ref(g, '.lab-v-eje') || nuevoEl(g, 'line', { 'class': 'lab-v-eje', x1: e.x, y1: e.y, x2: e.x, y2: e.y - e.r, stroke: '#b8312f', 'stroke-width': 2, 'stroke-linecap': 'round' });
      l.setAttribute('transform', 'rotate(' + a.toFixed(1) + ' ' + e.x + ' ' + e.y + ')');
    };
    fp.siempreVisual = true;
    fp.lecturas = function (pz, d, ctx) {
      var rt = ctx.rt, a = rt.angUlt || 0;
      if (d.id === 'motor-brushless') {
        var e = rt.esc;
        return [['Velocidad', !e ? 'Sin ESC (conecta A, B y C a un ESC)' : e.sinBateria ? 'El ESC no tiene batería (BAT+ y BAT-)' : Math.round(e.acel * 100) + ' %'],
          ['Cómo usarlo', 'Conecta la señal del ESC a un pin y usa la librería Servo: esc.writeMicroseconds(1000) es parado y 2000, máxima velocidad.']];
      }
      var vueltas = a / 360;
      return [['Ángulo', (((a % 360) + 360) % 360).toFixed(1) + '°'], ['Vueltas', vueltas.toFixed(2)],
        d.forma === 'nema' ? ['Driver', rt.drv ? (rt.drv.sinMotor ? 'Sin voltaje de motor (VMOT)' : '1/' + rt.drv.micro + ' de paso') : 'Conecta A+, A-, B+ y B- a un driver (A4988, DRV8825…)'] :
          ['Pasos', String(rt.pasos || 0) + (rt.vibra ? ' · vibra: revisa el orden de los pines' : '')]];
    };
  }

  // Fotodiodo y fototransistor: conducen según la luz (como la LDR)
  var fg = LAB.familias && LAB.familias.generico2;
  if (fg && LAB.porId && LAB.porId.fotodiodo) {
    ['fotodiodo', 'fototransistor'].forEach(function (id) {
      var d = LAB.porId[id];
      d.props = U.mezclar({ lux: 300 }, d.props || {});
      d.modelo = { tipo: 'luz', fotodiodo: id === 'fotodiodo' };
    });
    var mg = fg.modelo;
    fg.modelo = function (pz, d, ctx) {
      if (!d.modelo || d.modelo.tipo !== 'luz') return mg.call(this, pz, d, ctx);
      // corriente ≈ proporcional a la luz: fototransistor ~ 1 mA a 1000 lux; fotodiodo (en inversa) ~ 50 µA a 1000 lux
      var lux = Math.max(0, pz.props.lux == null ? 300 : +pz.props.lux || 0), iLuz = (d.modelo.fotodiodo ? 5e-5 : 1e-3) * lux / 1000;
      return [{ t: 'R', a: ctx.n('a'), b: ctx.n('b'), r: Math.max(200, Math.min(1e9, iLuz > 1e-9 ? 2 / iLuz : 1e9)), etiqueta: 'R' }];
    };
    var eg = fg.editables;
    fg.editables = function (pz, d) {
      var l = (eg ? eg.call(this, pz, d) : []).slice();
      if (d.modelo && d.modelo.tipo === 'luz') l.push({ clave: 'lux', etiqueta: 'Luz que recibe', tipo: 'rango', min: 0, max: 2000, paso: 10, unidad: 'lux' });
      return l;
    };
  }
})(window);
