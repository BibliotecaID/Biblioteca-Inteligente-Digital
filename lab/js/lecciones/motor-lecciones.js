/* =====================================================================================================
   LECCIONES · MOTOR (verificación de pasos y avance guardado)
   -----------------------------------------------------------------------------------------------------
   Cada lección (lecciones/lecciones.js) tiene pasos con una función ok(c) que mira el circuito con el
   "verificador" c. Un paso cumplido queda marcado hasta que se edite el circuito (así se puede marcar
   "el LED parpadeó" aunque en ese instante esté apagado).
   El avance se guarda en el navegador (localStorage, clave bidlab.progreso).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, C = LAB.circuito, U = LAB.util;

  var actual = null, hechos = [], vistos = {}, progreso = LAB.almacen.leer('progreso', {});

  /* ------------------------------------------- verificador ---------------------------------------- */
  function coincide(pz, s) {
    var d = C.def(pz);
    if (typeof s === 'function') return s(pz, d);
    return d.familia === s || pz.tipo === s;
  }
  var c = {
    piezas: function (s, fn) { return C.piezas.filter(function (pz) { return coincide(pz, s) && (!fn || fn(pz, C.def(pz))); }); },
    hay: function (s, fn) { return c.piezas(s, fn).length > 0; },
    placa: function () { return c.piezas('placa')[0] || null; },
    red: function (pz, pin) { return pz ? LAB.sim.red.red(pz.id, pin) : -1; },
    redPlaca: function (id) { var p = c.placa(); return p ? c.red(p, id) : -1; },
    gnd: function () { var p = c.placa(); return p ? c.red(p, LAB.familias.placa.tierra(p, C.def(p))[0]) : -1; },
    cinco: function () { var p = c.placa(); if (!p) return -1; var q = C.def(p).placa.pines.filter(function (x) { return x.tipo === '5V'; })[0]; return q ? c.red(p, q.id) : -1; },
    misma: function (a, b) { return a >= 0 && a === b; },
    /** Piezas (que cumplan s) con un pin en la red. */
    enRed: function (red, s) { return red < 0 ? [] : LAB.sim.red.piezas(red).filter(function (pz) { return !s || coincide(pz, s); }); },
    /** ¿Hay una pieza s que une la red A con la red B? (p. ej. una resistencia) */
    puente: function (a, b, s, fn) {
      if (a < 0 || b < 0) return null;
      return c.piezas(s, fn).filter(function (pz) {
        var redes = C.pines(pz).map(function (p) { return c.red(pz, p.id); });
        return redes.indexOf(a) >= 0 && redes.indexOf(b) >= 0 && a !== b;
      })[0] || null;
    },
    corriente: function (pz, et) { return LAB.sim.ctxPieza(pz).i(et || 'D'); },
    ledLuz: function (pz) { return c.corriente(pz, 'D') > 0.001; },
    algunLed: function () { return c.piezas('led').some(c.ledLuz); },
    simulando: function () { return LAB.sim.activo; },
    sinErrores: function () { return !LAB.revisor.avisos.some(function (a) { return a.nivel === 'error'; }); },
    sinAvisos: function () { return !LAB.revisor.avisos.some(function (a) { return a.nivel !== 'sugerencia'; }); },
    visto: function (k) { return !!vistos[k]; },
    multimetro: function (modo) {
      var m = c.piezas('multimetro')[0];
      if (!m || m.props.modo !== modo) return null;
      return LAB.familias.multimetro.medir(m, LAB.sim.ctxPieza(m)).v;
    },
    ohms: function (pz) { return +pz.props.ohms; }
  };
  LAB.verificador = c;

  /* ------------------------------------------- observaciones -------------------------------------- */
  // Cosas que pasan durante la simulación y que un paso puede pedir después.
  function observar() {
    if (!LAB.sim.activo) return;
    if (c.algunLed()) vistos.led = true;
    c.piezas('led-rgb').forEach(function (pz) { var x = LAB.sim.ctxPieza(pz); if (x.i('R') > 0.001 || x.i('G') > 0.001 || x.i('B') > 0.001) vistos.rgb = true; });
    c.piezas('buzzer').forEach(function (pz) { var d = C.def(pz); if (LAB.familias.buzzer.frecuencia(pz, d, LAB.sim.ctxPieza(pz))) vistos.sonido = true; });
    c.piezas('servo').forEach(function (pz) { var r = LAB.sim.rt(pz.id); if (r.ang != null && Math.abs(r.ang - 90) > 20) vistos.servo = true; });
    c.piezas('led').forEach(function (pz) { if (c.ledLuz(pz)) { var l = c.piezas('ldr'); if (l.length && l[0].props.lux < 10) vistos.ledOscuro = true; } });
  }
  LAB.on('serial', function () { if (LAB.sim.activo) vistos.serial = true; });

  /* ---------------------------------------------- evaluar ----------------------------------------- */
  function evaluar() {
    if (!actual) return;
    observar();
    var cambio = false, previoTodos = hechos.length && hechos.every(Boolean);
    actual.pasos.forEach(function (p, i) {
      if (hechos[i]) return;
      var ok = false;
      try { ok = !!p.ok(c); } catch (e) { ok = false; }
      // los pasos se cumplen en orden: no se marca uno si falta uno anterior
      if (ok && hechos.slice(0, i).every(Boolean)) { hechos[i] = true; cambio = true; }
    });
    var todos = hechos.length === actual.pasos.length && hechos.every(Boolean);
    if (todos && !previoTodos && !(progreso[actual.id] && progreso[actual.id].completa)) {
      progreso[actual.id] = { completa: true, fecha: new Date().toISOString().slice(0, 10) };
      LAB.almacen.guardar('progreso', progreso);
      LAB.emit('leccionCompleta', actual);
    }
    if (cambio) LAB.emit('pasos', { leccion: actual, hechos: hechos.slice() });
  }
  var evaluarPronto = U.retrasar(evaluar, 120);

  LAB.on('doc', function (e) {
    if (!actual) return;
    if (e && (e.tipo === 'interaccion' || e.tipo === 'ajuste')) { evaluarPronto(); return; }
    // si se editó el circuito, se vuelven a verificar los pasos
    hechos = actual.pasos.map(function () { return false; });
    vistos = {};
    LAB.emit('pasos', { leccion: actual, hechos: hechos.slice() });
    evaluarPronto();
  });
  LAB.on('avisos', evaluarPronto);
  var ultimo = 0;
  LAB.on('sim', function () { var t = Date.now(); if (t - ultimo > 300) { ultimo = t; evaluar(); } });

  LAB.lecciones.motor = {
    get actual() { return actual; },
    get hechos() { return hechos.slice(); },
    get progreso() { return progreso; },
    abrir: function (id) {
      actual = LAB.lecciones.filter(function (l) { return l.id === id; })[0] || null;
      hechos = actual ? actual.pasos.map(function () { return false; }) : [];
      vistos = {};
      LAB.programaPorDefecto = actual && actual.programa ? function () { return actual.programa; } : null;
      LAB.emit('leccion', actual);
      evaluarPronto();
      return actual;
    },
    cerrar: function () { actual = null; LAB.programaPorDefecto = null; LAB.emit('leccion', null); },
    completada: function (id) { return !!(progreso[id] && progreso[id].completa); },
    reiniciarProgreso: function () { progreso = {}; LAB.almacen.guardar('progreso', progreso); LAB.emit('leccion', actual); }
  };
})(window);
