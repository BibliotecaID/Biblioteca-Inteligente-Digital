/* =====================================================================================================
   PRUEBAS DEL INTÉRPRETE DE ARDUINO (pruebas/arduino.html)
   -----------------------------------------------------------------------------------------------------
   Cada prueba compila un sketch para una placa y lo ejecuta en una placa virtual con un "puerto" falso:
   las entradas (voltaje de cada pin) las da la prueba y las salidas se anotan. El tiempo avanza en pasos
   de 50 ms como en el simulador, pero sin esperar (un minuto simulado tarda milisegundos).
   Grupos: 1) los 11 programas del simulador contra su imitación en JavaScript, 2) los ejemplos de
   código, 3) el lenguaje (tipos, desbordes, String, arreglos…), 4) errores con su línea, 5) ejecución.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino, H = A.h;
  var filas = [], bien = 0, mal = 0;

  /* --------------------------------------------- placa virtual ------------------------------------- */
  function nuevoEstado() { return { t: 0, modos: {}, nivel: {}, pwm: {}, tono: {}, servo: {}, lcd: [], serie: '', avisos: [], baud: null, logico: {} }; }
  /** Chip lógico conectado a pines de la placa: { chip: '595', con: { D11: 'SER', … }, fijas: { OE: 0 } } */
  function chipVirtual(def, E) {
    var CH = LAB.logica.chips[def.chip], porChip = {};
    Object.keys(def.con).forEach(function (b) { porChip[def.con[b]] = b; });
    var o = { def: CH, s: CH.nuevo ? CH.nuevo() : {}, ult: {}, con: def.con, porChip: porChip };
    o.ent = function (p) {
      var b = porChip[p];
      if (b && E.logico[b] != null) return E.logico[b];
      if (def.fijas && def.fijas[p] != null) return def.fijas[p];
      return 0;
    };
    return o;
  }
  /**
   * Piezas conectadas (pantallas, sensores…): [{ tipo: 'lcd-16x2-i2c', pines: { SDA: 'A4', SCL: 'A5' }, props: {}, d }].
   * Un pin va a un pin de la placa ('D6') o a una red propia ('n1') para encadenar piezas.
   */
  function dispositivosFalsos(E, op) {
    var lista = (op.dispositivos || []).map(function (x, i) {
      var dev = { id: 'dev' + i, tipo: x.tipo, props: x.props || {}, rt: x.rt || {}, pines: x.pines || {}, d: x.d };
      dev.vivo = function () { return x.vivo !== false; };
      dev.placa = function (p) { var v = dev.pines[p]; return v && E.P.porId[v] ? [v] : []; };
      dev.red = function (p) { var v = dev.pines[p]; return v ? enRedDe(v, dev) : []; };
      dev.volt = function (p) { return (x.volts || {})[p] || 0; };
      dev.guardar = function (k, v) { dev.props[k] = v; };
      return dev;
    });
    function conPin(dev, red) { return Object.keys(dev.pines).filter(function (k) { return dev.pines[k] === red; })[0]; }
    function vista(dev, pin) { var o = Object.create(dev); o.pin = pin; return o; }
    function enRedDe(red, sin) { return lista.filter(function (d) { return d !== sin && conPin(d, red); }).map(function (d) { return vista(d, conPin(d, red)); }); }
    E.devs = lista;
    return {
      enRed: function (id) { return enRedDe(id, null); },
      enI2C: function () { return lista.filter(function (d) { var s = d.pines.SDA; return s && E.P.porId[s] && E.P.porId[s].f.indexOf('SDA') >= 0; }).map(function (d) { return vista(d, 'SDA'); }); }
    };
  }
  function puerto(E, entrada, op) {
    op = op || {};
    var chips = (op.chips || []).map(function (c) { return chipVirtual(c, E); });
    E.chips = chips;
    var devs = op.dispositivos ? dispositivosFalsos(E, op) : {};
    E.hist = []; E.fl = [];
    return {
      enRed: devs.enRed, enI2C: devs.enI2C,
      logico: function (id, v) { if (v == null) delete E.logico[id]; else E.logico[id] = v; },
      flanco: function (id, v) {
        if (op.historial && E.fl.length < 50000) E.fl.push(id + v);
        var lista = chips.filter(function (c) { var p = c.con[id]; return p && c.def.flancos && c.def.flancos.indexOf(p) >= 0; });
        var fotos = lista.map(function (c) { var f = {}; (c.def.entradas || []).forEach(function (p) { f[p] = c.ent(p); }); return function (p) { return f[p]; }; });
        lista.forEach(function (c, i) { var p = c.con[id]; if (c.ult[p] === v) return; c.ult[p] = v; c.def.flanco(c.s, p, v, fotos[i]); });
      },
      leerLogico: function (id) {
        for (var i = 0; i < chips.length; i++) {
          var c = chips[i], p = c.con[id];
          if (!p) continue;
          if (c.def.estatico) c.def.estatico(c.s, c.ent);
          var o = c.def.salidas(c.s, c.ent);
          if (o[p] != null) return o[p];
        }
        return null;
      },
      senales: function (id) { return op.senales ? op.senales(id, E) : []; },
      eeprom: op.eeprom ? { leer: function () { return op.eeprom.datos || {}; }, guardar: function (o) { op.eeprom.datos = o; } } : undefined,
      modo: function (id, m) { E.modos[id] = m; },
      nivel: function (id, v) { E.nivel[id] = v ? 1 : 0; if (op.historial && E.hist.length < 20000) E.hist.push(id + (v ? '1' : '0')); },
      pwm: function (id, v) { if (v == null) delete E.pwm[id]; else E.pwm[id] = v; },
      tono: function (id, f) { if (f) E.tono[id] = f; else delete E.tono[id]; },
      servo: function (id, a) { if (a == null) delete E.servo[id]; else E.servo[id] = a; },
      lcd: function (f) { E.lcd = f.slice(); },
      leerV: function (id) {
        var v = entrada ? entrada(id, E.t, E) : null;
        if (v != null) return v;
        if (E.modos[id] === 'OUTPUT') return (E.nivel[id] ? 5 : 0);
        if (E.modos[id] === 'INPUT_PULLUP') return 5;
        return 0;
      },
      flotante: function () { return false; },
      resolver: function () { },
      serie: function (t) { E.serie += t; },
      baudios: function (b) { E.baud = b; },
      error: function (e) { E.avisos.push(e); }
    };
  }

  /** Compila y corre. op: { placa, ms, entrada(id, t, E) → V, serie: [[t, texto]…], en: { t: fn(E) } } */
  function correr(codigo, op) {
    op = op || {};
    var d = LAB.porId[op.placa || 'arduino-uno-r3'], P = A.perfil(d);
    var res = A.compilar(codigo, P), E = nuevoEstado();
    E.res = res; E.P = P;
    if (!res.ok) return E;
    var M = new A.Maquina(res, { perfil: P, puerto: puerto(E, op.entrada, op), nombre: d.nombre });
    E.M = M;
    var entradas = (op.serie || []).slice(), fotos = op.en || {};
    for (var t = 0; t <= (op.ms || 2000); t += 50) {
      E.t = t;
      while (entradas.length && entradas[0][0] <= t) M.recibir(entradas.shift()[1]);
      M.paso(t);
      if (fotos[t]) fotos[t](E);
    }
    M.guardarEE(true);
    return E;
  }

  /* ------------------------------------------------ registro --------------------------------------- */
  function grupo(n) { filas.push('<tr class="grupo"><td colspan="3">' + LAB.util.esc(n) + '</td></tr>'); }
  function prueba(nombre, fn) {
    var r;
    try { r = fn(); } catch (e) { r = 'Excepción: ' + (e && e.stack || e); }
    var ok = r === true;
    if (ok) bien++; else mal++;
    filas.push('<tr><td>' + LAB.util.esc(nombre) + '</td><td class="' + (ok ? 'ok' : 'mal') + '">' + (ok ? 'Pasa' : 'Falla') + '</td><td><pre>' + (ok ? '' : LAB.util.esc(String(r))) + '</pre></td></tr>');
  }
  function sinError(E) {
    if (!E.res.ok) return 'No compila (línea ' + E.res.error.linea + '): ' + E.res.error.msg;
    var errs = E.avisos.filter(function (a) { return a.nivel === 'error'; });
    if (errs.length) return 'Error al ejecutar: ' + errs.map(function (a) { return a.vars.titulo + ' (l. ' + a.vars.linea + '): ' + a.vars.msg; }).join(' | ');
    return true;
  }
  function todo(lista) { for (var i = 0; i < lista.length; i++) if (lista[i] !== true) return lista[i]; return true; }
  function igual(a, b, que) { return a === b ? true : (que || 'valor') + ': se esperaba ' + JSON.stringify(b) + ' y salió ' + JSON.stringify(a); }
  function cerca(a, b, tol, que) { return Math.abs(a - b) <= tol ? true : (que || 'valor') + ': se esperaba ' + b + ' ± ' + tol + ' y salió ' + a; }
  function salidaPin(E, id) {
    if (E.tono[id]) return 'T' + Math.round(E.tono[id]);
    if (E.servo[id] != null) return 'S' + E.servo[id];
    if (E.pwm[id] != null) return E.pwm[id] <= 0 ? 0 : (E.pwm[id] >= 255 ? 1 : 'P' + E.pwm[id]);
    return E.modos[id] === 'OUTPUT' && E.nivel[id] ? 1 : 0;
  }
  function lineas(E) { return E.serie.split('\r\n').filter(function (x) { return x !== ''; }); }

  /* ========================== 1) programas del simulador contra su imitación ======================= */
  function ioFalso(E, P) {
    function id(p) { return typeof p === 'number' ? A.pinDigital(P, p) : (P.porId[p] ? p : A.pinDigital(P, P.constA[p])); }
    return {
      HIGH: 1, LOW: 0, OUTPUT: 'OUTPUT', INPUT: 'INPUT', INPUT_PULLUP: 'INPUT_PULLUP',
      pinMode: function (p, m) { E.modos[id(p)] = m; },
      digitalWrite: function (p, v) { var i = id(p); delete E.pwm[i]; E.nivel[i] = v ? 1 : 0; },
      analogWrite: function (p, v) { var i = id(p); E.modos[i] = 'OUTPUT'; E.pwm[i] = Math.max(0, Math.min(255, Math.round(v))); },
      digitalRead: function (p) { return E.ent(id(p)) > 3 ? 1 : 0; },
      analogRead: function (p) { return Math.round(Math.max(0, Math.min(1, E.ent(id(p)) / 5)) * 1023); },
      millis: function () { return Math.floor(E.t); },
      micros: function () { return Math.floor(E.t * 1000); },
      servo: function (p, a) { var i = id(p); E.modos[i] = 'OUTPUT'; E.servo[i] = a; },
      tone: function (p, f) { var i = id(p); E.modos[i] = 'OUTPUT'; E.tono[i] = f; },
      noTone: function (p) { var i = id(p); delete E.tono[i]; E.nivel[i] = 0; },
      serial: function (t) { E.serie += t + '\r\n'; },
      lcd: function (f, t) { E.lcd[f] = String(t); },
      lcdLimpiar: function () { E.lcd = []; },
      map: function (x, a, b, c, d) { return Math.round((x - a) * (d - c) / (b - a) + c); },
      constrain: function (v, a, b) { return v < a ? a : v > b ? b : v; },
      random: function (a, b) { return a; },
      memoria: {}
    };
  }
  function comparar(progId, op) {
    var pr = LAB.programas[progId], d = LAB.porId['arduino-uno-r3'], P = A.perfil(d);
    var fotosA = {}, fotosB = {};
    (op.tiempos || []).forEach(function (t) {
      fotosA[t] = function (E) { E.fotos = E.fotos || {}; E.fotos[t] = { pines: (op.pines || []).map(function (p) { return salidaPin(E, p); }), lcd: E.lcd.map(function (x) { return String(x || '').trim(); }) }; };
    });
    var B = correr(pr.codigo, { ms: op.ms, entrada: op.entrada, en: fotosA });
    var ok = sinError(B); if (ok !== true) return ok;
    // imitación en JavaScript
    var I = nuevoEstado(); I.ent = function (id) { return op.entrada ? (op.entrada(id, I.t, I) || 0) : 0; };
    var io = ioFalso(I, P), prog = pr.crear();
    if (prog.setup) prog.setup(io, io.memoria);
    var fotosI = {};
    for (var t = 0; t <= op.ms; t += 50) {
      I.t = t;
      if (prog.loop) prog.loop(io, io.memoria);
      if (op.tiempos.indexOf(t) >= 0) fotosI[t] = { pines: (op.pines || []).map(function (p) { return salidaPin(I, p); }), lcd: I.lcd.map(function (x) { return String(x || '').trim(); }) };
    }
    for (var k = 0; k < op.tiempos.length; k++) {
      var tt = op.tiempos[k], a = B.fotos[tt], b = fotosI[tt];
      for (var q = 0; q < a.pines.length; q++) {
        var x = a.pines[q], y = b.pines[q];
        if (x === y) continue;
        var nx = typeof x === 'string' ? parseFloat(x.slice(1)) : x, ny = typeof y === 'string' ? parseFloat(y.slice(1)) : y;
        if (typeof x === 'string' && typeof y === 'string' && x[0] === y[0] && Math.abs(nx - ny) <= (x[0] === 'S' ? 3 : 2)) continue;
        return 't = ' + tt + ' ms, pin ' + op.pines[q] + ': el código da ' + x + ' y la imitación ' + y;
      }
      if (op.lcd && a.lcd.join('|') !== b.lcd.join('|')) return 't = ' + tt + ' ms, LCD: «' + a.lcd.join('|') + '» contra «' + b.lcd.join('|') + '»';
    }
    if (op.serie) { var r2 = op.serie(lineas(B)); if (r2 !== true) return r2; }
    return true;
  }

  function rango(a, b, paso) { var l = []; for (var t = a; t <= b; t += paso) l.push(t); return l; }
  function boton(pin, desde, hasta, alto) { return function (id, t) { if (id === pin) return t >= desde && t < hasta ? 0 : (alto == null ? 5 : alto); return null; }; }

  grupo('1 · Los 11 programas del simulador (su sketch contra su imitación)');
  prueba('parpadeo', function () { return comparar('parpadeo', { ms: 6000, tiempos: rango(250, 5750, 500), pines: ['D13'] }); });
  prueba('boton-led', function () {
    return comparar('boton-led', { ms: 3000, tiempos: [500, 1250, 1500, 2250, 2750], pines: ['D13'], entrada: function (id, t) { if (id === 'D2') return (t >= 1000 && t < 2000) ? 5 : 0; return null; } });
  });
  prueba('pot-brillo', function () {
    return comparar('pot-brillo', { ms: 1500, tiempos: [500, 1000, 1500], pines: ['D9'], entrada: function (id) { return id === 'A0' ? 2.5 : null; }, serie: function (l) { return igual(l[0], '512', 'primera línea'); } });
  });
  prueba('rgb-colores', function () { return comparar('rgb-colores', { ms: 8000, tiempos: rango(500, 7500, 1000), pines: ['D9', 'D10', 'D11'] }); });
  prueba('buzzer-melodia', function () { return comparar('buzzer-melodia', { ms: 5000, tiempos: [150, 550, 950, 1350, 2950, 3500, 4350], pines: ['D8'] }); });
  prueba('ldr-noche', function () {
    return comparar('ldr-noche', { ms: 3000, tiempos: [500, 1250, 2000, 2750], pines: ['D13'], entrada: function (id, t) { return id === 'A0' ? (t < 1500 ? 1 : 4) : null; } });
  });
  prueba('tmp36-serial', function () {
    return comparar('tmp36-serial', { ms: 3200, tiempos: [500, 1500, 2500], pines: ['D13'], entrada: function (id) { return id === 'A0' ? 0.75 : null; }, serie: function (l) { return igual(l[0], 'Temperatura: 24.78 C', 'línea'); } });
  });
  prueba('servo-barrido', function () { return comparar('servo-barrido', { ms: 6000, tiempos: [1000, 2000, 3000, 4000, 5000], pines: ['D9'] }); });
  prueba('semaforo', function () { return comparar('semaforo', { ms: 19000, tiempos: [1000, 3500, 4500, 6000, 8500, 9500, 13500, 14500, 17000], pines: ['D10', 'D11', 'D12'] }); });
  prueba('lcd-hola', function () { return comparar('lcd-hola', { ms: 3200, tiempos: [500, 1500, 2500], pines: [], lcd: true }); });
  prueba('serial-contador', function () {
    return comparar('serial-contador', { ms: 3500, tiempos: [], pines: [], serie: function (l) { return igual(l.slice(0, 4).join('|'), 'Contador: 0|Contador: 1|Contador: 2|Contador: 3', 'líneas'); } });
  });

  /* ============================================== 2) ejemplos ====================================== */
  function ejemplo(id) { return LAB.ejemplosCodigo.filter(function (e) { return e.id === id; })[0].codigo; }
  grupo('2 · Ejemplos de código');
  prueba('Semáforo con delay', function () {
    var f = {};
    var E = correr(ejemplo('semaforo-delay'), { ms: 9500, en: {
      1000: function (E) { f.a = [salidaPin(E, 'D12'), salidaPin(E, 'D11'), salidaPin(E, 'D10')].join(''); },
      5250: function (E) { f.b = [salidaPin(E, 'D12'), salidaPin(E, 'D11'), salidaPin(E, 'D10')].join(''); },
      5750: function (E) { f.c = [salidaPin(E, 'D12'), salidaPin(E, 'D11'), salidaPin(E, 'D10')].join(''); },
      9000: function (E) { f.d = [salidaPin(E, 'D12'), salidaPin(E, 'D11'), salidaPin(E, 'D10')].join(''); } } });
    return todo([sinError(E), igual(f.a, '100', 't=1 s (verde)'), igual(f.b, '010', 't=5.25 s (amarillo)'), igual(f.c, '000', 't=5.75 s (amarillo apagado)'), igual(f.d, '001', 't=9 s (rojo)')]);
  });
  prueba('Semáforo con millis', function () {
    var f = {}, cambios = 0, previo = null;
    var en = {};
    rango(0, 9000, 50).forEach(function (t) { en[t] = function (E) { var v = salidaPin(E, 'D13'); if (previo !== null && v !== previo) cambios++; previo = v; if (t === 1000) f.a = [salidaPin(E, 'D12'), salidaPin(E, 'D11'), salidaPin(E, 'D10')].join(''); if (t === 6000) f.b = [salidaPin(E, 'D12'), salidaPin(E, 'D11'), salidaPin(E, 'D10')].join(''); if (t === 8000) f.c = [salidaPin(E, 'D12'), salidaPin(E, 'D11'), salidaPin(E, 'D10')].join(''); }; });
    var E = correr(ejemplo('semaforo-millis'), { ms: 9000, en: en });
    return todo([sinError(E), igual(f.a, '100', 't=1 s'), igual(f.b, '010', 't=6 s'), igual(f.c, '001', 't=8 s'), cambios > 30 ? true : 'el LED integrado casi no parpadeó (' + cambios + ' cambios)']);
  });
  prueba('Botón con antirrebote', function () {
    var f = {};
    var entrada = function (id, t) { if (id === 'D2') return (t >= 1000 && t < 1300) || (t >= 2000 && t < 2300) ? 0 : 5; return null; };
    var E = correr(ejemplo('boton-antirrebote'), { ms: 3000, entrada: entrada, en: { 900: function (E) { f.a = salidaPin(E, 'D13'); }, 1500: function (E) { f.b = salidaPin(E, 'D13'); }, 2600: function (E) { f.c = salidaPin(E, 'D13'); } } });
    return todo([sinError(E), igual(f.a, 0, 'antes'), igual(f.b, 1, 'tras la 1.ª pulsación'), igual(f.c, 0, 'tras la 2.ª'), igual(lineas(E).join('|'), 'Pulsaciones: 1|Pulsaciones: 2', 'monitor')]);
  });
  prueba('Potenciómetro a PWM', function () {
    var f = {};
    var E = correr(ejemplo('pot-pwm'), { ms: 1000, entrada: function (id) { return id === 'A0' ? 2.5 : null; }, en: { 900: function (E) { f.p = salidaPin(E, 'D9'); } } });
    return todo([sinError(E), igual(f.p, 'P127', 'pin 9'), igual(lineas(E)[0], 'Lectura: 512  Voltaje: 2.50 V  Brillo: 127', 'monitor')]);
  });
  prueba('Motor con puente H', function () {
    var f = {};
    var E = correr(ejemplo('motor-puente-h'), { ms: 800, entrada: function (id) { return id === 'A0' ? 4.5 : null; }, en: { 700: function (E) { f.s = [salidaPin(E, 'D8'), salidaPin(E, 'D7'), salidaPin(E, 'D9')].join(','); } } });
    return todo([sinError(E), igual(f.s, '1,0,P215', 'IN1, IN2, ENA'), igual(lineas(E)[0], 'Velocidad: 215', 'monitor')]);
  });
  prueba('Máquina de estados', function () {
    var f = {};
    function luces(E) { return [salidaPin(E, 'D12'), salidaPin(E, 'D11'), salidaPin(E, 'D10')].join(''); }
    var E = correr(ejemplo('maquina-estados'), { ms: 11000, entrada: boton('D2', 1000, 1200), en: { 2000: function (E) { f.a = luces(E); }, 4000: function (E) { f.b = luces(E); }, 7000: function (E) { f.c = luces(E); }, 10900: function (E) { f.d = luces(E); } } });
    return todo([sinError(E), igual(f.a, '100', 't=2 s'), igual(f.b, '010', 't=4 s'), igual(f.c, '001', 't=7 s'), igual(f.d, '100', 't=10.9 s'),
      igual(lineas(E).join('|'), 'Estado: VERDE|Estado: AMARILLO|Estado: ROJO (cruzan los peatones)|Estado: VERDE', 'monitor')]);
  });
  prueba('Control PID', function () {
    var E = correr(ejemplo('pid'), { ms: 40000, entrada: function (id) { return id === 'A0' ? 2.5 : null; } });
    var ok = sinError(E); if (ok !== true) return ok;
    var ult = lineas(E).pop() || '', m = /Horno: ([\d.]+)/.exec(ult);
    return todo([m ? true : 'sin datos: ' + ult, m ? cerca(parseFloat(m[1]), 50, 2, 'temperatura final') : true]);
  });
  prueba('Contador en 7 segmentos', function () {
    var f = {};
    function segs(E) { return ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'].map(function (p) { return salidaPin(E, p); }).join(''); }
    var E = correr(ejemplo('siete-segmentos'), { ms: 2500, entrada: boton('D12', 1000, 1200), en: { 500: function (E) { f.a = segs(E); }, 2000: function (E) { f.b = segs(E); } } });
    return todo([sinError(E), igual(f.a, '1111110', 'número 0'), igual(f.b, '0110000', 'número 1')]);
  });
  prueba('Comandos por el monitor serie', function () {
    var f = {};
    var E = correr(ejemplo('comandos-serie'), { ms: 2500, serie: [[500, 'on\n'], [1500, '128\n']], en: { 1000: function (E) { f.a = salidaPin(E, 'D9'); }, 2400: function (E) { f.b = salidaPin(E, 'D9'); } } });
    return todo([sinError(E), igual(f.a, 1, 'tras "on"'), igual(f.b, 'P128', 'tras "128"'), igual(lineas(E).slice(1).join('|'), 'LED encendido|Brillo: 128', 'monitor')]);
  });
  prueba('Promedio con un arreglo', function () {
    var E = correr(ejemplo('promedio-arreglo'), { ms: 700, entrada: function (id) { return id === 'A0' ? 1 : null; } });
    return todo([sinError(E), igual(lineas(E)[0], 'Promedio: 204.0  Min: 204  Max: 204', 'monitor')]);
  });
  prueba('Mensaje en una LCD I2C', function () {
    var f = {};
    var E = correr(ejemplo('lcd-mensaje'), { ms: 2500, en: { 2400: function (E) { f.l = E.lcd.join('|'); } } });
    return todo([sinError(E), igual(f.l, 'Hola, mundo!    |Tiempo: 2 s     ', 'pantalla')]);
  });

  /* =============================================== 3) lenguaje ===================================== */
  function salidaDe(codigo, placa) {
    var E = correr(codigo, { ms: 200, placa: placa });
    var ok = sinError(E);
    return ok === true ? lineas(E) : ok;
  }
  function esperar(codigo, esperado, placa) {
    var l = salidaDe(codigo, placa);
    if (typeof l === 'string') return l;
    for (var i = 0; i < esperado.length; i++) if (l[i] !== esperado[i]) return 'línea ' + (i + 1) + ': se esperaba «' + esperado[i] + '» y salió «' + l[i] + '»\nTodo: ' + l.join(' | ');
    return true;
  }
  grupo('3 · El lenguaje');
  prueba('Enteros, desbordes, división y formatos (Uno: int de 16 bits)', function () {
    return esperar([
      'void setup() {',
      '  Serial.begin(9600);',
      '  int a = 32767; a++; Serial.println(a);',
      '  unsigned int u = 0; u--; Serial.println(u);',
      '  long l = 1000 * 60; Serial.println(l);',
      '  long l2 = 1000L * 60; Serial.println(l2);',
      '  Serial.println(7 / 2); Serial.println(7 / 2.0); Serial.println(-7 / 2); Serial.println(-7 % 3);',
      '  float f = 1.0 / 3; Serial.println(f, 4);',
      '  Serial.println(255, HEX); Serial.println(255, BIN); Serial.println(8, OCT); Serial.println(-1, HEX);',
      '  byte b = 250; b += 10; Serial.println(b);',
      '  char c = \'A\'; c++; Serial.println(c); Serial.println(c + 1);',
      '  Serial.println((int)3.99); Serial.println(round(2.5));',
      '  Serial.println(sizeof(int)); Serial.println(sizeof(long));',
      '  bool v = 5; Serial.println(v);',
      '  unsigned long t1 = 4294967295UL; t1 += 2; Serial.println(t1);',
      '  Serial.println(1 << 15);',
      '  int x = 0b1010; bitSet(x, 0); Serial.println(x); bitClear(x, 1); Serial.println(x); bitWrite(x, 7, 1); Serial.println(x);',
      '  Serial.println(bitRead(5, 2)); Serial.println(bit(3));',
      '  Serial.println(lowByte(0x1234), HEX); Serial.println(highByte(0x1234), HEX);',
      '  Serial.println(map(512, 0, 1023, 0, 255)); Serial.println(constrain(300, 0, 255));',
      '  Serial.println(min(3, 8)); Serial.println(max(3.5, 2)); Serial.println(abs(-12));',
      '  Serial.println(pow(2, 10)); Serial.println(sqrt(2), 3); Serial.println(sq(9));',
      '  Serial.println(1.0 / 0); Serial.println(sqrt(-1)); Serial.println(5000000000.0); Serial.println(3.14159, 0);',
      '  Serial.println(true ? "si" : "no"); Serial.println(010);',
      '  int grande = 300 * 300; Serial.println(grande);',
      '}',
      'void loop() {}'
    ].join('\n'), ['-32768', '65535', '-5536', '60000', '3', '3.50', '-3', '-1', '0.3333', 'FF', '11111111', '10', 'FFFFFFFF', '4', 'B', '67', '3', '3', '2', '4', '1', '1', '-32768',
      '11', '9', '137', '1', '8', '34', '12', '127', '255', '3', '3.50', '12', '1024.00', '1.414', '81', 'inf', 'nan', 'ovf', '3', 'si', '8', '24464']);
  });
  prueba('En ESP32 el int es de 32 bits y el ADC de 12', function () {
    return esperar([
      'void setup() {',
      '  Serial.begin(115200);',
      '  int a = 2147483647; a++; Serial.println(a);',
      '  int b = 300 * 300; Serial.println(b);',
      '  Serial.println(sizeof(int));',
      '  Serial.println(1.0 / 3, 6);',
      '}',
      'void loop() {}'
    ].join('\n'), ['-2147483648', '90000', '4', '0.333333'], 'esp32-devkit');
  });
  prueba('String, arreglos, enum, #define, funciones, static, sprintf', function () {
    return esperar([
      'String s = "Hola";',
      'int m[2][3] = {{1, 2, 3}, {4, 5, 6}};',
      'int plano[2][2] = {1, 2, 3, 4};',
      'enum class Modo { APAGADO, LENTO = 5, RAPIDO };',
      '#define DOBLE(x) ((x) * 2)',
      '#define N 4',
      'int datos[N] = {10, 20};',
      'const char* dias[] = {"Lun", "Mar", "Mie"};',
      'typedef unsigned long tiempo_t;',
      'int sumar(int a, int b = 10) { return a + b; }',
      'float sumar(float a, float b) { return a + b + 0.5; }',
      'int fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }',
      'int contar() { static int veces = 0; veces++; return veces; }',
      'void setup() {',
      '  Serial.begin(9600);',
      '  s += " mundo"; Serial.println(s); Serial.println(s.length()); Serial.println(s.substring(5)); Serial.println(s.indexOf(\'m\'));',
      '  s.toUpperCase(); Serial.println(s);',
      '  String n = "  42 "; n.trim(); Serial.println(n.toInt() + 1);',
      '  Serial.println(String(3.14159, 3)); Serial.println(String(255, HEX)); Serial.println("Valor: " + String(7));',
      '  String t = "a,b,c"; t.replace(",", ";"); Serial.println(t);',
      '  Serial.println(s == "HOLA MUNDO"); Serial.println(s.charAt(1));',
      '  Serial.println(m[1][2]); Serial.println(plano[1][0]); Serial.println(datos[1] + datos[3]); Serial.println(sizeof(datos) / sizeof(datos[0]));',
      '  Serial.println(dias[2]); Serial.println((int)Modo::RAPIDO); Serial.println(DOBLE(N + 1));',
      '  Serial.println(sumar(5)); Serial.println(sumar(1.5, 2.0)); Serial.println(fact(6));',
      '  contar(); contar(); Serial.println(contar());',
      '  tiempo_t x = 70000; Serial.println(x);',
      '  int i = 0; do { i += 3; } while (i < 10); Serial.println(i);',
      '  int suma = 0; for (int k = 0; k < 10; k++) { if (k == 2) continue; if (k == 6) break; suma += k; } Serial.println(suma);',
      '  char buf[20]; sprintf(buf, "%d-%03d|%s|%c|%x", 7, 5, "ok", \'Z\', 255); Serial.println(buf);',
      '  dtostrf(3.14159, 6, 2, buf); Serial.println(buf);',
      '  int v = (5 > 3) ? 100 : 200; Serial.println(v);',
      '  Serial.println(~0); Serial.println(0xF0 ^ 0xFF); Serial.println(6 & 3 | 8);',
      '  Serial.println(F("Desde flash"));',
      '  Serial.write(\'A\'); Serial.write(66); Serial.println();',
      '  Serial.print("x="); Serial.print(1.5); Serial.print(", n="); Serial.println(-3);',
      '  switch (3) { case 1: Serial.println("uno"); case 3: Serial.println("tres"); case 4: Serial.println("cuatro"); break; default: Serial.println("otro"); }',
      '  char nombre[] = "Ana"; Serial.println(strlen(nombre)); Serial.println(sizeof(nombre));',
      '  String desdeArreglo = nombre; desdeArreglo.concat(\'!\'); Serial.println(desdeArreglo);',
      '}',
      'void loop() {}'
    ].join('\n'), ['Hola mundo', '10', 'mundo', '5', 'HOLA MUNDO', '43', '3.142', 'FF', 'Valor: 7', 'a;b;c', '1', 'O', '6', '3', '20', '4', 'Mie', '6', '10', '15', '4.00', '720', '3', '70000', '12', '13',
      '7-005|ok|Z|ff', '  3.14', '100', '-1', '15', '10', 'Desde flash', 'AB', 'x=1.50, n=-3', 'tres', 'cuatro', '3', '4', 'Ana!']);
  });
  prueba('Monitor serie: parseInt, parseFloat y readStringUntil', function () {
    var E = correr([
      'void setup() { Serial.begin(9600); Serial.setTimeout(300); }',
      'void loop() {',
      '  if (Serial.available() > 0) {',
      '    char tipo = Serial.read();',
      '    if (tipo == \'i\') { long n = Serial.parseInt(); Serial.print("doble="); Serial.println(n * 2); }',
      '    if (tipo == \'f\') { float x = Serial.parseFloat(); Serial.print("mitad="); Serial.println(x / 2, 3); }',
      '    if (tipo == \'s\') { String t = Serial.readStringUntil(\'\\n\'); Serial.print("texto=["); Serial.print(t); Serial.println("]"); }',
      '  }',
      '}'
    ].join('\n'), { ms: 4000, serie: [[500, 'i21\n'], [1500, 'f-3.5\n'], [2500, 'sHola mundo\n']] });
    var l = lineas(E).filter(function (x) { return /=/.test(x); });
    return todo([sinError(E), igual(l.join('|'), 'doble=42|mitad=-1.750|texto=[Hola mundo]', 'monitor')]);
  });
  prueba('random() sin randomSeed repite la misma secuencia que la placa', function () {
    return esperar('void setup(){ Serial.begin(9600); Serial.println(random(100)); Serial.println(random(10, 20)); }\nvoid loop(){}', ['7', '19']);
  });

  /* =========================================== 4) errores con su línea ============================= */
  grupo('4 · Errores claros con su número de línea');
  function errorEn(codigo, linea, contiene, placa) {
    var d = LAB.porId[placa || 'arduino-uno-r3'], res = A.compilar(codigo, A.perfil(d));
    if (res.ok) return 'compiló sin error';
    if (linea != null && res.error.linea !== linea) return 'error en la línea ' + res.error.linea + ' (se esperaba ' + linea + '): ' + res.error.msg;
    if (contiene && res.error.msg.indexOf(contiene) < 0) return 'el mensaje no menciona «' + contiene + '»: ' + res.error.msg;
    return true;
  }
  prueba('Falta un ;', function () { return errorEn('void setup() {\n  int x = 5\n  x++;\n}\nvoid loop() {}', 2, 'punto y coma'); });
  prueba('Variable sin declarar', function () { return errorEn('void setup() {\n}\nvoid loop() {\n  contador++;\n}', 4, 'contador'); });
  prueba('Mayúsculas: digitalwrite', function () { return errorEn('void setup() {\n  digitalwrite(13, HIGH);\n}\nvoid loop() {}', 2, 'digitalWrite'); });
  prueba('Método mal escrito: Serial.Println', function () { return errorEn('void setup() {\n  Serial.begin(9600);\n  Serial.Println("x");\n}\nvoid loop() {}', 3, 'println'); });
  prueba('Librería no disponible', function () { return errorEn('#include <SD.h>\nvoid setup() {}\nvoid loop() {}', 1, 'SD.h'); });
  prueba('Falta loop()', function () { return errorEn('void setup() {}\nvoid Loop() {}', null, 'mayúsculas'); });
  prueba('Texto en un int', function () { return errorEn('void setup() {\n  int x = "hola";\n}\nvoid loop() {}', 2, 'texto'); });
  prueba('Cambiar una constante', function () { return errorEn('const int LED = 13;\nvoid setup() {\n  LED = 12;\n}\nvoid loop() {}', 3, 'constante'); });
  prueba('Registros (PORTB)', function () { return errorEn('void setup() {\n  PORTB = 0xFF;\n}\nvoid loop() {}', 2, 'registros'); });
  prueba('Llave sin cerrar', function () { return errorEn('void setup() {\n  if (1) {\n}\nvoid loop() {}', 1, '}'); });
  prueba('Digispark no tiene Serial', function () { return errorEn('void setup() {\n  Serial.begin(9600);\n}\nvoid loop() {}', 2, 'puerto serie', 'digispark-attiny85'); });
  prueba('Comillas de Word', function () { return errorEn('void setup() {\n  Serial.println(“hola”);\n}\nvoid loop() {}', 2, 'comillas'); });
  prueba('ledcWrite fuera del ESP32', function () { return errorEn('void setup() {\n  ledcWrite(0, 128);\n}\nvoid loop() {}', 2, 'ESP32'); });

  /* ================================================ 5) ejecución =================================== */
  grupo('5 · Ejecución');
  prueba('Un ciclo infinito no congela la página', function () {
    var t0 = performance.now();
    var E = correr('void setup() { pinMode(13, OUTPUT); }\nvoid loop() { while (true) { } }', { ms: 1000 });
    var dt = performance.now() - t0;
    return todo([sinError(E), dt < 400 ? true : 'tardó ' + Math.round(dt) + ' ms reales']);
  });
  prueba('Recursión sin fin: se detiene con un mensaje', function () {
    var E = correr('int f(int n) { return f(n + 1); }\nvoid setup() { f(0); }\nvoid loop() {}', { ms: 200 });
    var e = E.avisos.filter(function (a) { return a.nivel === 'error'; })[0];
    return e && /sí misma/.test(e.vars.msg) && e.vars.linea === 1 ? true : 'aviso: ' + JSON.stringify(e && e.vars);
  });
  prueba('Índice fuera del arreglo: aviso con línea', function () {
    var E = correr('int a[3];\nvoid setup() {\n  for (int i = 0; i <= 3; i++) a[i] = i;\n}\nvoid loop() {}', { ms: 100 });
    var e = E.avisos.filter(function (a) { return /fuera del arreglo/i.test(a.vars.titulo); })[0];
    return e && e.vars.linea === 3 ? true : 'avisos: ' + JSON.stringify(E.avisos.map(function (a) { return a.vars; }));
  });
  prueba('División entre cero: aviso con línea', function () {
    var E = correr('int z = 0;\nvoid setup() {\n  Serial.begin(9600);\n  Serial.println(10 / z);\n}\nvoid loop() {}', { ms: 100 });
    var e = E.avisos.filter(function (a) { return /cero/i.test(a.vars.titulo); })[0];
    return e && e.vars.linea === 4 ? true : 'avisos: ' + JSON.stringify(E.avisos.map(function (a) { return a.vars; }));
  });
  prueba('delayMicroseconds y micros', function () {
    var l = salidaDe('void setup() { Serial.begin(9600); unsigned long a = micros(); delayMicroseconds(100); unsigned long b = micros(); Serial.println(b - a); }\nvoid loop() {}');
    if (typeof l === 'string') return l;
    return cerca(+l[0], 104, 8, 'microsegundos');
  });
  prueba('PWM por software (parpadeo muy rápido) se ve como brillo medio', function () {
    var f = {};
    var E = correr('void setup() { pinMode(13, OUTPUT); }\nvoid loop() { digitalWrite(13, HIGH); delay(2); digitalWrite(13, LOW); delay(6); }', { ms: 1000, en: { 900: function (E) { f.p = E.pwm.D13; } } });
    return todo([sinError(E), f.p != null ? cerca(f.p, 64, 12, 'brillo (0-255)') : 'no se detectó el PWM por software']);
  });
  prueba('Sin pinMode: aviso (sugerencia) y el LED casi no enciende', function () {
    var E = correr('void setup() { digitalWrite(13, HIGH); }\nvoid loop() {}', { ms: 100 });
    var s = E.avisos.filter(function (a) { return /pinMode/.test(a.vars.titulo); })[0];
    return todo([s ? true : 'sin aviso', igual(E.modos.D13, 'INPUT_PULLUP', 'modo del pin')]);
  });
  prueba('analogWrite fuera de rango en AVR se recorta a 8 bits', function () {
    var E = correr('void setup() { pinMode(9, OUTPUT); analogWrite(9, 300); }\nvoid loop() {}', { ms: 100 });
    return todo([igual(E.pwm.D9, 44, 'PWM del pin 9'), E.avisos.length ? true : 'sin aviso']);
  });
  prueba('ESP32: ledcAttach + ledcWrite', function () {
    var E = correr('void setup() { ledcAttach(2, 5000, 10); ledcWrite(2, 512); }\nvoid loop() {}', { ms: 100, placa: 'esp32-devkit' });
    return todo([sinError(E), cerca(E.pwm.D2, 128, 1, 'PWM del GPIO2')]);
  });
  prueba('Memoria: el Uno avisa si las variables no caben', function () {
    var d = LAB.porId['arduino-uno-r3'], res = A.compilar('int datos[1200];\nvoid setup() {}\nvoid loop() {}', A.perfil(d));
    return !res.ok && /RAM/.test(res.error.msg) ? true : 'resultado: ' + JSON.stringify(res.error || res.avisos);
  });
  prueba('Los 11 programas compilan en las 17 placas (o dan un error claro)', function () {
    var fallos = [];
    LAB.catalogo.filter(function (e) { return e.familia === 'placa'; }).forEach(function (d) {
      var P = A.perfil(d);
      Object.keys(LAB.programas).forEach(function (k) {
        var pr = LAB.programas[k];
        if (pr.propio || !pr.codigo) return;
        var res = A.compilar(pr.codigo, P);
        if (!res.ok && !/puerto serie|no tiene el pin|no existe en/.test(res.error.msg)) fallos.push(d.id + ' / ' + k + ': ' + res.error.msg);
      });
    });
    return fallos.length ? fallos.join('\n') : true;
  });

  /* ============================================= 6) fase 2 ========================================= */
  grupo('6 · Fase 2: struct, interrupciones, pulseIn, shiftOut/shiftIn, EEPROM y chips');
  prueba('struct: valores iniciales, copias, funciones, anidados, arreglos y sizeof', function () {
    return esperar([
      'struct Punto { int x; int y; };',
      'typedef struct { float t; int h; } Clima;',
      'struct Linea { Punto a; Punto b; int color = 7; };',
      'Punto pts[3] = {{1, 2}, {3, 4}, {5, 6}};',
      'Punto mover(Punto p, int dx) { p.x += dx; return p; }',
      'void setup() {',
      '  Serial.begin(9600);',
      '  Punto p = {10, 20};',
      '  Punto q = p; q.x = 99; Serial.println(p.x);',
      '  Punto r = mover(p, 5); Serial.println(p.x); Serial.println(r.x);',
      '  Clima c = {.t = 21.5, .h = 40}; Serial.println(c.t); Serial.println(c.h);',
      '  Linea l = {{0, 0}, {3, 4}}; Serial.println(l.b.y); Serial.println(l.color);',
      '  pts[1].y++; Serial.println(pts[1].y);',
      '  Serial.println(sizeof(Punto)); Serial.println(sizeof(pts));',
      '  p = {7, 8}; Serial.println(p.x + p.y);',
      '  Linea copia = l; copia.a.x = 50; Serial.println(l.a.x);',
      '  struct Punto z; z.x = 3; Serial.println(z.x * pts[2].x);',
      '}',
      'void loop() {}'
    ].join('\n'), ['10', '10', '15', '21.50', '40', '4', '7', '5', '4', '12', '15', '0', '15']);
  });
  prueba('struct: errores claros', function () {
    return todo([
      errorEn('struct P { int x; };\nvoid setup() {\n  P a, b;\n  if (a == b) {}\n}\nvoid loop() {}', 4, 'campos'),
      errorEn('struct P { int x; };\nvoid setup() {\n  P a;\n  a.y = 1;\n}\nvoid loop() {}', 4, 'no tiene el campo'),
      errorEn('struct P { int x; void f(); };\nvoid setup() { P a; a.f(); }\nvoid loop() {}', 1, 'nunca se escribió'),
      errorEn('struct P { int x; };\nvoid setup() {\n  P a;\n  Serial.begin(9600);\n  Serial.println(a);\n}\nvoid loop() {}', 5, 'struct')
    ]);
  });
  prueba('Interrupción con botón (FALLING), también durante un delay', function () {
    var E = correr(ejemplo('interrupcion-boton'), { ms: 4500, entrada: function (id, t) { if (id === 'D2') return (t >= 500 && t < 700) || (t >= 1200 && t < 1400) || (t >= 2600 && t < 2800) ? 0 : 5; return null; } });
    return todo([sinError(E), igual(lineas(E).join('|'), 'Pulsaciones: 2|Pulsaciones: 3', 'monitor')]);
  });
  prueba('Interrupción: el número de interrupción y digitalPinToInterrupt', function () {
    var l = salidaDe('void f() {}\nvoid setup() { Serial.begin(9600); Serial.println(digitalPinToInterrupt(2)); Serial.println(digitalPinToInterrupt(3)); Serial.println(digitalPinToInterrupt(4)); }\nvoid loop() {}');
    if (typeof l === 'string') return l;
    var E = correr('void f() {}\nvoid setup() { attachInterrupt(2, f, RISING); }\nvoid loop() {}', { ms: 100 });
    var e = E.avisos.filter(function (a) { return /no existe/.test(a.vars.titulo); })[0];
    var lm = salidaDe('void setup() { Serial.begin(9600); Serial.println(digitalPinToInterrupt(18)); }\nvoid loop() {}', 'arduino-mega-2560');
    return todo([igual(l.join(','), '0,1,-1', 'Uno'), e ? true : 'sin aviso para attachInterrupt(2, …) en el Uno', igual(lm[0], '5', 'Mega pin 18')]);
  });
  prueba('Interrupción: delay() adentro da aviso y no traba', function () {
    var E = correr('volatile int n = 0;\nvoid f() { delay(100); n++; }\nvoid setup() { pinMode(2, INPUT_PULLUP); attachInterrupt(0, f, FALLING); }\nvoid loop() {}', { ms: 1000, entrada: boton('D2', 300, 500) });
    return E.avisos.some(function (a) { return /delay/.test(a.vars.titulo); }) ? true : 'sin aviso: ' + JSON.stringify(E.avisos.map(function (a) { return a.vars.titulo; }));
  });
  prueba('Interrupciones rápidas: caudalímetro a 10 L/min (75 pulsos por segundo)', function () {
    var E = correr(ejemplo('caudalimetro'), { ms: 3200, senales: function (id) { return id === 'D2' ? [{ tipo: 'pulsos', hz: 75, duty: 0.5 }] : []; } });
    var ok = sinError(E); if (ok !== true) return ok;
    var m = /Caudal: ([\d.]+)/.exec(lineas(E)[1] || '');
    return m ? cerca(parseFloat(m[1]), 10, 0.2, 'caudal') : 'sin datos: ' + E.serie;
  });
  prueba('pulseIn con el HC-SR04 a 100 cm', function () {
    var sen = function (id) { return id === 'D10' ? [{ tipo: 'sonar', trig: ['D9'], dist: 100, min: 2, max: 400, alimentado: true }] : []; };
    var f = {};
    var E = correr(ejemplo('ultrasonico'), { ms: 700, senales: sen, en: { 600: function (E) { f.led = salidaPin(E, 'D13'); } } });
    return todo([sinError(E), igual(lineas(E)[0], 'Distancia: 100.0 cm', 'monitor'), igual(f.led, 0, 'LED (lejos)')]);
  });
  prueba('pulseIn: objeto cerca enciende el LED; fuera de rango no hay eco', function () {
    var f = {};
    var cerca15 = function (id) { return id === 'D10' ? [{ tipo: 'sonar', trig: ['D9'], dist: 15, min: 2, max: 400, alimentado: true }] : []; };
    var E = correr(ejemplo('ultrasonico'), { ms: 700, senales: cerca15, en: { 600: function (E) { f.led = salidaPin(E, 'D13'); } } });
    var lejos = function (id) { return id === 'D10' ? [{ tipo: 'sonar', trig: ['D9'], dist: 450, min: 2, max: 400, alimentado: true }] : []; };
    var E2 = correr(ejemplo('ultrasonico'), { ms: 700, senales: lejos });
    return todo([igual(lineas(E)[0], 'Distancia: 15.0 cm', '15 cm'), igual(f.led, 1, 'LED'), igual(lineas(E2)[0], 'Sin eco (fuera de rango)', '450 cm')]);
  });
  prueba('pulseIn de una señal PWM y su tiempo límite', function () {
    var sen = function (id) { return id === 'D7' ? [{ tipo: 'pwm', hz: 490, duty: 0.25 }] : []; };
    var l = (function () { var E = correr('void setup() { Serial.begin(9600); Serial.println(pulseIn(7, HIGH)); Serial.println(pulseIn(7, LOW)); }\nvoid loop() {}', { ms: 200, senales: sen }); return lineas(E); })();
    var E2 = correr('void setup() { Serial.begin(9600); unsigned long t = millis(); Serial.println(pulseIn(7, HIGH)); Serial.println(millis() - t); }\nvoid loop() {}', { ms: 1500 });
    var l2 = lineas(E2);
    return todo([cerca(+l[0], 510, 3, 'alto (µs)'), cerca(+l[1], 1531, 3, 'bajo (µs)'), igual(l2[0], '0', 'sin pulsos'), cerca(+l2[1], 1000, 3, 'tiempo límite (ms)')]);
  });
  prueba('shiftOut + 74HC595: contador en 7 segmentos', function () {
    var f = {};
    var chip = { chip: '595', con: { D11: 'SER', D12: 'SRCLK', D8: 'RCLK' }, fijas: { SRCLR: 1, OE: 0 } };
    var E = correr(ejemplo('contador-595'), { ms: 3800, chips: [chip], en: {
      500: function (E) { f.a = E.chips[0].s.st; }, 1500: function (E) { f.b = E.chips[0].s.st; }, 3500: function (E) { f.c = E.chips[0].s.st; } } });
    return todo([sinError(E), igual(f.a, 0x3F, 'número 0'), igual(f.b, 0x06, 'número 1'), igual(f.c, 0x4F, 'número 3')]);
  });
  prueba('shiftIn + 74HC165: 8 interruptores', function () {
    var chip = { chip: '165', con: { D8: 'SH/LD', D12: 'CLK', D11: 'QH' }, fijas: { A: 0, B: 1, C: 0, D: 0, E: 1, F: 1, G: 0, H: 1, CLKINH: 0, SER: 0 } };
    var E = correr(ejemplo('interruptores-165'), { ms: 300, chips: [chip] });
    return todo([sinError(E), igual(lineas(E)[0], 'Interruptores H..A: 10110010', 'monitor')]);
  });
  prueba('EEPROM: recuerda entre encendidos (int y struct con float y texto)', function () {
    var mem = { datos: {} };
    var E1 = correr(ejemplo('eeprom-recuerda'), { ms: 100, eeprom: mem });
    var E2 = correr(ejemplo('eeprom-recuerda'), { ms: 100, eeprom: mem });
    return todo([sinError(E1), igual(lineas(E1).join('|'), 'Veces encendida: 1|Configuracion nueva guardada|Brillo: 128|Umbral: 2.50|Nombre: Mesa 1', '1.er encendido'),
      igual(lineas(E2).join('|'), 'Veces encendida: 2|Brillo: 128|Umbral: 2.50|Nombre: Mesa 1', '2.º encendido')]);
  });
  prueba('EEPROM: read, write, update, EEPROM[i], length y float nuevo = nan', function () {
    var mem = { datos: {} };
    var E = correr([
      '#include <EEPROM.h>',
      'void setup() {',
      '  Serial.begin(9600);',
      '  Serial.println(EEPROM.length());',
      '  Serial.println(EEPROM.read(5));',
      '  EEPROM.write(5, 42); Serial.println(EEPROM.read(5));',
      '  EEPROM.update(5, 300); Serial.println(EEPROM[5]);',
      '  EEPROM[6] = 7; EEPROM[6] += 3; Serial.println(EEPROM[6]);',
      '  float x; EEPROM.get(100, x); Serial.println(x);',
      '  long arr[3] = {1, -2, 300000}; EEPROM.put(20, arr);',
      '  long otro[3]; EEPROM.get(20, otro); Serial.println(otro[1] + otro[2]);',
      '}',
      'void loop() {}'
    ].join('\n'), { ms: 100, eeprom: mem });
    return todo([sinError(E), igual(lineas(E).join('|'), '1024|255|42|44|10|nan|299998', 'monitor'), igual(mem.datos[5], 44, 'guardado')]);
  });
  prueba('EEPROM: placa sin EEPROM y aviso de EEPROM.begin() en ESP32', function () {
    var E = correr('#include <EEPROM.h>\nvoid setup() { EEPROM.write(0, 1); }\nvoid loop() {}', { ms: 100, placa: 'esp32-devkit', eeprom: { datos: {} } });
    return todo([errorEn('#include <EEPROM.h>\nvoid setup() {\n  EEPROM.write(0, 1);\n}\nvoid loop() {}', 3, 'EEPROM', 'arduino-nano-33-iot'),
      E.avisos.some(function (a) { return /begin/.test(a.vars.titulo); }) ? true : 'sin aviso de begin']);
  });
  prueba('Chips lógicos: CD4017, CD4511, 74HC74, 74HC138 y compuertas', function () {
    var CH = LAB.logica.chips;
    function ent(o) { return function (p) { return o[p] != null ? o[p] : 0; }; }
    var c17 = CH['4017'], s = c17.nuevo();
    for (var i = 0; i < 12; i++) c17.flanco(s, 'CLK', 1, ent({}));
    var q2 = c17.salidas(s, ent({})).Q2;
    var c11 = CH['4511'], s11 = c11.nuevo(), e11 = ent({ A: 1, B: 0, C: 1, D: 0, LT: 1, BI: 1, LE: 0 });
    c11.estatico(s11, e11);
    var seg5 = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(function (p) { return c11.salidas(s11, e11)[p]; }).join('');
    var c74 = CH['7474'], s74 = c74.nuevo();
    c74.flanco(s74, '1CLK', 1, ent({ '1D': 1, '1PRE': 1, '1CLR': 1 }));
    var c138 = CH['138'].salidas({}, ent({ A: 1, B: 1, C: 0, G1: 1 }));
    var nand = CH['00'].salidas({}, ent({ '1A': 1, '1B': 1, '2A': 1 }));
    return todo([igual(q2, 1, 'CD4017 tras 12 pulsos'), igual(seg5, '1011011', 'CD4511 muestra 5'), igual(c74.salidas(s74).Q1 === undefined ? c74.salidas(s74)['1Q'] : 0, 1, '74HC74 1Q'),
      igual(c138.Y3, 0, '74HC138 Y3'), igual(c138.Y2, 1, '74HC138 Y2'), igual(nand['1Y'] + ',' + nand['2Y'], '0,1', '74HC00')]);
  });

  /* ================================= 6) Fase 3: librerías y pantallas ============================== */
  grupo('6 · Fase 3: librerías, pantallas y sensores');
  function dev(E, tipo) { return E.devs.filter(function (d) { return d.tipo === tipo; })[0]; }
  var I2C = { SDA: 'A4', SCL: 'A5' };
  prueba('Dos LCD I2C con dirección propia muestran cosas distintas', function () {
    var E = correr('#include <Wire.h>\n#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C a(0x27, 16, 2);\nLiquidCrystal_I2C b(0x3F, 20, 4);\nvoid setup() {\n  a.init(); a.backlight(); a.print("Hola");\n  b.init(); b.setCursor(2, 3); b.print("Mundo");\n}\nvoid loop() {}',
      { ms: 300, dispositivos: [{ tipo: 'lcd-16x2-i2c', pines: I2C, props: { dirI2C: '39' } }, { tipo: 'lcd-20x4-i2c', pines: I2C, props: { dirI2C: '63' } }] });
    var pa = dev(E, 'lcd-16x2-i2c').rt.pantalla, pb = dev(E, 'lcd-20x4-i2c').rt.pantalla;
    return todo([sinError(E), igual(pa.texto[0], 'Hola            ', 'LCD 0x27'), igual(pb.texto[3], '  Mundo             ', 'LCD 0x3F fila 3'), igual(pb.texto[0].trim(), '', 'LCD 0x3F fila 0')]);
  });
  prueba('LCD: createChar se guarda punto por punto y dirección equivocada avisa', function () {
    var E = correr('#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\nbyte corazon[8] = {0, 10, 31, 31, 14, 4, 0, 0};\nvoid setup() {\n  lcd.init();\n  lcd.createChar(0, corazon);\n  lcd.setCursor(0, 0);\n  lcd.write(0);\n  lcd.print(" 25");\n  lcd.write(223);\n}\nvoid loop() {}',
      { ms: 300, dispositivos: [{ tipo: 'lcd-16x2-i2c', pines: I2C }] });
    var p = dev(E, 'lcd-16x2-i2c').rt.pantalla;
    var E2 = correr('#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x3F, 16, 2);\nvoid setup() { lcd.init(); lcd.print("x"); }\nvoid loop() {}', { ms: 200, dispositivos: [{ tipo: 'lcd-16x2-i2c', pines: I2C }] });
    return todo([sinError(E), igual(p.celdas[0][0], 0, 'código 0'), igual(p.cg[0].join(','), '0,10,31,31,14,4,0,0', 'CGRAM'), igual(p.texto[0].slice(1, 5), ' 25°', 'grado'),
      E2.avisos.some(function (a) { return /Dirección I2C/.test(a.vars.titulo); }) ? true : 'sin aviso de dirección', igual(dev(E2, 'lcd-16x2-i2c').rt.pantalla, undefined, 'no escribe')]);
  });
  prueba('LiquidCrystal en paralelo (RS, E, D4–D7)', function () {
    var E = correr('#include <LiquidCrystal.h>\nLiquidCrystal lcd(12, 11, 5, 4, 3, 2);\nvoid setup() { lcd.begin(16, 2); lcd.print("Temp:"); lcd.setCursor(0, 1); lcd.print(23.5, 1); }\nvoid loop() {}',
      { ms: 300, dispositivos: [{ tipo: 'lcd-16x2', pines: { RS: 'D12', E: 'D11', D4: 'D5', D5: 'D4', D6: 'D3', D7: 'D2' } }] });
    var p = dev(E, 'lcd-16x2').rt.pantalla;
    return todo([sinError(E), igual(p.texto[0].trim(), 'Temp:', 'fila 0'), igual(p.texto[1].trim(), '23.5', 'fila 1')]);
  });
  prueba('TM1637: números, signo y dos puntos', function () {
    var E = correr('#include <TM1637Display.h>\nTM1637Display d(2, 3);\nvoid setup() { d.setBrightness(3); d.showNumberDec(-12); }\nvoid loop() { delay(400); d.showNumberDecEx(1230, 0b01000000, true); }',
      { ms: 300, dispositivos: [{ tipo: 'tm1637', pines: { CLK: 'D2', DIO: 'D3' } }], en: { 200: function (E) { E.f1 = dev(E, 'tm1637').rt.digitos.seg.join(','); } } });
    E = (function (E1) { var E2 = correr('#include <TM1637Display.h>\nTM1637Display d(2, 3);\nvoid setup() { d.showNumberDecEx(1230, 0b01000000, true); }\nvoid loop() {}', { ms: 100, dispositivos: [{ tipo: 'tm1637', pines: { CLK: 'D2', DIO: 'D3' } }] }); E2.f1 = E1.f1; return E2; })(E);
    return todo([sinError(E), igual(E.f1, '0,64,6,91', '-12'), igual(dev(E, 'tm1637').rt.digitos.seg.join(','), '6,219,79,63', '12:30')]);
  });
  prueba('LedControl manda los bits al MAX7219 (chip lógico)', function () {
    var E = correr('#include <LedControl.h>\nLedControl lc = LedControl(12, 11, 10, 1);\nvoid setup() { lc.shutdown(0, false); lc.setIntensity(0, 8); lc.clearDisplay(0); lc.setRow(0, 2, B10100101); lc.setLed(0, 7, 0, true); }\nvoid loop() {}',
      { ms: 200, chips: [{ chip: 'max7219', con: { D12: 'DIN', D11: 'CLK', D10: 'CS' } }] });
    var D = E.chips[0].s.d[0];
    return todo([sinError(E), igual(D.on, 1, 'encendido'), igual(D.int, 8, 'brillo'), igual(D.dig[2], 0xA5, 'fila 2'), igual(D.dig[7], 0x80, 'LED (7,0)'), igual(D.lim, 7, 'límite')]);
  });
  prueba('NeoPixel: orden de color, brillo y cadena DIN → DOUT', function () {
    var cod = '#include <Adafruit_NeoPixel.h>\nAdafruit_NeoPixel tira = Adafruit_NeoPixel(20, 6, TIPO);\nvoid setup() { tira.begin(); tira.setPixelColor(0, 255, 0, 0); tira.setPixelColor(12, tira.Color(0, 0, 200)); tira.setPixelColor(1, Adafruit_NeoPixel::Color(0, 10, 0)); tira.show(); }\nvoid loop() {}';
    var devs = function () { return [{ tipo: 'neopixel-anillo-12', pines: { DIN: 'D6', DOUT: 'n1' } }, { tipo: 'neopixel-tira-8', pines: { DIN: 'n1' } }]; };
    var E = correr(cod.replace('TIPO', 'NEO_GRB + NEO_KHZ800'), { ms: 100, dispositivos: devs() });
    var E2 = correr(cod.replace('TIPO', 'NEO_RGB + NEO_KHZ800'), { ms: 100, dispositivos: devs() });
    var an = dev(E, 'neopixel-anillo-12').rt.pixeles, ti = dev(E, 'neopixel-tira-8').rt.pixeles;
    return todo([sinError(E), igual(an[0].join(','), '255,0,0', 'rojo'), igual(an[1].join(','), '0,10,0', 'verde'), igual(ti[0].join(','), '0,0,200', 'LED 12 en la tira'),
      igual(dev(E2, 'neopixel-anillo-12').rt.pixeles[0].join(','), '0,255,0', 'NEO_RGB en tira GRB cambia rojo por verde')]);
  });
  prueba('DHT22 y DHT11 (tipo equivocado avisa)', function () {
    var cod = '#include <DHT.h>\nDHT dht(2, TIPO);\nvoid setup() { Serial.begin(9600); dht.begin(); Serial.println(dht.readTemperature(), 1); Serial.println(dht.readHumidity(), 1); Serial.println(dht.computeHeatIndex(30, 70, false), 1); }\nvoid loop() {}';
    var E = correr(cod.replace('TIPO', 'DHT22'), { ms: 200, dispositivos: [{ tipo: 'dht22', pines: { DATA: 'D2' }, props: { valor: 23.4, humedad: 61.2 } }] });
    var E2 = correr(cod.replace('TIPO', 'DHT11'), { ms: 200, dispositivos: [{ tipo: 'dht22', pines: { DATA: 'D2' }, props: { valor: 23.4, humedad: 61.2 } }] });
    var E3 = correr(cod.replace('TIPO', 'DHT11'), { ms: 200, dispositivos: [] });
    return todo([sinError(E), igual(lineas(E).join('|'), '23.4|61.2|35.0', 'DHT22'), E2.avisos.some(function (a) { return /Tipo de DHT/.test(a.vars.titulo); }) ? true : 'sin aviso de tipo',
      igual(lineas(E3)[0], 'nan', 'sin sensor')]);
  });
  prueba('DS18B20: dos sondas en el mismo pin y 85 °C antes de convertir', function () {
    var E = correr('#include <OneWire.h>\n#include <DallasTemperature.h>\nOneWire ow(4);\nDallasTemperature s(&ow);\nvoid setup() { Serial.begin(9600); s.begin(); Serial.println(s.getDeviceCount()); Serial.println(s.getTempCByIndex(0)); unsigned long t = millis(); s.requestTemperatures(); Serial.println(millis() - t >= 750); Serial.println(s.getTempCByIndex(0), 4); Serial.println(s.getTempCByIndex(1)); Serial.println(s.getTempCByIndex(2)); }\nvoid loop() {}',
      { ms: 1500, dispositivos: [{ tipo: 'ds18b20', pines: { DQ: 'D4' }, props: { valor: 20.53 } }, { tipo: 'ds18b20-sonda', pines: { DATA: 'D4' }, props: { valor: 30 } }] });
    return todo([sinError(E), igual(lineas(E).join('|'), '2|85.00|1|20.5000|30.00|-127.00', 'monitor')]);
  });
  prueba('HX711 con celda de carga: tara y peso', function () {
    var E = correr('#include <HX711.h>\nHX711 b;\nvoid setup() { Serial.begin(9600); b.begin(3, 2); b.set_scale(420); b.tare(5); }\nvoid loop() { delay(2000); Serial.println(b.get_units(10), 0); }',
      { ms: 4500, dispositivos: [{ tipo: 'hx711', pines: { DT: 'D3', SCK: 'D2', 'A+': 'n1' } }, { tipo: 'celda-carga', pines: { 'A+': 'n1' }, props: { valor: 0 } }],
        en: { 1500: function (E) { dev(E, 'celda-carga').props.valor = 1000; } } });
    var v = +lineas(E)[0];
    return todo([sinError(E), cerca(v, 1000, 2, 'gramos')]);
  });
  prueba('RTClib: DS3231 con adjust, lostPower y DateTime', function () {
    var E = correr('#include <RTClib.h>\nRTC_DS3231 rtc;\nvoid setup() { Serial.begin(9600); Serial.println(rtc.begin()); Serial.println(rtc.lostPower()); rtc.adjust(DateTime(2024, 1, 2, 3, 4, 5)); DateTime a = rtc.now(); Serial.println(a.year()); Serial.println(a.month()); Serial.println(a.hour()); Serial.println(a.dayOfTheWeek()); Serial.println(rtc.lostPower());\n  DateTime f = DateTime(F("Nov 22 2026"), F("14:03:21")); Serial.println(f.minute()); char b[] = "DD/MM/YYYY"; Serial.println(f.toString(b)); }\nvoid loop() {}',
      { ms: 200, dispositivos: [{ tipo: 'rtc-ds3231', pines: I2C }] });
    return todo([sinError(E), igual(lineas(E).join('|'), '1|1|2024|1|3|2|0|3|22/11/2026', 'monitor')]);
  });
  prueba('Wire: escáner I2C y registros del MPU6050 a mano', function () {
    var E = correr('#include <Wire.h>\nvoid setup() {\n  Serial.begin(9600); Wire.begin();\n  for (byte d = 1; d < 127; d++) { Wire.beginTransmission(d); if (Wire.endTransmission() == 0) { Serial.print("0x"); Serial.println(d, HEX); } }\n  Wire.beginTransmission(0x68); Wire.write(0x3B); Wire.endTransmission(false); Wire.requestFrom(0x68, 6);\n  int ax = Wire.read() << 8 | Wire.read(); int ay = Wire.read() << 8 | Wire.read(); int az = Wire.read() << 8 | Wire.read(); Serial.println(az);\n  Wire.beginTransmission(0x68); Wire.write(0x6B); Wire.write(0); Wire.endTransmission(true);\n  Wire.beginTransmission(0x68); Wire.write(0x3B); Wire.endTransmission(false); Wire.requestFrom(0x68, 6);\n  ax = Wire.read() << 8 | Wire.read(); ay = Wire.read() << 8 | Wire.read(); az = Wire.read() << 8 | Wire.read(); Serial.println(ax); Serial.println(az);\n}\nvoid loop() {}',
      { ms: 300, dispositivos: [{ tipo: 'lcd-16x2-i2c', pines: I2C }, { tipo: 'mpu6050', pines: I2C, props: { ax: 0.5, az: 1 } }] });
    return todo([sinError(E), igual(lineas(E).join('|'), '0x27|0x68|0|8192|16384', 'monitor')]);
  });
  prueba('Adafruit_MPU6050 y BMP280 (dirección de fábrica distinta a la del módulo)', function () {
    var E = correr('#include <Adafruit_MPU6050.h>\n#include <Adafruit_BMP280.h>\nAdafruit_MPU6050 mpu;\nAdafruit_BMP280 bmp;\nvoid setup() { Serial.begin(9600); Serial.println(mpu.begin()); sensors_event_t a, g, t; mpu.getEvent(&a, &g, &t); Serial.println(a.acceleration.z, 2); Serial.println(t.temperature, 1);\n  Serial.println(bmp.begin()); Serial.println(bmp.begin(0x76)); Serial.println(bmp.readPressure(), 0); Serial.println(bmp.readTemperature(), 1); }\nvoid loop() {}',
      { ms: 300, dispositivos: [{ tipo: 'mpu6050', pines: I2C, props: { az: 1, temp: 24.5 } }, { tipo: 'bmp280', pines: I2C, props: { valor: 1000, temp: 18.2 } }] });
    return todo([sinError(E), igual(lineas(E).join('|'), '1|9.81|24.5|0|1|100000|18.2', 'monitor')]);
  });
  prueba('Keypad: la tecla presionada según el cableado', function () {
    var E = correr('#include <Keypad.h>\nconst byte FIL = 4, COL = 4;\nchar teclas[FIL][COL] = { {\'1\',\'2\',\'3\',\'A\'}, {\'4\',\'5\',\'6\',\'B\'}, {\'7\',\'8\',\'9\',\'C\'}, {\'*\',\'0\',\'#\',\'D\'} };\nbyte pf[FIL] = {9, 8, 7, 6};\nbyte pc[COL] = {5, 4, 3, 2};\nKeypad kp = Keypad(makeKeymap(teclas), pf, pc, FIL, COL);\nvoid setup() { Serial.begin(9600); }\nvoid loop() { char k = kp.getKey(); if (k != NO_KEY) Serial.println(k); }',
      { ms: 1200, dispositivos: [{ tipo: 'teclado-4x4', pines: { R1: 'D9', R2: 'D8', R3: 'D7', R4: 'D6', C1: 'D5', C2: 'D4', C3: 'D3', C4: 'D2' } }],
        en: { 300: function (E) { dev(E, 'teclado-4x4').rt.tecla = 5; }, 500: function (E) { dev(E, 'teclado-4x4').rt.tecla = null; }, 800: function (E) { dev(E, 'teclado-4x4').rt.tecla = 15; }, 900: function (E) { dev(E, 'teclado-4x4').rt.tecla = null; } } });
    return todo([sinError(E), igual(lineas(E).join('|'), '5|D', 'teclas (R2-C2 = 5, R4-C4 = D)')]);
  });
  prueba('Stepper: secuencia de bobinas y AccelStepper con STEP/DIR', function () {
    var E = correr('#include <Stepper.h>\nStepper m(2048, 8, 10, 9, 11);\nvoid setup() { m.setSpeed(10); m.step(4); }\nvoid loop() {}', { ms: 300, historial: true });
    var pat = [], est = { D8: 0, D9: 0, D10: 0, D11: 0 };
    E.hist.forEach(function (h) { est[h.slice(0, -1)] = +h.slice(-1); pat.push('' + est.D8 + est.D9 + est.D10 + est.D11); });
    var unicos = pat.slice(4).filter(function (p, i) { return i % 4 === 3; });   // los 4 primeros son los pinMode
    var E2 = correr('#include <AccelStepper.h>\nAccelStepper s(AccelStepper::DRIVER, 3, 4);\nvoid setup() { Serial.begin(9600); s.setMaxSpeed(800); s.setAcceleration(2000); s.moveTo(200); }\nvoid loop() { s.run(); static bool listo = false; if (!listo && s.distanceToGo() == 0) { listo = true; Serial.println(s.currentPosition()); Serial.println(millis() > 400); } }', { ms: 2500, historial: true });
    var pulsos = E2.fl.filter(function (h) { return h === 'D31'; }).length;
    return todo([sinError(E), igual(unicos.join(' '), '0110 0011 1001 1100', 'IN1-IN4 (BC → CD → DA → AB)'), sinError(E2), igual(lineas(E2).join('|'), '200|1', 'AccelStepper'), igual(pulsos, 200, 'pulsos en STEP')]);
  });
  prueba('OLED SSD1306 + GFX: texto, línea, círculo y display()', function () {
    var E = correr('#include <Wire.h>\n#include <Adafruit_GFX.h>\n#include <Adafruit_SSD1306.h>\nAdafruit_SSD1306 d(128, 64, &Wire, -1);\nvoid setup() {\n  Serial.begin(9600);\n  if (!d.begin(SSD1306_SWITCHCAPVCC, 0x3C)) { Serial.println("falla"); for (;;); }\n  d.clearDisplay(); d.setTextSize(2); d.setTextColor(SSD1306_WHITE); d.setCursor(0, 0); d.println("Hola");\n  d.drawLine(0, 63, 127, 63, SSD1306_WHITE); d.fillCircle(100, 40, 5, SSD1306_WHITE); d.drawPixel(127, 0, WHITE);\n  Serial.println(d.width()); d.display();\n}\nvoid loop() {}',
      { ms: 400, dispositivos: [{ tipo: 'oled-096-i2c', pines: I2C }] });
    var o = dev(E, 'oled-096-i2c').rt.oled, px = function (x, y) { return o ? o.buf[y * 128 + x] : -1; };
    var sinPantalla = correr('#include <Adafruit_SSD1306.h>\nAdafruit_SSD1306 d(128, 64, &Wire, -1);\nvoid setup() { Serial.begin(9600); Serial.println(d.begin(SSD1306_SWITCHCAPVCC, 0x3C)); }\nvoid loop() {}', { ms: 200, dispositivos: [] });
    // "H" en tamaño 2: su primera columna (0x7F) ocupa x = 0–1 y y = 0–13
    return todo([sinError(E), igual(lineas(E)[0], '128', 'ancho'), igual(px(0, 0) + '' + px(1, 13) + px(0, 14), '110', 'letra H'), igual(px(64, 63), 1, 'línea'), igual(px(100, 40), 1, 'círculo'), igual(px(127, 0), 1, 'píxel'),
      igual(lineas(sinPantalla)[0], '0', 'begin sin pantalla')]);
  });
  prueba('Todos los ejemplos del editor compilan (Uno)', function () {
    var P = A.perfil(LAB.porId['arduino-uno-r3']), malos = [];
    LAB.ejemplosCodigo.forEach(function (e) { var r = A.compilar(e.codigo, P); if (!r.ok) malos.push(e.id + ' (línea ' + r.error.linea + '): ' + r.error.msg); });
    return malos.length ? malos.join(' | ') : true;
  });
  prueba('Ejemplo: cerradura con teclado', function () {
    var E = correr(ejemplo('teclado-clave'), { ms: 3000, dispositivos: [{ tipo: 'teclado-4x4', pines: { R1: 'D9', R2: 'D8', R3: 'D7', R4: 'D6', C1: 'D5', C2: 'D4', C3: 'D3', C4: 'D2' } }],
      en: (function () { var en = {}, t = 100; [0, 1, 2, 4, 14].forEach(function (k) { en[t] = function (E) { dev(E, 'teclado-4x4').rt.tecla = k; }; en[t + 100] = function (E) { dev(E, 'teclado-4x4').rt.tecla = null; }; t += 300; }); return en; })() });
    return todo([sinError(E), igual(lineas(E).join('|').replace(/\*/g, ''), 'Clave correcta', 'monitor')]);
  });
  prueba('Compilan: Tipo x = Tipo(…), Clase::CONST, &objeto, objetos en funciones; falta #include', function () {
    var ok = A.compilar('#include <LiquidCrystal_I2C.h>\n#include <AccelStepper.h>\n#include <Adafruit_NeoPixel.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\nAccelStepper st(AccelStepper::HALF4WIRE, 8, 10, 9, 11);\nAdafruit_NeoPixel px = Adafruit_NeoPixel(8, 6, NEO_GRB);\nvoid mostrar(LiquidCrystal_I2C &l, int v) { l.setCursor(0, 0); l.print(v); }\nvoid setup() { lcd.init(); mostrar(lcd, 5); uint32_t c = Adafruit_NeoPixel::Color(1, 2, 3); px.fill(c); }\nvoid loop() {}', A.perfil(LAB.porId['arduino-uno-r3']));
    return todo([ok.ok ? true : 'no compila: ' + ok.error.msg + ' (línea ' + ok.error.linea + ')', errorEn('TM1637Display d(2, 3);\nvoid setup() {}\nvoid loop() {}', 1, 'TM1637Display.h'), errorEn('#include <Keypad.h>\nvoid setup() {}\nvoid loop() { int x = IDLE + 1; char k = makeKeymap; }', 3, 'makeKeymap')]);
  });

  /* ================================ 7) Fase 4: clases, referencias, punteros ======================= */
  grupo('7 · Fase 4: clases, referencias y punteros');
  prueba('Referencias: int &x, float &, elemento de arreglo y alias local', function () {
    var E = correr('void dobla(int &x) { x = x * 2; }\nvoid intercambia(float &a, float &b) { float t = a; a = b; b = t; }\nvoid setup() { Serial.begin(9600); int n = 21; dobla(n); Serial.println(n); float p = 1.5, q = 2.5; intercambia(p, q); Serial.println(p); int arr[3] = {1, 2, 3}; dobla(arr[1]); Serial.println(arr[1]); int &alias = n; alias++; Serial.println(n); }\nvoid loop() {}', { ms: 100 });
    return todo([sinError(E), igual(lineas(E).join('|'), '42|2.50|4|43', 'monitor'), errorEn('void f(int &x) { x = 1; }\nvoid setup() {\n  f(5);\n}\nvoid loop() {}', 3, 'referencia')]);
  });
  prueba('Punteros: &, *, ->, p[i], p++ , nullptr y fuera del arreglo', function () {
    var E = correr('int datos[5] = {10, 20, 30, 40, 50};\nvoid pon(int *p, int v) { *p = v; }\nstruct Punto { int x; int y; };\nvoid setup() { Serial.begin(9600); int a = 1; int *p = &a; *p = 7; Serial.println(a); pon(&a, 9); Serial.println(a); int *q = datos; q++; Serial.println(*q); Serial.println(q[2]); Serial.println(*(q + 1)); Punto pt = {3, 4}; Punto *pp = &pt; pp->x = 30; Serial.println(pt.x); int *nada = nullptr; Serial.println(nada == nullptr); }\nvoid loop() {}', { ms: 100 });
    var E2 = correr('int v[2];\nvoid setup() { int *p = v; p[3] = 1; }\nvoid loop() {}', { ms: 100 });
    return todo([sinError(E), igual(lineas(E).join('|'), '7|9|20|40|30|30|1', 'monitor'), E2.avisos.some(function (a) { return /fuera del arreglo/.test(a.vars.msg); }) ? true : 'sin aviso de fuera del arreglo',
      errorEn('void setup() {\n  int x;\n  float *p = &x;\n}\nvoid loop() {}', 3, 'float*')]);
  });
  prueba('Clases: constructor con lista de inicio, métodos dentro y fuera, private, this->, arreglos y copia', function () {
    var E = correr('class Led {\n  public:\n    Led(int p) : pin(p), veces(0) { pinMode(pin, OUTPUT); }\n    void encender() { estado = true; veces++; digitalWrite(pin, HIGH); }\n    void apagar();\n    bool encendido() const { return estado; }\n    int cuenta() { return veces; }\n  private:\n    int pin;\n    bool estado = false;\n    int veces;\n};\nvoid Led::apagar() { this->estado = false; digitalWrite(pin, LOW); }\nLed rojo(13);\nLed leds[2] = {Led(2), Led(3)};\nvoid mostrar(Led &l) { Serial.println(l.encendido()); }\nvoid setup() { Serial.begin(9600); rojo.encender(); mostrar(rojo); rojo.apagar(); mostrar(rojo); leds[1].encender(); leds[1].encender(); Serial.println(leds[1].cuenta()); Led *p = &rojo; p->encender(); Serial.println(rojo.cuenta()); Led otro = rojo; otro.encender(); Serial.println(rojo.cuenta()); }\nvoid loop() {}', { ms: 100 });
    return todo([sinError(E), igual(lineas(E).join('|'), '1|0|2|2|2', 'monitor'), igual(salidaPin(E, 'D13'), 1, 'LED del pin 13'), igual(salidaPin(E, 'D3'), 1, 'LED del pin 3'),
      errorEn('class C { int x; public: C() { x = 1; } };\nC c;\nvoid setup() {\n  c.x = 3;\n}\nvoid loop() {}', 4, 'privado'),
      errorEn('class A : public B { };\nvoid setup() {}\nvoid loop() {}', 1, 'herencia')]);
  });
  prueba('Clases: constructor afuera (Clase::Clase), enum dentro, arreglo con constructor sin valores', function () {
    var E = correr('class Semaforo {\n  public:\n    enum Fase { VERDE, AMARILLO, ROJO };\n    Semaforo();\n    void avanza() { fase = (fase + 1) % 3; }\n    int actual() { return fase; }\n  private:\n    int fase;\n};\nSemaforo::Semaforo() { fase = VERDE; }\nSemaforo varios[3];\nvoid setup() { Serial.begin(9600); varios[2].avanza(); varios[2].avanza(); Serial.println(varios[2].actual() == Semaforo::ROJO); Serial.println(varios[0].actual()); }\nvoid loop() {}', { ms: 100 });
    return todo([sinError(E), igual(lineas(E).join('|'), '1|0', 'monitor')]);
  });

  document.getElementById('tabla').innerHTML = filas.join('');
  document.getElementById('resumen').textContent = (mal ? '✗ ' : '✓ ') + bien + ' de ' + (bien + mal) + ' pruebas pasan' + (mal ? ' · ' + mal + ' fallan' : '');
  w.resultadoPruebas = { bien: bien, mal: mal };
})(window);
