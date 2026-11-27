/* =====================================================================================================
   CATÁLOGO · PLACAS DE DESARROLLO
   -----------------------------------------------------------------------------------------------------
   Cada placa se describe con datos: forma, pines con su posición, funciones alternas y decoraciones.
   Pinouts tomados de la documentación pública de cada fabricante. VERIFICADO: no (ver DECISIONES.md):
   antes de usar en clase, el autor debe revisar cada placa contra su hoja de datos.
   Para agregar una placa: copiar un bloque, cambiar pines y funciones. No hay que tocar otro archivo.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;

  /* ----------------------------------------- ayudas de pines --------------------------------------- */
  function tipoDe(id) {
    if (/^GND/.test(id) || id === 'AGND') return 'GND';
    if (id === '5V' || id === 'VBUS' || id === 'VUSB') return '5V';
    if (/^3V3/.test(id) && id !== '3V3_EN') return '3V3';
    if (id === 'VIN' || id === 'RAW') return 'VIN';
    if (/^(NC|IOREF|RST\d?|AREF|EN|RUN|3V3_EN|ADC_VREF|VSYS|RSV\d?|SD[0-3]|CMD|CLK|SDA_H|SCL_H|RESET\d?|\+5V)$/.test(id)) return 'OTRO';
    return 'io';
  }
  /** fn: { PWM: ['D3',…], SDA: ['A4'], … } → funciones por pin. nombres: { D1: 'TX' } */
  function armar(id, x, y, lado, fn, nombres) {
    var f = [];
    Object.keys(fn).forEach(function (k) { if (fn[k].indexOf(id) >= 0) f.push(k); });
    var n = nombres && nombres[id] != null ? nombres[id] : id.replace(/^D(\d+)$/, '$1').replace(/^GND\d$/, 'GND').replace(/^RST\d$/, 'RST');
    if (f.indexOf('PWM') >= 0 && /^\d+$/.test(n)) n = '~' + n;
    return { id: id, n: n, x: x, y: y, f: f, tipo: tipoDe(id), lado: lado };
  }
  function fila(lista, x0, y, paso, lado, fn, nombres) {
    return lista.map(function (id, i) { return armar(id, x0 + i * paso, y, lado, fn, nombres); });
  }
  function rango(pref, a, b) { var l = []; for (var i = a; i <= b; i++) l.push(pref + i); return l; }

  /* ================================================ UNO (y familia) ================================ */
  var FN_UNO = {
    PWM: ['D3', 'D5', 'D6', 'D9', 'D10', 'D11'], ADC: rango('A', 0, 5), INT: ['D2', 'D3'],
    SDA: ['A4', 'SDA'], SCL: ['A5', 'SCL'], MOSI: ['D11'], MISO: ['D12'], SCK: ['D13'], SS: ['D10'], RX: ['D0'], TX: ['D1'], LED: ['D13']
  };
  function formaUno(o) {
    var fn = o.fn || FN_UNO, nom = { D0: 'RX0 0', D1: 'TX0 1', GND1: 'GND', GND2: 'GND', GND3: 'GND' };
    var pines = [].concat(
      fila(['SCL', 'SDA', 'AREF', 'GND1', 'D13', 'D12', 'D11', 'D10', 'D9', 'D8'], 80, 10, 10, 'abajo', fn, nom),
      fila(['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'], 190, 10, 10, 'abajo', fn, nom),
      fila(['NC', 'IOREF', 'RST', '3V3', '5V', 'GND2', 'GND3', 'VIN'], 100, 200, 10, 'arriba', fn, nom),
      fila(['A0', 'A1', 'A2', 'A3', 'A4', 'A5'], 190, 200, 10, 'arriba', fn, nom));
    pines.forEach(function (p) { if (p.id === 'SDA' || p.id === 'SCL') p.tipo = 'OTRO'; });
    return {
      w: 270, h: 210, color: o.color || '#00878f', forma: 'uno', estiloPin: 'hembra', logica: 5,
      ipin: [0.02, 0.04], i5v: 0.5, i3v3: 0.05, rpin: 25, pines: pines,
      internos: o.internos || [['SDA', 'A4'], ['SCL', 'A5']],
      deco: [
        o.usb === 'c' ? { t: 'usb-c', x: -8, y: 40, w: 36, h: 26 } : { t: 'usb-b', x: -12, y: 26 },
        { t: 'jack', x: -10, y: 150 }, { t: 'agujero', x: 15, y: 195 }, { t: 'agujero', x: 255, y: 160 }, { t: 'agujero', x: 255, y: 52 }, { t: 'agujero', x: 66, y: 14 },
        { t: 'boton', x: 30, y: 16 },
        o.chip === 'dip' ? { t: 'chip', x: 140, y: 140, w: 100, h: 26, txt: o.chipTxt || 'ATMEGA328P', patas: true } : { t: 'chip', x: 160, y: 110, w: 46, h: 46, txt: o.chipTxt || 'RA4M1', tam: 5 },
        o.wifi ? { t: 'modulo-wifi', x: 70, y: 120, w: 60, h: 40, txt: 'ESP32-S3' } : { t: 'chip', x: 70, y: 60, w: 22, h: 22, txt: '16U2', tam: 3.6 },
        { t: 'cristal', x: 110, y: 150 },
        { t: 'led', id: 'L', x: 118, y: 40, color: '#ffb020', pin: 'D13', txt: 'L', dx: -7, dy: 1.5 },
        { t: 'led', id: 'TX', x: 118, y: 52, color: '#ffb020', serial: true, txt: 'TX', dx: -8, dy: 1.5 },
        { t: 'led', id: 'RX', x: 118, y: 62, color: '#ffb020', serial: true, txt: 'RX', dx: -8, dy: 1.5 },
        { t: 'led', id: 'ON', x: 232, y: 58, color: '#3cff6a', siempre: true, txt: 'ON', dy: -6 },
        { t: 'texto', x: 200, y: 95, txt: o.rotulo || 'UNO', tam: 22, extra: ' font-weight="700" font-style="italic"' },
        { t: 'texto', x: 200, y: 106, txt: 'ARDUINO', tam: 7 },
        { t: 'texto', x: 175, y: 36, txt: 'DIGITAL (PWM ~)', tam: 5 },
        { t: 'texto', x: 215, y: 185, txt: 'ANALOG IN', tam: 5 }, { t: 'texto', x: 135, y: 185, txt: 'POWER', tam: 5 }
      ]
    };
  }

  /* ================================================ MEGA 2560 ====================================== */
  function formaMega() {
    var pwm = rango('D', 2, 13).concat(['D44', 'D45', 'D46']);
    var fn = {
      PWM: pwm, ADC: rango('A', 0, 15), INT: ['D2', 'D3', 'D18', 'D19', 'D20', 'D21'], SDA: ['D20', 'SDA'], SCL: ['D21', 'SCL'],
      MISO: ['D50'], MOSI: ['D51'], SCK: ['D52'], SS: ['D53'], RX: ['D0', 'D15', 'D17', 'D19'], TX: ['D1', 'D14', 'D16', 'D18'], LED: ['D13']
    };
    var nom = { D0: 'RX0 0', D1: 'TX0 1', D14: 'TX3 14', D15: 'RX3 15', D16: 'TX2 16', D17: 'RX2 17', D18: 'TX1 18', D19: 'RX1 19', D20: 'SDA 20', D21: 'SCL 21' };
    var pines = [].concat(
      fila(['SCL', 'SDA', 'AREF', 'GND1', 'D13', 'D12', 'D11', 'D10', 'D9', 'D8'], 80, 10, 10, 'abajo', fn, nom),
      fila(['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'], 190, 10, 10, 'abajo', fn, nom),
      fila(['D14', 'D15', 'D16', 'D17', 'D18', 'D19', 'D20', 'D21'], 280, 10, 10, 'abajo', fn, nom),
      fila(['NC', 'IOREF', 'RST', '3V3', '5V', 'GND2', 'GND3', 'VIN'], 100, 200, 10, 'arriba', fn, nom),
      fila(rango('A', 0, 7), 190, 200, 10, 'arriba', fn, nom),
      fila(rango('A', 8, 15), 280, 200, 10, 'arriba', fn, nom));
    var izq = ['5V_2'], der = ['5V_3'];
    for (var i = 22; i <= 52; i += 2) { izq.push('D' + i); der.push('D' + (i + 1)); }
    izq.push('GND4'); der.push('GND5');
    izq.forEach(function (id, k) { var p = armar(id, 370, 20 + k * 10, 'izq', fn, nom); if (/^5V/.test(id)) { p.tipo = 'OTRO'; p.n = '5V'; } pines.push(p); });
    der.forEach(function (id, k) { var p = armar(id, 380, 20 + k * 10, 'der', fn, nom); if (/^5V/.test(id)) { p.tipo = 'OTRO'; p.n = '5V'; } pines.push(p); });
    pines.forEach(function (p) { if (p.id === 'SDA' || p.id === 'SCL') p.tipo = 'OTRO'; if (/^GND/.test(p.id)) p.n = 'GND'; });
    return {
      w: 400, h: 210, color: '#00878f', forma: 'uno', estiloPin: 'hembra', logica: 5, ipin: [0.02, 0.04], i5v: 0.5, i3v3: 0.05, rpin: 25,
      pines: pines, internos: [['SDA', 'D20'], ['SCL', 'D21'], ['5V', '5V_2', '5V_3']],
      deco: [{ t: 'usb-b', x: -12, y: 26 }, { t: 'jack', x: -10, y: 150 }, { t: 'boton', x: 30, y: 16 },
        { t: 'chip', x: 200, y: 110, w: 56, h: 56, txt: 'ATMEGA2560', tam: 4.6 }, { t: 'chip', x: 70, y: 60, w: 22, h: 22, txt: '16U2', tam: 3.6 },
        { t: 'led', id: 'L', x: 118, y: 40, color: '#ffb020', pin: 'D13', txt: 'L', dx: -7, dy: 1.5 },
        { t: 'led', id: 'TX', x: 118, y: 52, color: '#ffb020', serial: true, txt: 'TX', dx: -8, dy: 1.5 },
        { t: 'led', id: 'ON', x: 300, y: 58, color: '#3cff6a', siempre: true, txt: 'ON', dy: -6 },
        { t: 'texto', x: 300, y: 100, txt: 'MEGA 2560', tam: 15, extra: ' font-weight="700" font-style="italic"' },
        { t: 'texto', x: 175, y: 36, txt: 'PWM ~', tam: 5 }, { t: 'texto', x: 315, y: 36, txt: 'COMMUNICATION', tam: 5 }]
    };
  }

  /* ============================================ DOS FILAS (Nano, ESP32…) =========================== */
  function dosFilas(o) {
    var fn = o.fn, nom = o.nombres || {};
    var pines = fila(o.arriba, o.x0 || 10, o.y1 || 10, 10, 'abajo', fn, nom).concat(fila(o.abajo, o.x0 || 10, o.y2, 10, 'arriba', fn, nom));
    pines.forEach(function (p) {
      if (/^GND/.test(p.id)) p.n = 'GND';
      if (o.tipos && o.tipos[p.id]) p.tipo = o.tipos[p.id];
      if (!o.tilde) p.n = String(p.n).replace(/^~/, '');   // la tilde de PWM solo se rotula en placas Arduino
    });
    return {
      w: o.w, h: o.h, color: o.color, forma: 'rect', estiloPin: 'pad', logica: o.logica || 5, ipin: o.ipin || [0.02, 0.04],
      i5v: o.i5v || 0.5, i3v3: o.i3v3 || 0.05, rpin: o.rpin || 25, pines: pines, internos: o.internos, alias: o.alias, deco: o.deco || [], soloAnalog: o.soloAnalog
    };
  }

  var FN_NANO = U_FN(FN_UNO, { ADC: rango('A', 0, 7) });
  function U_FN(base, extra) { var r = {}; Object.keys(base).forEach(function (k) { r[k] = base[k].slice(); }); Object.keys(extra).forEach(function (k) { r[k] = extra[k]; }); return r; }

  function formaNano(o) {
    var vMas = o.logica === 3.3 ? '+5V' : '5V';
    return dosFilas({
      w: 180, h: 80, color: o.color || '#1f5fa8', logica: o.logica, fn: o.fn || FN_NANO, i3v3: o.logica === 3.3 ? 0.3 : 0.05, tilde: true,
      arriba: ['D1', 'D0', 'RST1', 'GND1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12'],
      abajo: ['VIN', 'GND2', 'RST2', vMas, 'A7', 'A6', 'A5', 'A4', 'A3', 'A2', 'A1', 'A0', 'AREF', '3V3', 'D13'], y2: 70,
      nombres: { D0: 'RX0', D1: 'TX1', RST1: 'RST', RST2: 'RST' },
      tipos: o.logica === 3.3 ? { '+5V': 'OTRO' } : null,
      internos: [['RST1', 'RST2']], soloAnalog: o.logica === 3.3 ? [] : ['A6', 'A7'],
      deco: [{ t: o.usb || 'mini-usb', x: 158, y: 28, w: 26, h: 24 }, { t: 'chip', x: 70, y: 28, w: 26, h: 26, txt: o.chip || '328P', tam: 4 },
        { t: 'boton', x: 120, y: 40 }, { t: 'led', id: 'L', x: 140, y: 30, color: '#ffb020', pin: 'D13' }, { t: 'led', id: 'ON', x: 140, y: 50, color: '#3cff6a', siempre: true },
        { t: 'texto', x: 40, y: 44, txt: o.rotulo || 'NANO', tam: 9, extra: ' font-weight="700"' }]
    });
  }

  /* ---------------------------------------------- ESP32 DevKit -------------------------------------- */
  var G32 = function (l) { return l.map(function (n) { return 'D' + n; }); };
  var FN_ESP32 = {
    PWM: G32([2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33]),
    ADC: G32([36, 39, 34, 35, 32, 33, 25, 26, 27, 14, 12, 13, 4, 2, 15]), DAC: G32([25, 26]),
    SDA: ['D21'], SCL: ['D22'], MOSI: ['D23'], MISO: ['D19'], SCK: ['D18'], SS: ['D5'], TX: ['D1', 'D17'], RX: ['D3', 'D16'],
    'Solo entrada': G32([34, 35, 36, 39]), INT: G32([2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33, 34, 35, 36, 39])
  };
  var esp32 = dosFilas({
    w: 220, h: 110, color: '#1d1d20', logica: 3.3, fn: FN_ESP32, ipin: [0.012, 0.04], rpin: 40, i3v3: 0.5,
    arriba: ['D23', 'D22', 'D1', 'D3', 'D21', 'D19', 'D18', 'D5', 'D17', 'D16', 'D4', 'D2', 'D15', 'GND1', '3V3'],
    abajo: ['EN', 'D36', 'D39', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND2', 'VIN'],
    x0: 40, y1: 10, y2: 100,
    nombres: { D1: 'TX0', D3: 'RX0', D17: 'TX2', D16: 'RX2', D36: 'VP', D39: 'VN' },
    tipos: { VIN: '5V' }, alias: { A0: 'D36', A3: 'D39', A6: 'D34', A7: 'D35', A4: 'D32', A5: 'D33', LED_BUILTIN: 'D2' },
    deco: [{ t: 'metal', x: -6, y: 28, w: 52, h: 54, txt: 'ESP32-WROOM', tam: 4.4 }, { t: 'antena', x: -4, y: 20, w: 40 },
      { t: 'micro-usb', x: 200, y: 44, w: 24, h: 22 }, { t: 'boton', x: 182, y: 30 }, { t: 'boton', x: 182, y: 80 },
      { t: 'led', id: 'L', x: 160, y: 30, color: '#4f8dff', pin: 'D2' }, { t: 'led', id: 'ON', x: 160, y: 80, color: '#ff3b2f', siempre: true },
      { t: 'chip', x: 110, y: 42, w: 22, h: 22, txt: 'CP2102', tam: 3.4 }, { t: 'texto', x: 100, y: 78, txt: 'ESP32 DEVKIT V1', tam: 6 }]
  });
  esp32.pines.forEach(function (p) { if (p.id === 'VIN') { p.v = 4.7; } });

  /* ---------------------------------------------- NodeMCU ESP8266 ----------------------------------- */
  var FN_8266 = {
    PWM: G32([16, 5, 4, 0, 2, 14, 12, 13, 15]), ADC: ['A0'], SDA: ['D4'], SCL: ['D5'], MOSI: ['D13'], MISO: ['D12'], SCK: ['D14'], SS: ['D15'], TX: ['D1'], RX: ['D3'], LED: ['D2']
  };
  var nodemcu = dosFilas({
    w: 200, h: 110, color: '#1d1d20', logica: 3.3, fn: FN_8266, ipin: [0.012, 0.02], rpin: 40, i3v3: 0.4,
    arriba: ['D16', 'D5', 'D4', 'D0', 'D2', '3V3', 'GND1', 'D14', 'D12', 'D13', 'D15', 'D3', 'D1', 'GND2', '3V3_2'],
    abajo: ['A0', 'RSV1', 'RSV2', 'SD3', 'SD2', 'SD1', 'CMD', 'SD0', 'CLK', 'GND3', '3V3_3', 'EN', 'RST', 'GND4', 'VIN'],
    x0: 35, y1: 10, y2: 100,
    nombres: { D16: 'D0', D5: 'D1', D4: 'D2', D0: 'D3', D2: 'D4', D14: 'D5', D12: 'D6', D13: 'D7', D15: 'D8', D3: 'RX', D1: 'TX', '3V3_2': '3V3', '3V3_3': '3V3', RSV1: 'RSV', RSV2: 'RSV' },
    tipos: { VIN: '5V', '3V3_2': 'OTRO', '3V3_3': 'OTRO' }, internos: [['3V3', '3V3_2', '3V3_3']], alias: { LED_BUILTIN: 'D2' },
    deco: [{ t: 'metal', x: -4, y: 28, w: 40, h: 54, txt: 'ESP-12E', tam: 4.6 }, { t: 'antena', x: -2, y: 18, w: 34 }, { t: 'micro-usb', x: 180, y: 44, w: 24, h: 22 },
      { t: 'chip', x: 110, y: 42, w: 24, h: 18, txt: 'CH340', tam: 3.6 }, { t: 'texto', x: 110, y: 80, txt: 'NodeMCU v3', tam: 7 }, { t: 'led', id: 'L', x: 40, y: 22, color: '#4f8dff', pin: 'D2' }]
  });
  nodemcu.pines.forEach(function (p) { if (p.id === 'VIN') p.v = 4.7; });

  /* ---------------------------------------------- Wemos D1 mini ------------------------------------- */
  var d1mini = dosFilas({
    w: 110, h: 100, color: '#1f5fa8', logica: 3.3, fn: FN_8266, ipin: [0.012, 0.02], rpin: 40, i3v3: 0.4,
    arriba: ['D1', 'D3', 'D5', 'D4', 'D0', 'D2', 'GND', '5V'], abajo: ['RST', 'A0', 'D16', 'D14', 'D12', 'D13', 'D15', '3V3'], x0: 20, y1: 10, y2: 90,
    nombres: { D1: 'TX', D3: 'RX', D5: 'D1', D4: 'D2', D0: 'D3', D2: 'D4', D16: 'D0', D14: 'D5', D12: 'D6', D13: 'D7', D15: 'D8' }, alias: { LED_BUILTIN: 'D2' },
    deco: [{ t: 'metal', x: 10, y: 24, w: 46, h: 48, txt: 'ESP-12F', tam: 4.6 }, { t: 'micro-usb', x: 92, y: 40, w: 22, h: 20 }, { t: 'texto', x: 80, y: 30, txt: 'D1 mini', tam: 6 }]
  });

  /* ---------------------------------------------- Raspberry Pi Pico --------------------------------- */
  var FN_PICO = {
    PWM: G32(rango('', 0, 22).map(Number).concat([26, 27, 28])), ADC: G32([26, 27, 28]),
    SDA: G32([4]), SCL: G32([5]), MOSI: G32([19]), MISO: G32([16]), SCK: G32([18]), SS: G32([17]), TX: G32([0]), RX: G32([1])
  };
  function formaPico(o) {
    var abajo = ['D0', 'D1', 'GND1', 'D2', 'D3', 'D4', 'D5', 'GND2', 'D6', 'D7', 'D8', 'D9', 'GND3', 'D10', 'D11', 'D12', 'D13', 'GND4', 'D14', 'D15'];
    var arriba = ['VBUS', 'VSYS', 'GND5', '3V3_EN', '3V3', 'ADC_VREF', 'D28', 'AGND', 'D27', 'D26', 'RUN', 'D22', 'GND6', 'D21', 'D20', 'D19', 'D18', 'GND7', 'D17', 'D16'];
    var nom = {};
    abajo.concat(arriba).forEach(function (id) { if (/^D\d+$/.test(id)) nom[id] = 'GP' + id.slice(1); });
    nom['3V3'] = '3V3 OUT';
    return dosFilas({
      w: 220, h: 90, color: '#1f7a3e', logica: 3.3, fn: FN_PICO, ipin: [0.004, 0.012], rpin: 60, i3v3: 0.3, arriba: arriba, abajo: abajo, x0: 15, y1: 10, y2: 80,
      nombres: nom, alias: { A0: 'D26', A1: 'D27', A2: 'D28', LED_BUILTIN: 'D25' },
      deco: [{ t: 'micro-usb', x: -6, y: 34, w: 20, h: 22 }, { t: 'chip', x: 90, y: 30, w: 30, h: 30, txt: o.chip || 'RP2040', tam: 4.4 }, { t: 'boton', x: 50, y: 45, color: '#f2f2f2' },
        o.wifi ? { t: 'metal', x: 150, y: 28, w: 44, h: 34, txt: 'CYW43439', tam: 4 } : { t: 'chip', x: 150, y: 36, w: 18, h: 18, txt: 'W25Q', tam: 3.4 },
        { t: 'led', id: 'L', x: 30, y: 26, color: '#3cff6a', pin: 'D25' }, { t: 'texto', x: 105, y: 72, txt: o.rotulo || 'Raspberry Pi Pico', tam: 6 }]
    });
  }

  /* ---------------------------------------------- Pro Micro ----------------------------------------- */
  var promicro = dosFilas({
    w: 140, h: 80, color: '#b8312f', logica: 5, tilde: true,
    fn: { PWM: ['D3', 'D5', 'D6', 'D9', 'D10'], ADC: ['A0', 'A1', 'A2', 'A3', 'D4', 'D6', 'D8', 'D9', 'D10'], SDA: ['D2'], SCL: ['D3'], MOSI: ['D16'], MISO: ['D14'], SCK: ['D15'], TX: ['D1'], RX: ['D0'], INT: ['D0', 'D1', 'D2', 'D3', 'D7'] },
    arriba: ['D1', 'D0', 'GND1', 'GND2', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9'], abajo: ['RAW', 'GND3', 'RST', 'VCC', 'A3', 'A2', 'A1', 'A0', 'D15', 'D14', 'D16', 'D10'],
    x0: 15, y1: 10, y2: 70, nombres: { D1: 'TX', D0: 'RX', VCC: 'VCC' }, tipos: { VCC: '5V' },
    deco: [{ t: 'micro-usb', x: -6, y: 30, w: 20, h: 20 }, { t: 'chip', x: 60, y: 28, w: 26, h: 26, txt: '32U4', tam: 4 }, { t: 'texto', x: 115, y: 44, txt: 'Pro Micro', tam: 5 }]
  });

  /* ---------------------------------------------- Digispark ----------------------------------------- */
  var digispark = {
    w: 110, h: 80, color: '#1d1d20', forma: 'rect', estiloPin: 'pad', logica: 5, ipin: [0.02, 0.04], rpin: 25, i5v: 0.5,
    pines: fila(['D5', 'D4', 'D3', 'D2', 'D1', 'D0'], 30, 70, 10, 'arriba', { PWM: ['D0', 'D1', 'D4'], ADC: ['D2', 'D3', 'D4', 'D5'], SDA: ['D0'], SCL: ['D2'], LED: ['D1'] }, { D5: 'P5', D4: 'P4', D3: 'P3', D2: 'P2', D1: 'P1', D0: 'P0' })
      .concat(fila(['VIN', 'GND', '5V'], 30, 10, 10, 'abajo', {}, {})),
    deco: [{ t: 'chip', x: 70, y: 20, w: 22, h: 22, txt: 'ATtiny85', tam: 3.4 }, { t: 'led', id: 'L', x: 90, y: 50, color: '#ff3b2f', pin: 'D1' }, { t: 'texto', x: 85, y: 64, txt: 'Digispark', tam: 4.6 }]
  };

  /* ================================================ ALTAS =========================================== */
  function placa(id, nombre, p, extra) {
    return LAB.util.mezclar({ id: id, familia: 'placa', nombre: nombre, categoria: 'placas', ficha: 'placas', placa: p }, extra);
  }

  LAB.piezas([
    placa('arduino-uno-r3', 'Arduino Uno R3', formaUno({ chip: 'dip' }), {
      etiquetas: ['arduino', 'uno', 'atmega328p', 'microcontrolador'], destacado: true,
      desc: 'La placa más usada para aprender: 14 pines digitales, 6 analógicos y 5 V.',
      uso: 'Leer sensores y controlar LEDs, motores y pantallas con un programa.',
      datos: [['Microcontrolador', 'ATmega328P a 16 MHz'], ['Voltaje lógico', '5 V'], ['Entrada recomendada (jack/VIN)', '7–12 V'], ['Pines digitales', '14 (6 con PWM ~)'], ['Entradas analógicas', '6 (A0–A5, 10 bits)'], ['Corriente por pin', '20 mA recomendada · 40 mA máximo absoluto'], ['Pin 3.3 V', 'hasta 50 mA'], ['Memoria', '32 KB flash · 2 KB SRAM']]
    }),
    placa('arduino-uno-r4-minima', 'Arduino Uno R4 Minima', formaUno({ usb: 'c', chipTxt: 'RA4M1', rotulo: 'UNO R4' }), {
      etiquetas: ['arduino', 'uno', 'r4', 'renesas'], desc: 'Uno de nueva generación (Renesas RA4M1, 48 MHz) con la misma forma y pines que el R3.',
      uso: 'Proyectos del Uno con más memoria, DAC en A0 y USB-C.',
      datos: [['Microcontrolador', 'Renesas RA4M1 (Arm Cortex-M4) a 48 MHz'], ['Voltaje lógico', '5 V'], ['Entrada (VIN)', '6–24 V'], ['Corriente por pin', '8 mA recomendada'], ['DAC', 'A0, 12 bits']]
    }),
    placa('arduino-uno-r4-wifi', 'Arduino Uno R4 WiFi', formaUno({ usb: 'c', chipTxt: 'RA4M1', rotulo: 'UNO R4', wifi: true }), {
      etiquetas: ['arduino', 'uno', 'r4', 'wifi', 'esp32-s3'], desc: 'Uno R4 con WiFi y Bluetooth (ESP32-S3) y matriz LED de 12×8.',
      uso: 'Proyectos conectados a internet con la forma del Uno.',
      datos: [['Microcontrolador', 'RA4M1 + ESP32-S3 para WiFi/BLE'], ['Voltaje lógico', '5 V'], ['Entrada (VIN)', '6–24 V']]
    }),
    placa('arduino-leonardo', 'Arduino Leonardo', (function () {
      return formaUno({ chipTxt: '32U4', usb: 'b', rotulo: 'LEONARDO', fn: { PWM: ['D3', 'D5', 'D6', 'D9', 'D10', 'D11', 'D13'], ADC: rango('A', 0, 5).concat(['D4', 'D6', 'D8', 'D9', 'D10', 'D12']), SDA: ['D2', 'SDA'], SCL: ['D3', 'SCL'], RX: ['D0'], TX: ['D1'], INT: ['D0', 'D1', 'D2', 'D3', 'D7'], LED: ['D13'] }, internos: [['SDA', 'D2'], ['SCL', 'D3']] });
    })(), {
      etiquetas: ['arduino', 'leonardo', '32u4', 'teclado', 'hid'], desc: 'Como el Uno, pero su chip habla USB directo: puede hacerse pasar por teclado o ratón.',
      uso: 'Controles personalizados, atajos de teclado, joysticks USB.', datos: [['Microcontrolador', 'ATmega32U4 a 16 MHz'], ['Voltaje lógico', '5 V'], ['I2C', 'D2 (SDA), D3 (SCL)']]
    }),
    placa('arduino-mega-2560', 'Arduino Mega 2560', formaMega(), {
      etiquetas: ['arduino', 'mega', 'atmega2560'], desc: 'La placa grande: 54 pines digitales, 16 analógicos y 4 puertos serie.',
      uso: 'Proyectos con muchos sensores, impresoras 3D, robots grandes.',
      datos: [['Microcontrolador', 'ATmega2560 a 16 MHz'], ['Voltaje lógico', '5 V'], ['Pines digitales', '54 (15 con PWM)'], ['Entradas analógicas', '16'], ['Puertos serie', '4'], ['I2C', 'D20 (SDA), D21 (SCL)'], ['SPI', 'D50–D53']]
    }),
    placa('arduino-nano', 'Arduino Nano', formaNano({}), {
      etiquetas: ['arduino', 'nano', 'atmega328p', 'protoboard'], destacado: true,
      desc: 'Todo lo del Uno en una placa pequeña que se inserta en la protoboard.',
      uso: 'Proyectos compactos y prototipos sobre protoboard.',
      datos: [['Microcontrolador', 'ATmega328P a 16 MHz'], ['Voltaje lógico', '5 V'], ['Entradas analógicas', '8 (A6 y A7 solo analógicas)'], ['Separación entre filas', '0.6 in (15.24 mm)']]
    }),
    placa('arduino-nano-every', 'Arduino Nano Every', formaNano({ chip: '4809', rotulo: 'EVERY', usb: 'micro-usb' }), {
      etiquetas: ['arduino', 'nano', 'every', 'atmega4809'], desc: 'Nano con chip ATmega4809: más memoria, mismos pines y 5 V.',
      uso: 'Reemplazo directo del Nano clásico.', datos: [['Microcontrolador', 'ATmega4809 a 20 MHz'], ['Voltaje lógico', '5 V']]
    }),
    placa('arduino-nano-33-iot', 'Arduino Nano 33 IoT', formaNano({ logica: 3.3, chip: 'SAMD21', rotulo: '33 IoT', usb: 'micro-usb', color: '#00878f', fn: U_FN(FN_NANO, { PWM: ['D2', 'D3', 'D5', 'D6', 'D9', 'D10', 'D11', 'D12', 'A2', 'A3', 'A5'] }) }), {
      etiquetas: ['arduino', 'nano', '33', 'iot', 'wifi', '3.3v'], desc: 'Nano con WiFi y Bluetooth. ¡Sus pines trabajan a 3.3 V y NO aguantan 5 V!',
      uso: 'Proyectos de internet de las cosas.', datos: [['Microcontrolador', 'SAMD21 (Arm Cortex-M0+) a 48 MHz'], ['Voltaje lógico', '3.3 V (no tolera 5 V)'], ['Corriente por pin', '7 mA']]
    }),
    placa('arduino-nano-33-ble', 'Arduino Nano 33 BLE', formaNano({ logica: 3.3, chip: 'nRF52840', rotulo: '33 BLE', usb: 'micro-usb', color: '#00878f' }), {
      etiquetas: ['arduino', 'nano', '33', 'ble', 'bluetooth', '3.3v'], desc: 'Nano con Bluetooth de bajo consumo y sensor de movimiento. Pines a 3.3 V.',
      uso: 'Wearables y proyectos con Bluetooth.', datos: [['Microcontrolador', 'nRF52840 a 64 MHz'], ['Voltaje lógico', '3.3 V (no tolera 5 V)']]
    }),
    placa('arduino-pro-micro', 'Pro Micro (ATmega32U4)', promicro, {
      etiquetas: ['pro micro', '32u4', 'sparkfun', 'teclado'], desc: 'Placa diminuta con USB nativo, ideal para teclados y controles.',
      uso: 'Teclados mecánicos, macro pads, joysticks.', datos: [['Microcontrolador', 'ATmega32U4 a 16 MHz'], ['Voltaje lógico', '5 V (versión de 16 MHz)']]
    }),
    placa('esp32-devkit', 'ESP32 DevKit V1 (30 pines)', esp32, {
      etiquetas: ['esp32', 'wifi', 'bluetooth', 'espressif', '3.3v'], destacado: true,
      desc: 'Microcontrolador de dos núcleos con WiFi y Bluetooth. Trabaja a 3.3 V.',
      uso: 'Proyectos conectados: domótica, estaciones meteorológicas, servidores web.',
      datos: [['Chip', 'ESP32-WROOM-32 (2 núcleos a 240 MHz)'], ['Voltaje lógico', '3.3 V (no tolera 5 V)'], ['Corriente por pin', '12 mA recomendada'], ['ADC', '12 bits'], ['Pines solo entrada', 'GPIO 34, 35, 36 (VP) y 39 (VN)'], ['I2C por defecto', 'GPIO21 (SDA), GPIO22 (SCL)']]
    }),
    placa('nodemcu-esp8266', 'NodeMCU ESP8266 (v3)', nodemcu, {
      etiquetas: ['esp8266', 'nodemcu', 'wifi', '3.3v'], desc: 'Placa WiFi económica con ESP8266. Trabaja a 3.3 V.',
      uso: 'Proyectos WiFi sencillos y económicos.',
      datos: [['Chip', 'ESP8266 a 80/160 MHz'], ['Voltaje lógico', '3.3 V'], ['Entrada analógica', '1 (A0)'], ['Nota', 'Las etiquetas D0–D8 no son el número de GPIO']]
    }),
    placa('wemos-d1-mini', 'Wemos D1 mini (ESP8266)', d1mini, {
      etiquetas: ['esp8266', 'wemos', 'd1 mini', 'wifi', '3.3v'], desc: 'ESP8266 en formato mini, con escudos apilables.',
      uso: 'Sensores WiFi pequeños.', datos: [['Chip', 'ESP8266'], ['Voltaje lógico', '3.3 V']]
    }),
    placa('raspberry-pi-pico', 'Raspberry Pi Pico', formaPico({}), {
      etiquetas: ['raspberry', 'pico', 'rp2040', 'micropython', '3.3v'], destacado: true,
      desc: 'Microcontrolador RP2040 de doble núcleo, programable en C/C++ y MicroPython. Pines a 3.3 V.',
      uso: 'Proyectos de bajo costo con mucha velocidad; muy usado en escuelas.',
      datos: [['Chip', 'RP2040 (2 × Cortex-M0+ a 133 MHz)'], ['Voltaje lógico', '3.3 V (no tolera 5 V)'], ['ADC', 'GP26, GP27, GP28 (12 bits)'], ['PWM', 'Todos los GP'], ['LED integrado', 'GP25']]
    }),
    placa('raspberry-pi-pico-w', 'Raspberry Pi Pico W', formaPico({ wifi: true, rotulo: 'Raspberry Pi Pico W' }), {
      etiquetas: ['raspberry', 'pico', 'pico w', 'wifi', '3.3v'], desc: 'Pico con WiFi y Bluetooth (chip CYW43439). Mismo pinout.',
      uso: 'Proyectos conectados con la Pico.', datos: [['Chip', 'RP2040 + CYW43439'], ['Voltaje lógico', '3.3 V'], ['LED integrado', 'Controlado por el chip WiFi']]
    }),
    placa('raspberry-pi-pico-2', 'Raspberry Pi Pico 2', formaPico({ chip: 'RP2350', rotulo: 'Raspberry Pi Pico 2' }), {
      etiquetas: ['raspberry', 'pico 2', 'rp2350', '3.3v'], desc: 'Segunda generación de la Pico con el chip RP2350. Mismo pinout.',
      uso: 'Proyectos de la Pico con más memoria y velocidad.', datos: [['Chip', 'RP2350 (Cortex-M33 o RISC-V a 150 MHz)'], ['Voltaje lógico', '3.3 V']]
    }),
    placa('digispark-attiny85', 'Digispark (ATtiny85)', digispark, {
      etiquetas: ['digispark', 'attiny85', 'usb'], desc: 'Placa diminuta con ATtiny85 y conector USB integrado.',
      uso: 'Proyectos muy sencillos y baratos (6 pines).', datos: [['Chip', 'ATtiny85 a 16.5 MHz'], ['Pines', 'P0–P5'], ['Voltaje lógico', '5 V']]
    })
  ]);
})(window);
