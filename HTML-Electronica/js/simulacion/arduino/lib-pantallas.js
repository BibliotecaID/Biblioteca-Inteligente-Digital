/* =====================================================================================================
   ARDUINO · LIBRERÍAS DE PANTALLAS (Fase 3)
   -----------------------------------------------------------------------------------------------------
   LiquidCrystal_I2C y LiquidCrystal (HD44780 con createChar), TM1637Display, LedControl (MAX7219) y
   Adafruit_NeoPixel. Cada objeto busca SU pantalla en el circuito (por la dirección I2C o por los pines
   conectados) y escribe en el estado de esa pieza (rt.pantalla, rt.digitos, rt.pixeles), que dibuja
   catalogo/familias/perifericos.js. Así dos pantallas en la misma placa muestran cosas distintas.
   LedControl no escribe directo: manda los bits por sus pines como la librería real (shiftOut), y el
   MAX7219 del módulo los recibe como chip lógico (también sirve si el estudiante usa shiftOut a mano).
   Cómo agregar una librería: su clase en A.api.clases (firma de métodos + crear) y su .h en A.librerias.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino, H = A.h, F = A.api.f;
  function m(o) { return o; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  var V0 = { p: [], ret: 'void' };
  var IMPRIMIR = { p: ['$any', 'int?'], ret: 'uint' };

  /* ======================================== BUSCAR DISPOSITIVOS ==================================== */
  /** Dirección I2C de un dispositivo: la elegida en sus propiedades o la de fábrica. */
  A.dirI2C = function (dev) {
    if (dev.props && dev.props.dirI2C != null && dev.props.dirI2C !== '') return +dev.props.dirI2C;
    var l = LAB.perif && LAB.perif.I2C[dev.tipo];
    return l ? l[0] : -1;
  };
  function hex(n) { return '0x' + (n < 16 ? '0' : '') + n.toString(16).toUpperCase(); }
  A.hex = hex;

  /**
   * Busca la pieza que maneja un objeto de librería.
   * op: { tipos: /regex del id/, bus: 'i2c' (+ dir) | pin: id de la placa (+ pinDev: /pin de la pieza/),
   *       nombre: 'la pantalla LCD I2C', ayuda: 'cómo conectarla' }
   * Devuelve el dispositivo, false si no está conectado (con aviso) o null si el puerto no sabe buscar
   * (pruebas sin circuito: se usa el camino de antes).
   */
  A.buscar = function (M, op) {
    var pu = M.puerto, lista;
    if (op.bus === 'i2c') { if (!pu.enI2C) return null; lista = pu.enI2C(op.sda, op.scl); }
    else { if (!pu.enRed) return null; lista = op.pin ? pu.enRed(op.pin).filter(function (x) { return !op.pinDev || op.pinDev.test(x.pin); }) : []; }
    var cand = lista.filter(function (x) { return op.tipos.test(x.tipo); });
    if (op.bus === 'i2c' && op.dir != null) {
      var con = cand.filter(function (x) { return A.dirI2C(x) === op.dir; });
      if (!con.length) {
        if (cand.length) M.avisar('advertencia', 'Dirección I2C distinta', 'En el código ' + op.nombre + ' usa la dirección ' + hex(op.dir) + ', pero la conectada tiene la ' + hex(A.dirI2C(cand[0])) + '. Cambia la dirección en el código (o en las propiedades de la pieza). Si no sabes cuál es, corre un escáner I2C.');
        else M.avisar('sugerencia', 'No encontré ' + op.nombre, op.ayuda || 'Conecta su SDA y SCL a los pines SDA y SCL de la placa, y su VCC y GND.');
        return false;
      }
      cand = con;
    } else if (!cand.length) {
      M.avisar('sugerencia', 'No encontré ' + op.nombre, op.ayuda || 'Revisa que esté conectada a los pines que dice el código.');
      return false;
    }
    return cand[0];
  };
  /** Igual que buscar pero recuerda el resultado un rato (300 ms de la placa) para no buscar en cada print. */
  A.dispositivoDe = function (o, M, op) {
    var t = M.ahoraV();
    if (o.$dev === undefined || t - o.$t > 300 || t < o.$t) { o.$dev = A.buscar(M, op); o.$t = t; }
    return o.$dev;
  };
  /** Pines de la placa que van a un pin de la pieza: avisa si el código dice otro pin. */
  A.revisarPin = function (M, dev, pinDev, id, quien) {
    if (!dev || !dev.placa) return true;
    var l = dev.placa(pinDev);
    if (l.indexOf(id) >= 0) return true;
    M.avisar('advertencia', quien + ': el pin ' + pinDev + ' no coincide', 'El código dice que ' + pinDev + ' va al pin ' + A.nombrePin(M, id) + ', pero en el circuito ' + (l.length ? 'va al ' + l.map(function (x) { return A.nombrePin(M, x); }).join(', ') : 'no está conectado a la placa') + '.');
    return false;
  };

  /* ============================================== HD44780 ========================================== */
  // Controlador de las LCD de texto: 80 bytes de DDRAM en 2 líneas de 40 (las filas 3 y 4 son la
  // continuación de las líneas 1 y 2) y 8 caracteres propios (CGRAM). Lo usan LiquidCrystal y _I2C.
  var ROM = { 92: '¥', 126: '→', 127: '←', 223: '°', 255: '█' };
  function letra(c) {
    if (ROM[c]) return ROM[c];
    if (c >= 32 && c < 127) return String.fromCharCode(c);
    return c < 16 ? '▒' : '▯';
  }
  A.letraLCD = letra;

  function hd44780(M, cols, filas, op) {
    var o = { cols: cols || 16, filas: filas || 2, mem: [], cg: [], ac: 0, corr: 0, lista: false, visible: true, cursorOn: false, parpadeo: false,
      luz: true, paso: 1, auto: false, enCG: -1, n: 0 };
    var i;
    for (i = 0; i < 128; i++) o.mem[i] = 32;
    for (i = 0; i < 8; i++) o.cg[i] = [0, 0, 0, 0, 0, 0, 0, 0];
    function offsets() { return [0, 64, o.cols, 64 + o.cols]; }
    function pos(f, c) { var off = offsets()[f], base = off >= 64 ? 64 : 0; return base + ((off - base + c + o.corr) % 40 + 40) % 40; }
    function pintar() {
      var celdas = [], txt = [], cur = null;
      for (var f = 0; f < o.filas; f++) {
        var fila = [], s = '';
        for (var c = 0; c < o.cols; c++) {
          var k = o.visible && o.lista ? o.mem[pos(f, c)] : 32;
          fila.push(k); s += letra(k);
          if (o.visible && o.lista && (o.cursorOn || o.parpadeo) && o.enCG < 0 && pos(f, c) === o.ac) cur = { f: f, c: c, parpadeo: o.parpadeo };
        }
        celdas.push(fila); txt.push(s);
      }
      o.n++;
      op.salida({ celdas: celdas, texto: txt, cg: o.cg.map(function (x) { return x.slice(); }), luz: o.luz, cursor: cur, n: o.n, cols: o.cols, filas: o.filas });
    }
    function siguiente() {
      var base = o.ac >= 64 ? 64 : 0, p = o.ac - base + o.paso;
      if (p > 39) { base = base ? 0 : 64; p = 0; } else if (p < 0) { base = base ? 0 : 64; p = 39; }
      o.ac = base + p;
      if (o.auto) o.corr += o.paso;
    }
    var avisoUtf = false;
    function escribirByte(b) {
      if (o.enCG >= 0) {
        M.avisar('sugerencia', 'El texto se fue a los caracteres propios', 'Después de createChar() la pantalla sigue escribiendo en la memoria de caracteres propios: usa lcd.setCursor(…) o lcd.clear() antes de escribir texto (como en la placa real).');
        o.cg[(o.enCG >> 3) & 7][o.enCG & 7] = b & 31; o.enCG = (o.enCG + 1) & 63; return;
      }
      o.mem[o.ac] = b & 255; siguiente();
    }
    function escribir(s) {
      if (!o.lista) { M.avisar('advertencia', 'La pantalla LCD no se inicializó', 'Llama ' + op.ini + ' en setup() antes de escribir: sin eso la pantalla no muestra nada.'); return 0; }
      var n = 0;
      for (var k = 0; k < s.length; k++) {
        var c = s.charCodeAt(k);
        if (c > 127 && c !== 223) {
          // el código fuente está en UTF-8: un símbolo como ° o á llega como 2 bytes y la LCD muestra 2 caracteres raros
          if (!avisoUtf) { avisoUtf = true; M.avisar('sugerencia', 'La LCD no tiene «' + s[k] + '»', 'Las letras con acento y símbolos como ° no existen en la LCD: salen dos caracteres raros. Para el grado usa lcd.write(223) o lcd.print((char)223); para acentos, crea el carácter con createChar.'); }
          var u = unescape(encodeURIComponent(s[k]));
          for (var j = 0; j < u.length; j++) { escribirByte(u.charCodeAt(j)); n++; }
        } else { escribirByte(c); n++; }
      }
      M.tv += n * op.msCar;
      pintar();
      return n;
    }
    function borrar() { for (var i = 0; i < 128; i++) o.mem[i] = 32; o.ac = 0; o.corr = 0; o.enCG = -1; }
    o.iniciar = function () { o.lista = true; borrar(); o.paso = 1; o.auto = false; o.visible = true; o.cursorOn = false; o.parpadeo = false; M.tv += 50; pintar(); };
    o.clear = function () { borrar(); M.tv += 2; pintar(); };
    o.home = function () { o.ac = 0; o.corr = 0; o.enCG = -1; M.tv += 2; pintar(); };
    o.setCursor = function (c, f) { if (f >= o.filas) f = o.filas - 1; o.enCG = -1; o.ac = (offsets()[f] + c) & 127; if (o.cursorOn || o.parpadeo) pintar(); };
    o.print = function (v, tag, extra) { return escribir(v === undefined ? '' : H.aTexto(v, tag, extra, M.P.avr)); };
    o.println = function (v, tag, extra) {
      M.avisar('sugerencia', 'lcd.println() escribe símbolos raros', 'La pantalla no entiende el salto de línea: println agrega dos caracteres extraños. Usa lcd.print() y lcd.setCursor(columna, fila).');
      return escribir((v === undefined ? '' : H.aTexto(v, tag, extra, M.P.avr)) + '\r\n');
    };
    o.write = function (v, tag) { return escribir(tag === 's' || tag === 'a' ? H.txt(v) : String.fromCharCode(v & 255)); };
    o.display = function () { o.visible = true; pintar(); };
    o.noDisplay = function () { o.visible = false; pintar(); };
    o.cursor = function () { o.cursorOn = true; pintar(); };
    o.noCursor = function () { o.cursorOn = false; pintar(); };
    o.blink = function () { o.parpadeo = true; pintar(); };
    o.noBlink = function () { o.parpadeo = false; pintar(); };
    o.scrollDisplayLeft = function () { o.corr++; pintar(); };
    o.scrollDisplayRight = function () { o.corr--; pintar(); };
    o.leftToRight = function () { o.paso = 1; };
    o.rightToLeft = function () { o.paso = -1; };
    o.autoscroll = function () { o.auto = true; };
    o.noAutoscroll = function () { o.auto = false; };
    // Igual que en la placa: después de createChar lo que se escribe va a la CGRAM hasta un setCursor, clear o home
    o.createChar = function (n, datos) {
      var plano = []; (function ir(a) { for (var k = 0; k < a.length; k++) { if (Array.isArray(a[k])) ir(a[k]); else plano.push(a[k]); } })(datos);
      var c = (n & 7) << 3;
      for (var k = 0; k < 8; k++) o.cg[n & 7][k] = (plano[k] || 0) & 31;
      o.enCG = (c + 8) & 63;
      pintar();
    };
    o.luzOn = function (on) { o.luz = !!on; pintar(); };
    return o;
  }

  var METODOS_LCD = {
    clear: m(V0), home: m(V0), setCursor: m({ p: ['u8', 'u8'], ret: 'void' }), print: m(IMPRIMIR), println: m({ p: ['$any?', 'int?'], ret: 'uint' }),
    write: m({ p: ['$any'], ret: 'uint' }), display: m(V0), noDisplay: m(V0), cursor: m(V0), noCursor: m(V0), blink: m(V0), noBlink: m(V0),
    scrollDisplayLeft: m(V0), scrollDisplayRight: m(V0), leftToRight: m(V0), rightToLeft: m(V0), autoscroll: m(V0), noAutoscroll: m(V0),
    createChar: m({ p: ['u8', '$arrL'], ret: 'void' })
  };
  function copiarMetodos(o, lcd) { Object.keys(METODOS_LCD).forEach(function (k) { o[k] = lcd[k]; }); }
  function mezclar(a, b) { var o = {}; Object.keys(a).forEach(function (k) { o[k] = a[k]; }); Object.keys(b).forEach(function (k) { o[k] = b[k]; }); return o; }

  /* ------------------------------------------- LiquidCrystal_I2C ----------------------------------- */
  var LCD_I2C = /^lcd-(16x2|20x4)-i2c$/;
  function lcdI2C(M, dir, cols, filas) {
    var o = { dir: dir };
    var lcd = hd44780(M, cols, filas, {
      ini: 'lcd.init() (o lcd.begin())', msCar: 0.5,
      salida: function (est) {
        var dev = A.dispositivoDe(o, M, { bus: 'i2c', dir: o.dir, tipos: LCD_I2C, nombre: 'la pantalla LCD I2C', ayuda: 'Conecta SDA y SCL de la LCD a los pines SDA y SCL de ' + M.nombre + ', VCC a 5 V y GND a GND.' });
        if (dev === null) { M.puerto.lcd(est.texto.map(function (s) { return s.replace(/[▒▯]/g, '▒'); }), est.luz); return; }   // sin circuito (pruebas)
        if (!dev) return;
        if (dev.d && dev.d.modulo && dev.d.modulo.pantalla && (est.cols > (dev.tipo === 'lcd-20x4-i2c' ? 20 : 16) || est.filas > dev.d.modulo.pantalla.filas)) M.avisar('sugerencia', 'La LCD es más chica que en el código', 'El código dice ' + est.cols + '×' + est.filas + ' pero la pantalla conectada es ' + (dev.tipo === 'lcd-20x4-i2c' ? '20×4' : '16×2') + '.');
        dev.rt.pantalla = est;
      }
    });
    copiarMetodos(o, lcd);
    o.init = function () { lcd.iniciar(); };
    o.begin = function (c, f) { if (c) lcd.cols = c; if (f) lcd.filas = f; lcd.iniciar(); };
    o.backlight = function () { lcd.luzOn(true); };
    o.noBacklight = function () { lcd.luzOn(false); };
    o.setBacklight = function (v) { lcd.luzOn(v); };
    o.$lcd = lcd;
    return o;
  }
  A.api.clases.LiquidCrystal_I2C = {
    tam: 20, h: 'LiquidCrystal_I2C.h', ctor: ['u8', 'u8', 'u8'], crear: lcdI2C,
    metodos: mezclar(METODOS_LCD, { init: m(V0), begin: m({ p: ['u8?', 'u8?', 'u8?'], ret: 'void' }), backlight: m(V0), noBacklight: m(V0), setBacklight: m({ p: ['u8'], ret: 'void' }) })
  };

  /* ---------------------------------------------- LiquidCrystal ------------------------------------ */
  function lcdParalelo(M) {
    var args = Array.prototype.slice.call(arguments, 1).filter(function (x) { return x !== undefined; }), o = {}, n = args.length;
    // (rs, en, d4…d7) · (rs, rw, en, d4…d7) · (rs, en, d0…d7) · (rs, rw, en, d0…d7)
    var rs = args[0], rw = n === 7 || n === 11 ? args[1] : null, en = args[n === 7 || n === 11 ? 2 : 1], datos = args.slice(n === 7 || n === 11 ? 3 : 2);
    var ids = { RS: A.pinD(M, rs, 'LiquidCrystal'), E: A.pinD(M, en, 'LiquidCrystal') };
    var nombres = datos.length === 4 ? ['D4', 'D5', 'D6', 'D7'] : ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'];
    datos.forEach(function (p, k) { ids[nombres[k]] = A.pinD(M, p, 'LiquidCrystal'); });
    if (rw != null) ids.RW = A.pinD(M, rw, 'LiquidCrystal');
    Object.keys(ids).forEach(function (k) { if (ids[k]) { M.pin(ids[k]).modo = 'OUTPUT'; M.puerto.modo(ids[k], 'OUTPUT'); } });
    var revisado = null;
    var lcd = hd44780(M, 16, 2, {
      ini: 'lcd.begin(16, 2)', msCar: 0.05,
      salida: function (est) {
        var dev = A.dispositivoDe(o, M, { pin: ids.RS, pinDev: /^RS$/, tipos: /^lcd-16x2$/, nombre: 'la pantalla LCD', ayuda: 'El pin RS de la LCD debe ir al pin ' + rs + ' (el primero de LiquidCrystal lcd(…)).' });
        if (dev === null) { M.puerto.lcd(est.texto, est.luz); return; }
        if (!dev) return;
        if (revisado !== dev.id) {
          revisado = dev.id;
          var ok = true;
          Object.keys(ids).forEach(function (k) { if (k !== 'RS' && k !== 'RW' && ids[k]) ok = A.revisarPin(M, dev, k, ids[k], 'LCD') && ok; });
          dev.$malConectada = !ok;
        }
        dev.rt.pantalla = dev.$malConectada ? { celdas: [], texto: [], cg: [], luz: est.luz, n: est.n, cols: 16, filas: 2, error: true } : est;
      }
    });
    copiarMetodos(o, lcd);
    o.begin = function (c, f) { if (c) lcd.cols = c; if (f) lcd.filas = f; lcd.iniciar(); };
    o.$lcd = lcd;
    return o;
  }
  A.api.clases.LiquidCrystal = {
    tam: 20, h: 'LiquidCrystal.h', ctor: ['u8', 'u8', 'u8', 'u8', 'u8', 'u8', 'u8?', 'u8?', 'u8?', 'u8?', 'u8?'], crear: lcdParalelo,
    metodos: mezclar(METODOS_LCD, { begin: m({ p: ['u8', 'u8', 'u8?'], ret: 'void' }) })
  };

  /* ============================================== TM1637 =========================================== */
  var DIG7 = [0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F, 0x77, 0x7C, 0x39, 0x5E, 0x79, 0x71];
  function tm1637(M, clk, dio) {
    var o = { seg: [0, 0, 0, 0], brillo: 7, on: true, n: 0 };
    var idClk = A.pinD(M, clk, 'TM1637Display'), idDio = A.pinD(M, dio, 'TM1637Display'), revisado = null;
    function enviar() {
      M.tv += 0.5;   // 2 cables a ~100 kHz
      var dev = A.dispositivoDe(o, M, { pin: idClk, pinDev: /^CLK$/, tipos: /^tm1637$/, nombre: 'el display TM1637', ayuda: 'Su CLK debe ir al pin ' + clk + ' y su DIO al pin ' + dio + ' (como en TM1637Display display(CLK, DIO)).' });
      if (!dev) return;
      if (revisado !== dev.id) { revisado = dev.id; dev.$mal = !A.revisarPin(M, dev, 'DIO', idDio, 'TM1637'); }
      o.n++;
      dev.rt.digitos = { seg: dev.$mal ? [0, 0, 0, 0] : o.seg.slice(), brillo: o.brillo, on: o.on, n: o.n };
      o.ultimo = dev.rt.digitos;
    }
    o.setBrightness = function (b, on) { o.brillo = b & 7; o.on = on === undefined ? true : !!on; };   // se aplica en la siguiente escritura (como la librería)
    o.setSegments = function (arr, len, pos) {
      if (len === undefined) len = 4; if (pos === undefined) pos = 0;
      for (var k = 0; k < len && pos + k < 4; k++) o.seg[pos + k] = (arr[k] || 0) & 255;
      enviar();
    };
    o.clear = function () { o.seg = [0, 0, 0, 0]; enviar(); };
    function base(b, num, puntos, ceros, len, pos) {
      var neg = false, dig = [0, 0, 0, 0], i;
      if (len === undefined) len = 4; if (pos === undefined) pos = 0;
      if (b < 0) { b = -b; neg = true; }
      num &= 65535;
      if (num === 0 && !ceros) { for (i = 0; i < len - 1; i++) dig[i] = 0; dig[len - 1] = DIG7[0]; }
      else {
        for (i = len - 1; i >= 0; --i) {
          var d = num % b;
          dig[i] = d === 0 && num === 0 && !ceros ? 0 : DIG7[d];
          if (d === 0 && num === 0 && neg) { dig[i] = 0x40; neg = false; }
          num = Math.floor(num / b);
        }
      }
      if (puntos) for (i = 0; i < 4; i++) { dig[i] |= puntos & 0x80; puntos = (puntos << 1) & 255; }
      o.setSegments(dig, len, pos);
    }
    o.showNumberDec = function (num, ceros, len, pos) { base(num < 0 ? -10 : 10, num < 0 ? -num : num, 0, !!ceros, len, pos); };
    o.showNumberDecEx = function (num, puntos, ceros, len, pos) { base(num < 0 ? -10 : 10, num < 0 ? -num : num, puntos || 0, !!ceros, len, pos); };
    o.showNumberHexEx = function (num, puntos, ceros, len, pos) { base(16, num, puntos || 0, !!ceros, len, pos); };
    o.encodeDigit = function (d) { return DIG7[d & 15]; };
    return o;
  }
  A.api.clases.TM1637Display = {
    tam: 6, h: 'TM1637Display.h', ctor: ['u8', 'u8', 'uint?'], crear: tm1637,
    metodos: {
      setBrightness: m({ p: ['u8', 'bool?'], ret: 'void' }), setSegments: m({ p: ['$arrL', 'u8?', 'u8?'], ret: 'void' }), clear: m(V0),
      showNumberDec: m({ p: ['int', 'bool?', 'u8?', 'u8?'], ret: 'void' }), showNumberDecEx: m({ p: ['int', 'u8?', 'bool?', 'u8?', 'u8?'], ret: 'void' }),
      showNumberHexEx: m({ p: ['u16', 'u8?', 'bool?', 'u8?', 'u8?'], ret: 'void' }), encodeDigit: m({ p: ['u8'], ret: 'u8' })
    }
  };

  /* ============================================== LedControl ======================================= */
  // Igual que la librería real: cada cambio manda 16 bits por dispositivo con shiftOut y sube CS.
  var TABLA = (function () {
    var t = []; for (var i = 0; i < 128; i++) t[i] = 0;
    var hexd = [0x7E, 0x30, 0x6D, 0x79, 0x33, 0x5B, 0x5F, 0x70, 0x7F, 0x7B, 0x77, 0x1F, 0x0D, 0x3D, 0x4F, 0x47];
    for (i = 0; i < 16; i++) t[i] = hexd[i];
    for (i = 0; i < 10; i++) t[48 + i] = hexd[i];
    'ABCDEF'.split('').forEach(function (c, k) { t[c.charCodeAt(0)] = hexd[10 + k]; t[c.toLowerCase().charCodeAt(0)] = hexd[10 + k]; });
    t[72] = t[104] = 0x37; t[76] = t[108] = 0x0E; t[80] = t[112] = 0x67; t[110] = 0x15; t[111] = 0x1D;
    t[45] = 0x01; t[95] = 0x08; t[46] = 0x80; t[44] = 0x80; t[32] = 0;
    return t;
  })();
  function ledControl(M, din, clk, cs, n) {
    if (n === undefined) n = 1;
    if (n <= 0 || n > 8) n = 8;
    var o = { n: n, status: [] }, i;
    for (i = 0; i < 64; i++) o.status[i] = 0;
    [din, clk, cs].forEach(function (p) { F.pinMode.f(M, p, 1); });
    F.digitalWrite.f(M, cs, 1);
    function transferir(dir, op, dato) {
      var bytes = [], i;
      for (i = 0; i < n * 2; i++) bytes[i] = 0;
      bytes[dir * 2 + 1] = op; bytes[dir * 2] = dato & 255;
      F.digitalWrite.f(M, cs, 0);
      for (i = n * 2; i > 0; i--) F.shiftOut.f(M, din, clk, 1, bytes[i - 1]);
      F.digitalWrite.f(M, cs, 1);
    }
    function valido(d) { return d >= 0 && d < n; }
    o.getDeviceCount = function () { return n; };
    o.shutdown = function (d, b) { if (valido(d)) transferir(d, 12, b ? 0 : 1); };
    o.setScanLimit = function (d, l) { if (valido(d) && l >= 0 && l < 8) transferir(d, 11, l); };
    o.setIntensity = function (d, v) { if (valido(d) && v >= 0 && v < 16) transferir(d, 10, v); };
    o.clearDisplay = function (d) { if (!valido(d)) return; for (var i = 0; i < 8; i++) { o.status[d * 8 + i] = 0; transferir(d, i + 1, 0); } };
    o.setLed = function (d, f, c, on) {
      if (!valido(d) || f < 0 || f > 7 || c < 0 || c > 7) return;
      var v = 0x80 >> c, k = d * 8 + f;
      if (on) o.status[k] |= v; else o.status[k] &= ~v;
      transferir(d, f + 1, o.status[k]);
    };
    o.setRow = function (d, f, v) { if (!valido(d) || f < 0 || f > 7) return; o.status[d * 8 + f] = v & 255; transferir(d, f + 1, v); };
    o.setColumn = function (d, c, v) { if (!valido(d) || c < 0 || c > 7) return; for (var f = 0; f < 8; f++) o.setLed(d, f, c, (v >> (7 - f)) & 1); };
    o.setDigit = function (d, dig, v, dp) { if (!valido(d) || dig < 0 || dig > 7 || v > 15 || v < 0) return; var x = TABLA[v] | (dp ? 0x80 : 0); o.status[d * 8 + dig] = x; transferir(d, dig + 1, x); };
    o.setChar = function (d, dig, ch, dp) { if (!valido(d) || dig < 0 || dig > 7) return; var k = ch & 255; if (k > 127) k = 32; var x = TABLA[k] | (dp ? 0x80 : 0); o.status[d * 8 + dig] = x; transferir(d, dig + 1, x); };
    // inicio como la librería: sin prueba de pantalla, 8 dígitos, sin decodificar, borrada y apagada (shutdown)
    for (i = 0; i < n; i++) { transferir(i, 15, 0); o.setScanLimit(i, 7); transferir(i, 9, 0); o.clearDisplay(i); o.shutdown(i, true); }
    return o;
  }
  A.api.clases.LedControl = {
    tam: 70, h: 'LedControl.h', ctor: ['int', 'int', 'int', 'int?'], crear: ledControl,
    metodos: {
      getDeviceCount: m({ p: [], ret: 'int' }), shutdown: m({ p: ['int', 'bool'], ret: 'void' }), setScanLimit: m({ p: ['int', 'int'], ret: 'void' }),
      setIntensity: m({ p: ['int', 'int'], ret: 'void' }), clearDisplay: m({ p: ['int'], ret: 'void' }), setLed: m({ p: ['int', 'int', 'int', 'bool'], ret: 'void' }),
      setRow: m({ p: ['int', 'int', 'u8'], ret: 'void' }), setColumn: m({ p: ['int', 'int', 'u8'], ret: 'void' }),
      setDigit: m({ p: ['int', 'int', 'u8', 'bool'], ret: 'void' }), setChar: m({ p: ['int', 'int', 'char', 'bool'], ret: 'void' })
    }
  };

  /* ============================================ Adafruit_NeoPixel ================================== */
  // La librería manda los bytes en el orden que dice el tipo (NEO_GRB, NEO_RGB…); los LEDs WS2812B los
  // leen como G, R, B. Si el tipo no coincide, los colores salen cambiados, igual que con la tira real.
  function hsv(hue, sat, val) {
    var r, g, b;
    if (sat === undefined) sat = 255; if (val === undefined) val = 255;
    hue = Math.floor(((hue & 65535) * 1530 + 32768) / 65536);
    if (hue < 510) { b = 0; if (hue < 255) { r = 255; g = hue; } else { r = 510 - hue; g = 255; } }
    else if (hue < 1020) { r = 0; if (hue < 765) { g = 255; b = hue - 510; } else { g = 1020 - hue; b = 255; } }
    else if (hue < 1530) { g = 0; if (hue < 1275) { r = hue - 1020; b = 255; } else { r = 255; b = 1530 - hue; } }
    else { r = 255; g = b = 0; }
    var v1 = 1 + val, s1 = 1 + sat, s2 = 255 - sat;
    return (((((((r * s1) >> 8) + s2) * v1) & 0xff00) << 8) | (((((g * s1) >> 8) + s2) * v1) & 0xff00) | (((((b * s1) >> 8) + s2) * v1) >> 8)) >>> 0;
  }
  function color(r, g, b, wv) { return ((((wv || 0) & 255) << 24) | ((r & 255) << 16) | ((g & 255) << 8) | (b & 255)) >>> 0; }
  function gamma32(c) { return color.apply(null, [(c >> 16) & 255, (c >> 8) & 255, c & 255, (c >>> 24) & 255].map(function (v) { return Math.round(Math.pow(v / 255, 2.6) * 255); })); }
  function neopixel(M, n, pin, tipo) {
    var o = { n: n || 0, pin: pin === undefined ? 6 : pin, tipo: tipo === undefined ? 82 : tipo, brillo: 0, px: [], inicio: false };
    function largo(k) { o.px = []; for (var i = 0; i < k; i++) o.px.push([0, 0, 0, 0]); o.n = k; }
    largo(o.n);
    function blanco() { return ((o.tipo >> 6) & 3) !== ((o.tipo >> 4) & 3); }
    o.begin = function () { o.inicio = true; var id = A.pinD(M, o.pin, 'strip.begin'); if (id) { M.pin(id).modo = 'OUTPUT'; M.puerto.modo(id, 'OUTPUT'); } };
    o.show = function () {
      if (!o.inicio) M.avisar('advertencia', 'Falta strip.begin()', 'Llama strip.begin() en setup(): sin eso el pin de datos no se configura y los LEDs no reciben nada.');
      var id = A.pinD(M, o.pin, 'strip.show');
      M.tv += 0.05 + o.n * (blanco() ? 0.04 : 0.03);   // 30 µs por LED a 800 kHz: mientras, la placa no hace otra cosa
      if (!id) return;
      var dev = A.dispositivoDe(o, M, { pin: id, pinDev: /^DIN$/, tipos: /^neopixel-/, nombre: 'los LEDs NeoPixel', ayuda: 'Conecta DIN de la tira al pin ' + o.pin + ' (el del código), 5V a 5 V y GND a GND.' });
      if (!dev) return;
      var bytes = [], ro = (o.tipo >> 4) & 3, go = (o.tipo >> 2) & 3, bo = o.tipo & 3, wo = (o.tipo >> 6) & 3, k = blanco() ? 4 : 3;
      o.px.forEach(function (p) {
        var x = [], esc = function (v) { return o.brillo ? (v * o.brillo) >> 8 : v; };
        x[ro] = esc(p[0]); x[go] = esc(p[1]); x[bo] = esc(p[2]); if (k === 4) x[wo] = esc(p[3]);
        for (var i = 0; i < k; i++) bytes.push(x[i] || 0);
      });
      // la cadena: DIN de la primera pieza, y de su DOUT a la DIN de la siguiente
      var pos = 0, vistos = {};
      while (dev && !vistos[dev.id]) {
        vistos[dev.id] = true;
        var cuantos = LAB.perif ? LAB.perif.leds(dev.tipo) : 8, lista = [];
        for (var i = 0; i < cuantos; i++, pos += 3) lista.push(pos + 2 < bytes.length ? [bytes[pos + 1], bytes[pos], bytes[pos + 2]] : (dev.rt.pixeles && dev.rt.pixeles[i]) || [0, 0, 0]);
        dev.rt.pixeles = lista; dev.rt.pixN = (dev.rt.pixN || 0) + 1;
        var sig = dev.red ? dev.red('DOUT').filter(function (x) { return /^neopixel-/.test(x.tipo) && x.pin === 'DIN'; })[0] : null;
        if (!sig || pos >= bytes.length) break;
        dev = sig;
      }
    };
    o.setPixelColor = function (i, r, g, b, wv) {
      if (i < 0 || i >= o.n) return;
      if (g === undefined) { var c = r >>> 0; r = (c >> 16) & 255; g = (c >> 8) & 255; b = c & 255; wv = (c >>> 24) & 255; }
      o.px[i] = [r & 255, g & 255, b & 255, (wv || 0) & 255];
    };
    o.getPixelColor = function (i) { var p = o.px[i]; return p ? color(p[0], p[1], p[2], p[3]) : 0; };
    o.fill = function (c, desde, cuantos) {
      c = c || 0; desde = desde || 0;
      var fin = cuantos ? Math.min(o.n, desde + cuantos) : o.n;
      for (var i = desde; i < fin; i++) o.setPixelColor(i, c);
    };
    o.clear = function () { for (var i = 0; i < o.n; i++) o.px[i] = [0, 0, 0, 0]; };
    o.setBrightness = function (b) { o.brillo = (b + 1) & 255; };
    o.getBrightness = function () { return (o.brillo - 1) & 255; };
    o.numPixels = function () { return o.n; };
    o.updateLength = function (k) { largo(k); };
    o.updateType = function (t) { o.tipo = t; };
    o.setPin = function (p) { o.pin = p; o.$dev = undefined; };
    o.canShow = function () { return 1; };
    o.Color = function (r, g, b, wv) { return color(r, g, b, wv); };
    o.ColorHSV = function (h, s, v) { return hsv(h, s, v); };
    o.gamma32 = function (c) { return gamma32(c); };
    return o;
  }
  var COLOR = { p: ['u8', 'u8', 'u8', 'u8?'], ret: 'ulong', f: function (M, r, g, b, wv) { return color(r, g, b, wv); } };
  var HSV = { p: ['u16', 'u8?', 'u8?'], ret: 'ulong', f: function (M, h, s, v) { return hsv(h, s, v); } };
  var GAMMA = { p: ['ulong'], ret: 'ulong', f: function (M, c) { return gamma32(c); } };
  A.api.clases.Adafruit_NeoPixel = {
    tam: 20, h: 'Adafruit_NeoPixel.h', ctor: ['u16?', 's16?', 'u16?'], crear: neopixel,
    metodos: {
      begin: m(V0), show: m(V0), setPixelColor: m({ p: ['u16', 'ulong', 'u8?', 'u8?', 'u8?'], ret: 'void' }), getPixelColor: m({ p: ['u16'], ret: 'ulong' }),
      fill: m({ p: ['ulong?', 'u16?', 'u16?'], ret: 'void' }), clear: m(V0), setBrightness: m({ p: ['u8'], ret: 'void' }), getBrightness: m({ p: [], ret: 'u8' }),
      numPixels: m({ p: [], ret: 'u16' }), updateLength: m({ p: ['u16'], ret: 'void' }), updateType: m({ p: ['u16'], ret: 'void' }), setPin: m({ p: ['s16'], ret: 'void' }),
      canShow: m({ p: [], ret: 'bool' }), Color: m({ p: COLOR.p, ret: 'ulong' }), ColorHSV: m({ p: HSV.p, ret: 'ulong' }), gamma32: m({ p: GAMMA.p, ret: 'ulong' })
    },
    estaticos: { Color: COLOR, ColorHSV: HSV, gamma32: GAMMA }
  };

  /* =============================================== .h ============================================== */
  A.librerias['LiquidCrystal_I2C.h'] = { clases: ['LiquidCrystal_I2C'], incluye: ['Wire.h'] };
  A.librerias['LiquidCrystal.h'] = { clases: ['LiquidCrystal'] };
  A.librerias['TM1637Display.h'] = { clases: ['TM1637Display'], macros: '#define SEG_A 0b00000001\n#define SEG_B 0b00000010\n#define SEG_C 0b00000100\n#define SEG_D 0b00001000\n#define SEG_E 0b00010000\n#define SEG_F 0b00100000\n#define SEG_G 0b01000000\n#define SEG_DP 0b10000000\n#define DEFAULT_BIT_DELAY 100' };
  A.librerias['LedControl.h'] = { clases: ['LedControl'] };
  A.librerias['Adafruit_NeoPixel.h'] = {
    clases: ['Adafruit_NeoPixel'],
    macros: ['NEO_RGB ((0<<6)|(0<<4)|(1<<2)|(2))', 'NEO_RBG ((0<<6)|(0<<4)|(2<<2)|(1))', 'NEO_GRB ((1<<6)|(1<<4)|(0<<2)|(2))', 'NEO_GBR ((2<<6)|(2<<4)|(0<<2)|(1))',
      'NEO_BRG ((1<<6)|(1<<4)|(2<<2)|(0))', 'NEO_BGR ((2<<6)|(2<<4)|(1<<2)|(0))', 'NEO_RGBW ((3<<6)|(0<<4)|(1<<2)|(2))', 'NEO_GRBW ((3<<6)|(1<<4)|(0<<2)|(2))',
      'NEO_WRGB ((0<<6)|(1<<4)|(2<<2)|(3))', 'NEO_KHZ800 0x0000', 'NEO_KHZ400 0x0100'].map(function (x) { return '#define ' + x; }).join('\n')
  };
})(window);
