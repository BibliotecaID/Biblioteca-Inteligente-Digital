/* =====================================================================================================
   ARDUINO · EJECUCIÓN (la "placa virtual" que corre el código del estudiante)
   -----------------------------------------------------------------------------------------------------
   - A.h: funciones puras que usa el código generado (enteros que se desbordan como en la placa,
     textos, formato de números de Serial.print, sprintf…). El compilador también las usa para
     calcular constantes.
   - A.Maquina: una por placa. Lleva el tiempo virtual (millis, micros, delay), el estado de los pines,
     el puerto serie y los avisos. Ejecuta el programa por "tramos": en cada paso de la simulación
     (20 veces por segundo) avanza hasta alcanzar el tiempo real o hasta su límite de trabajo, así un
     ciclo infinito nunca congela el navegador.
   - El hardware se toca a través de un "puerto" (ver programa.js): así la misma máquina corre dentro
     del simulador o en la página de pruebas.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino;

  /* ============================================ AYUDAS PURAS ======================================= */
  var H = A.h = {
    s8: function (x) { return (x << 24) >> 24; },
    u8: function (x) { return x & 255; },
    s16: function (x) { return (x << 16) >> 16; },
    u16: function (x) { return x & 65535; },
    s32: function (x) { return x | 0; },
    u32: function (x) { return x >>> 0; },
    i64: function (x) { return isFinite(x) ? Math.trunc(x) : 0; },
    u64: function (x) { return isFinite(x) ? (x < 0 ? 0 : Math.trunc(x)) : 0; },
    b: function (x) { return x ? 1 : 0; },
    f32: Math.fround
  };

  /** Texto de un String, const char* o arreglo de char (hasta el '\0'). */
  H.txt = function (x) {
    if (typeof x === 'string') return x;
    if (x && typeof x.length === 'number') {
      var s = '';
      for (var i = 0; i < x.length && x[i] !== 0; i++) s += String.fromCharCode(x[i] & 255);
      return s;
    }
    return x == null ? '' : String(x);
  };

  /** Como Print::printFloat de Arduino: nan, inf, ovf y redondeo a "dig" decimales. */
  H.flot = function (v, dig, f32) {
    dig = dig == null ? 2 : Math.max(0, Math.min(20, Math.floor(dig)));
    if (isNaN(v)) return 'nan';
    if (!isFinite(v)) return 'inf';
    if (v > 4294967040.0 || v < -4294967040.0) return 'ovf';
    var F = f32 ? Math.fround : function (x) { return x; };
    var s = '';
    v = F(v);
    if (v < 0) { s = '-'; v = -v; }
    var r = 0.5;
    for (var i = 0; i < dig; i++) r = F(r / 10);
    v = F(v + r);
    var ent = Math.floor(v);
    var resto = F(v - ent);
    s += String(ent);
    if (dig > 0) s += '.';
    while (dig-- > 0) { resto = F(resto * 10); var d = Math.floor(resto); s += d; resto = F(resto - d); }
    return s;
  };

  /** Entero en base 10 (con signo) o en 2, 8, 16… (complemento a 2 de 32 bits, como Arduino). */
  H.ent = function (v, base) {
    if (base == null || base === 10) return String(v);
    if (base === 0) return String.fromCharCode(v & 255);
    if (base < 2 || base > 36) base = 10;
    var u = v < 0 ? (v >= -2147483648 ? v >>> 0 : v + 18446744073709551616) : v;
    return u.toString(base).toUpperCase();
  };

  /** Texto de un valor según su tipo: 's' texto · 'c' char · 'b' bool · 'f' float · 'i'/'u' enteros. */
  H.aTexto = function (v, tag, extra, f32) {
    switch (tag) {
      case 's': case 'a': return H.txt(v);
      case 'c': return extra != null ? H.ent(v, extra) : String.fromCharCode(v & 255);
      case 'f': return H.flot(v, extra == null ? 2 : extra, f32);
      case 'b': return v ? '1' : '0';
      default: return H.ent(v, extra == null ? 10 : extra);
    }
  };

  /** Arreglo de n dimensiones lleno con el valor por defecto (cada arreglo recuerda su valor por defecto). */
  H.arr = function (dims, def) {
    function hacer(k) {
      var n = dims[k], a = new Array(n);
      for (var i = 0; i < n; i++) a[i] = k + 1 < dims.length ? hacer(k + 1) : (typeof def === 'function' ? def() : def);
      Object.defineProperty(a, '$d', { value: k + 1 < dims.length ? [] : (typeof def === 'function' ? def() : def), writable: true });
      return a;
    }
    return hacer(0);
  };
  /** Copia de un struct o arreglo (los struct se pasan y asignan por valor). Los objetos de librería no se copian. */
  H.copiar = function cp(v) {
    if (Array.isArray(v)) { var a = v.map(cp); Object.defineProperty(a, '$d', { value: v.$d, writable: true }); return a; }
    if (v && typeof v === 'object' && !v.$lib) { var o = {}; for (var k in v) o[k] = cp(v[k]); return o; }
    return v;
  };
  /** Pone valores en un struct recién creado (listas { … } de los struct). */
  H.asignar = function (o, vals) { for (var k in vals) o[k] = vals[k]; return o; };
  /** Marca un arreglo hecho con una lista {…} con su valor por defecto. */
  H.marcar = function (a, def, prof) {
    Object.defineProperty(a, '$d', { value: prof > 1 ? [] : def, writable: true });
    if (prof > 1) for (var i = 0; i < a.length; i++) H.marcar(a[i], def, prof - 1);
    return a;
  };
  /** Copia los caracteres de un texto en un arreglo de char (con '\0'). */
  H.aChars = function (s, n) {
    var a = [], i;
    for (i = 0; i < s.length; i++) a.push(H.s8(s.charCodeAt(i)));
    a.push(0);
    if (n != null) { while (a.length < n) a.push(0); }
    return H.marcar(a, 0, 1);
  };

  /* ------------------------------------------------ texto C ----------------------------------------- */
  /** Escribe un texto dentro de un arreglo de char. Devuelve false si no cupo. */
  H.escribirChars = function (arr, s, desde) {
    desde = desde || 0;
    var cabe = true, i;
    for (i = 0; i < s.length; i++) {
      if (desde + i >= arr.length) { cabe = false; break; }
      arr[desde + i] = H.s8(s.charCodeAt(i));
    }
    if (desde + i < arr.length) arr[desde + i] = 0; else cabe = false;
    return cabe;
  };

  /** printf de C (lo que usan sprintf y snprintf). avr: en Arduino AVR %f escribe "?" como la placa real. */
  H.printf = function (fmt, args, avr) {
    var out = '', k = 0, i = 0;
    function arg() { return k < args.length ? args[k++] : { v: 0, tag: 'i' }; }
    while (i < fmt.length) {
      var c = fmt[i];
      if (c !== '%') { out += c; i++; continue; }
      var m = /^%([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d+))?(hh|h|ll|l|z|j|t|L)?([diuxXocsfFeEgGp%])/.exec(fmt.slice(i));
      if (!m) { out += c; i++; continue; }
      i += m[0].length;
      var flags = m[1], ancho = m[2], prec = m[3], conv = m[5];
      if (conv === '%') { out += '%'; continue; }
      if (ancho === '*') ancho = arg().v; else ancho = ancho ? parseInt(ancho, 10) : 0;
      if (prec === '*') prec = arg().v; else prec = prec != null ? parseInt(prec, 10) : null;
      var a = arg(), s;
      switch (conv) {
        case 'd': case 'i': {
          var n = Math.trunc(+a.v) || 0, neg = n < 0;
          s = String(Math.abs(n));
          if (prec != null) while (s.length < prec) s = '0' + s;
          s = (neg ? '-' : (flags.indexOf('+') >= 0 ? '+' : (flags.indexOf(' ') >= 0 ? ' ' : ''))) + s;
          break;
        }
        case 'u': {
          var u = Math.trunc(+a.v) || 0;
          if (u < 0) u = avr && m[4] !== 'l' && m[4] !== 'll' ? u & 65535 : u >>> 0;
          s = String(u);
          break;
        }
        case 'x': case 'X': case 'o': {
          var x = Math.trunc(+a.v) || 0;
          if (x < 0) x = avr && m[4] !== 'l' && m[4] !== 'll' ? x & 65535 : x >>> 0;
          s = x.toString(conv === 'o' ? 8 : 16);
          if (conv === 'X') s = s.toUpperCase();
          if (prec != null) while (s.length < prec) s = '0' + s;
          if (flags.indexOf('#') >= 0 && x) s = (conv === 'o' ? '0' : (conv === 'X' ? '0X' : '0x')) + s;
          break;
        }
        case 'c': s = String.fromCharCode((+a.v) & 255); break;
        case 's': s = H.txt(a.v); if (prec != null) s = s.slice(0, prec); break;
        case 'p': s = '0x0'; break;
        default: {   // f F e E g G
          if (avr) { s = '?'; break; }
          var f = +a.v, p = prec == null ? 6 : prec;
          if (isNaN(f)) s = 'nan'; else if (!isFinite(f)) s = f < 0 ? '-inf' : 'inf';
          else if (conv === 'f' || conv === 'F') s = f.toFixed(p);
          else if (conv === 'e' || conv === 'E') { s = f.toExponential(p).replace(/e([+-])(\d)$/, 'e$10$2'); if (conv === 'E') s = s.toUpperCase(); }
          else { s = String(Number(f.toPrecision(p || 1))); if (conv === 'G') s = s.toUpperCase(); }
          if (f >= 0 && flags.indexOf('+') >= 0) s = '+' + s;
        }
      }
      if (s.length < ancho) {
        if (flags.indexOf('-') >= 0) while (s.length < ancho) s += ' ';
        else if (flags.indexOf('0') >= 0 && /[diuxXofFeEgG]/.test(conv) && !(prec != null && /[diuxXo]/.test(conv))) {
          var signo = /^[-+ ]/.test(s) ? s[0] : '', cuerpo = signo ? s.slice(1) : s;
          while (cuerpo.length + signo.length < ancho) cuerpo = '0' + cuerpo;
          s = signo + cuerpo;
        } else while (s.length < ancho) s = ' ' + s;
      }
      out += s;
    }
    return out;
  };

  /** dtostrf(valor, ancho, decimales): número con decimales alineado a la derecha (ancho < 0: a la izquierda). */
  H.dtostrf = function (v, ancho, prec) {
    var s;
    if (isNaN(v)) s = 'nan'; else if (!isFinite(v)) s = v < 0 ? '-inf' : 'inf';
    else s = (+v).toFixed(Math.max(0, Math.min(20, prec)));
    var a = Math.abs(ancho);
    if (ancho < 0) while (s.length < a) s += ' '; else while (s.length < a) s = ' ' + s;
    return s;
  };

  /* ================================================= MÁQUINA ======================================= */
  var CPU_MS = 6;           // milisegundos reales máximos por placa en cada paso de la simulación
  var K_OPS = 1000;         // operaciones entre revisiones del reloj (vueltas de ciclo y llamadas)
  var MAX_AVISOS = 40;

  /** Error que detiene el programa (recursión sin fin, etc.). */
  function Detener(msg, linea) { this.$sim = true; this.msg = msg; this.linea = linea; }
  A.Detener = Detener;

  /**
   * prog: resultado de A.compilar (ok). op: { perfil, puerto, nombre }.
   * puerto: { info(id), modo(id, m), nivel(id, v), pwm(id, v|null), tono(id, f|null), servo(id, ang|null),
   *           lcd(filas), leerV(id), flotante(id), resolver(), serie(texto), error(aviso), ahoraReal() }
   */
  function Maquina(prog, op) {
    var M = this;
    M.P = op.perfil;
    M.puerto = op.puerto;
    M.nombre = op.nombre || op.perfil.nombre;
    M.prog = prog;
    M.tv = 0;              // tiempo virtual (ms) del programa
    M.ahora = 0;           // tiempo real de la simulación (ms)
    M.parada = false;
    M.opMs = (M.P.opUs || 1) / 1000;
    M.K = K_OPS;
    M.pines = {};
    M.avisados = {}; M.nAvisos = 0;
    M.resueltos = 0; M.sucio = false;
    M.temporizadores = [];
    M.ventana0 = 0;
    M.serie = { activo: false, baud: 9600, txFin: 0, salida: '', rx: [], timeout: 1000, desbordo: false, usado: false };
    M.rng = 1;
    M.objetos = {};
    M.flancos = {};        // id → últimos cambios [{ t, v }] (pulseIn del HC-SR04 mira el pulso de TRIG)
    M.isr = null;          // interrupciones: id → { fn, modo, ult, tUlt, pendientes, num }
    M.intHab = true;       // interrupts() / noInterrupts()
    M.enISR = false;
    M.R = A.construirR(M);
    M.inst = prog.fabrica(M.R);
    M.gen = M.inst.main();
  }
  A.Maquina = Maquina;

  Maquina.prototype.linea = function () { return this.inst ? this.inst.L() : 0; };
  /** Tiempo virtual exacto en ms (incluye las operaciones del tramo actual). */
  Maquina.prototype.ahoraV = function () { return this.tv + (this.inst ? this.inst.cnt() : 0) * this.opMs; };

  /** Aviso para la pestaña Revisión: nivel 'error' | 'advertencia' | 'sugerencia'. */
  Maquina.prototype.avisar = function (nivel, titulo, msg, linea) {
    if (linea == null) linea = this.linea();
    var k = nivel + '|' + titulo + '|' + linea;
    if (this.avisados[k] || this.nAvisos >= MAX_AVISOS) return;
    this.avisados[k] = true; this.nAvisos++;
    this.puerto.error({ clave: 'codigo', nivel: nivel, vars: { titulo: titulo, msg: msg, linea: linea, donde: linea ? ' · línea ' + linea : '' } });
  };

  Maquina.prototype.caer = function (e) {
    this.parada = true;
    var msg, linea = this.linea();
    if (e && e.$sim) { msg = e.msg; if (e.linea != null) linea = e.linea; }
    else if (e instanceof RangeError) msg = 'Se acabó la memoria de la placa: casi siempre es una función que se llama a sí misma sin fin. La placa real se reiniciaría o se colgaría.';
    else {
      if (w.console) console.error('[lab] error interno al ejecutar el código', e);
      msg = 'Error interno del simulador (' + (e && e.message) + '). Tu código puede estar bien: avísale al autor del laboratorio con el código que usabas.';
    }
    this.avisar('error', 'El programa se detuvo', msg, linea);
    this.finTick();
  };

  /* ----------------------------------------------- pines ------------------------------------------- */
  Maquina.prototype.pin = function (id) {
    return this.pines[id] || (this.pines[id] = { modo: null, nivel: 0, pwm: null, soft: false, acc: 0, desde: this.tv, cambios: 0 });
  };

  /** Nivel de salida con contabilidad para el PWM por software (parpadeos más rápidos que la simulación). */
  Maquina.prototype.ponerNivel = function (id, v) {
    var p = this.pin(id), t = this.ahoraV(), cambio = p.nivel !== v;
    if (p.pwm != null) { p.pwm = null; this.puerto.pwm(id, null); }
    if (this.puerto.logico) this.puerto.logico(id, v);
    if (cambio) {
      if (p.nivel) p.acc += t - p.desde;
      p.desde = t; p.cambios++; p.nivel = v;
      this.sucio = true;
      var h = this.flancos[id] || (this.flancos[id] = []);
      h.push({ t: t, v: v });
      if (h.length > 6) h.shift();
    }
    if (!p.soft) this.puerto.nivel(id, v);
    // chips lógicos conectados a este pin (74HC595, CD4017…) reaccionan al flanco al instante
    if (cambio && this.puerto.flanco) this.puerto.flanco(id, v);
  };

  /** Nivel lógico de un pin: primero lo que maneja la red digitalmente (otra salida, un chip), si no su voltaje. */
  Maquina.prototype.nivelPin = function (id) {
    var lg = this.puerto.leerLogico ? this.puerto.leerLogico(id, this.ahoraV()) : null;
    if (lg != null) return lg;
    if (this.puerto.flotante(id)) return null;
    var v = this.puerto.leerV(id), L = this.P.logica, p = this.pin(id);
    if (v > L * 0.6) p.lect = 1; else if (v < L * 0.3) p.lect = 0;
    return p.lect || 0;
  };

  /* ---------------------------------------------- interrupciones ----------------------------------- */
  // Se atienden al inicio de cada paso (también mientras el programa está en un delay). Las señales
  // rápidas (sensor de flujo, PWM, tone) se cuentan de forma exacta con su frecuencia; los botones se
  // leen por nivel. Cada función de interrupción corre completa, como en la placa.
  var MAX_ISR = 400;
  /** Al inicio de cada paso: lee las entradas por nivel (botones) y ve qué pines reciben pulsos periódicos. */
  Maquina.prototype.atenderInterrupciones = function (ahora) {
    if (!this.isr) return;
    for (var id in this.isr) {
      var c = this.isr[id], lista = this.puerto.senales ? this.puerto.senales(id) : [];
      c.sen = periodica(lista);
      c.ev = conEventos(lista);
      if (c.sen || c.ev) { c.ult = null; continue; }
      var lv = this.nivelPin(id);
      if (lv != null) {
        if (c.ult != null && lv !== c.ult) {
          if (c.modo === 1 || (c.modo === 3 && lv === 1) || (c.modo === 2 && lv === 0)) c.pendientes++;
        }
        if (c.modo === 0 && lv === 0) c.pendientes = Math.max(c.pendientes, 1);
        c.ult = lv;
      }
    }
    this.correrPendientes(Math.min(this.tv, ahora));
  };

  /** Cuenta los pulsos periódicos hasta el tiempo "hasta" de la placa y corre las interrupciones pendientes. */
  Maquina.prototype.correrPendientes = function (hasta) {
    if (!this.isr) return;
    for (var id in this.isr) {
      var c = this.isr[id];
      if (c.sen && hasta > c.tUlt) {
        var hz = c.sen.hz / 1000, a = c.tUlt, b = hasta;
        var subidas = Math.floor(b * hz) - Math.floor(a * hz), bajadas = Math.floor(b * hz - c.sen.duty) - Math.floor(a * hz - c.sen.duty);
        c.pendientes += Math.max(0, c.modo === 3 ? subidas : c.modo === 2 ? bajadas : c.modo === 1 ? subidas + bajadas : 0);
      }
      if (c.ev && hasta > c.tUlt) {   // cambios con hora (encoder): cada interrupción corre a la hora de su flanco
        c.ev.cambios.forEach(function (x) {
          if (x.t > c.tUlt && x.t <= hasta && (c.modo === 1 || (c.modo === 3 && x.v) || (c.modo === 2 && !x.v))) (c.cola || (c.cola = [])).push(x.t);
        });
      }
      if (hasta > c.tUlt) c.tUlt = hasta;
    }
    if (!this.intHab) return;
    for (var id2 in this.isr) {
      var c2 = this.isr[id2];
      if (c2.pendientes > MAX_ISR) {
        this.avisar('advertencia', 'Demasiadas interrupciones', 'Llegan más de ' + MAX_ISR + ' interrupciones por cada paso de la simulación en el pin ' + c2.nombre + '; algunas no se atienden.');
        c2.pendientes = MAX_ISR;
      }
      while (c2.pendientes > 0 && !this.parada) { c2.pendientes--; this.correrISR(c2.fn); }
      if (c2.cola && c2.cola.length) {
        c2.cola.sort(function (a, b) { return a - b; });
        while (c2.cola.length && !this.parada) this.correrISR(c2.fn, c2.cola.shift());
      }
    }
  };
  function periodica(lista) {
    for (var i = 0; i < (lista || []).length; i++) { var s = lista[i]; if ((s.tipo === 'pulsos' || s.tipo === 'pwm') && s.hz > 0) return s; }
    return null;
  }
  function conEventos(lista) {
    for (var i = 0; i < (lista || []).length; i++) if (lista[i].tipo === 'eventos') return lista[i];
    return null;
  }
  Maquina.prototype.correrISR = function (fn, t) {
    // si loop() está en un delay, su reloj marca cuándo despierta: la interrupción ve la hora real
    var L = this.inst.L(), tvGuardado = this.tv, cnt = this.inst.cnt();
    if (t != null) { this.tv = Math.min(t, this.ahora); this.inst.cnt(0); }
    else if (this.tv > this.ahora) this.tv = this.ahora;
    var g = fn(), vueltas = 0;
    this.enISR = true;
    try {
      for (;;) {
        var r = g.next();
        if (r.done) break;
        if (++vueltas > 40) { this.avisar('advertencia', 'La interrupción tarda demasiado', 'Una función de interrupción debe ser muy corta (sin ciclos largos ni delay): mientras corre, la placa no hace nada más.'); g.return(); break; }
      }
    } catch (e) { this.enISR = false; this.caer(e); return; }
    this.enISR = false;
    this.inst.L(L);
    this.tv = Math.max(this.tv, tvGuardado);
    this.inst.cnt(cnt);
  };

  /* -------------------------------------------------- EEPROM --------------------------------------- */
  Maquina.prototype.memoriaEE = function () {
    if (this.ee) return this.ee;
    var n = this.P.eeprom || 0, a = new Uint8Array(n), guardado = this.puerto.eeprom ? this.puerto.eeprom.leer() : {};
    a.fill(255);
    Object.keys(guardado || {}).forEach(function (k) { var i = +k; if (i >= 0 && i < n) a[i] = guardado[k] & 255; });
    this.ee = { mem: a, sucio: false, ultGuardado: 0, escrituras: {} };
    return this.ee;
  };
  Maquina.prototype.guardarEE = function (forzar) {
    var E = this.ee;
    if (!E || !E.sucio || !this.puerto.eeprom) return;
    if (!forzar && this.ahora - E.ultGuardado < 1000) return;
    var obj = {};
    for (var i = 0; i < E.mem.length; i++) if (E.mem[i] !== 255) obj[i] = E.mem[i];
    this.puerto.eeprom.guardar(obj);
    E.sucio = false; E.ultGuardado = this.ahora;
  };

  /** Antes de leer un pin: si una salida cambió en este tramo, se recalcula el circuito (con límite). */
  Maquina.prototype.antesDeLeer = function () {
    if (this.sucio && this.resueltos < 4) { this.resueltos++; this.sucio = false; this.finPwm(true); this.puerto.resolver(); }
  };

  /* ------------------------------------------------ tramos ----------------------------------------- */
  Maquina.prototype.inicioTick = function () {
    var t = this.tv;
    this.ventana0 = t; this.resueltos = 0;
    for (var id in this.pines) { var p = this.pines[id]; p.acc = 0; p.cambios = 0; p.desde = t; }
  };

  /** PWM por software: si un pin cambió 2 o más veces en el tramo, se muestra su brillo promedio. */
  Maquina.prototype.finPwm = function (parcial) {
    var ventana = this.ahoraV() - this.ventana0;
    for (var id in this.pines) {
      var p = this.pines[id];
      if (p.modo !== 'OUTPUT' || p.pwm != null) continue;
      if (p.cambios >= 2 && ventana > 0.5) {
        var alto = p.acc + (p.nivel ? this.ahoraV() - p.desde : 0);
        var duty = Math.max(0, Math.min(1, alto / ventana));
        p.soft = true;
        this.puerto.pwm(id, Math.round(duty * 255));
      } else if (p.soft && !parcial) {
        p.soft = false;
        this.puerto.pwm(id, null);
        this.puerto.nivel(id, p.nivel);
      }
    }
  };

  Maquina.prototype.finTick = function () {
    var S = this.serie;
    if (S.salida) { this.puerto.serie(S.salida); S.salida = ''; }
    var ahora = this.ahora;
    if (this.temporizadores.length) {
      this.temporizadores = this.temporizadores.filter(function (tm) { if (ahora >= tm.fin) { tm.fn(); return false; } return true; });
    }
    this.finPwm(false);
    if (this.ee && this.ee.sucio) this.guardarEE(false);
  };

  /** Avanza el programa hasta el tiempo real "ahora" (ms de la simulación). */
  Maquina.prototype.paso = function (ahora) {
    this.ahora = ahora;
    if (this.parada) { this.finTick(); return; }
    this.inicioTick();
    this.atenderInterrupciones(ahora);
    if (this.parada) { this.finTick(); return; }
    if (this.tv <= ahora) {
      var t0 = performance.now(), it = this.gen, r;
      for (;;) {
        try { r = it.next(); }
        catch (e) { this.caer(e); return; }
        if (r.done) { this.parada = true; break; }
        if (r.value === 1) this.tv += this.K * this.opMs;
        if (this.isr) { this.correrPendientes(Math.min(this.tv, ahora)); if (this.parada) return; }
        if (this.tv > ahora) break;
        if (performance.now() - t0 > CPU_MS) { this.tv = ahora; break; }
      }
    }
    if (this.isr && !this.parada) this.correrPendientes(ahora);
    this.finTick();
  };

  /* ---------------------------------------------- puerto serie ------------------------------------- */
  /** Escribe en el puerto serie con su tiempo real de envío (bufer de 64 caracteres). Generador. */
  Maquina.prototype.enviar = function* (texto) {
    var S = this.serie;
    if (!this.P.serie) throw new Detener('Esta placa no tiene puerto serie.', this.linea());
    if (!S.activo) {
      this.avisar('advertencia', 'Falta Serial.begin()', 'Usaste el puerto serie sin abrirlo. Escribe Serial.begin(9600); dentro de setup(): sin eso la placa no envía nada.');
      return;
    }
    if (!texto.length) return;
    S.salida += texto;
    var porCar = 10000 / S.baud;
    S.txFin = Math.max(S.txFin, this.ahoraV()) + texto.length * porCar;
    var lleno = S.txFin - this.ahoraV() - 64 * porCar;
    if (lleno > 0 && !this.enISR) { this.tv += lleno; if (this.tv > this.ahora) yield 2; }
  };

  /** Datos que llegan desde el cuadro del monitor serie. */
  Maquina.prototype.recibir = function (texto) {
    var S = this.serie;
    if (!S.activo) return;
    for (var i = 0; i < texto.length; i++) {
      if (S.rx.length >= 64) {
        if (!S.desbordo) { S.desbordo = true; this.avisar('advertencia', 'Se perdieron datos del monitor serie', 'La placa guarda solo 64 caracteres recibidos: lee los datos con Serial.read() más seguido.', 0); }
        break;
      }
      S.rx.push(texto.charCodeAt(i) & 255);
    }
  };

  /** Espera un carácter con el tiempo límite de Serial.setTimeout. Devuelve el código o -1. Generador. */
  Maquina.prototype.esperarCar = function* (consumir) {
    var S = this.serie, limite = this.ahoraV() + S.timeout;
    for (;;) {
      if (S.rx.length) return consumir ? S.rx.shift() : S.rx[0];
      if (this.ahoraV() >= limite) return -1;
      this.tv = Math.min(limite, Math.max(this.tv, this.ahora) + 10);
      yield 2;
    }
  };

  /* ---------------------------------------------- tiempo -------------------------------------------- */
  Maquina.prototype.esperar = function* (ms) {
    if (!(ms > 0)) return;
    if (this.enISR) {
      this.avisar('advertencia', 'delay() dentro de una interrupción', 'Dentro de una función de interrupción delay() no funciona (en la placa real se queda trabada o no espera). Usa una variable volatile y haz la espera en loop().');
      return;
    }
    this.tv = this.ahoraV() + ms;
    this.inst.cnt(0);
    if (this.tv > this.ahora) yield 2;
  };

  /* ------------------------------------------- números al azar -------------------------------------- */
  // Igual que random() de avr-libc (Park–Miller): misma secuencia que la placa si no hay randomSeed.
  Maquina.prototype.azar = function () {
    var x = this.rng;
    if (x === 0) x = 123459876;
    var hi = Math.floor(x / 127773), lo = x % 127773;
    x = 16807 * lo - 2836 * hi;
    if (x < 0) x += 0x7fffffff;
    this.rng = x;
    return x % 0x80000000;
  };
})(window);
