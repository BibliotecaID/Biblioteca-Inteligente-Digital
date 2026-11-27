/* =====================================================================================================
   ARDUINO · FUNCIONES, CLASES Y LIBRERÍAS QUE ENTIENDE EL SIMULADOR
   -----------------------------------------------------------------------------------------------------
   Cada función se declara UNA vez aquí con su firma (para revisar tipos al compilar) y su
   implementación (que recibe la máquina M como primer parámetro):
     nombre: { p: [tipos de parámetro], ret: tipo, gen: true si puede esperar (delay, Serial…), f: impl }
   Tipos de parámetro: int uint long ulong u8 s8 u16 float double bool char String cstr ·
     $any (cualquier valor; el compilador pasa además su tipo para imprimirlo) · $texto (String, char*
     o arreglo de char) · $arr (arreglo que se puede escribir) · $num (número sin convertir).
     Un ? al final = opcional. v: true = acepta más valores al final (printf).
   Agregar una función = un bloque aquí. Agregar una librería = su clase en A.api.clases y su archivo
   .h en A.librerias. Lo que acepta el editor se lista en A.soporte (se muestra en el aviso).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino, H = A.h, Detener = A.Detener;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---------------------------------------------- pines ------------------------------------------- */
  function pinD(M, n, fn) {
    var id = A.pinDigital(M.P, n);
    if (!id) M.avisar('error', 'El pin ' + n + ' no existe', 'En ' + M.nombre + ' no hay un pin ' + n + ' para ' + fn + '. Revisa el número del pin (los rótulos de la placa dicen cuáles hay).');
    return id;
  }
  function nombrePin(M, id) { var i = M.P.porId[id]; return i ? i.n : id; }
  function soloEntrada(M, id) { var i = M.P.porId[id]; return i && i.f.indexOf('Solo entrada') >= 0; }

  function escribirPwm(M, id, v, maxV, quien) {
    var p = M.pin(id), info = M.P.porId[id];
    if (soloEntrada(M, id)) { M.avisar('error', 'El pin ' + info.n + ' solo puede leer', 'Es un pin de solo entrada: ' + quien + ' no puede encender nada en él.'); return; }
    if (p.modo !== 'OUTPUT') { p.modo = 'OUTPUT'; M.puerto.modo(id, 'OUTPUT'); }
    var tiene = info.f.indexOf('PWM') >= 0 || info.f.indexOf('DAC') >= 0 || M.P.arq === 'esp32';
    if (!tiene) {
      M.avisar('error', 'El pin ' + info.n + ' no tiene PWM', quien + ' solo regula el brillo o la velocidad en los pines con ~ de ' + M.nombre + '. En este pin solo da HIGH (con ' + Math.ceil((maxV + 1) / 2) + ' o más) o LOW.');
      M.ponerNivel(id, v >= (maxV + 1) / 2 ? 1 : 0);
      return;
    }
    if (v <= 0) { M.ponerNivel(id, 0); return; }
    if (v >= maxV) { M.ponerNivel(id, 1); return; }
    p.pwm = Math.round(v * 255 / maxV); p.soft = false;
    M.puerto.pwm(id, p.pwm);
    if (M.puerto.logico) M.puerto.logico(id, null);   // con PWM el nivel cambia todo el tiempo
    M.sucio = true;
  }

  function detenerTono(M, id) {
    M.temporizadores = M.temporizadores.filter(function (t) { return t.pin !== id; });
    M.puerto.tono(id, null);
    if (M.tonoPin === id) M.tonoPin = null;
    M.ponerNivel(id, 0);
  }

  function mapLong(x, a, b, c, d) {
    if (b === a) throw new Detener('map(): el rango de entrada empieza y termina en el mismo número (' + a + '), y eso divide entre cero.');
    return H.s32(Math.trunc(Math.imul(H.s32(x - a), H.s32(d - c)) / H.s32(b - a)) + c);
  }

  function aEntero(s) {
    var m = /^[\s]*([+-]?\d+)/.exec(H.txt(s));
    return m ? parseInt(m[1], 10) : 0;
  }
  function aFlotante(s) {
    var m = /^[\s]*([+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)/.exec(H.txt(s));
    return m ? parseFloat(m[1]) : 0;
  }
  function esp(c) { return c === 32 || (c >= 9 && c <= 13); }

  function escribirTexto(M, arr, s, fn) {
    if (!H.escribirChars(arr, s)) M.avisar('error', 'El texto no cabe en el arreglo', fn + ': el arreglo tiene ' + arr.length + ' lugares y el texto necesita ' + (s.length + 1) + ' (incluye el \\0 final). En la placa real esto daña otras variables.');
    return arr;
  }

  var MATE = {};
  ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp', 'log', 'log10', 'floor', 'ceil', 'sqrt', 'cbrt', 'trunc'].forEach(function (n) {
    MATE[n] = { p: ['double'], ret: 'double', f: function (M, x) { return Math[n](x); } };
  });
  MATE.fabs = { p: ['double'], ret: 'double', f: function (M, x) { return Math.abs(x); } };
  MATE.pow = { p: ['double', 'double'], ret: 'double', f: function (M, a, b) { return Math.pow(a, b); } };
  MATE.atan2 = { p: ['double', 'double'], ret: 'double', f: function (M, a, b) { return Math.atan2(a, b); } };
  MATE.hypot = { p: ['double', 'double'], ret: 'double', f: function (M, a, b) { return Math.hypot(a, b); } };
  MATE.fmod = { p: ['double', 'double'], ret: 'double', f: function (M, a, b) { return a % b; } };
  MATE.fmin = { p: ['double', 'double'], ret: 'double', f: function (M, a, b) { return Math.min(a, b); } };
  MATE.fmax = { p: ['double', 'double'], ret: 'double', f: function (M, a, b) { return Math.max(a, b); } };
  MATE.isnan = { p: ['double'], ret: 'int', f: function (M, x) { return isNaN(x) ? 1 : 0; } };
  MATE.isinf = { p: ['double'], ret: 'int', f: function (M, x) { return isNaN(x) || isFinite(x) ? 0 : 1; } };

  var CHARS = {
    isDigit: function (c) { return c >= 48 && c <= 57; },
    isAlpha: function (c) { return (c >= 65 && c <= 90) || (c >= 97 && c <= 122); },
    isAlphaNumeric: function (c) { return CHARS.isDigit(c) || CHARS.isAlpha(c); },
    isSpace: function (c) { return esp(c); },
    isWhitespace: function (c) { return c === 32 || c === 9; },
    isUpperCase: function (c) { return c >= 65 && c <= 90; },
    isLowerCase: function (c) { return c >= 97 && c <= 122; },
    isHexadecimalDigit: function (c) { return CHARS.isDigit(c) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102); },
    isPrintable: function (c) { return c >= 32 && c <= 126; },
    isGraph: function (c) { return c > 32 && c <= 126; },
    isControl: function (c) { return (c >= 0 && c < 32) || c === 127; },
    isPunct: function (c) { return CHARS.isGraph(c) && !CHARS.isAlphaNumeric(c); },
    isAscii: function (c) { return c >= 0 && c <= 127; }
  };

  /* ============================================ FUNCIONES ========================================== */
  var F = {
    pinMode: { p: ['u8', 'u8'], ret: 'void', f: function (M, n, modo) {
      var id = pinD(M, n, 'pinMode'); if (!id) return;
      var m = modo === 1 ? 'OUTPUT' : modo === 2 ? 'INPUT_PULLUP' : modo === 3 ? 'INPUT_PULLDOWN' : modo === 0 ? 'INPUT' : null;
      if (!m) { M.avisar('advertencia', 'Modo de pin desconocido', 'pinMode acepta INPUT, OUTPUT o INPUT_PULLUP.'); m = 'INPUT'; }
      if (m === 'OUTPUT' && soloEntrada(M, id)) { M.avisar('error', 'El pin ' + nombrePin(M, id) + ' solo puede leer', 'Es un pin de solo entrada: no puede ser OUTPUT.'); m = 'INPUT'; }
      if (m === 'OUTPUT' && M.P.soloAnalog.indexOf(id) >= 0) { M.avisar('error', 'El pin ' + nombrePin(M, id) + ' solo es analógico', 'En ' + M.nombre + ' ese pin solo sirve con analogRead.'); return; }
      var p = M.pin(id);
      if (p.pwm != null && m !== 'OUTPUT') { p.pwm = null; M.puerto.pwm(id, null); }
      p.modo = m;
      if (m === 'INPUT') p.nivel = 0;
      if (m === 'INPUT_PULLUP') p.nivel = 1;
      M.puerto.modo(id, m);
      if (m === 'OUTPUT') M.puerto.nivel(id, p.nivel);
      if (M.puerto.logico) M.puerto.logico(id, m === 'OUTPUT' ? p.nivel : null);
      M.sucio = true;
    } },
    digitalWrite: { p: ['u8', 'u8'], ret: 'void', f: function (M, n, v) {
      var id = pinD(M, n, 'digitalWrite'); if (!id) return;
      var p = M.pin(id), alto = v ? 1 : 0;
      M.tv += M.P.avr ? 0.0035 : 0.0005;   // lo que tarda digitalWrite en la placa
      if (soloEntrada(M, id)) { M.avisar('error', 'El pin ' + nombrePin(M, id) + ' solo puede leer', 'Es un pin de solo entrada: digitalWrite no puede encender nada en él.'); return; }
      if (M.P.soloAnalog.indexOf(id) >= 0) { M.avisar('error', 'El pin ' + nombrePin(M, id) + ' solo es analógico', 'En ' + M.nombre + ' ese pin solo sirve con analogRead.'); return; }
      if (p.modo !== 'OUTPUT') {
        if (!p.modo) M.avisar('sugerencia', 'Falta pinMode(' + n + ', OUTPUT)', 'Sin pinMode el pin sigue como entrada: digitalWrite(HIGH) solo activa su resistencia interna y un LED apenas brillaría. Agrega pinMode(' + n + ', OUTPUT); en setup().');
        if (M.P.avr) { p.nivel = alto; M.puerto.modo(id, alto ? 'INPUT_PULLUP' : 'INPUT'); M.sucio = true; }
        return;
      }
      M.ponerNivel(id, alto);
    } },
    digitalRead: { p: ['u8'], ret: 'int', f: function (M, n) {
      var id = pinD(M, n, 'digitalRead'); if (!id) return 0;
      if (M.P.soloAnalog.indexOf(id) >= 0) { M.avisar('error', 'El pin ' + nombrePin(M, id) + ' solo es analógico', 'En ' + M.nombre + ' ese pin solo sirve con analogRead.'); return 0; }
      M.tv += M.P.avr ? 0.003 : 0.0004;
      // si la red la maneja otra salida o un chip lógico, se lee su nivel al instante (sin esperar al circuito)
      var lg = M.puerto.leerLogico ? M.puerto.leerLogico(id, M.ahoraV()) : null;
      if (lg != null) return lg;
      M.antesDeLeer();
      var p = M.pin(id);
      if (M.puerto.flotante(id)) {
        M.avisar('sugerencia', 'El pin ' + nombrePin(M, id) + ' lee al aire', 'digitalRead en un pin sin nada conectado (o con un botón suelto y sin resistencia) da valores al azar. Usa INPUT_PULLUP o una resistencia de 10 kΩ.');
        return M.azar() & 1;
      }
      var v = M.puerto.leerV(id), L = M.P.logica;
      if (v > L * 0.6) p.lect = 1; else if (v < L * 0.3) p.lect = 0;
      return p.lect || 0;
    } },
    analogRead: { p: ['u8'], ret: 'int', f: function (M, n) {
      var id = A.pinAnalogico(M.P, n), info = id && M.P.porId[id];
      if (!info || info.f.indexOf('ADC') < 0) {
        M.avisar('error', 'El pin ' + (info ? info.n : n) + ' no lee valores analógicos', 'analogRead necesita un pin con ADC en ' + M.nombre + ' (A0, A1…).');
        return 0;
      }
      M.antesDeLeer();
      var bits = M.adcBits || M.P.adcBits, max = Math.pow(2, bits) - 1;
      M.tv += M.P.avr ? 0.112 : 0.01;
      if (M.puerto.flotante(id)) return Math.round((M.azar() % 1000) / 1000 * max * 0.6);
      var v = M.puerto.leerV(id);
      return clamp(Math.floor(v / M.P.logica * (max + 1)), 0, max);
    } },
    analogWrite: { p: ['u8', 'int'], ret: 'void', f: function (M, n, v) {
      var id = pinD(M, n, 'analogWrite'); if (!id) return;
      var bits = M.pwmBits || 8, maxV = Math.pow(2, bits) - 1;
      if (v < 0 || v > maxV) {
        var nuevo = M.P.avr ? (v & 255) : clamp(v, 0, maxV);
        M.avisar('advertencia', 'analogWrite fuera de rango', 'analogWrite acepta de 0 a ' + maxV + '. ' + (M.P.avr ? 'En la placa AVR el valor se recorta a sus 8 bits (' + v + ' se vuelve ' + nuevo + ').' : 'El valor se limita al rango.'));
        v = nuevo;
      }
      escribirPwm(M, id, v, maxV, 'analogWrite');
    } },
    analogReference: { p: ['u8'], ret: 'void', f: function () { } },
    analogReadResolution: { p: ['int'], ret: 'void', placa: function (P) { return !P.avr; }, sinPlaca: 'analogReadResolution no existe en las placas AVR: su ADC es de 10 bits (0 a 1023).', f: function (M, b) { M.adcBits = clamp(b, 1, 16); } },
    analogWriteResolution: { p: ['int'], ret: 'void', placa: function (P) { return !P.avr; }, sinPlaca: 'analogWriteResolution no existe en las placas AVR: su PWM es de 8 bits (0 a 255).', f: function (M, b) { M.pwmBits = clamp(b, 1, 16); } },

    millis: { p: [], ret: 'ulong', f: function (M) { return Math.floor(M.ahoraV()) >>> 0; } },
    micros: { p: [], ret: 'ulong', f: function (M) { var us = Math.floor(M.ahoraV() * 1000); if (M.P.avr) us -= us % 4; return us >>> 0; } },
    delay: { p: ['ulong'], ret: 'void', gen: true, f: function* (M, ms) { yield* M.esperar(ms); } },
    delayMicroseconds: { p: ['uint'], ret: 'void', gen: true, f: function* (M, us) { yield* M.esperar(us / 1000); } },
    yield: { p: [], ret: 'void', f: function () { } },
    interrupts: { p: [], ret: 'void', f: function (M) { M.intHab = true; } },
    noInterrupts: { p: [], ret: 'void', f: function (M) { M.intHab = false; } },

    /* ---------------------------------------- pulsos e interrupciones -------------------------------- */
    pulseIn: { p: ['u8', 'u8', 'ulong?'], ret: 'ulong', gen: true, f: function* (M, n, nivel, limite) { return yield* pulso(M, n, nivel, limite, 'pulseIn'); } },
    pulseInLong: { p: ['u8', 'u8', 'ulong?'], ret: 'ulong', gen: true, f: function* (M, n, nivel, limite) { return yield* pulso(M, n, nivel, limite, 'pulseInLong'); } },
    shiftOut: { p: ['u8', 'u8', 'u8', 'u8'], ret: 'void', f: function (M, datos, reloj, orden, valor) {
      if (!pinD(M, datos, 'shiftOut') || !pinD(M, reloj, 'shiftOut')) return;
      for (var i = 0; i < 8; i++) {
        var bit = orden === 0 ? (valor >> i) & 1 : (valor >> (7 - i)) & 1;   // LSBFIRST = 0, MSBFIRST = 1
        F.digitalWrite.f(M, datos, bit);
        F.digitalWrite.f(M, reloj, 1);
        F.digitalWrite.f(M, reloj, 0);
      }
    } },
    shiftIn: { p: ['u8', 'u8', 'u8'], ret: 'u8', f: function (M, datos, reloj, orden) {
      if (!pinD(M, datos, 'shiftIn') || !pinD(M, reloj, 'shiftIn')) return 0;
      var v = 0;
      for (var i = 0; i < 8; i++) {
        F.digitalWrite.f(M, reloj, 1);
        var b = F.digitalRead.f(M, datos) ? 1 : 0;
        v |= orden === 0 ? (b << i) : (b << (7 - i));
        F.digitalWrite.f(M, reloj, 0);
      }
      return v;
    } },
    digitalPinToInterrupt: { p: ['u8'], ret: 'int', f: function (M, pin) {
      if (M.P.intPorNumero) return M.P.interrupciones.indexOf(pin);
      return M.P.interrupciones.indexOf(pin) >= 0 ? pin : -1;
    } },
    attachInterrupt: { p: ['int', '$fun', 'int'], ret: 'void', f: function (M, num, fn, modo) {
      var pin = numAPin(M, num), id = pin == null ? null : A.pinDigital(M.P, pin);
      if (!id) {
        M.avisar('error', num < 0 ? 'Ese pin no tiene interrupción' : 'La interrupción ' + num + ' no existe',
          'En ' + M.nombre + ' las interrupciones externas están en ' + pinesInt(M) + '. Escribe attachInterrupt(digitalPinToInterrupt(pin), funcion, modo) con uno de esos pines.');
        return;
      }
      if (modo < 0 || modo > 3) { M.avisar('advertencia', 'Modo de interrupción desconocido', 'Usa RISING (al subir), FALLING (al bajar), CHANGE (en cada cambio) o LOW.'); modo = 1; }
      (M.isr || (M.isr = {}))[id] = { fn: fn, modo: modo, ult: null, tUlt: M.ahoraV(), pendientes: 0, num: num, nombre: nombrePin(M, id), sen: null };
    } },
    detachInterrupt: { p: ['int'], ret: 'void', f: function (M, num) { var pin = numAPin(M, num), id = pin == null ? null : A.pinDigital(M.P, pin); if (id && M.isr) delete M.isr[id]; } },

    tone: { p: ['u8', 'uint', 'ulong?'], ret: 'void', f: function (M, n, frec, dur) {
      var id = pinD(M, n, 'tone'); if (!id) return;
      if (M.tonoPin && M.tonoPin !== id && M.P.avr) { M.avisar('sugerencia', 'tone() en dos pines a la vez', 'En Arduino AVR solo suena un tone() a la vez: el segundo se ignora hasta llamar noTone() en el primero.'); return; }
      if (!(frec > 0)) { detenerTono(M, id); return; }
      var p = M.pin(id);
      p.modo = 'OUTPUT'; M.puerto.modo(id, 'OUTPUT');
      M.puerto.tono(id, frec); M.tonoPin = id;
      if (M.puerto.logico) M.puerto.logico(id, null);
      M.temporizadores = M.temporizadores.filter(function (t) { return t.pin !== id; });
      if (dur > 0) M.temporizadores.push({ pin: id, fin: M.ahoraV() + dur, fn: function () { detenerTono(M, id); } });
    } },
    noTone: { p: ['u8'], ret: 'void', f: function (M, n) { var id = pinD(M, n, 'noTone'); if (id) detenerTono(M, id); } },

    map: { p: ['long', 'long', 'long', 'long', 'long'], ret: 'long', f: function (M, x, a, b, c, d) { return mapLong(x, a, b, c, d); } },
    random: { p: ['long', 'long?'], ret: 'long', f: function (M, a, b) {
      if (b === undefined) { if (a === 0) return 0; return M.azar() % a; }
      if (a >= b) return a;
      return M.azar() % (b - a) + a;
    } },
    randomSeed: { p: ['ulong'], ret: 'void', f: function (M, s) { if (s !== 0) M.rng = s >>> 0; } },
    word: { p: ['uint', 'uint?'], ret: 'u16', f: function (M, a, b) { return b === undefined ? (a & 65535) : (((a & 255) << 8) | (b & 255)); } },
    toupper: { p: ['int'], ret: 'int', f: function (M, c) { return c >= 97 && c <= 122 ? c - 32 : c; } },
    tolower: { p: ['int'], ret: 'int', f: function (M, c) { return c >= 65 && c <= 90 ? c + 32 : c; } },
    toUpperCase: { p: ['int'], ret: 'int', f: function (M, c) { return c >= 97 && c <= 122 ? c - 32 : c; } },
    toLowerCase: { p: ['int'], ret: 'int', f: function (M, c) { return c >= 65 && c <= 90 ? c + 32 : c; } },

    /* ------------------------------------------- texto de C ----------------------------------------- */
    strlen: { p: ['$texto'], ret: 'uint', f: function (M, s) { return H.txt(s).length; } },
    strcpy: { p: ['$arr', '$texto'], ret: 'cstr', f: function (M, d, s) { return escribirTexto(M, d, H.txt(s), 'strcpy'); } },
    strncpy: { p: ['$arr', '$texto', 'uint'], ret: 'cstr', f: function (M, d, s, n) {
      var t = H.txt(s).slice(0, n);
      for (var i = 0; i < n && i < d.length; i++) d[i] = i < t.length ? H.s8(t.charCodeAt(i)) : 0;
      return d;
    } },
    strcat: { p: ['$arr', '$texto'], ret: 'cstr', f: function (M, d, s) { return escribirTexto(M, d, H.txt(d) + H.txt(s), 'strcat'); } },
    strncat: { p: ['$arr', '$texto', 'uint'], ret: 'cstr', f: function (M, d, s, n) { return escribirTexto(M, d, H.txt(d) + H.txt(s).slice(0, n), 'strncat'); } },
    strcmp: { p: ['$texto', '$texto'], ret: 'int', f: function (M, a, b) { return compararC(H.txt(a), H.txt(b)); } },
    strncmp: { p: ['$texto', '$texto', 'uint'], ret: 'int', f: function (M, a, b, n) { return compararC(H.txt(a).slice(0, n), H.txt(b).slice(0, n)); } },
    strcasecmp: { p: ['$texto', '$texto'], ret: 'int', f: function (M, a, b) { return compararC(H.txt(a).toLowerCase(), H.txt(b).toLowerCase()); } },
    strstr: { p: ['$texto', '$texto'], ret: 'cstr', f: function (M, a, b) { var s = H.txt(a), i = s.indexOf(H.txt(b)); return i < 0 ? 0 : s.slice(i); } },
    strchr: { p: ['$texto', 'int'], ret: 'cstr', f: function (M, a, c) { var s = H.txt(a), i = s.indexOf(String.fromCharCode(c & 255)); return i < 0 ? 0 : s.slice(i); } },
    atoi: { p: ['$texto'], ret: 'int', f: function (M, s) { return M.P.intBits === 16 ? H.s16(aEntero(s)) : H.s32(aEntero(s)); } },
    atol: { p: ['$texto'], ret: 'long', f: function (M, s) { return H.s32(aEntero(s)); } },
    atof: { p: ['$texto'], ret: 'double', f: function (M, s) { return aFlotante(s); } },
    itoa: { p: ['int', '$arr', 'int'], ret: 'cstr', f: function (M, v, d, base) { return escribirTexto(M, d, base === 10 ? String(v) : (v < 0 ? (M.P.intBits === 16 ? v & 65535 : v >>> 0) : v).toString(base), 'itoa'); } },
    ltoa: { p: ['long', '$arr', 'int'], ret: 'cstr', f: function (M, v, d, base) { return escribirTexto(M, d, base === 10 ? String(v) : (v >>> 0).toString(base), 'ltoa'); } },
    utoa: { p: ['uint', '$arr', 'int'], ret: 'cstr', f: function (M, v, d, base) { return escribirTexto(M, d, v.toString(base), 'utoa'); } },
    ultoa: { p: ['ulong', '$arr', 'int'], ret: 'cstr', f: function (M, v, d, base) { return escribirTexto(M, d, v.toString(base), 'ultoa'); } },
    dtostrf: { p: ['double', 's8', 'u8', '$arr'], ret: 'cstr', f: function (M, v, ancho, prec, d) { return escribirTexto(M, d, H.dtostrf(v, ancho, prec), 'dtostrf'); } },
    sprintf: { p: ['$arr', '$texto'], v: true, ret: 'int', f: function (M, d, fmt, args) {
      var f = H.txt(fmt), s = H.printf(f, args, M.P.avr);
      if (M.P.avr && /%[-+ 0#]*(\d+|\*)?(\.(\d+|\*))?[lL]?[fFeEgG]/.test(f)) M.avisar('sugerencia', 'sprintf no escribe decimales en Arduino AVR', 'En las placas AVR, %f sale como "?" (igual que en la placa real). Usa dtostrf(valor, ancho, decimales, texto) o String(valor, 2).');
      escribirTexto(M, d, s, 'sprintf');
      return s.length;
    } },
    snprintf: { p: ['$arr', 'uint', '$texto'], v: true, ret: 'int', f: function (M, d, n, fmt, args) {
      var f = H.txt(fmt), s = H.printf(f, args, M.P.avr);
      if (n > 0) escribirTexto(M, d, s.slice(0, Math.min(n, d.length) - 1), 'snprintf');
      return s.length;
    } },
    memset: { p: ['$arr', 'int', 'uint'], tamElem: true, ret: 'void', f: function (M, a, v, n, tam) { llenarPlano(a, Math.ceil(n / (tam || 1)), function () { return v & 255; }); } },
    memcpy: { p: ['$arr', '$arr', 'uint'], tamElem: true, ret: 'void', f: function (M, d, s, n, tam) {
      var plano = []; aplanar(s, plano);
      var i = 0; llenarPlano(d, Math.ceil(n / (tam || 1)), function () { return plano[i++]; });
    } },

    /* ------------------------------------------- ESP32 (PWM) ---------------------------------------- */
    ledcSetup: { p: ['u8', 'double', 'u8'], ret: 'double', placa: esp32, sinPlaca: 'ledcSetup solo existe en el ESP32. En otras placas usa analogWrite(pin, valor).', f: function (M, ch, frec, bits) { ledc(M).canales[ch] = { frec: frec, bits: bits || 8, pines: [] }; return frec; } },
    ledcAttachPin: { p: ['u8', 'u8'], ret: 'void', placa: esp32, sinPlaca: 'ledcAttachPin solo existe en el ESP32.', f: function (M, pin, ch) {
      var L = ledc(M); if (!L.canales[ch]) L.canales[ch] = { frec: 5000, bits: 8, pines: [] };
      if (pinD(M, pin, 'ledcAttachPin')) L.canales[ch].pines.push(pin);
    } },
    ledcAttach: { p: ['u8', 'uint', 'u8'], ret: 'bool', placa: esp32, sinPlaca: 'ledcAttach solo existe en el ESP32.', f: function (M, pin, frec, bits) { if (!pinD(M, pin, 'ledcAttach')) return 0; ledc(M).pines[pin] = { frec: frec, bits: bits || 8 }; return 1; } },
    ledcWrite: { p: ['u8', 'ulong'], ret: 'void', placa: esp32, sinPlaca: 'ledcWrite solo existe en el ESP32. En otras placas usa analogWrite(pin, valor).', f: function (M, x, duty) {
      var L = ledc(M), objetivo = [];
      if (L.pines[x]) objetivo.push({ pin: x, bits: L.pines[x].bits });
      else if (L.canales[x]) L.canales[x].pines.forEach(function (p) { objetivo.push({ pin: p, bits: L.canales[x].bits }); });
      else { M.avisar('error', 'ledcWrite sin configurar', 'El canal o pin ' + x + ' no está configurado. Antes usa ledcAttach(pin, frecuencia, resolución) (o ledcSetup + ledcAttachPin).'); return; }
      objetivo.forEach(function (o) { var id = A.pinDigital(M.P, o.pin); if (id) escribirPwm(M, id, Math.min(duty, Math.pow(2, o.bits) - 1), Math.pow(2, o.bits) - 1, 'ledcWrite'); });
    } },
    ledcWriteTone: { p: ['u8', 'double'], ret: 'double', placa: esp32, sinPlaca: 'ledcWriteTone solo existe en el ESP32. En otras placas usa tone(pin, frecuencia).', f: function (M, x, frec) {
      var L = ledc(M), pines = L.pines[x] ? [x] : (L.canales[x] ? L.canales[x].pines : []);
      pines.forEach(function (p) { F.tone.f(M, p, frec); });
      return frec;
    } },
    ledcDetachPin: { p: ['u8'], ret: 'void', placa: esp32, sinPlaca: 'ledcDetachPin solo existe en el ESP32.', f: function (M, pin) { var id = A.pinDigital(M.P, pin); if (id) M.ponerNivel(id, 0); } },
    ledcDetach: { p: ['u8'], ret: 'bool', placa: esp32, sinPlaca: 'ledcDetach solo existe en el ESP32.', f: function (M, pin) { var id = A.pinDigital(M.P, pin); if (id) M.ponerNivel(id, 0); delete ledc(M).pines[pin]; return 1; } }
  };
  Object.keys(MATE).forEach(function (n) { F[n] = MATE[n]; });
  Object.keys(CHARS).forEach(function (n) { F[n] = { p: ['int'], ret: 'bool', f: function (M, c) { return CHARS[n](c) ? 1 : 0; } }; });
  if (true) F.round = { p: ['double'], ret: 'double', f: function (M, x) { return x < 0 ? -Math.round(-x) : Math.round(x); } };

  function esp32(P) { return P.arq === 'esp32'; }

  /* ------------------------------------------------ pulseIn ---------------------------------------- */
  // Fuentes de pulsos que conoce el simulador en la red del pin: el eco del HC-SR04 (después de un pulso
  // en su TRIG), señales periódicas (sensor de flujo, PWM o tone de otro pin). Ver LAB.logica.senales.
  function medirPulso(M, id, nivel, t0) {
    var ss = M.puerto.senales ? M.puerto.senales(id) : [];
    for (var i = 0; i < ss.length; i++) {
      var s = ss[i];
      if (s.tipo === 'sonar') {
        if (!nivel || !s.alimentado) continue;
        var disparo = null, usados = M.sonarUsado || (M.sonarUsado = {});
        (s.trig || []).forEach(function (tid) {
          var h = M.flancos[tid] || [];
          for (var k = h.length - 1; k >= 1; k--) {
            if (h[k].v === 0 && h[k - 1].v === 1) {
              if (h[k].t - h[k - 1].t >= 0.008 && h[k].t > (usados[tid] == null ? -1 : usados[tid]) && t0 - h[k].t < 60 && (!disparo || h[k].t > disparo.t)) disparo = { t: h[k].t, id: tid };
              break;
            }
          }
        });
        if (!disparo) {
          M.avisar('sugerencia', 'El sensor ultrasónico no recibió su pulso', 'Antes de pulseIn manda un pulso a TRIG: digitalWrite(trig, HIGH); delayMicroseconds(10); digitalWrite(trig, LOW);');
          continue;
        }
        usados[disparo.id] = disparo.t;
        var fuera = s.dist > s.max || s.dist < s.min;
        return { inicio: Math.max(t0, disparo.t + 0.45), ancho: fuera ? 38 : s.dist * 0.0583 };   // ida y vuelta a 343 m/s; sin eco: 38 ms
      }
      if ((s.tipo === 'pulsos' || s.tipo === 'pwm') && s.hz > 0 && s.duty > 0 && s.duty < 1) {
        var T = 1000 / s.hz, alto = s.duty * T;
        if (nivel) return { inicio: Math.ceil(t0 / T) * T, ancho: alto };
        return { inicio: (Math.floor((t0 - alto) / T) + 1) * T + alto, ancho: T - alto };
      }
    }
    if (!ss.length) M.avisar('sugerencia', 'pulseIn no encontró pulsos', 'En el pin ' + nombrePin(M, id) + ' no llega ningún pulso (un sensor como el ECHO del HC-SR04, un sensor de flujo o una señal PWM); pulseIn esperó su tiempo límite y devolvió 0.');
    return null;
  }
  function* pulso(M, n, nivel, limite, quien) {
    var id = pinD(M, n, quien); if (!id) return 0;
    if (limite === undefined) limite = 1000000;
    var t0 = M.ahoraV(), lim = limite / 1000, r = medirPulso(M, id, nivel ? 1 : 0, t0);
    if (!r || !(r.ancho > 0) || r.inicio + r.ancho - t0 > lim) { yield* M.esperar(lim); return 0; }
    yield* M.esperar(r.inicio + r.ancho - t0);
    return Math.round(r.ancho * 1000) >>> 0;
  }

  /* ---------------------------------------------- interrupciones ----------------------------------- */
  function numAPin(M, num) {
    if (M.P.intPorNumero) return num >= 0 && num < M.P.interrupciones.length ? M.P.interrupciones[num] : null;
    return M.P.interrupciones.indexOf(num) >= 0 ? num : null;   // en estas placas el número es el pin
  }
  function pinesInt(M) {
    var l = M.P.interrupciones;
    if (l.length > 8) return 'casi todos los pines';
    return (l.length === 1 ? 'el pin ' : 'los pines ') + l.join(', ');
  }

  /* -------------------------------------------------- EEPROM --------------------------------------- */
  var DV = new DataView(new ArrayBuffer(8));
  function bytesDe(d) { return d === 'b' ? 1 : parseInt(d.slice(1), 10) / 8; }
  function tamDesc(d) {
    if (typeof d === 'string') return bytesDe(d);
    if (d.a) return d.a * tamDesc(d.de);
    return d.s.reduce(function (s, c) { return s + tamDesc(c[1]); }, 0);
  }
  function serializar(v, d, out) {
    var i;
    if (typeof d === 'string') {
      var n = bytesDe(d);
      if (d[0] === 'f') { if (n === 4) DV.setFloat32(0, v, true); else DV.setFloat64(0, v, true); for (i = 0; i < n; i++) out.push(DV.getUint8(i)); return; }
      var x = d === 'b' ? (v ? 1 : 0) : Math.trunc(+v || 0);
      if (n === 8) { var b = BigInt.asUintN(64, BigInt(x)); for (i = 0; i < 8; i++) out.push(Number((b >> BigInt(8 * i)) & BigInt(255))); return; }
      var u = x < 0 ? x + Math.pow(2, 8 * n) : x;
      for (i = 0; i < n; i++) out.push(Math.floor(u / Math.pow(2, 8 * i)) & 255);
      return;
    }
    if (d.a) { for (i = 0; i < d.a; i++) serializar(v[i], d.de, out); return; }
    d.s.forEach(function (c) { serializar(v[c[0]], c[1], out); });
  }
  function deserializar(mem, pos, d, actual) {
    var i;
    if (typeof d === 'string') {
      var n = bytesDe(d);
      if (d[0] === 'f') { for (i = 0; i < n; i++) DV.setUint8(i, mem[pos.i++]); return n === 4 ? DV.getFloat32(0, true) : DV.getFloat64(0, true); }
      if (n === 8) {
        var b = BigInt(0); for (i = 0; i < 8; i++) b |= BigInt(mem[pos.i + i]) << BigInt(8 * i);
        pos.i += 8;
        return Number(d[0] === 'i' ? BigInt.asIntN(64, b) : b);
      }
      var u = 0; for (i = 0; i < n; i++) u += mem[pos.i + i] * Math.pow(2, 8 * i);
      pos.i += n;
      if (d === 'b') return u ? 1 : 0;
      if (d[0] === 'u') return u;
      return n === 1 ? H.s8(u) : n === 2 ? H.s16(u) : H.s32(u);
    }
    if (d.a) {
      var arr = actual && actual.length === d.a ? actual : H.arr([d.a], 0);
      for (i = 0; i < d.a; i++) arr[i] = deserializar(mem, pos, d.de, arr[i]);
      return arr;
    }
    var o = actual || {};
    d.s.forEach(function (c) { o[c[0]] = deserializar(mem, pos, c[1], o[c[0]]); });
    return o;
  }
  function eeprom(M) {
    var P = M.P, o = { iniciada: false }, avisoInicio = false;
    function mem() { return M.memoriaEE(); }
    function revisar(dir, n) {
      n = n || 1;
      if (!(dir >= 0 && dir + n <= P.eeprom)) {
        M.avisar('error', 'Dirección fuera de la EEPROM', 'La EEPROM de ' + M.nombre + ' tiene ' + P.eeprom + ' bytes (direcciones 0 a ' + (P.eeprom - 1) + ') y usaste ' + (n > 1 ? 'de la ' + dir + ' a la ' + (dir + n - 1) : 'la ' + dir) + '.');
        return false;
      }
      if (!P.avr && !o.iniciada && !avisoInicio) {
        avisoInicio = true;
        M.avisar('sugerencia', 'Falta EEPROM.begin()', 'En ESP32, ESP8266 y Raspberry Pi Pico la EEPROM se imita en la memoria flash: escribe EEPROM.begin(512); en setup() y EEPROM.commit(); después de guardar.');
      }
      return true;
    }
    function escribirByte(dir, v) {
      var E = mem();
      E.mem[dir] = v & 255; E.sucio = true;
      var c = E.escrituras[dir] = (E.escrituras[dir] || 0) + 1;
      if (c === 200) M.avisar('advertencia', 'La EEPROM se desgasta', 'Escribiste más de 200 veces en la dirección ' + dir + '. Cada celda aguanta unas 100 000 escrituras: escribe solo cuando el valor cambie (EEPROM.update o EEPROM.put) y nunca en cada vuelta de loop().');
      if (P.avr) M.tv += 3.3;   // cada escritura tarda 3.3 ms en la placa AVR
    }
    o.read = function (dir) { return revisar(dir) ? mem().mem[dir] : 0; };
    o.write = function (dir, v) { if (revisar(dir)) escribirByte(dir, v); return v; };
    o.update = function (dir, v) { if (revisar(dir) && mem().mem[dir] !== (v & 255)) escribirByte(dir, v); };
    o.length = function () { return P.eeprom; };
    o.begin = function () { o.iniciada = true; return 1; };
    o.commit = function () { M.guardarEE(true); return 1; };
    o.end = function () { M.guardarEE(true); };
    o.put = function (dir, valor, d) {
      var bytes = [];
      serializar(valor, d, bytes);
      if (!revisar(dir, bytes.length)) return;
      var E = mem();
      bytes.forEach(function (b, i) { if (E.mem[dir + i] !== b) escribirByte(dir + i, b); });
    };
    o.get = function (dir, d, actual) {
      if (!revisar(dir, tamDesc(d))) return actual;
      return deserializar(mem().mem, { i: dir }, d, actual);
    };
    return o;
  }
  function ledc(M) { return M.ledc || (M.ledc = { canales: {}, pines: {} }); }
  function compararC(a, b) {
    for (var i = 0; i < Math.max(a.length, b.length); i++) {
      var x = i < a.length ? a.charCodeAt(i) : 0, y = i < b.length ? b.charCodeAt(i) : 0;
      if (x !== y) return x - y;
    }
    return 0;
  }
  function aplanar(a, out) { for (var i = 0; i < a.length; i++) { if (Array.isArray(a[i])) aplanar(a[i], out); else out.push(a[i]); } }
  function llenarPlano(a, n, dar) {
    var k = 0;
    (function ir(x) { for (var i = 0; i < x.length && k < n; i++) { if (Array.isArray(x[i])) ir(x[i]); else { x[i] = dar(); k++; } } })(a);
  }

  /* ============================================== String =========================================== */
  // Métodos de String (sobre textos de JavaScript). muta: el compilador guarda el resultado en la variable.
  function txtArg(v, tag) { return tag === 'c' ? String.fromCharCode(v & 255) : H.aTexto(v, tag); }
  var STR = {
    length: { p: [], ret: 'uint', f: function (s) { return s.length; } },
    charAt: { p: ['uint'], ret: 'char', f: function (s, i) { return i < s.length ? H.s8(s.charCodeAt(i)) : 0; } },
    setCharAt: { p: ['uint', 'char'], ret: 'void', muta: true, f: function (s, i, c) { return i < s.length ? s.slice(0, i) + String.fromCharCode(c & 255) + s.slice(i + 1) : s; } },
    substring: { p: ['uint', 'uint?'], ret: 'String', f: function (s, a, b) {
      if (b === undefined) b = s.length;
      if (a > b) { var t = a; a = b; b = t; }
      if (a >= s.length) return '';
      return s.slice(a, Math.min(b, s.length));
    } },
    indexOf: { p: ['$any', 'uint?'], ret: 'int', f: function (s, v, tag, desde) { return s.indexOf(txtArg(v, tag), desde || 0); } },
    lastIndexOf: { p: ['$any', 'int?'], ret: 'int', f: function (s, v, tag, desde) { return desde === undefined ? s.lastIndexOf(txtArg(v, tag)) : s.lastIndexOf(txtArg(v, tag), desde); } },
    startsWith: { p: ['$texto', 'uint?'], ret: 'bool', f: function (s, x, off) { return s.indexOf(H.txt(x), off || 0) === (off || 0) ? 1 : 0; } },
    endsWith: { p: ['$texto'], ret: 'bool', f: function (s, x) { x = H.txt(x); return s.length >= x.length && s.slice(s.length - x.length) === x ? 1 : 0; } },
    equals: { p: ['$texto'], ret: 'bool', f: function (s, x) { return s === H.txt(x) ? 1 : 0; } },
    equalsIgnoreCase: { p: ['$texto'], ret: 'bool', f: function (s, x) { return s.toLowerCase() === H.txt(x).toLowerCase() ? 1 : 0; } },
    compareTo: { p: ['$texto'], ret: 'int', f: function (s, x) { return compararC(s, H.txt(x)); } },
    concat: { p: ['$any'], ret: 'bool', muta: true, devuelve: 1, f: function (s, v, tag) { return s + txtArg(v, tag); } },
    toInt: { p: [], ret: 'long', f: function (s) { return H.s32(aEntero(s)); } },
    toFloat: { p: [], ret: 'float', f: function (s) { return Math.fround(aFlotante(s)); } },
    toDouble: { p: [], ret: 'double', f: function (s) { return aFlotante(s); } },
    toUpperCase: { p: [], ret: 'void', muta: true, f: function (s) { return s.replace(/[a-z]/g, function (c) { return c.toUpperCase(); }); } },
    toLowerCase: { p: [], ret: 'void', muta: true, f: function (s) { return s.replace(/[A-Z]/g, function (c) { return c.toLowerCase(); }); } },
    trim: { p: [], ret: 'void', muta: true, f: function (s) { return s.replace(/^[ \t\n\r\f\v]+|[ \t\n\r\f\v]+$/g, ''); } },
    replace: { p: ['$any', '$any'], ret: 'void', muta: true, f: function (s, a, ta, b, tb) { var x = txtArg(a, ta), y = txtArg(b, tb); return x ? s.split(x).join(y) : s; } },
    remove: { p: ['uint', 'uint?'], ret: 'void', muta: true, f: function (s, i, n) { if (i >= s.length) return s; return n === undefined ? s.slice(0, i) : s.slice(0, i) + s.slice(i + n); } },
    reserve: { p: ['uint'], ret: 'bool', f: function () { return 1; } },
    c_str: { p: [], ret: 'cstr', f: function (s) { return s; } },
    isEmpty: { p: [], ret: 'bool', f: function (s) { return s.length ? 0 : 1; } },
    toCharArray: { p: ['$arr', 'uint'], ret: 'void', f: function (s, d, n) { var t = s.slice(0, Math.max(0, n - 1)); H.escribirChars(d, t.slice(0, d.length - 1)); } },
    getBytes: { p: ['$arr', 'uint'], ret: 'void', f: function (s, d, n) { var t = s.slice(0, Math.max(0, n - 1)); H.escribirChars(d, t.slice(0, d.length - 1)); } }
  };

  /* ============================================ PUERTO SERIE ======================================= */
  function serial(M) {
    var S = M.serie;
    function* imprimir(v, tag, extra, fin) {
      var s = v === undefined ? '' : H.aTexto(v, tag, extra, M.P.avr);
      if (fin) s += '\r\n';
      yield* M.enviar(s);
      return s.length;
    }
    function* leerNumero(flotante) {
      var c, neg = false, val = 0, dec = 0, hayPunto = false, alguno = false;
      for (;;) {
        c = yield* M.esperarCar(false);
        if (c < 0) return 0;
        if (c === 45 || (c >= 48 && c <= 57) || (flotante && c === 46)) break;
        S.rx.shift();
      }
      for (;;) {
        c = yield* M.esperarCar(false);
        if (c === 45 && !alguno && !neg) neg = true;
        else if (c >= 48 && c <= 57) { alguno = true; if (hayPunto) { dec++; val += (c - 48) / Math.pow(10, dec); } else val = val * 10 + (c - 48); }
        else if (flotante && c === 46 && !hayPunto) hayPunto = true;
        else break;
        S.rx.shift();
      }
      val = neg ? -val : val;
      return flotante ? Math.fround(val) : H.s32(val);
    }
    return {
      begin: function (baud) { S.activo = true; S.baud = baud > 0 ? baud : 9600; if (M.puerto.baudios) M.puerto.baudios(S.baud); },
      end: function () { S.activo = false; },
      print: function* (v, tag, extra) { return yield* imprimir(v, tag, extra, false); },
      println: function* (v, tag, extra) { return yield* imprimir(v, tag, extra, true); },
      write: function* (v, tag, n) {
        var s;
        if (tag === 's' || tag === 'a') { s = H.txt(v); if (n !== undefined) s = s.slice(0, n); }
        else s = String.fromCharCode(v & 255);
        yield* M.enviar(s);
        return s.length;
      },
      available: function () { return S.rx.length; },
      availableForWrite: function () { var porCar = 10000 / S.baud; return Math.max(0, 63 - Math.ceil(Math.max(0, S.txFin - M.ahoraV()) / porCar)); },
      read: function () { return S.rx.length ? S.rx.shift() : -1; },
      peek: function () { return S.rx.length ? S.rx[0] : -1; },
      flush: function* () { if (S.txFin > M.ahoraV()) yield* M.esperar(S.txFin - M.ahoraV()); },
      setTimeout: function (ms) { S.timeout = ms; },
      getTimeout: function () { return S.timeout; },
      parseInt: function* () { return yield* leerNumero(false); },
      parseFloat: function* () { return yield* leerNumero(true); },
      readString: function* () { var s = '', c; for (;;) { c = yield* M.esperarCar(true); if (c < 0) return s; s += String.fromCharCode(c); } },
      readStringUntil: function* (fin) { var s = '', c; for (;;) { c = yield* M.esperarCar(true); if (c < 0 || c === (fin & 255)) return s; s += String.fromCharCode(c); } },
      readBytes: function* (d, n) { var k = 0, c; while (k < n && k < d.length) { c = yield* M.esperarCar(true); if (c < 0) break; d[k++] = H.s8(c); } return k; },
      readBytesUntil: function* (fin, d, n) { var k = 0, c; while (k < n && k < d.length) { c = yield* M.esperarCar(true); if (c < 0 || c === (fin & 255)) break; d[k++] = H.s8(c); } return k; },
      find: function* (t) { var obj = H.txt(t), vistos = ''; for (;;) { var c = yield* M.esperarCar(true); if (c < 0) return 0; vistos += String.fromCharCode(c); if (vistos.slice(-obj.length) === obj) return 1; } }
    };
  }

  /* ============================================== SERVO ============================================ */
  function servo(M) {
    var o = { pin: null, min: 544, max: 2400, us: 1500 };
    function aplicar() {
      if (!o.pin) return;
      var ang = (o.us - o.min) / (o.max - o.min) * 180;
      M.pin(o.pin).modo = 'OUTPUT';
      M.puerto.modo(o.pin, 'OUTPUT');
      M.puerto.servo(o.pin, clamp(ang, 0, 180), o.us);   // el ESC de un motor brushless usa el ancho de pulso
    }
    o.attach = function (pin, mn, mx) {
      var id = pinD(M, pin, 'attach'); if (!id) return 0;
      if (mn !== undefined) o.min = mn;
      if (mx !== undefined) o.max = mx;
      o.pin = id; aplicar();
      return 1;
    };
    o.write = function (v) {
      if (v < 544) { v = clamp(v, 0, 180); o.us = Math.round(o.min + (o.max - o.min) * v / 180); }
      else o.us = clamp(v, o.min, o.max);
      aplicar();
    };
    o.writeMicroseconds = function (us) { o.us = clamp(us, o.min, o.max); aplicar(); };
    o.read = function () { return Math.round((o.us - o.min) * 180 / (o.max - o.min)); };
    o.readMicroseconds = function () { return o.us; };
    o.attached = function () { return o.pin ? 1 : 0; };
    o.detach = function () { if (o.pin) { M.puerto.servo(o.pin, null); M.ponerNivel(o.pin, 0); } o.pin = null; };
    return o;
  }

  A.pinD = pinD;
  A.nombrePin = nombrePin;

  /* ============================================ CATÁLOGO =========================================== */
  var IMPRIMIR = { p: ['$any', 'int?'], ret: 'uint' };
  function m(o) { return o; }
  A.api = {
    f: F,
    string: STR,
    clases: {
      HardwareSerial: {
        tam: 157,
        metodos: {
          begin: m({ p: ['ulong', 'u8?'], ret: 'void' }), end: m({ p: [], ret: 'void' }),
          print: m({ p: ['$any', 'int?'], ret: 'uint', gen: true }), println: m({ p: ['$any?', 'int?'], ret: 'uint', gen: true }),
          write: m({ p: ['$any', 'uint?'], ret: 'uint', gen: true }),
          available: m({ p: [], ret: 'int' }), availableForWrite: m({ p: [], ret: 'int' }), read: m({ p: [], ret: 'int' }), peek: m({ p: [], ret: 'int' }),
          flush: m({ p: [], ret: 'void', gen: true }), setTimeout: m({ p: ['ulong'], ret: 'void' }), getTimeout: m({ p: [], ret: 'ulong' }),
          parseInt: m({ p: [], ret: 'long', gen: true }), parseFloat: m({ p: [], ret: 'float', gen: true }),
          readString: m({ p: [], ret: 'String', gen: true }), readStringUntil: m({ p: ['char'], ret: 'String', gen: true }),
          readBytes: m({ p: ['$arr', 'uint'], ret: 'uint', gen: true }), readBytesUntil: m({ p: ['char', '$arr', 'uint'], ret: 'uint', gen: true }),
          find: m({ p: ['$texto'], ret: 'bool', gen: true })
        },
        noDisponible: { printf: 'Serial.printf no existe en todas las placas. Usa sprintf(texto, formato, …) y luego Serial.print(texto), o varios Serial.print.' }
      },
      TwoWire: {
        tam: 30,
        metodos: { begin: m({ p: ['$num?', '$num?'], ret: 'void' }), setClock: m({ p: ['ulong'], ret: 'void' }) },
        noDisponible: {
          beginTransmission: 'La comunicación I2C directa con Wire todavía no está disponible en el simulador. Usa la librería del componente (por ejemplo LiquidCrystal_I2C).',
          endTransmission: 'La comunicación I2C directa con Wire todavía no está disponible en el simulador.',
          requestFrom: 'La comunicación I2C directa con Wire todavía no está disponible en el simulador.',
          write: 'La comunicación I2C directa con Wire todavía no está disponible en el simulador.',
          read: 'La comunicación I2C directa con Wire todavía no está disponible en el simulador.',
          available: 'La comunicación I2C directa con Wire todavía no está disponible en el simulador.'
        }
      },
      EEPROMClass: {
        tam: 0,
        metodos: {
          read: m({ p: ['int'], ret: 'u8' }), write: m({ p: ['int', 'u8'], ret: 'void' }), update: m({ p: ['int', 'u8'], ret: 'void' }),
          put: m({ p: ['int', '$valT'], ret: 'void' }), get: m({ leeEn: true }), length: m({ p: [], ret: 'u16' }),
          begin: m({ p: ['$num?'], ret: 'bool' }), commit: m({ p: [], ret: 'bool' }), end: m({ p: [], ret: 'void' })
        }
      },
      Servo: {
        tam: 3, h: 'Servo.h', ctor: [], crear: servo,
        metodos: {
          attach: m({ p: ['int', 'int?', 'int?'], ret: 'u8' }), write: m({ p: ['int'], ret: 'void' }), writeMicroseconds: m({ p: ['int'], ret: 'void' }),
          read: m({ p: [], ret: 'int' }), readMicroseconds: m({ p: [], ret: 'int' }), attached: m({ p: [], ret: 'bool' }), detach: m({ p: [], ret: 'void' })
        }
      }
      // LiquidCrystal_I2C y las demás librerías de pantallas: lib-pantallas.js · sensores: lib-sensores.js · motores: lib-motores.js
    },
    objetos: {
      Serial: { clase: 'HardwareSerial', crear: serial },
      Wire: { clase: 'TwoWire', requiere: 'Wire.h', crear: function () { return { begin: function () { }, setClock: function () { } }; } },
      EEPROM: { clase: 'EEPROMClass', requiere: 'EEPROM.h', crear: eeprom, placa: function (P) { return P.eeprom > 0; }, sinPlaca: 'no tiene memoria EEPROM.' }
    }
  };

  /* ------------------------------------- objeto que recibe el código ------------------------------- */
  A.construirR = function (M) {
    var R = { M: M, h: H, S: {}, f: {}, nuevo: {} };
    Object.keys(F).forEach(function (n) { R.f[n] = F[n].f.bind(null, M); });
    Object.keys(STR).forEach(function (n) { R.S[n] = STR[n].f; });
    function deLibreria(o) { Object.defineProperty(o, '$lib', { value: true }); return o; }   // no se copia como un struct
    R.est = {};
    Object.keys(A.api.clases).forEach(function (n) {
      var c = A.api.clases[n];
      if (c.crear) R.nuevo[n] = function () { return deLibreria(c.crear.apply(null, [M].concat(Array.prototype.slice.call(arguments)))); };
      if (c.estaticos) { R.est[n] = {}; Object.keys(c.estaticos).forEach(function (k) { R.est[n][k] = c.estaticos[k].f.bind(null, M); }); }
    });
    R.objeto = function (n) { return M.objetos[n] || (M.objetos[n] = deLibreria(A.api.objetos[n].crear(M))); };
    R.aT = function (v, tag, extra) { return H.aTexto(v, tag, extra, M.P.avr); };
    R.desde = function (s, n) { s = H.txt(s); return n >= 0 && n <= s.length ? s.slice(n) : ''; };
    R.fuera = function (a, i, L) {
      M.avisar('error', 'Índice fuera del arreglo', 'Usaste la posición ' + i + ' de un arreglo de ' + a.length + ' (las posiciones van de 0 a ' + (a.length - 1) + '). En la placa real esto lee o daña otras variables.', L);
      return a.$d !== undefined ? a.$d : 0;
    };
    R.divCero = function (L) { M.avisar('error', 'División entre cero', 'Dividiste un entero entre 0. En la placa real el resultado no tiene sentido (el simulador da -1).', L); };
    R.profundo = function (L) { throw new Detener('Una función se llamó a sí misma demasiadas veces y se acabó la memoria de la placa (en la vida real se reiniciaría).', L); };
    return R;
  };

  /* ============================================ PREPROCESADOR ====================================== */
  /** Macros del núcleo de Arduino (Arduino.h), iguales a las de la placa real. */
  A.prelude = function (P) {
    var L = [
      '#define HIGH 0x1', '#define LOW 0x0', '#define INPUT 0x0', '#define OUTPUT 0x1', '#define INPUT_PULLUP 0x2',
      '#define PI 3.1415926535897932384626433832795', '#define HALF_PI 1.5707963267948966192313216916398', '#define TWO_PI 6.283185307179586476925286766559',
      '#define DEG_TO_RAD 0.017453292519943295769236907684886', '#define RAD_TO_DEG 57.295779513082320876798154814105', '#define EULER 2.718281828459045235360287471352',
      '#define LSBFIRST 0', '#define MSBFIRST 1', '#define CHANGE 1', '#define FALLING 2', '#define RISING 3',
      '#define DEC 10', '#define HEX 16', '#define OCT 8', '#define BIN 2', '#define DEFAULT 1', '#define EXTERNAL 0', '#define INTERNAL 3',
      '#define SERIAL_8N1 0x06', '#define NOT_A_PIN 0', '#define ARDUINO 10819',
      '#define min(a,b) ((a)<(b)?(a):(b))', '#define max(a,b) ((a)>(b)?(a):(b))', '#define abs(x) ((x)>0?(x):-(x))',
      '#define constrain(amt,low,high) ((amt)<(low)?(low):((amt)>(high)?(high):(amt)))',
      '#define radians(deg) ((deg)*DEG_TO_RAD)', '#define degrees(rad) ((rad)*RAD_TO_DEG)', '#define sq(x) ((x)*(x))',
      '#define lowByte(w) ((uint8_t) ((w) & 0xff))', '#define highByte(w) ((uint8_t) ((w) >> 8))',
      '#define bitRead(value, bit) (((value) >> (bit)) & 0x01)', '#define bitSet(value, bit) ((value) |= (1UL << (bit)))',
      '#define bitClear(value, bit) ((value) &= ~(1UL << (bit)))', '#define bitToggle(value, bit) ((value) ^= (1UL << (bit)))',
      '#define bitWrite(value, bit, bitvalue) ((bitvalue) ? bitSet(value, bit) : bitClear(value, bit))', '#define bit(b) (1UL << (b))',
      '#define PSTR(s) (s)', '#define pgm_read_byte(addr) (*(addr))', '#define pgm_read_word(addr) (*(addr))', '#define pgm_read_dword(addr) (*(addr))',
      '#define pgm_read_float(addr) (*(addr))', '#define pgm_read_ptr(addr) (*(addr))', '#define pgm_read_byte_near(addr) (*(addr))', '#define pgm_read_word_near(addr) (*(addr))',
      '#define INT8_MAX 127', '#define INT8_MIN (-128)', '#define UINT8_MAX 255', '#define INT16_MAX 32767', '#define INT16_MIN (-32767-1)', '#define UINT16_MAX 65535',
      '#define INT32_MAX 2147483647L', '#define INT32_MIN (-2147483647L-1)', '#define UINT32_MAX 4294967295UL',
      '#define LONG_MAX 2147483647L', '#define LONG_MIN (-2147483647L-1)', '#define ULONG_MAX 4294967295UL', '#define CHAR_MAX 127', '#define CHAR_MIN (-128)', '#define UCHAR_MAX 255'
    ];
    if (P.intBits === 16) L.push('#define INT_MAX 32767', '#define INT_MIN (-32767-1)', '#define UINT_MAX 65535U');
    else L.push('#define INT_MAX 2147483647', '#define INT_MIN (-2147483647-1)', '#define UINT_MAX 4294967295U');
    if (P.avr) L.push('#define round(x) ((x)>=0?(long)((x)+0.5):(long)((x)-0.5))');
    else L.push('#define INPUT_PULLDOWN 0x3');
    return L.join('\n');
  };

  /** Macros propias de la placa: LED_BUILTIN, A0…, __AVR__, ESP32… */
  A.macrosPlaca = function (P) {
    var mac = {};
    Object.keys(P.macros || {}).forEach(function (k) { mac[k] = String(P.macros[k]); });
    if (P.ledBuiltin != null) mac.LED_BUILTIN = String(P.ledBuiltin);
    Object.keys(P.constA || {}).forEach(function (k) { mac[k] = String(P.constA[k]); });
    return mac;
  };

  /* ============================================== LIBRERÍAS ======================================== */
  var SIN = {};
  A.librerias = {
    'Arduino.h': SIN, 'math.h': SIN, 'stdlib.h': SIN, 'string.h': SIN, 'stdio.h': SIN, 'stdint.h': SIN, 'stdbool.h': SIN, 'ctype.h': SIN, 'limits.h': SIN,
    'avr/pgmspace.h': SIN, 'pgmspace.h': SIN, 'avr/power.h': SIN, 'WString.h': SIN, 'Print.h': SIN,
    'Wire.h': { objetos: ['Wire'] },
    'EEPROM.h': { objetos: ['EEPROM'] },
    'Servo.h': { clases: ['Servo'] },
    'ESP32Servo.h': { clases: ['Servo'] }
  };
  var INALAMBRICO = /^(WiFi|ESP8266WiFi|WiFiNINA|WiFiS3|WiFiClient|WiFiServer|WebServer|ESP8266WebServer|HTTPClient|ESPmDNS|BluetoothSerial|BLE\w*|ArduinoBLE|PubSubClient|ArduinoOTA|esp_now|espnow)\.h$/i;
  A.motivoLibreria = function (nombre) {
    if (INALAMBRICO.test(nombre)) return 'WiFi, Bluetooth e internet no están disponibles en el simulador (#include <' + nombre + '>).';
    if (/^avr\/(io|interrupt|wdt|sleep|eeprom)\.h$/i.test(nombre)) return 'El acceso directo al microcontrolador (<' + nombre + '>) no está disponible en el simulador.';
    return 'La librería <' + nombre + '> no está disponible en el simulador. Revisa la lista de librerías que sí acepta en el aviso del editor.';
  };

  /* ---------------------------------- nombres conocidos sin soporte ---------------------------------- */
  var TODAVIA = ' todavía no está disponible en el simulador.';
  A.noDisponible = {
    attachPCINT: 'Las interrupciones por cambio de pin (PCINT) no están disponibles: usa attachInterrupt en los pines con interrupción externa.',
    Serial1: 'Solo está disponible el puerto Serial (Serial1, Serial2… no).', Serial2: 'Solo está disponible el puerto Serial.', Serial3: 'Solo está disponible el puerto Serial.', SerialUSB: 'Solo está disponible el puerto Serial.',
    WiFi: 'WiFi no está disponible en el simulador.', SerialBT: 'Bluetooth no está disponible en el simulador.',
    malloc: 'La memoria dinámica (malloc) no está disponible en el simulador.', free: 'La memoria dinámica (free) no está disponible en el simulador.',
    printf: 'printf no está disponible: usa Serial.print o sprintf + Serial.print.',
    wdt_enable: 'El perro guardián (watchdog) no está disponible en el simulador.', wdt_reset: 'El perro guardián (watchdog) no está disponible en el simulador.',
    analogWriteFrequency: 'analogWriteFrequency es una función de cada placa y no está disponible.',
    esp_deep_sleep_start: 'Las funciones propias del ESP32 no están disponibles.', ESP: 'Las funciones propias del ESP32/ESP8266 no están disponibles.'
  };
  A.REGISTROS = /^(PORT[A-L]|DDR[A-L]|PIN[A-L]|TCCR\d[ABC]?|OCR\d[ABC]?[HL]?|TIMSK\d|TIFR\d|TCNT\d[HL]?|ICR\d[HL]?|ADMUX|ADCSR[AB]|ADC[HL]?|SREG|UCSR\d[ABC]|UBRR\d[HL]?|UDR\d|EICR[AB]|EIMSK|EIFR|PCICR|PCMSK\d|SPCR|SPSR|SPDR|TWBR|TWCR|TWDR|TWSR|MCUCR|SMCR|PRR)$/;

  /* =========================================== LO QUE SE ACEPTA ==================================== */
  // Se muestra en el aviso del editor. Actualizar al agregar algo.
  A.soporte = {
    lenguaje: [
      'Tipos: int, long, unsigned long, short, byte, word, char, bool/boolean, float, double, uint8_t, int16_t, uint32_t y similares, size_t, auto, String y const char*.',
      'const, static, volatile, enum (también enum class y typedef enum), typedef, #define (también con parámetros), #if / #ifdef.',
      'struct (también typedef struct): campos de cualquier tipo, arreglos de struct, valores iniciales {1, 2} o {.x = 1}, se copian al asignar y al pasarlos a funciones.',
      'Clases básicas: campos, métodos (dentro o fuera con Clase::metodo), constructores con lista de inicio, public/private, this->, enum dentro de la clase, arreglos de objetos. Sin herencia, virtual, static ni operadores.',
      'Referencias en parámetros (void f(int &x)) y punteros simples: &x, *p, p->campo, p[i], p + n, p++, nullptr, y pasar arreglos como punteros.',
      'Arreglos de 1 y 2 dimensiones con valores iniciales, sizeof, funciones con parámetros, valores por defecto y return.',
      'if / else, switch / case, for, while, do-while, break, continue, operador ternario, operadores de bits (& | ^ ~ << >>) y conversiones (int)x.',
      'Los enteros se desbordan como en la placa (int es de 16 bits en Arduino AVR y de 32 en ESP32, Pico y Arduino ARM).'
    ],
    funciones: [
      'Pines: pinMode (INPUT, OUTPUT, INPUT_PULLUP), digitalWrite, digitalRead, analogRead, analogWrite, tone, noTone.',
      'Pulsos y registros: pulseIn (eco del HC-SR04, sensor de flujo, señales PWM), shiftOut y shiftIn (74HC595, 74HC165).',
      'Interrupciones: attachInterrupt, detachInterrupt, digitalPinToInterrupt (RISING, FALLING, CHANGE, LOW), interrupts, noInterrupts.',
      'Memoria EEPROM (EEPROM.h): read, write, update, get, put (también con struct) y EEPROM[i]. Se guarda con el circuito.',
      'Tiempo: millis, micros, delay, delayMicroseconds.',
      'Matemáticas: abs, min, max, constrain, map, pow, sqrt, sq, sin, cos, tan, atan2, floor, ceil, round, random, randomSeed y más.',
      'Bits: bitRead, bitWrite, bitSet, bitClear, bit, lowByte, highByte.',
      'Texto: los métodos comunes de String (length, substring, indexOf, toInt, toFloat, trim, replace…), sprintf, dtostrf, strcpy, strcmp, atoi y similares. F("…") y PROGMEM se aceptan.',
      'Monitor serie: Serial.begin, print, println, write (con DEC, HEX, BIN, OCT y decimales), available, read, peek, parseInt, parseFloat, readString, readStringUntil, setTimeout. Para enviarle datos usa el cuadro del monitor serie.',
      'ESP32: ledcAttach, ledcSetup, ledcAttachPin, ledcWrite y ledcWriteTone.'
    ],
    librerias: [
      'Comunicación: Wire.h (I2C a mano, también el escáner I2C), SPI.h (SPI.transfer), EEPROM.h.',
      'Pantallas: LiquidCrystal_I2C, LiquidCrystal, TM1637Display, LedControl, Adafruit_NeoPixel, Adafruit_SSD1306 y Adafruit_SH110X (con Adafruit_GFX).',
      'Motores y entradas: Servo (y ESP32Servo), Stepper, AccelStepper (básico), Keypad.',
      'Sensores: DHT (DHT11/DHT22), OneWire + DallasTemperature (DS18B20), HX711, RTClib (DS1307, DS3231, PCF8563), Adafruit_MPU6050, Adafruit_BMP280, Adafruit_BME280, Adafruit_BMP085 (BMP180), BH1750, Adafruit_SHT31, Adafruit_AHTX0, Adafruit_VL53L0X, VL53L1X, Adafruit_INA219, INA226, Adafruit_MLX90614, Adafruit_HMC5883_U, QMC5883LCompass, Adafruit_ADXL345_U, AS5600, max6675, Adafruit_MAX31855 y Adafruit_MCP3008.'
    ],
    pantallas: [
      'Display de 7 segmentos de 1 dígito: por pines, con 74HC595 (shiftOut) o con el decodificador CD4511. Barra de 10 LEDs.',
      'LCD 16×2 y 20×4 (I2C y en paralelo) con caracteres propios (createChar); cada pantalla con su propia dirección.',
      'TM1637 de 4 dígitos; MAX7219: matriz 8×8, 8 dígitos y matriz 32×8 (con LedControl o SPI a mano).',
      'NeoPixel (tira y anillo, se pueden encadenar) y OLED 0.96" y 1.3" (texto, píxeles, líneas, rectángulos, círculos, triángulos e imágenes).'
    ],
    componentes: [
      'LEDs, LED RGB, barra de LEDs, display de 7 segmentos, láser y buzzer activo y pasivo.',
      'Botones, interruptores, potenciómetros, LDR, fotodiodo, fototransistor, termistores, TMP36 y LM35.',
      'Módulos con salida analógica o digital: gas (MQ), llama, sonido, PIR, IR, seguidores de línea (TCRT5000, 3 y 5 canales, QTR-8A), humedad de suelo, lluvia, joystick, ACS712 y más.',
      'Teclados matriciales 4×4 y 3×4 y encoder KY-040: se presionan y se giran con el cursor durante la simulación.',
      'Relevadores, puentes H (L298N, L293D, TB6612FNG…), módulo MOSFET IRF520 y, a través de ellos, motores, bombas, ventiladores y solenoides.',
      'Motores paso a paso 28BYJ-48 (con ULN2003) y NEMA (con A4988, DRV8825, TMC2209 o TB6600); motor brushless con ESC; servos.',
      'Sensores ultrasónicos HC-SR04 y JSN-SR04T (pulseIn), sensor de flujo YF-S201 (interrupciones), bocina y buzzer pasivo (tone).',
      'Sensores I2C y SPI: sus valores (humedad, aceleración, presión…) se ajustan en Propiedades de cada pieza.',
      'Chips: 74HC595, 74HC165, CD4017, CD4060, CD4511, 74HC74, compuertas 74HC00/04/08/14, 74HC138, 74HC4051, ULN2003/ULN2803, PCF8574 y MCP3008.'
    ],
    noAcepta: 'No acepta otras librerías, código de bajo nivel (registros como PORTB, ensamblador), WiFi ni Bluetooth, ni funciones específicas de cada placa (salvo el PWM ledc del ESP32). Tampoco herencia, plantillas (template) ni memoria dinámica (new, malloc).'
  };
})(window);
