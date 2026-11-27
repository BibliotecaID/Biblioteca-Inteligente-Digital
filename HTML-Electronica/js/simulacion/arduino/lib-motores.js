/* =====================================================================================================
   ARDUINO · LIBRERÍAS DE MOTORES Y ENTRADAS (Fase 3)
   -----------------------------------------------------------------------------------------------------
   Stepper y AccelStepper mueven sus pines como las librerías reales (secuencias de bobinas o pulsos en
   STEP/DIR): el driver del circuito (ULN2003, A4988, DRV8825…) los recibe como chip lógico y hace girar
   el motor. Si el orden de los pines está mal, el motor vibra igual que el real.
   Keypad lee la tecla presionada del teclado conectado a los pines que dice el código (si un cable va a
   otro pin, sale otra tecla o ninguna, como en la vida real).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino, F = A.api.f;
  function m(o) { return o; }
  var V0 = { p: [], ret: 'void' };

  function salida(M, p) { F.pinMode.f(M, p, 1); }
  function escribir(M, pines, bits) { for (var i = 0; i < pines.length; i++) F.digitalWrite.f(M, pines[i], (bits >> (pines.length - 1 - i)) & 1); }

  /* ================================================ Stepper ======================================== */
  var SEC4 = [10, 6, 5, 9], SEC2 = [1, 3, 2, 0];   // 1010 0110 0101 1001 · 01 11 10 00 (como Stepper.cpp)
  var SEC5 = [13, 9, 11, 10, 26, 22, 20, 21, 5, 13];
  function stepper(M, pasos) {
    var pines = Array.prototype.slice.call(arguments, 2).filter(function (x) { return x !== undefined; });
    var o = { n: pasos, num: 0, retardo: 0, velocidad: 0, ult: 0 };
    pines.forEach(function (p) { salida(M, p); });
    function mover(k) {
      if (pines.length === 5) escribir(M, pines, SEC5[k % 10]);
      else escribir(M, pines, (pines.length === 2 ? SEC2 : SEC4)[k % 4]);
    }
    o.setSpeed = function (rpm) {
      o.velocidad = rpm;
      o.retardo = rpm > 0 ? 60 * 1000 * 1000 / o.n / rpm : 0;   // µs entre pasos
    };
    o.step = function* (cuantos) {
      if (!o.retardo) M.avisar('sugerencia', 'Falta setSpeed()', 'Sin myStepper.setSpeed(rpm) los pasos van tan rápido como puede la placa y un motor real se queda trabado. Para el 28BYJ-48 usa de 5 a 15 rpm.');
      else if (o.retardo < 1500 && o.n >= 2000) M.avisar('sugerencia', 'El motor va demasiado rápido', 'A ' + o.velocidad + ' rpm el 28BYJ-48 (2048 pasos por vuelta) pierde pasos o no gira. Usa 15 rpm o menos.');
      var dir = cuantos > 0 ? 1 : -1, faltan = Math.abs(cuantos);
      while (faltan > 0) {
        var t = M.ahoraV() * 1000;
        if (o.retardo && t - o.ult < o.retardo) yield* M.esperar((o.retardo - (t - o.ult)) / 1000);
        o.ult = M.ahoraV() * 1000;
        if (dir > 0) { o.num++; if (o.num === o.n) o.num = 0; } else { if (o.num === 0) o.num = o.n; o.num--; }
        faltan--;
        mover(o.num);
      }
    };
    o.version = function () { return 5; };
    return o;
  }
  A.api.clases.Stepper = {
    tam: 20, h: 'Stepper.h', ctor: ['int', 'int', 'int', 'int?', 'int?', 'int?'], crear: stepper,
    metodos: { setSpeed: m({ p: ['long'], ret: 'void' }), step: m({ p: ['int'], ret: 'void', gen: true }), version: m({ p: [], ret: 'int' }) }
  };

  /* ============================================== AccelStepper ===================================== */
  // Perfil trapezoidal: acelera hasta maxSpeed y frena para llegar justo a la posición (simplificado del original).
  var MEDIO4 = [8, 10, 2, 6, 4, 5, 1, 9], COMPLETO4 = [10, 6, 5, 9], COMPLETO2 = [2, 3, 1, 0], COMPLETO3 = [4, 1, 2], MEDIO3 = [4, 5, 1, 3, 2, 6];
  function accel(M, tipo, p1, p2, p3, p4) {
    if (tipo === undefined) tipo = 4;
    var o = { pos: 0, meta: 0, v: 0, vmax: 1, a: 1, intervalo: 0, ult: 0, tipo: tipo, activo: true }, pines;
    pines = tipo === 1 ? [p1 === undefined ? 2 : p1, p2 === undefined ? 3 : p2] : (tipo === 2 ? [p1, p2] : (tipo === 3 || tipo === 6 ? [p1, p2, p3] : [p1 === undefined ? 2 : p1, p2 === undefined ? 3 : p2, p3 === undefined ? 4 : p3, p4 === undefined ? 5 : p4]));
    if (tipo === 0) { M.avisar('error', 'AccelStepper con funciones propias', 'El modo AccelStepper(forward, backward) no está disponible: usa DRIVER, FULL4WIRE o HALF4WIRE.'); pines = []; }
    pines.forEach(function (p) { if (p !== undefined) salida(M, p); });
    function paso(k) {
      if (!o.activo) return;
      if (tipo === 1) {   // DRIVER: pin1 = STEP, pin2 = DIR
        F.digitalWrite.f(M, pines[1], o.v > 0 || (o.v === 0 && o.meta > o.pos) ? 1 : 0);
        F.digitalWrite.f(M, pines[0], 1); M.tv += 0.002; F.digitalWrite.f(M, pines[0], 0);
      } else if (tipo === 2) escribir(M, pines, COMPLETO2[k & 3]);
      else if (tipo === 3) escribir(M, pines, COMPLETO3[((k % 3) + 3) % 3]);
      else if (tipo === 6) escribir(M, pines, MEDIO3[((k % 6) + 6) % 6]);
      else if (tipo === 8) escribir(M, pines, MEDIO4[k & 7]);
      else escribir(M, pines, COMPLETO4[k & 3]);
    }
    function nuevaVelocidad() {
      var dist = o.meta - o.pos, a2 = 2 * o.a, v2 = o.v * o.v;
      if (dist === 0 && v2 <= a2 * 1.01) { o.v = 0; o.intervalo = 0; return; }
      var quiere = dist > 0 ? 1 : (dist < 0 ? -1 : (o.v > 0 ? -1 : 1));
      if (o.v === 0) o.v = quiere * Math.min(o.vmax, Math.sqrt(a2));
      else if ((o.v > 0 ? 1 : -1) !== quiere || v2 / a2 >= Math.abs(dist)) { v2 -= a2; o.v = v2 > a2 * 0.25 ? (o.v > 0 ? 1 : -1) * Math.sqrt(v2) : (dist === 0 ? 0 : quiere * Math.sqrt(a2)); }
      else o.v = quiere * Math.min(o.vmax, Math.sqrt(v2 + a2));
      o.intervalo = o.v ? 1e6 / Math.abs(o.v) : 0;
    }
    o.runSpeed = function () {
      if (!o.intervalo) return 0;
      var t = M.ahoraV() * 1000;
      if (t - o.ult < o.intervalo) return 0;
      o.ult = t;
      o.pos += o.v > 0 ? 1 : -1;
      paso(o.pos);
      return 1;
    };
    o.run = function () { if (o.runSpeed()) nuevaVelocidad(); return o.v !== 0 || o.meta !== o.pos ? 1 : 0; };
    o.moveTo = function (p) { if (o.meta !== p) { o.meta = p; nuevaVelocidad(); } };
    o.move = function (r) { o.moveTo(o.pos + r); };
    o.setMaxSpeed = function (v) { o.vmax = Math.abs(v) || 1; };
    o.maxSpeed = function () { return o.vmax; };
    o.setAcceleration = function (a) { if (a > 0) o.a = Math.abs(a); };
    o.setSpeed = function (v) { o.v = Math.max(-o.vmax, Math.min(o.vmax, v)); o.intervalo = o.v ? 1e6 / Math.abs(o.v) : 0; };
    o.speed = function () { return o.v; };
    o.distanceToGo = function () { return o.meta - o.pos; };
    o.targetPosition = function () { return o.meta; };
    o.currentPosition = function () { return o.pos; };
    o.setCurrentPosition = function (p) { o.pos = o.meta = p; o.v = 0; o.intervalo = 0; };
    o.stop = function () { if (o.v) { var parar = Math.ceil(o.v * o.v / (2 * o.a)); o.move(o.v > 0 ? parar : -parar); } };
    o.isRunning = function () { return o.v !== 0 || o.meta !== o.pos ? 1 : 0; };
    o.disableOutputs = function () { o.activo = false; pines.forEach(function (p) { if (p !== undefined && tipo !== 1) F.digitalWrite.f(M, p, 0); }); };
    o.enableOutputs = function () { o.activo = true; };
    o.setMinPulseWidth = function () { };
    o.setEnablePin = function (p) { salida(M, p); };
    o.setPinsInverted = function () { };
    function* hasta(fn) {
      var vueltas = 0;
      while (fn()) {
        var falta = o.intervalo ? o.intervalo - (M.ahoraV() * 1000 - o.ult) : 1000;
        if (falta > 0) yield* M.esperar(falta / 1000);
        if (++vueltas > 2e6) break;
      }
    }
    o.runToPosition = function* () { yield* hasta(o.run); };
    o.runSpeedToPosition = function* () { yield* hasta(function () { if (o.pos === o.meta) return 0; o.runSpeed(); return o.pos !== o.meta ? 1 : 0; }); };
    o.runToNewPosition = function* (p) { o.moveTo(p); yield* hasta(o.run); };
    return o;
  }
  var L = function (t) { return m({ p: [], ret: t }); };
  A.api.clases.AccelStepper = {
    tam: 60, h: 'AccelStepper.h', ctor: ['u8?', 'u8?', 'u8?', 'u8?', 'u8?', 'bool?'], crear: accel,
    constantes: { FUNCTION: 0, DRIVER: 1, FULL2WIRE: 2, FULL3WIRE: 3, FULL4WIRE: 4, HALF3WIRE: 6, HALF4WIRE: 8 },
    metodos: {
      run: L('bool'), runSpeed: L('bool'), moveTo: m({ p: ['long'], ret: 'void' }), move: m({ p: ['long'], ret: 'void' }),
      setMaxSpeed: m({ p: ['float'], ret: 'void' }), maxSpeed: L('float'), setAcceleration: m({ p: ['float'], ret: 'void' }), setSpeed: m({ p: ['float'], ret: 'void' }), speed: L('float'),
      distanceToGo: L('long'), targetPosition: L('long'), currentPosition: L('long'), setCurrentPosition: m({ p: ['long'], ret: 'void' }),
      stop: m(V0), isRunning: L('bool'), disableOutputs: m(V0), enableOutputs: m(V0), setMinPulseWidth: m({ p: ['uint'], ret: 'void' }),
      setEnablePin: m({ p: ['u8'], ret: 'void' }), setPinsInverted: m({ p: ['bool?', 'bool?', 'bool?', 'bool?', 'bool?'], ret: 'void' }),
      runToPosition: m({ p: [], ret: 'void', gen: true }), runSpeedToPosition: m({ p: [], ret: 'bool', gen: true }), runToNewPosition: m({ p: ['long'], ret: 'void', gen: true })
    }
  };

  /* ================================================= Keypad ======================================== */
  function plano(a, out) { for (var i = 0; i < a.length; i++) { if (Array.isArray(a[i])) plano(a[i], out); else out.push(a[i]); } return out; }
  function keypad(M, mapa, filas, cols, nf, nc) {
    var teclas = plano(mapa, []), idsF = plano(filas, []).slice(0, nf).map(function (p) { return A.pinD(M, p, 'Keypad'); }),
      idsC = plano(cols, []).slice(0, nc).map(function (p) { return A.pinD(M, p, 'Keypad'); });
    var o = { estado: 0, tecla: 0, t: 0, espera: 500, rebote: 10, cambio: false, ult: -1 };
    idsF.forEach(function (id) { if (id) { M.pin(id).modo = 'INPUT_PULLUP'; M.puerto.modo(id, 'INPUT_PULLUP'); } });
    function actual() {
      var dev = A.dispositivoDe(o, M, { pin: idsF[0], pinDev: /^[RC]\d$/, tipos: /^teclado-/, nombre: 'el teclado matricial', ayuda: 'Conecta las filas del teclado (R1…R4) a los pines del arreglo de filas y las columnas (C1…C4) a los del arreglo de columnas, en el mismo orden.' });
      if (dev === null) return M.puerto.tecla ? M.puerto.tecla(idsF, idsC, teclas, nc) : 0;   // pruebas sin circuito
      if (!dev || dev.rt.tecla == null) return 0;
      var o2 = LAB.perif && dev.d && dev.d.modulo ? (dev.d.modulo.deco || []).filter(function (x) { return x.t === 'teclado'; })[0] : null;
      var colsF = (o2 && o2.cols) || 4, f = Math.floor(dev.rt.tecla / colsF), c = dev.rt.tecla % colsF;
      var pf = dev.placa('R' + (f + 1)), pc = dev.placa('C' + (c + 1));
      var uf = -1, uc = -1;
      idsF.forEach(function (id, k) { if (pf.indexOf(id) >= 0) uf = k; else if (pc.indexOf(id) >= 0 && uc < 0) uc = -2; });
      idsC.forEach(function (id, k) { if (pc.indexOf(id) >= 0) uc = k; });
      if (uf < 0 || uc < 0) {
        M.avisar('advertencia', 'La tecla no llega a la placa', 'Presionaste una tecla, pero su fila (R' + (f + 1) + ') o su columna (C' + (c + 1) + ') no está en los pines que dice el código. Revisa los arreglos de filas y columnas.');
        return 0;
      }
      return teclas[uf * nc + uc] || 0;
    }
    o.getKey = function () {
      var t = M.ahoraV(), k;
      M.tv += 0.05;
      if (t - o.ult < o.rebote) return 0;
      o.ult = t;
      k = actual();
      o.cambio = false;
      if (o.estado === 0 && k) { o.estado = 1; o.tecla = k; o.t = t; o.cambio = true; return k; }
      if ((o.estado === 1 || o.estado === 2) && !k) { o.estado = 3; o.cambio = true; return 0; }
      if (o.estado === 1 && k && t - o.t > o.espera) { o.estado = 2; o.cambio = true; return 0; }
      if (o.estado === 3) { o.estado = 0; o.cambio = true; }
      return 0;
    };
    o.getKeys = function () { o.getKey(); return o.cambio ? 1 : 0; };
    o.getState = function () { return o.estado; };
    o.keyStateChanged = function () { return o.cambio ? 1 : 0; };
    o.isPressed = function (c) { return (o.estado === 1 || o.estado === 2) && o.tecla === c ? 1 : 0; };
    o.setHoldTime = function (ms) { o.espera = ms; };
    o.setDebounceTime = function (ms) { o.rebote = Math.max(1, ms); };
    o.waitForKey = function* () {
      for (;;) { var k = o.getKey(); if (k) return k; yield* M.esperar(o.rebote); }
    };
    return o;
  }
  A.api.clases.Keypad = {
    tam: 40, h: 'Keypad.h', ctor: ['$arrL', '$arrL', '$arrL', 'u8', 'u8'], crear: keypad,
    metodos: {
      getKey: m({ p: [], ret: 'char' }), getKeys: m({ p: [], ret: 'bool' }), getState: m({ p: [], ret: 'int' }), keyStateChanged: m({ p: [], ret: 'bool' }),
      isPressed: m({ p: ['char'], ret: 'bool' }), setHoldTime: m({ p: ['uint'], ret: 'void' }), setDebounceTime: m({ p: ['uint'], ret: 'void' }),
      waitForKey: m({ p: [], ret: 'char', gen: true })
    },
    noDisponible: { addEventListener: 'keypad.addEventListener no está disponible en el simulador: revisa la tecla con getKey() dentro de loop().' }
  };
  F.makeKeymap = { p: ['$arrL'], ret: '$1', lib: 'Keypad.h', f: function (M, a) { return a; } };

  A.librerias['Stepper.h'] = { clases: ['Stepper'] };
  A.librerias['AccelStepper.h'] = { clases: ['AccelStepper'] };
  A.librerias['Keypad.h'] = { clases: ['Keypad'], macros: "#define NO_KEY '\\0'", codigo: 'typedef enum { IDLE, PRESSED, HOLD, RELEASED } KeyState;' };
})(window);
