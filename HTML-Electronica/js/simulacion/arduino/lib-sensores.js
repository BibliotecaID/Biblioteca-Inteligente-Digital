/* =====================================================================================================
   ARDUINO · COMUNICACIÓN Y SENSORES (Fase 3)
   -----------------------------------------------------------------------------------------------------
   - Wire (I2C a mano): beginTransmission/write/endTransmission/requestFrom/read. Responde quien esté en
     el bus con esa dirección (el escáner I2C funciona). Registros imitados: MPU6050 (0x3B…), DS1307,
     DS3231, PCF8563, BH1750, PCF8574. Los demás solo responden (ACK) y leen 0.
   - SPI: transfer() mueve MOSI/SCK y lee MISO de verdad (lo reciben el MAX7219 y el MCP3008).
   - Librerías de sensores: leen el valor que el estudiante ajusta en Propiedades de cada pieza
     (LAB.perif.valor). Si la pieza no está conectada o sin alimentación, responden como la real
     (begin() devuelve false, lecturas NAN, -127 °C, etc.).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino, H = A.h;
  function m(o) { return o; }
  function L(t) { return m({ p: [], ret: t }); }
  var V0 = { p: [], ret: 'void' };
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function valor(dev, k) { return LAB.perif ? LAB.perif.valor(dev, k) : (+dev.props[k] || 0); }
  function vivo(dev) { return dev && (!dev.vivo || dev.vivo()); }
  function bcd(n) { return ((Math.floor(n / 10) << 4) | (n % 10)) & 255; }
  function deBcd(b) { return (b >> 4) * 10 + (b & 15); }
  function i16(v) { v = Math.round(v); v = clamp(v, -32768, 32767); return [(v >> 8) & 255, v & 255]; }

  /* ================================================ RELOJ ========================================== */
  // La hora del RTC = la de la computadora + el ajuste (adjust) que se guarda con el circuito (como la pila).
  function ahoraLocal() { var d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) / 1000; }
  function rtcSeg(dev) { return ahoraLocal() + (+dev.props.rtcDesfase || 0); }
  function rtcAjustar(dev, seg) {
    var d = Math.round(seg - ahoraLocal());
    if (dev.guardar) { dev.guardar('rtcDesfase', d); dev.guardar('rtcAjustado', true); } else { dev.props.rtcDesfase = d; dev.props.rtcAjustado = true; }
  }
  function partes(seg) { var d = new Date(seg * 1000); return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), dow: d.getUTCDay() }; }
  function deFecha(y, mo, d, h, mi, s) { return Date.UTC(y, mo - 1, d, h || 0, mi || 0, s || 0) / 1000; }

  /* ========================================= REGISTROS I2C ========================================= */
  function estadoI2C(dev) {
    if (!dev.rt.i2c) { var r = []; for (var i = 0; i < 256; i++) r[i] = 0; dev.rt.i2c = { reg: r, ptr: 0 }; if (/^mpu/.test(dev.tipo)) r[0x6B] = 0x40; }
    return dev.rt.i2c;
  }
  var RELOJ = { 'rtc-ds1307': 0, 'rtc-ds3231': 0, 'ds3231-chip': 0, 'rtc-pcf8563': 2 };
  function llenarReloj(dev, E) {
    var b = RELOJ[dev.tipo], p = partes(rtcSeg(dev)), r = E.reg;
    if (b === 2) { r[2] = bcd(p.s); r[3] = bcd(p.mi); r[4] = bcd(p.h); r[5] = bcd(p.d); r[6] = p.dow; r[7] = bcd(p.mo); r[8] = bcd(p.y % 100); return; }
    r[0] = bcd(p.s); r[1] = bcd(p.mi); r[2] = bcd(p.h); r[3] = p.dow + 1; r[4] = bcd(p.d); r[5] = bcd(p.mo); r[6] = bcd(p.y % 100);
    if (dev.tipo !== 'rtc-ds1307') { r[0x0F] = dev.props.rtcAjustado ? 0 : 0x80; r[0x11] = 25; r[0x12] = 0; }
  }
  /** Lo que el chip devuelve al leer n bytes. */
  function i2cLeer(dev, n) {
    var E = estadoI2C(dev), out = [], i;
    if (dev.tipo === 'bh1750') { var lx = E.midiendo ? Math.round(clamp(valor(dev, 'valor'), 0, 54612) * 1.2) : 0; return [(lx >> 8) & 255, lx & 255].slice(0, n); }
    if (dev.tipo === 'pcf8574') {
      var s = dev.rt.chip || (dev.rt.chip = { latch: 255 }), v = 0;
      for (i = 0; i < 8; i++) { var alto = (s.latch >> i) & 1 ? (dev.volt ? dev.volt('P' + i) - dev.volt('VSS') > 2 : 1) : 0; v |= (alto ? 1 : 0) << i; }
      for (i = 0; i < n; i++) out.push(v);
      return out;
    }
    if (RELOJ[dev.tipo] != null) llenarReloj(dev, E);
    if (/^mpu(6050|9250)$/.test(dev.tipo)) {
      var r = E.reg, dorm = r[0x6B] & 0x40;
      r[0x75] = dev.tipo === 'mpu9250' ? 0x71 : 0x68;
      var sa = 16384 / (1 << ((r[0x1C] >> 3) & 3)), sg = 131 / (1 << ((r[0x1B] >> 3) & 3));
      var vals = dorm ? [0, 0, 0, 0, 0, 0, 0] : [valor(dev, 'ax') * sa, valor(dev, 'ay') * sa, valor(dev, 'az') * sa, (valor(dev, 'temp') - 36.53) * 340, valor(dev, 'gx') * sg, valor(dev, 'gy') * sg, valor(dev, 'gz') * sg];
      vals.forEach(function (x, k) { var b = i16(x); r[0x3B + 2 * k] = b[0]; r[0x3C + 2 * k] = b[1]; });
    }
    for (i = 0; i < n; i++) { out.push(E.reg[E.ptr & 255]); E.ptr = (E.ptr + 1) & 255; }
    return out;
  }
  /** El código escribió bytes en el chip (el primero suele ser el registro). */
  function i2cEscribir(dev, bytes) {
    var E = estadoI2C(dev);
    if (!bytes.length) return;
    if (dev.tipo === 'bh1750') { if (bytes[0] >= 0x10) E.midiendo = true; if (bytes[0] === 0) E.midiendo = false; return; }
    if (dev.tipo === 'pcf8574') { (dev.rt.chip || (dev.rt.chip = { latch: 255 })).latch = bytes[bytes.length - 1] & 255; return; }
    E.ptr = bytes[0] & 255;
    var reloj = RELOJ[dev.tipo], tocoHora = false;
    if (reloj != null && bytes.length > 1) llenarReloj(dev, E);
    for (var i = 1; i < bytes.length; i++) {
      if (reloj != null && E.ptr >= reloj && E.ptr <= reloj + 6) tocoHora = true;
      E.reg[E.ptr] = bytes[i] & 255; E.ptr = (E.ptr + 1) & 255;
    }
    if (tocoHora) {
      var r = E.reg, b = reloj;
      var seg = b === 2 ? deFecha(2000 + deBcd(r[8]), deBcd(r[7] & 0x1F), deBcd(r[5] & 0x3F), deBcd(r[4] & 0x3F), deBcd(r[3] & 0x7F), deBcd(r[2] & 0x7F))
        : deFecha(2000 + deBcd(r[6]), deBcd(r[5] & 0x1F), deBcd(r[4] & 0x3F), deBcd(r[2] & 0x3F), deBcd(r[1] & 0x7F), deBcd(r[0] & 0x7F));
      if (!isNaN(seg)) rtcAjustar(dev, seg);
    }
  }

  /* ================================================ Wire =========================================== */
  function wire(M) {
    var o = { ok: false, tx: null, dir: -1, rx: [], sda: null, scl: null };
    function bus(dir) {
      if (!M.puerto.enI2C) return [];
      return M.puerto.enI2C(o.sda, o.scl).filter(function (x) { return A.dirI2C(x) === dir && vivo(x); });
    }
    o.begin = function (a, b) {
      o.ok = true; M.i2c = o;
      if (a !== undefined && b !== undefined) {
        if (M.P.avr) M.avisar('sugerencia', 'Wire.begin(dirección)', 'En Arduino AVR, Wire.begin con un número convierte la placa en esclava I2C (no disponible en el simulador). Para hablar con sensores y pantallas usa Wire.begin() sin nada.');
        else { o.sda = A.pinD(M, a, 'Wire.begin'); o.scl = A.pinD(M, b, 'Wire.begin'); }
      } else if (a !== undefined) M.avisar('sugerencia', 'Wire.begin(dirección)', 'Con una dirección la placa trabaja como esclava I2C, y eso no está disponible en el simulador. Para usar sensores y pantallas escribe Wire.begin() sin nada.');
    };
    o.end = function () { o.ok = false; };
    o.setClock = function () { };
    o.setWireTimeout = function () { };
    o.beginTransmission = function (dir) {
      if (!o.ok) M.avisar('advertencia', 'Falta Wire.begin()', 'Escribe Wire.begin(); en setup() antes de usar el bus I2C.');
      o.tx = []; o.dir = dir & 127;
    };
    o.write = function (v, tag, n) {
      if (!o.tx) { M.avisar('advertencia', 'Wire.write sin beginTransmission', 'Antes de Wire.write(…) escribe Wire.beginTransmission(dirección), y al final Wire.endTransmission().'); return 0; }
      var k = 0, i;
      if (tag === 'arr') { var pl = []; (function ir(a) { for (var j = 0; j < a.length; j++) { if (Array.isArray(a[j])) ir(a[j]); else pl.push(a[j]); } })(v); for (i = 0; i < (n === undefined ? pl.length : Math.min(n, pl.length)); i++) { o.tx.push(pl[i] & 255); k++; } }
      else if (tag === 's' || tag === 'a') { var s = H.txt(v); for (i = 0; i < s.length; i++) { o.tx.push(s.charCodeAt(i) & 255); k++; } }
      else { o.tx.push(v & 255); k = 1; }
      if (o.tx.length > 32) M.avisar('advertencia', 'Mensaje I2C demasiado largo', 'Wire guarda solo 32 bytes por transmisión: los demás se pierden (como en la placa).');
      return k;
    };
    o.endTransmission = function () {
      var datos = (o.tx || []).slice(0, 32);
      M.tv += 0.09 * (datos.length + 1);
      o.tx = null;
      var dev = bus(o.dir)[0];
      if (!dev) return 2;   // 2 = nadie respondió a esa dirección
      i2cEscribir(dev, datos);
      return 0;
    };
    o.requestFrom = function (dir, n) {
      n = clamp(n || 0, 0, 32);
      M.tv += 0.09 * (n + 1);
      var dev = bus(dir & 127)[0];
      o.rx = dev ? i2cLeer(dev, n) : [];
      return o.rx.length;
    };
    o.available = function () { return o.rx.length; };
    o.read = function () { return o.rx.length ? o.rx.shift() : -1; };
    o.peek = function () { return o.rx.length ? o.rx[0] : -1; };
    o.flush = function () { };
    return o;
  }
  A.api.clases.TwoWire = {
    tam: 30,
    metodos: {
      begin: m({ p: ['$num?', '$num?'], ret: 'void' }), end: m(V0), setClock: m({ p: ['ulong'], ret: 'void' }), setWireTimeout: m({ p: ['ulong?', 'bool?'], ret: 'void' }),
      beginTransmission: m({ p: ['u8'], ret: 'void' }), write: m({ p: ['$dato', 'uint?'], ret: 'uint' }), endTransmission: m({ p: ['bool?'], ret: 'u8' }),
      requestFrom: m({ p: ['u8', 'u8', 'bool?'], ret: 'u8' }), available: L('int'), read: L('int'), peek: L('int'), flush: m(V0)
    },
    noDisponible: { onReceive: 'La placa como esclava I2C (Wire.onReceive) no está disponible en el simulador.', onRequest: 'La placa como esclava I2C (Wire.onRequest) no está disponible en el simulador.' }
  };
  A.api.objetos.Wire = { clase: 'TwoWire', requiere: 'Wire.h', crear: wire };
  /** Objeto Wire de la máquina (lo crea si el código no lo usó directo: lo usan las librerías). */
  function elWire(M) { return M.objetos.Wire || (M.objetos.Wire = wire(M)); }

  /* ================================================= SPI =========================================== */
  function pinCon(M, f) { var ids = Object.keys(M.P.porId).filter(function (id) { return M.P.porId[id].f.indexOf(f) >= 0 && /^[DA]\d/.test(id); }); return ids[0] || null; }
  function salida(M, id) { if (!id) return; var p = M.pin(id); if (p.modo !== 'OUTPUT') { p.modo = 'OUTPUT'; M.puerto.modo(id, 'OUTPUT'); M.ponerNivel(id, p.nivel); } }
  function spi(M) {
    var o = { ok: false, lsb: false };
    var mosi = pinCon(M, 'MOSI'), miso = pinCon(M, 'MISO'), sck = pinCon(M, 'SCK'), ss = pinCon(M, 'SS');
    o.begin = function () { o.ok = true; salida(M, mosi); salida(M, sck); salida(M, ss); M.ponerNivel(sck, 0); };
    o.end = function () { o.ok = false; };
    o.transfer = function (b) {
      if (!o.ok) M.avisar('advertencia', 'Falta SPI.begin()', 'Escribe SPI.begin(); en setup() antes de SPI.transfer().');
      if (!mosi || !sck) return 0;
      var r = 0;
      for (var i = 0; i < 8; i++) {
        var k = o.lsb ? i : 7 - i;
        M.ponerNivel(mosi, (b >> k) & 1);
        var lv = miso ? M.nivelPin(miso) : 0;
        if (lv) r |= 1 << k;
        M.ponerNivel(sck, 1); M.ponerNivel(sck, 0);
      }
      M.tv += 0.002;
      return r & 255;
    };
    o.transfer16 = function (x) { var hi = o.transfer((x >> 8) & 255), lo = o.transfer(x & 255); return o.lsb ? (lo << 8) | hi : (hi << 8) | lo; };
    o.beginTransaction = function (s) { if (s) o.lsb = s.orden === 0; };
    o.endTransaction = function () { };
    o.setBitOrder = function (b) { o.lsb = b === 0; };
    o.setDataMode = o.setClockDivider = o.setFrequency = function () { };
    return o;
  }
  A.api.clases.SPIClass = {
    tam: 0,
    metodos: {
      begin: m(V0), end: m(V0), transfer: m({ p: ['u8'], ret: 'u8' }), transfer16: m({ p: ['u16'], ret: 'u16' }),
      beginTransaction: m({ p: ['obj:SPISettings'], ret: 'void' }), endTransaction: m(V0), setBitOrder: m({ p: ['u8'], ret: 'void' }),
      setDataMode: m({ p: ['u8'], ret: 'void' }), setClockDivider: m({ p: ['u8'], ret: 'void' }), setFrequency: m({ p: ['ulong'], ret: 'void' })
    }
  };
  A.api.clases.SPISettings = { tam: 6, h: 'SPI.h', valor: true, ctor: ['ulong?', 'u8?', 'u8?'], crear: function (M, hz, orden, modo) { return { hz: hz, orden: orden === undefined ? 1 : orden, modo: modo || 0 }; }, metodos: {} };
  A.api.objetos.SPI = { clase: 'SPIClass', requiere: 'SPI.h', crear: spi };

  /* ================================================= DHT =========================================== */
  function dht(M, pin, tipo) {
    var o = { pin: pin, tipo: tipo, ult: -1e9, res: { t: NaN, h: NaN }, inicio: false };
    var id = A.pinD(M, pin, 'DHT');
    function leer(forzar) {
      if (!o.inicio) M.avisar('sugerencia', 'Falta dht.begin()', 'Escribe dht.begin(); en setup() antes de leer el sensor.');
      var t = M.ahoraV();
      if (!forzar && t - o.ult < 2000) return o.res;   // la librería no lee más de una vez cada 2 s
      o.ult = t;
      M.tv += 5;   // la lectura tarda ≈ 5 ms con las interrupciones apagadas
      var dev = id ? A.buscar(M, { pin: id, pinDev: /^DATA$/, tipos: /^dht(11|22)$/, nombre: 'el sensor DHT', ayuda: 'Conecta DATA del sensor al pin ' + pin + ', VCC a 5 V (o 3.3 V) y GND a GND.' }) : false;
      if (!dev || !vivo(dev)) { o.res = { t: NaN, h: NaN }; return o.res; }
      // el sensor manda 5 bytes en su formato; la librería los lee con el tipo que dice el código
      var T = valor(dev, 'valor'), Hm = valor(dev, 'humedad'), b;
      if (dev.tipo === 'dht11') { T = clamp(T, 0, 50); Hm = clamp(Hm, 20, 90); b = [Math.round(Hm), 0, Math.floor(Math.abs(T)), Math.round((Math.abs(T) % 1) * 10) % 10]; }
      else { var tt = Math.round(clamp(T, -40, 80) * 10), hh = Math.round(clamp(Hm, 0, 100) * 10); b = [hh >> 8, hh & 255, ((Math.abs(tt) >> 8) & 0x7F) | (tt < 0 ? 0x80 : 0), Math.abs(tt) & 255]; }
      if (o.tipo === 11 || o.tipo === 12) o.res = { h: b[0] + b[1] * 0.1, t: (b[3] & 0x80 ? -1 - b[2] : b[2]) + (b[3] & 15) * 0.1 };
      else o.res = { h: ((b[0] << 8) | b[1]) * 0.1, t: (((b[2] & 0x7F) << 8) | b[3]) * 0.1 * (b[2] & 0x80 ? -1 : 1) };
      if ((o.tipo === 11) !== (dev.tipo === 'dht11')) M.avisar('advertencia', 'Tipo de DHT distinto', 'El código dice DHT' + o.tipo + ' pero el sensor conectado es ' + dev.tipo.toUpperCase() + ': los valores salen mal (igual que con el sensor real). Cambia el tipo en DHT dht(pin, ' + dev.tipo.toUpperCase() + ');');
      return o.res;
    }
    function cf(c) { return c * 1.8 + 32; }
    o.begin = function () { o.inicio = true; var p = id && M.pin(id); if (p && !p.modo) { p.modo = 'INPUT_PULLUP'; M.puerto.modo(id, 'INPUT_PULLUP'); } };
    o.read = function (f) { return isNaN(leer(f).t) ? 0 : 1; };
    o.readTemperature = function (S, f) { var t = leer(f).t; return Math.fround(S ? cf(t) : t); };
    o.readHumidity = function (f) { return Math.fround(leer(f).h); };
    o.convertCtoF = function (c) { return Math.fround(cf(c)); };
    o.convertFtoC = function (x) { return Math.fround((x - 32) * 0.55555); };
    o.computeHeatIndex = function (t, h, esF) {
      if (esF === undefined) esF = 1;
      if (!esF) t = cf(t);
      var hi = 0.5 * (t + 61.0 + ((t - 68.0) * 1.2) + (h * 0.094));
      if (hi > 79) {
        hi = -42.379 + 2.04901523 * t + 10.14333127 * h - 0.22475541 * t * h - 0.00683783 * t * t - 0.05481717 * h * h + 0.00122874 * t * t * h + 0.00085282 * t * h * h - 0.00000199 * t * t * h * h;
        if (h < 13 && t >= 80 && t <= 112) hi -= ((13 - h) * 0.25) * Math.sqrt((17 - Math.abs(t - 95)) * 0.05882);
        else if (h > 85 && t >= 80 && t <= 87) hi += ((h - 85) * 0.1) * ((87 - t) * 0.2);
      }
      return Math.fround(esF ? hi : (hi - 32) * 0.55555);
    };
    return o;
  }
  A.api.clases.DHT = {
    tam: 12, h: 'DHT.h', ctor: ['u8', 'u8', 'u8?'], crear: dht,
    metodos: {
      begin: m({ p: ['u8?'], ret: 'void' }), read: m({ p: ['bool?'], ret: 'bool' }), readTemperature: m({ p: ['bool?', 'bool?'], ret: 'float' }), readHumidity: m({ p: ['bool?'], ret: 'float' }),
      computeHeatIndex: m({ p: ['float', 'float', 'bool?'], ret: 'float' }), convertCtoF: m({ p: ['float'], ret: 'float' }), convertFtoC: m({ p: ['float'], ret: 'float' })
    }
  };

  /* ===================================== OneWire + DallasTemperature =============================== */
  function onewire(M, pin) { return { pin: pin, id: A.pinD(M, pin, 'OneWire'), reset: function () { return sondas(M, this).length ? 1 : 0; } }; }
  function sondas(M, ow) {
    if (!ow.id || !M.puerto.enRed) return [];
    return M.puerto.enRed(ow.id).filter(function (x) { return /^ds18b20/.test(x.tipo) && /^(DQ|DATA)$/.test(x.pin) && vivo(x); }).sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  }
  A.api.clases.OneWire = {
    tam: 4, h: 'OneWire.h', ctor: ['u8'], crear: onewire, metodos: { reset: L('u8') },
    noDisponible: { search: 'OneWire.search() a mano no está disponible: usa la librería DallasTemperature (sensors.getDeviceCount(), getTempCByIndex(i)).', write: 'OneWire.write() a mano no está disponible: usa DallasTemperature.', read: 'OneWire.read() a mano no está disponible: usa DallasTemperature.', select: 'OneWire.select() a mano no está disponible: usa DallasTemperature.' }
  };
  function dallas(M, ow) {
    var o = { ow: ow, bits: 12, esperar: true, temps: [], listo: 0 };
    function lista() { return sondas(M, o.ow); }
    function conv() { return [94, 188, 375, 750][clamp(o.bits, 9, 12) - 9]; }
    o.begin = function () { o.temps = lista().map(function () { return 85; }); };   // al encender, el DS18B20 guarda 85 °C
    o.getDeviceCount = function () { return lista().length; };
    o.getDS18Count = o.getDeviceCount;
    o.requestTemperatures = function* () {
      var l = lista(), paso = 0.0625 * Math.pow(2, 12 - clamp(o.bits, 9, 12));
      o.temps = l.map(function (d) { return Math.round(clamp(valor(d, 'valor'), -55, 125) / paso) * paso; });
      o.listo = M.ahoraV() + conv();
      if (o.esperar) yield* M.esperar(conv());
    };
    o.requestTemperaturesByIndex = function* () { yield* o.requestTemperatures(); };
    o.isConversionComplete = function () { return M.ahoraV() >= o.listo ? 1 : 0; };
    o.getTempCByIndex = function (i) {
      var l = lista();
      if (!l.length && M.puerto.enRed) M.avisar('sugerencia', 'No encontré el DS18B20', 'Conecta el pin de datos del DS18B20 al pin ' + A.nombrePin(M, o.ow.id || '') + ' (el de OneWire), con una resistencia de 4.7 kΩ entre datos y VCC.');
      if (i >= l.length) return -127;
      if (M.ahoraV() < o.listo) return 85;
      return Math.fround(o.temps[i] != null ? o.temps[i] : 85);
    };
    o.getTempFByIndex = function (i) { var c = o.getTempCByIndex(i); return c === -127 ? -196.6 : Math.fround(c * 1.8 + 32); };
    o.setResolution = function (b) { o.bits = clamp(b, 9, 12); };
    o.getResolution = function () { return o.bits; };
    o.setWaitForConversion = function (b) { o.esperar = !!b; };
    o.getWaitForConversion = function () { return o.esperar ? 1 : 0; };
    o.isParasitePowerMode = function () { return 0; };
    return o;
  }
  A.api.clases.DallasTemperature = {
    tam: 12, h: 'DallasTemperature.h', ctor: ['&OneWire'], crear: dallas,
    metodos: {
      begin: m(V0), getDeviceCount: L('u8'), getDS18Count: L('u8'), requestTemperatures: m({ p: [], ret: 'void', gen: true }), requestTemperaturesByIndex: m({ p: ['u8'], ret: 'void', gen: true }),
      isConversionComplete: L('bool'), getTempCByIndex: m({ p: ['u8'], ret: 'float' }), getTempFByIndex: m({ p: ['u8'], ret: 'float' }), setResolution: m({ p: ['u8'], ret: 'void' }),
      getResolution: L('u8'), setWaitForConversion: m({ p: ['bool'], ret: 'void' }), getWaitForConversion: L('bool'), isParasitePowerMode: L('bool')
    }
  };

  /* ================================================ HX711 ========================================== */
  function hx711(M) {
    var o = { dt: null, sck: null, ganancia: 128, offset: 0, escala: 1, listo: 0, dev: undefined };
    function dispositivo() {
      if (o.dev === undefined) o.dev = o.dt ? A.buscar(M, { pin: o.dt, pinDev: /^DT$/, tipos: /^hx711$/, nombre: 'el HX711', ayuda: 'Conecta DT del HX711 al pin de datos del código y SCK al pin de reloj.' }) : false;
      return o.dev;
    }
    function crudo() {
      var dev = dispositivo(); if (!dev || !vivo(dev)) return 0;
      var g = 0;
      (dev.red ? dev.red('A+') : []).forEach(function (x) { if (x.tipo === 'celda-carga') g += x.pin === 'A+' ? valor(x, 'valor') : -valor(x, 'valor'); });
      var k = o.ganancia === 128 ? 420 : (o.ganancia === 64 ? 210 : 105);   // ≈ cuentas por gramo de una celda de 5 kg
      return Math.round(8000 + g * k + ((M.azar() % 41) - 20));
    }
    function* esperarListo() {
      var dev = dispositivo();
      if (!dev) { M.avisar('sugerencia', 'El HX711 no responde', 'scale.read() espera a que el HX711 tenga un dato: revisa DT, SCK y su alimentación.'); yield* M.esperar(100); return false; }
      var t = M.ahoraV(); if (t < o.listo) yield* M.esperar(o.listo - t);
      o.listo = M.ahoraV() + 100;   // 10 lecturas por segundo
      return true;
    }
    o.begin = function (dt, sck, g) { o.dt = A.pinD(M, dt, 'scale.begin'); o.sck = A.pinD(M, sck, 'scale.begin'); o.dev = undefined; salida(M, o.sck); if (g) o.set_gain(g); var d = dispositivo(); if (d) A.revisarPin(M, d, 'SCK', o.sck, 'HX711'); };
    o.is_ready = function () { var d = dispositivo(); return d && vivo(d) && M.ahoraV() >= o.listo ? 1 : 0; };
    o.wait_ready = function* () { yield* esperarListo(); };
    o.set_gain = function (g) { o.ganancia = g === 64 ? 64 : (g === 32 ? 32 : 128); };
    o.read = function* () { var ok = yield* esperarListo(); return ok ? crudo() : 0; };
    o.read_average = function* (n) { n = n || 10; var s = 0; for (var i = 0; i < n; i++) { var ok = yield* esperarListo(); s += ok ? crudo() : 0; } return Math.trunc(s / n); };
    o.get_value = function* (n) { var v = yield* o.read_average(n || 1); return v - o.offset; };
    o.get_units = function* (n) { var v = yield* o.get_value(n || 1); return Math.fround(v / o.escala); };
    o.tare = function* (n) { o.offset = yield* o.read_average(n || 10); };
    o.set_scale = function (s) { o.escala = s === undefined ? 1 : (s || 1); };
    o.get_scale = function () { return Math.fround(o.escala); };
    o.set_offset = function (v) { o.offset = v; };
    o.get_offset = function () { return o.offset; };
    o.power_down = o.power_up = function () { };
    return o;
  }
  A.api.clases.HX711 = {
    tam: 16, h: 'HX711.h', ctor: [], crear: hx711,
    metodos: {
      begin: m({ p: ['u8', 'u8', 'u8?'], ret: 'void' }), is_ready: L('bool'), wait_ready: m({ p: ['ulong?'], ret: 'void', gen: true }), set_gain: m({ p: ['u8'], ret: 'void' }),
      read: m({ p: [], ret: 'long', gen: true }), read_average: m({ p: ['u8?'], ret: 'long', gen: true }), get_value: m({ p: ['u8?'], ret: 'double', gen: true }),
      get_units: m({ p: ['u8?'], ret: 'float', gen: true }), tare: m({ p: ['u8?'], ret: 'void', gen: true }), set_scale: m({ p: ['float?'], ret: 'void' }), get_scale: L('float'),
      set_offset: m({ p: ['long'], ret: 'void' }), get_offset: L('long'), power_down: m(V0), power_up: m(V0)
    }
  };

  /* =============================================== RTClib ========================================== */
  var MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DIAS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function fecha(M, a, ta, b, tb, c, tc, d, td, e, te, f, tf) {
    var seg;
    if (a === undefined) seg = 946684800;
    else if ((ta === 's' || ta === 'a') && (tb === 's' || tb === 'a')) {   // DateTime(F(__DATE__), F(__TIME__))
      var dd = /([A-Za-z]{3})\s+(\d+)\s+(\d{4})/.exec(H.txt(a)), hh = /(\d+):(\d+):(\d+)/.exec(H.txt(b));
      seg = dd ? deFecha(+dd[3], MESES.indexOf(dd[1]) + 1, +dd[2], hh ? +hh[1] : 0, hh ? +hh[2] : 0, hh ? +hh[3] : 0) : 946684800;
    } else if (b === undefined) seg = a >>> 0;
    else { var y = a < 100 ? a + 2000 : a; seg = deFecha(y, b, c === undefined ? 1 : c, d, e, f); }
    return objFecha(seg);
  }
  function objFecha(seg) {
    var p = partes(seg), o = { $seg: seg };
    o.year = function () { return p.y; }; o.month = function () { return p.mo; }; o.day = function () { return p.d; };
    o.hour = function () { return p.h; }; o.minute = function () { return p.mi; }; o.second = function () { return p.s; };
    o.dayOfTheWeek = function () { return p.dow; };
    o.unixtime = function () { return seg >>> 0; }; o.secondstime = function () { return (seg - 946684800) >>> 0; };
    o.twelveHour = function () { return p.h % 12 === 0 ? 12 : p.h % 12; }; o.isPM = function () { return p.h >= 12 ? 1 : 0; };
    o.isValid = function () { return p.y >= 2000 && p.y <= 2099 ? 1 : 0; };
    function dos(n) { return (n < 10 ? '0' : '') + n; }
    o.timestamp = function (op) {
      var f = p.y + '-' + dos(p.mo) + '-' + dos(p.d), h = dos(p.h) + ':' + dos(p.mi) + ':' + dos(p.s);
      return op === 1 ? h : (op === 2 ? f : f + 'T' + h);
    };
    o.toString = function (buf) {
      var s = H.txt(buf);
      s = s.replace(/YYYY/g, String(p.y)).replace(/YY/g, dos(p.y % 100)).replace(/MMM/g, MESES[p.mo - 1]).replace(/MM/g, dos(p.mo)).replace(/DDD/g, DIAS[p.dow]).replace(/DD/g, dos(p.d))
        .replace(/hh/g, dos(s.indexOf('AP') >= 0 || s.indexOf('ap') >= 0 ? o.twelveHour() : p.h)).replace(/mm/g, dos(p.mi)).replace(/ss/g, dos(p.s)).replace(/AP/g, p.h >= 12 ? 'PM' : 'AM').replace(/ap/g, p.h >= 12 ? 'pm' : 'am');
      H.escribirChars(buf, s.slice(0, buf.length - 1));
      return buf;
    };
    return o;
  }
  A.api.clases.DateTime = {
    tam: 6, h: 'RTClib.h', valor: true, ctor: ['$any?', '$any?', '$any?', '$any?', '$any?', '$any?'], crear: fecha,
    metodos: {
      year: L('u16'), month: L('u8'), day: L('u8'), hour: L('u8'), minute: L('u8'), second: L('u8'), dayOfTheWeek: L('u8'),
      unixtime: L('ulong'), secondstime: L('ulong'), twelveHour: L('u8'), isPM: L('u8'), isValid: L('bool'),
      timestamp: m({ p: ['int?'], ret: 'String' }), toString: m({ p: ['$arr'], ret: 'cstr' })
    }
  };
  function rtc(nombre, tipos) {
    return function (M) {
      var o = { dev: null, inicio: false, t0: 0, base: 946684800 };
      function dev() {
        if (!o.inicio) M.avisar('sugerencia', 'Falta rtc.begin()', 'Escribe rtc.begin() en setup() antes de leer la hora.');
        return o.dev;
      }
      o.begin = function () {
        o.inicio = true;
        if (nombre === 'RTC_Millis') return 1;
        var w2 = elWire(M); if (!w2.ok) w2.begin();
        o.dev = A.buscar(M, { bus: 'i2c', dir: tipos === /^rtc-pcf8563$/ ? 0x51 : (/pcf/.test(nombre.toLowerCase()) ? 0x51 : 0x68), tipos: tipos, nombre: 'el reloj ' + nombre.replace('RTC_', ''), sda: w2.sda, scl: w2.scl }) || null;
        if (o.dev && !vivo(o.dev)) o.dev = null;
        return o.dev ? 1 : 0;
      };
      o.now = function () {
        if (nombre === 'RTC_Millis') return objFecha(o.base + Math.floor((M.ahoraV() - o.t0) / 1000));
        var d = dev(); M.tv += 0.8;
        return objFecha(d ? rtcSeg(d) : 946684800 + 165 * 86400 + 6 * 3600 + 28 * 60 + 15);   // sin reloj, la librería lee basura
      };
      o.adjust = function (f) {
        if (nombre === 'RTC_Millis') { o.base = f.$seg; o.t0 = M.ahoraV(); return; }
        var d = dev(); if (d) rtcAjustar(d, f.$seg);
      };
      o.lostPower = function () { var d = dev(); return d ? (d.props.rtcAjustado ? 0 : 1) : 1; };
      o.isrunning = function () { var d = dev(); return d && d.props.rtcAjustado ? 1 : 0; };
      o.start = function () { };
      o.getTemperature = function () { var d = dev(); return d ? Math.fround(25) : 0; };
      return o;
    };
  }
  var METODOS_RTC = { begin: m({ p: ['&TwoWire?'], ret: 'bool' }), now: L('obj:DateTime'), adjust: m({ p: ['obj:DateTime'], ret: 'void' }), lostPower: L('bool'), isrunning: L('bool'), start: m(V0), getTemperature: L('float') };
  [['RTC_DS1307', /^rtc-ds1307$/], ['RTC_DS3231', /^(rtc-ds3231|ds3231-chip)$/], ['RTC_PCF8563', /^rtc-pcf8563$/], ['RTC_Millis', /^$/]].forEach(function (x) {
    A.api.clases[x[0]] = { tam: 4, h: 'RTClib.h', ctor: [], crear: rtc(x[0], x[1]), metodos: METODOS_RTC };
  });

  /* ======================================== SENSORES I2C (Adafruit…) =============================== */
  // Tipos que llenan las librerías "unificadas" de Adafruit (sensors_event_t). Sin unión: cada campo aparte.
  var CODIGO_SENSOR = 'typedef struct { float x; float y; float z; float roll; float pitch; float heading; } sensors_vec_t;' +
    'typedef struct { int32_t version; int32_t sensor_id; int32_t type; int32_t timestamp; sensors_vec_t acceleration; sensors_vec_t magnetic; sensors_vec_t orientation;' +
    ' sensors_vec_t gyro; float temperature; float distance; float light; float pressure; float relative_humidity; float current; float voltage; } sensors_event_t;';
  var G = 9.80665;
  function evento(ev, M) { if (ev) ev.c_timestamp = Math.floor(M.ahoraV()) | 0; return ev; }

  /** Clase de sensor I2C: begin(dir) busca la pieza; luego cada método lee sus valores. */
  function claseI2C(c) {
    return {
      tam: c.tam || 20, h: c.h, ctor: c.ctor || [], constantes: c.constantes, metodos: c.metodos, noDisponible: c.noDisponible,
      crear: function (M) {
        var o = { dev: null, inicio: false, dirCtor: arguments[1] };
        o.$buscar = function (dir) {
          var w2 = elWire(M); if (!w2.ok) w2.begin();
          o.inicio = true; M.tv += 2;
          var d = A.buscar(M, { bus: 'i2c', dir: dir == null ? c.dir : dir, tipos: c.tipos, nombre: c.nombre, sda: w2.sda, scl: w2.scl });
          o.dev = d && vivo(d) ? d : null;
          return o.dev ? 1 : 0;
        };
        o.$v = function (k, sin) {
          if (!o.inicio) M.avisar('sugerencia', 'Falta begin() del sensor', 'Llama ' + c.objeto + '.begin() en setup() (y revisa que devuelva true) antes de leerlo.');
          if (!o.dev || !vivo(o.dev)) return sin === undefined ? NaN : sin;
          M.tv += 0.5;
          return valor(o.dev, k);
        };
        c.crear(o, M);
        return o;
      }
    };
  }
  var BEGIN = m({ p: ['$num?', '&TwoWire?'], ret: 'bool' });
  function alt(pa, mar) { return 44330 * (1 - Math.pow(pa / 100 / mar, 0.1903)); }

  A.api.clases.Adafruit_MPU6050 = claseI2C({
    h: 'Adafruit_MPU6050.h', tipos: /^mpu6050$/, dir: 0x68, nombre: 'el MPU6050', objeto: 'mpu',
    metodos: { begin: BEGIN, getEvent: m({ p: ['*sensors_event_t', '*sensors_event_t', '*sensors_event_t'], ret: 'bool' }),
      setAccelerometerRange: m({ p: ['int'], ret: 'void' }), setGyroRange: m({ p: ['int'], ret: 'void' }), setFilterBandwidth: m({ p: ['int'], ret: 'void' }),
      getAccelerometerRange: L('int'), getGyroRange: L('int') },
    crear: function (o, M) {
      o.begin = function (dir) { return o.$buscar(dir); };
      o.getEvent = function (a, g, t) {
        var ok = o.dev && vivo(o.dev);
        ['x', 'y', 'z'].forEach(function (k) {
          a.c_acceleration['c_' + k] = Math.fround(ok ? o.$v('a' + k) * G : NaN);
          g.c_gyro['c_' + k] = Math.fround(ok ? o.$v('g' + k) * Math.PI / 180 : NaN);
        });
        t.c_temperature = Math.fround(ok ? o.$v('temp') : NaN);
        evento(a, M); evento(g, M); evento(t, M);
        return ok ? 1 : 0;
      };
      o.setAccelerometerRange = o.setGyroRange = o.setFilterBandwidth = function () { };
      o.getAccelerometerRange = o.getGyroRange = function () { return 0; };
    }
  });
  A.api.clases.Adafruit_BMP280 = claseI2C({
    h: 'Adafruit_BMP280.h', tipos: /^bmp280$/, dir: 0x77, nombre: 'el BMP280', objeto: 'bmp',
    metodos: { begin: m({ p: ['$num?', '$num?'], ret: 'bool' }), readTemperature: L('float'), readPressure: L('float'), readAltitude: m({ p: ['float?'], ret: 'float' }), setSampling: m({ p: ['int?', 'int?', 'int?', 'int?', 'int?'], ret: 'void' }) },
    crear: function (o) {
      o.begin = function (dir) { return o.$buscar(dir); };
      o.readTemperature = function () { return Math.fround(o.$v('temp')); };
      o.readPressure = function () { return Math.fround(o.$v('valor') * 100); };
      o.readAltitude = function (mar) { return Math.fround(alt(o.$v('valor') * 100, mar || 1013.25)); };
      o.setSampling = function () { };
    }
  });
  A.api.clases.Adafruit_BME280 = claseI2C({
    h: 'Adafruit_BME280.h', tipos: /^bme280$/, dir: 0x77, nombre: 'el BME280', objeto: 'bme',
    metodos: { begin: BEGIN, readTemperature: L('float'), readPressure: L('float'), readHumidity: L('float'), readAltitude: m({ p: ['float'], ret: 'float' }) },
    crear: function (o) {
      o.begin = function (dir) { return o.$buscar(dir); };
      o.readTemperature = function () { return Math.fround(o.$v('temp')); };
      o.readPressure = function () { return Math.fround(o.$v('valor') * 100); };
      o.readHumidity = function () { return Math.fround(o.$v('humedad')); };
      o.readAltitude = function (mar) { return Math.fround(alt(o.$v('valor') * 100, mar || 1013.25)); };
    }
  });
  A.api.clases.Adafruit_BMP085 = claseI2C({
    h: 'Adafruit_BMP085.h', tipos: /^bmp180$/, dir: 0x77, nombre: 'el BMP180', objeto: 'bmp',
    metodos: { begin: m({ p: ['u8?', '&TwoWire?'], ret: 'bool' }), readTemperature: L('float'), readPressure: L('long'), readAltitude: m({ p: ['float?'], ret: 'float' }), readSealevelPressure: m({ p: ['float?'], ret: 'long' }) },
    crear: function (o) {
      o.begin = function () { return o.$buscar(0x77); };
      o.readTemperature = function () { return Math.fround(o.$v('temp')); };
      o.readPressure = function () { return Math.round(o.$v('valor', 0) * 100); };
      o.readAltitude = function (mar) { return Math.fround(alt(o.$v('valor') * 100, (mar || 101325) / 100)); };
      o.readSealevelPressure = function (a) { return Math.round(o.$v('valor', 0) * 100 / Math.pow(1 - (a || 0) / 44330, 5.255)); };
    }
  });
  A.api.clases.BH1750 = claseI2C({
    h: 'BH1750.h', tipos: /^bh1750$/, dir: 0x23, nombre: 'el BH1750', objeto: 'lightMeter', ctor: ['u8?'],
    constantes: { CONTINUOUS_HIGH_RES_MODE: 0x10, CONTINUOUS_HIGH_RES_MODE_2: 0x11, CONTINUOUS_LOW_RES_MODE: 0x13, ONE_TIME_HIGH_RES_MODE: 0x20, ONE_TIME_HIGH_RES_MODE_2: 0x21, ONE_TIME_LOW_RES_MODE: 0x23 },
    metodos: { begin: m({ p: ['int?', '$num?', '&TwoWire?'], ret: 'bool' }), readLightLevel: L('float'), configure: m({ p: ['int'], ret: 'bool' }), measurementReady: m({ p: ['bool?'], ret: 'bool' }) },
    crear: function (o) {
      o.begin = function (modo, dir) { return o.$buscar(dir != null ? dir : (o.dirCtor != null ? o.dirCtor : 0x23)); };
      o.readLightLevel = function () { var v = o.$v('valor', -2); return Math.fround(v < 0 ? v : Math.round(clamp(v, 0, 54612) * 1.2) / 1.2); };
      o.configure = function () { return 1; };
      o.measurementReady = function () { return 1; };
    }
  });
  A.api.clases.Adafruit_SHT31 = claseI2C({
    h: 'Adafruit_SHT31.h', tipos: /^sht31$/, dir: 0x44, nombre: 'el SHT31', objeto: 'sht31',
    metodos: { begin: m({ p: ['u8?'], ret: 'bool' }), readTemperature: L('float'), readHumidity: L('float'), heater: m({ p: ['bool'], ret: 'void' }), isHeaterEnabled: L('bool') },
    crear: function (o) {
      o.begin = function (dir) { return o.$buscar(dir == null ? 0x44 : dir); };
      o.readTemperature = function () { return Math.fround(o.$v('valor')); };
      o.readHumidity = function () { return Math.fround(o.$v('humedad')); };
      o.heater = function () { }; o.isHeaterEnabled = function () { return 0; };
    }
  });
  A.api.clases.Adafruit_AHTX0 = claseI2C({
    h: 'Adafruit_AHTX0.h', tipos: /^aht10$/, dir: 0x38, nombre: 'el AHT10', objeto: 'aht',
    metodos: { begin: BEGIN, getEvent: m({ p: ['*sensors_event_t', '*sensors_event_t'], ret: 'bool' }) },
    crear: function (o, M) {
      o.begin = function (dir) { return o.$buscar(dir == null ? 0x38 : dir); };
      o.getEvent = function (h, t) { h.c_relative_humidity = Math.fround(o.$v('humedad')); t.c_temperature = Math.fround(o.$v('valor')); evento(h, M); evento(t, M); return o.dev ? 1 : 0; };
    }
  });
  A.api.clases.Adafruit_VL53L0X = claseI2C({
    h: 'Adafruit_VL53L0X.h', tipos: /^vl53l0x$/, dir: 0x29, nombre: 'el VL53L0X', objeto: 'lox',
    metodos: { begin: m({ p: ['$num?', 'bool?', '&TwoWire?'], ret: 'bool' }), rangingTest: m({ p: ['*VL53L0X_RangingMeasurementData_t', 'bool?'], ret: 'void' }), readRange: L('u16'), readRangeStatus: L('u8') },
    crear: function (o, M) {
      function mm() { return o.$v('valor', 0) * 10; }
      o.begin = function (dir) { return o.$buscar(dir == null ? 0x29 : dir); };
      o.rangingTest = function (r) { var d = mm(); M.tv += 30; r.c_RangeMilliMeter = d > 2000 || !o.dev ? 8190 : Math.round(d); r.c_RangeStatus = d > 2000 || !o.dev ? 4 : 0; };
      o.readRange = function () { var d = mm(); M.tv += 30; return d > 2000 ? 8190 : Math.round(d); };
      o.readRangeStatus = function () { return mm() > 2000 ? 4 : 0; };
    }
  });
  A.api.clases.VL53L1X = claseI2C({
    h: 'VL53L1X.h', tipos: /^vl53l1x$/, dir: 0x29, nombre: 'el VL53L1X', objeto: 'sensor', constantes: { Short: 0, Medium: 1, Long: 2 },
    metodos: { init: m({ p: ['bool?'], ret: 'bool' }), setTimeout: m({ p: ['u16'], ret: 'void' }), startContinuous: m({ p: ['ulong'], ret: 'void' }), stopContinuous: m(V0), read: m({ p: ['bool?'], ret: 'u16' }), readSingle: m({ p: ['bool?'], ret: 'u16' }),
      setDistanceMode: m({ p: ['int'], ret: 'bool' }), setMeasurementTimingBudget: m({ p: ['ulong'], ret: 'bool' }), timeoutOccurred: L('bool'), setAddress: m({ p: ['u8'], ret: 'void' }) },
    crear: function (o, M) {
      o.init = function () { return o.$buscar(0x29); };
      o.read = o.readSingle = function () { M.tv += 50; return Math.round(o.$v('valor', 0) * 10); };
      o.setTimeout = o.startContinuous = o.stopContinuous = o.setAddress = function () { };
      o.setDistanceMode = o.setMeasurementTimingBudget = function () { return 1; };
      o.timeoutOccurred = function () { return o.dev ? 0 : 1; };
    }
  });
  function corriente(o, pmas, pmenos) {
    var d = o.dev; if (!d || !d.volt) return { bus: 0, shunt: 0 };
    var vm = d.volt(pmas), vn = d.volt(pmenos), g = d.volt('GND');
    return { bus: vn - g, shunt: vm - vn };
  }
  function claseINA(nombre, tipos, pm, pn, h, metodos, extra) {
    return claseI2C({
      h: h, tipos: tipos, dir: 0x40, nombre: nombre, objeto: 'ina', ctor: ['u8?', '&TwoWire?'], metodos: metodos,
      crear: function (o) {
        o.begin = function () { return o.$buscar(o.dirCtor != null ? o.dirCtor : 0x40); };
        o.$c = function () { o.$v('x'); return corriente(o, pm, pn); };
        extra(o);
      }
    });
  }
  A.api.clases.Adafruit_INA219 = claseINA('el INA219', /^ina219$/, 'VIN+', 'VIN-', 'Adafruit_INA219.h',
    { begin: m({ p: ['&TwoWire?'], ret: 'bool' }), getBusVoltage_V: L('float'), getShuntVoltage_mV: L('float'), getCurrent_mA: L('float'), getPower_mW: L('float'),
      setCalibration_32V_2A: m(V0), setCalibration_32V_1A: m(V0), setCalibration_16V_400mA: m(V0) },
    function (o) {
      o.getBusVoltage_V = function () { return Math.fround(o.$c().bus); };
      o.getShuntVoltage_mV = function () { return Math.fround(o.$c().shunt * 1000); };
      o.getCurrent_mA = function () { return Math.fround(o.$c().shunt / 0.1 * 1000); };
      o.getPower_mW = function () { var c = o.$c(); return Math.fround(Math.abs(c.bus * c.shunt / 0.1 * 1000)); };
      o.setCalibration_32V_2A = o.setCalibration_32V_1A = o.setCalibration_16V_400mA = function () { };
    });
  A.api.clases.INA226 = claseINA('el INA226', /^ina226$/, 'IN+', 'IN-', 'INA226.h',
    { begin: L('bool'), isConnected: L('bool'), getBusVoltage: L('float'), getShuntVoltage_mV: L('float'), getCurrent_mA: L('float'), getPower_mW: L('float'), setMaxCurrentShunt: m({ p: ['float?', 'float?', 'bool?'], ret: 'int' }) },
    function (o) {
      o.isConnected = function () { return o.dev ? 1 : 0; };
      o.getBusVoltage = function () { return Math.fround(o.$c().bus); };
      o.getShuntVoltage_mV = function () { return Math.fround(o.$c().shunt * 1000); };
      o.getCurrent_mA = function () { return Math.fround(o.$c().shunt / 0.1 * 1000); };
      o.getPower_mW = function () { var c = o.$c(); return Math.fround(Math.abs(c.bus * c.shunt / 0.1 * 1000)); };
      o.setMaxCurrentShunt = function () { return 0; };
    });
  A.api.clases.Adafruit_MLX90614 = claseI2C({
    h: 'Adafruit_MLX90614.h', tipos: /^mlx90614$/, dir: 0x5A, nombre: 'el MLX90614', objeto: 'mlx',
    metodos: { begin: m({ p: ['u8?', '&TwoWire?'], ret: 'bool' }), readObjectTempC: L('double'), readAmbientTempC: L('double'), readObjectTempF: L('double'), readAmbientTempF: L('double') },
    crear: function (o) {
      o.begin = function (dir) { return o.$buscar(dir == null ? 0x5A : dir); };
      o.readObjectTempC = function () { return o.$v('valor'); };
      o.readAmbientTempC = function () { return o.$v('amb'); };
      o.readObjectTempF = function () { return o.$v('valor') * 1.8 + 32; };
      o.readAmbientTempF = function () { return o.$v('amb') * 1.8 + 32; };
    }
  });
  A.api.clases.Adafruit_HMC5883_Unified = claseI2C({
    h: 'Adafruit_HMC5883_U.h', tipos: /^hmc5883l$/, dir: 0x1E, nombre: 'el HMC5883L', objeto: 'mag', ctor: ['long?'],
    metodos: { begin: L('bool'), getEvent: m({ p: ['*sensors_event_t'], ret: 'bool' }), setMagGain: m({ p: ['int'], ret: 'void' }) },
    crear: function (o, M) {
      o.begin = function () { return o.$buscar(0x1E); };
      o.getEvent = function (e) { var r = o.$v('rumbo') * Math.PI / 180; e.c_magnetic.c_x = Math.fround(30 * Math.cos(r)); e.c_magnetic.c_y = Math.fround(30 * Math.sin(r)); e.c_magnetic.c_z = Math.fround(-40); evento(e, M); return o.dev ? 1 : 0; };
      o.setMagGain = function () { };
    }
  });
  A.api.clases.QMC5883LCompass = claseI2C({
    h: 'QMC5883LCompass.h', tipos: /^qmc5883l$/, dir: 0x0D, nombre: 'el QMC5883L', objeto: 'compass',
    metodos: { init: m(V0), read: m(V0), getX: L('int'), getY: L('int'), getZ: L('int'), getAzimuth: L('int'), setCalibration: m({ p: ['int', 'int', 'int', 'int', 'int', 'int'], ret: 'void' }), setADDR: m({ p: ['u8'], ret: 'void' }) },
    crear: function (o) {
      var r = 0;
      o.init = function () { o.$buscar(0x0D); };
      o.read = function () { r = o.$v('rumbo', 0) * Math.PI / 180; };
      o.getX = function () { return o.dev ? Math.round(1000 * Math.cos(r)) : 0; };
      o.getY = function () { return o.dev ? Math.round(1000 * Math.sin(r)) : 0; };
      o.getZ = function () { return o.dev ? -800 : 0; };
      o.getAzimuth = function () { var a = Math.trunc(Math.atan2(o.getY(), o.getX()) * 180 / Math.PI); return a < 0 ? 360 + a : a; };
      o.setCalibration = o.setADDR = function () { };
    }
  });
  A.api.clases.Adafruit_ADXL345_Unified = claseI2C({
    h: 'Adafruit_ADXL345_U.h', tipos: /^adxl345$/, dir: 0x53, nombre: 'el ADXL345', objeto: 'accel', ctor: ['long?'],
    metodos: { begin: m({ p: ['u8?'], ret: 'bool' }), getEvent: m({ p: ['*sensors_event_t'], ret: 'bool' }), setRange: m({ p: ['int'], ret: 'void' }), getX: L('int'), getY: L('int'), getZ: L('int') },
    crear: function (o, M) {
      o.begin = function (dir) { return o.$buscar(dir == null ? 0x53 : dir); };
      o.getEvent = function (e) { ['x', 'y', 'z'].forEach(function (k) { e.c_acceleration['c_' + k] = Math.fround(o.$v('a' + k) * G); }); evento(e, M); return o.dev ? 1 : 0; };
      o.setRange = function () { };
      o.getX = function () { return Math.round(o.$v('ax', 0) * 256); }; o.getY = function () { return Math.round(o.$v('ay', 0) * 256); }; o.getZ = function () { return Math.round(o.$v('az', 0) * 256); };
    }
  });
  A.api.clases.AS5600 = claseI2C({
    h: 'AS5600.h', tipos: /^as5600$/, dir: 0x36, nombre: 'el AS5600', objeto: 'as5600', ctor: ['&TwoWire?'],
    metodos: { begin: m({ p: ['$num?', '$num?'], ret: 'bool' }), isConnected: L('bool'), readAngle: L('u16'), rawAngle: L('u16'), detectMagnet: L('bool'), setDirection: m({ p: ['u8?'], ret: 'void' }) },
    crear: function (o) {
      o.begin = function () { return o.$buscar(0x36); };
      o.isConnected = o.detectMagnet = function () { return o.dev ? 1 : 0; };
      o.readAngle = o.rawAngle = function () { return Math.round(((o.$v('valor', 0) % 360) + 360) % 360 / 360 * 4096) & 4095; };
      o.setDirection = function () { };
    }
  });

  /* --------------------------------------- termopares (SPI simple) --------------------------------- */
  function termopar(nombreH, tipos, pinesDev, nombre) {
    return {
      tam: 6, h: nombreH, ctor: ['int', 'int', 'int'],
      crear: function (M, a, b, c) {
        // MAX6675(SCK, CS, SO) · Adafruit_MAX31855(CLK, CS, DO)
        var cs = A.pinD(M, b, nombre), o = { listo: 0, ult: NaN };
        [a, b].forEach(function (p) { var id = A.pinD(M, p, nombre); salida(M, id); });
        function leer() {
          var dev = A.buscar(M, { pin: cs, pinDev: /^CS$/, tipos: tipos, nombre: 'el ' + nombre, ayuda: 'Conecta CS del módulo al pin del medio de ' + nombre + '(…), y ' + pinesDev + '.' });
          M.tv += 0.1;
          if (!dev || !vivo(dev)) return NaN;
          if (M.ahoraV() < o.listo) return o.ult;   // convierte cada 220 ms
          o.listo = M.ahoraV() + 220;
          o.ult = Math.round(valor(dev, 'valor') * 4) / 4;
          return o.ult;
        }
        o.begin = function () { return 1; };
        o.readCelsius = function () { return Math.fround(leer()); };
        o.readFahrenheit = function () { return Math.fround(leer() * 1.8 + 32); };
        o.readInternal = function () { return Math.fround(25); };
        o.readError = function () { return isNaN(leer()) ? 1 : 0; };
        return o;
      },
      metodos: { begin: L('bool'), readCelsius: L('double'), readFahrenheit: L('double'), readInternal: L('double'), readError: L('u8') }
    };
  }
  A.api.clases.MAX6675 = termopar('max6675.h', /^max6675$/, 'su SCK y SO a los otros dos pines', 'MAX6675');
  A.api.clases.Adafruit_MAX31855 = termopar('Adafruit_MAX31855.h', /^max31855$/, 'su CLK y DO a los otros dos pines', 'MAX31855');

  /* ---------------------------------- MCP3008 (ADC por SPI, con su chip) --------------------------- */
  A.api.clases.Adafruit_MCP3008 = {
    tam: 8, h: 'Adafruit_MCP3008.h', ctor: [],
    crear: function (M) {
      var o = { cs: null, sck: null, mosi: null, miso: null };
      o.begin = function (a, b, c, d) {
        if (b === undefined) { o.cs = A.pinD(M, a === undefined ? 10 : a, 'adc.begin'); o.sck = pinCon(M, 'SCK'); o.mosi = pinCon(M, 'MOSI'); o.miso = pinCon(M, 'MISO'); }
        else { o.sck = A.pinD(M, a, 'adc.begin'); o.mosi = A.pinD(M, b, 'adc.begin'); o.miso = A.pinD(M, c, 'adc.begin'); o.cs = A.pinD(M, d, 'adc.begin'); }
        [o.cs, o.sck, o.mosi].forEach(function (id) { salida(M, id); });
        M.ponerNivel(o.cs, 1); M.ponerNivel(o.sck, 0);
        return 1;
      };
      function byte(b) {
        var r = 0;
        for (var i = 7; i >= 0; i--) { M.ponerNivel(o.mosi, (b >> i) & 1); if (M.nivelPin(o.miso)) r |= 1 << i; M.ponerNivel(o.sck, 1); M.ponerNivel(o.sck, 0); }
        return r;
      }
      o.readADC = function (ch) {
        if (!o.cs) { M.avisar('advertencia', 'Falta adc.begin()', 'Escribe adc.begin(CS) en setup() antes de readADC().'); return 0; }
        if (ch < 0 || ch > 7) return -1;
        M.ponerNivel(o.cs, 0);
        byte(1); var hi = byte((8 + ch) << 4), lo = byte(0);
        M.ponerNivel(o.cs, 1);
        return ((hi & 3) << 8) | lo;
      };
      return o;
    },
    metodos: { begin: m({ p: ['u8?', 'u8?', 'u8?', 'u8?'], ret: 'bool' }), readADC: m({ p: ['u8'], ret: 'int' }) }
  };

  /* =============================================== .h ============================================== */
  var lib = A.librerias;
  lib['Wire.h'] = { objetos: ['Wire'] };
  lib['SPI.h'] = { objetos: ['SPI'], clases: ['SPISettings'], macros: '#define SPI_MODE0 0x00\n#define SPI_MODE1 0x01\n#define SPI_MODE2 0x02\n#define SPI_MODE3 0x03\n#define SPI_CLOCK_DIV2 0\n#define SPI_CLOCK_DIV4 1\n#define SPI_CLOCK_DIV8 2\n#define SPI_CLOCK_DIV16 3\n#define SPI_CLOCK_DIV32 4\n#define SPI_CLOCK_DIV64 5\n#define SPI_CLOCK_DIV128 6' };
  lib['DHT.h'] = { clases: ['DHT'], macros: '#define DHT11 11\n#define DHT12 12\n#define DHT21 21\n#define DHT22 22\n#define AM2301 21' };
  lib['DHT_U.h'] = { clases: ['DHT'], incluye: ['DHT.h'] };
  lib['OneWire.h'] = { clases: ['OneWire'] };
  lib['DallasTemperature.h'] = { clases: ['DallasTemperature'], incluye: ['OneWire.h'], macros: '#define DEVICE_DISCONNECTED_C -127\n#define DEVICE_DISCONNECTED_F -196.6' };
  lib['HX711.h'] = { clases: ['HX711'] };
  lib['RTClib.h'] = { clases: ['DateTime', 'RTC_DS1307', 'RTC_DS3231', 'RTC_PCF8563', 'RTC_Millis'], incluye: ['Wire.h'] };
  lib['Adafruit_Sensor.h'] = { codigo: CODIGO_SENSOR };
  lib['Adafruit_MPU6050.h'] = { clases: ['Adafruit_MPU6050'], incluye: ['Adafruit_Sensor.h', 'Wire.h'],
    macros: ['MPU6050_RANGE_2_G 0', 'MPU6050_RANGE_4_G 1', 'MPU6050_RANGE_8_G 2', 'MPU6050_RANGE_16_G 3', 'MPU6050_RANGE_250_DEG 0', 'MPU6050_RANGE_500_DEG 1', 'MPU6050_RANGE_1000_DEG 2', 'MPU6050_RANGE_2000_DEG 3',
      'MPU6050_BAND_260_HZ 0', 'MPU6050_BAND_184_HZ 1', 'MPU6050_BAND_94_HZ 2', 'MPU6050_BAND_44_HZ 3', 'MPU6050_BAND_21_HZ 4', 'MPU6050_BAND_10_HZ 5', 'MPU6050_BAND_5_HZ 6'].map(function (x) { return '#define ' + x; }).join('\n') };
  lib['Adafruit_BMP280.h'] = { clases: ['Adafruit_BMP280'], incluye: ['Adafruit_Sensor.h', 'Wire.h'], macros: '#define BMP280_ADDRESS 0x77\n#define BMP280_ADDRESS_ALT 0x76' };
  lib['Adafruit_BME280.h'] = { clases: ['Adafruit_BME280'], incluye: ['Adafruit_Sensor.h', 'Wire.h'], macros: '#define BME280_ADDRESS 0x77\n#define BME280_ADDRESS_ALTERNATE 0x76\n#define SEALEVELPRESSURE_HPA (1013.25)' };
  lib['Adafruit_BMP085.h'] = { clases: ['Adafruit_BMP085'], incluye: ['Wire.h'] };
  lib['BH1750.h'] = { clases: ['BH1750'], incluye: ['Wire.h'] };
  lib['Adafruit_SHT31.h'] = { clases: ['Adafruit_SHT31'], incluye: ['Wire.h'] };
  lib['Adafruit_AHTX0.h'] = { clases: ['Adafruit_AHTX0'], incluye: ['Adafruit_Sensor.h', 'Wire.h'] };
  lib['Adafruit_VL53L0X.h'] = { clases: ['Adafruit_VL53L0X'], incluye: ['Wire.h'], codigo: 'typedef struct { uint32_t TimeStamp; uint16_t RangeMilliMeter; uint8_t RangeStatus; } VL53L0X_RangingMeasurementData_t;' };
  lib['VL53L1X.h'] = { clases: ['VL53L1X'], incluye: ['Wire.h'] };
  lib['Adafruit_INA219.h'] = { clases: ['Adafruit_INA219'], incluye: ['Wire.h'] };
  lib['INA226.h'] = { clases: ['INA226'], incluye: ['Wire.h'] };
  lib['Adafruit_MLX90614.h'] = { clases: ['Adafruit_MLX90614'], incluye: ['Wire.h'] };
  lib['Adafruit_HMC5883_U.h'] = { clases: ['Adafruit_HMC5883_Unified'], incluye: ['Adafruit_Sensor.h', 'Wire.h'] };
  lib['QMC5883LCompass.h'] = { clases: ['QMC5883LCompass'], incluye: ['Wire.h'] };
  lib['Adafruit_ADXL345_U.h'] = { clases: ['Adafruit_ADXL345_Unified'], incluye: ['Adafruit_Sensor.h', 'Wire.h'], macros: '#define ADXL345_RANGE_2_G 0\n#define ADXL345_RANGE_4_G 1\n#define ADXL345_RANGE_8_G 2\n#define ADXL345_RANGE_16_G 3' };
  lib['AS5600.h'] = { clases: ['AS5600'], incluye: ['Wire.h'] };
  lib['max6675.h'] = { clases: ['MAX6675'] };
  lib['Adafruit_MAX31855.h'] = { clases: ['Adafruit_MAX31855'] };
  lib['Adafruit_MCP3008.h'] = { clases: ['Adafruit_MCP3008'], incluye: ['SPI.h'] };
})(window);
