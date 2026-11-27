/* =====================================================================================================
   SIMULACIÓN · MOTOR (ciclo de simulación, programas de placa, consultas y sonido)
   -----------------------------------------------------------------------------------------------------
   - Con la simulación detenida: cada cambio del circuito recalcula la red y un cálculo eléctrico
     "estático" (las placas alimentadas por USB pero sin programa corriendo) para la revisión.
   - Con la simulación en marcha: 20 veces por segundo corre el programa de cada placa, arma los
     elementos eléctricos y resuelve. Las animaciones van aparte, una por cuadro (requestAnimationFrame).
   - Las familias consultan resultados a través de un "contexto" (ctx): v(pin), dv(a,b), i(etiqueta)…
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, C = LAB.circuito, U = LAB.util;

  var red = null, res = null, previo = {}, porPieza = {}, flotante = null;
  var rt = {};                  // estado de ejecución por pieza (programa, ángulo de motores, botón presionado…)
  var activo = false, t0 = 0, ahora = 0, intervalo = null, rafId = 0, ultimoCuadro = 0;
  var sucioRed = true;

  function rtDe(id) { return rt[id] || (rt[id] = {}); }

  /* =========================================== CONSTRUIR Y RESOLVER =============================== */
  function asegurarRed() {
    if (sucioRed || !red) { red = LAB.red.construir(); sucioRed = false; }
    return red;
  }

  function prioridadTierra(d) { return d.familia === 'placa' ? 3 : (d.familia === 'bateria' || d.familia === 'fuente-lab') ? 2 : 1; }

  function construirElementos(V) {
    var els = [], tierras = {}, usaPrevio = false;
    C.piezas.forEach(function (pz) {
      var d = C.def(pz), fam = d && d._fam;
      if (!fam) return;
      if (fam.tierra) (fam.tierra(pz, d) || []).forEach(function (pin) {
        var n = red.red(pz.id, pin);
        if (n >= 0 && (tierras[n] == null || tierras[n] < prioridadTierra(d))) tierras[n] = prioridadTierra(d);
      });
      if (!fam.modelo) return;
      var ctx = {
        n: function (pin) { return red.red(pz.id, pin); },
        rt: rtDe(pz.id),
        dvPrev: function (a, b) { usaPrevio = true; if (!V) return 0; var na = red.red(pz.id, a), nb = red.red(pz.id, b); return (na >= 0 ? V[na] : 0) - (nb >= 0 ? V[nb] : 0); },
        conectado: function (pin) { return red.conectado(pz, pin); }
      };
      var lista;
      try { lista = fam.modelo.call(fam, pz, d, ctx) || []; } catch (err) { console.error('[lab] modelo', pz.tipo, err); lista = []; }
      lista.forEach(function (e, i) {
        e.pz = pz.id;
        e.clave = pz.id + ':' + (e.etiqueta || i);
        els.push(e);
      });
    });
    return { els: els, tierras: tierras, usaPrevio: usaPrevio };
  }

  function resolver() {
    asegurarRed();
    var V = res ? res.V : null;
    if (V && V.length !== red.total) V = null;
    var b = construirElementos(V), r = null;
    for (var pasada = 0; pasada < 3; pasada++) {
      r = LAB.solver.resolver(b.els, red.total, b.tierras, previo);
      if (!b.usaPrevio || pasada === 2) break;
      var otra = construirElementos(r.V);
      // ¿cambió algo que dependa de voltajes? comparar elementos de forma barata
      if (firma(otra.els) === firma(b.els)) break;
      b = otra;
    }
    previo = r.estados;
    porPieza = {};
    b.els.forEach(function (e) { (porPieza[e.pz] = porPieza[e.pz] || {})[e.etiqueta] = e; });
    r.els = b.els;
    res = r;
    calcularFlotantes(b.els);
    return r;
  }

  function firma(els) {
    var s = '';
    for (var i = 0; i < els.length; i++) { var e = els[i]; s += e.clave + (e.v != null ? e.v.toFixed(3) : '') + (e.r != null ? e.r : '') + ';'; }
    return s;
  }

  /** Redes sin camino eléctrico a ninguna fuente o tierra (entradas "flotantes"). */
  function calcularFlotantes(els) {
    var total = red.total, padre = new Int32Array(total);
    for (var i = 0; i < total; i++) padre[i] = i;
    function raiz(x) { while (padre[x] !== x) { padre[x] = padre[padre[x]]; x = padre[x]; } return x; }
    function unir(a, b) { if (a < 0 || b < 0) return; a = raiz(a); b = raiz(b); if (a !== b) padre[b] = a; }
    var fijo = [];
    els.forEach(function (e) {
      if (e.t === 'R' && e.r < 1e8) unir(e.a, e.b);
      else if (e.t === 'V') { unir(e.p, e.n); fijo.push(e.p); }
      else if (e.t === 'D' && e.st !== 'off') unir(e.a, e.k);
      else if (e.t === 'REG') { unir(e.sal, e.ref); fijo.push(e.sal); }
      else if (e.t === 'M' && e.rm < 1e8) unir(e.d, e.s);
      else if (e.t === 'Q' && e.st !== 'corte') { unir(e.c, e.e); unir(e.b, e.e); }
    });
    var marcado = {};
    fijo.forEach(function (n) { if (n >= 0) marcado[raiz(n)] = true; });
    flotante = new Uint8Array(total);
    for (var k = 0; k < total; k++) flotante[k] = marcado[raiz(k)] ? 0 : 1;
  }

  /* ================================================ CONTEXTO ====================================== */
  function volt(net) { return res && net >= 0 && net < res.V.length ? res.V[net] : 0; }

  function ctxPieza(pz, extra) {
    var d = C.def(pz);
    asegurarRed();
    var mios = porPieza[pz.id] || {};
    var ctx = {
      pz: pz, d: d, rt: rtDe(pz.id), ahora: ahora, activo: activo, apagado: !activo,
      n: function (pin) { return red.red(pz.id, pin); },
      v: function (pin) { return volt(red.red(pz.id, pin)); },
      dv: function (a, b) { return volt(red.red(pz.id, a)) - volt(red.red(pz.id, b)); },
      dvPrev: function (a, b) { return ctx.dv(a, b); },
      i: function (et) { var e = mios[et]; return e && e.i != null ? e.i : 0; },
      elemento: function (et) { return mios[et] || null; },
      conectado: function (pin) { return red.conectado(pz, pin); },
      islaDe: function () {
        var l = C.pines(pz);
        for (var i = 0; i < l.length; i++) { var n = red.red(pz.id, l[i].id); if (res && n >= 0 && res.isla[n] >= 0) return res.islas[res.isla[n]]; }
        return null;
      },
      vFuente: function () { var is = ctx.islaDe(); return is ? is.vmax : 0; },
      hayFuente: function () { var is = ctx.islaDe(); return !!(is && is.fuente); },
      hayFuenteExterna: function () { return ctx.hayFuente(); },
      /** ¿Algún pin indicado comparte red con una pieza de esas familias? */
      tocaFamilia: function (pines, familias) {
        return pines.some(function (pin) {
          var n = red.red(pz.id, pin);
          return n >= 0 && red.piezas(n).some(function (o) { return o !== pz && familias.indexOf(C.def(o).familia) >= 0; });
        });
      },
      /** Pines de placas en la misma red que mi pin: [{ pz, id, nombre, tipo, f, rt }] */
      placaEn: function (pin) {
        var n = red.red(pz.id, pin), l = [];
        if (n < 0) return l;
        red.pines(n).forEach(function (q) {
          var dq = C.def(q.pz);
          if (!dq || dq.familia !== 'placa' || q.pz === pz) return;
          var info = C.pines(q.pz).porId[q.pin];
          l.push({ pz: q.pz, id: q.pin, nombre: info.nombre, tipo: info.tipo, f: info.f, rt: rtDe(q.pz.id) });
        });
        return l;
      }
    };
    if (extra) U.mezclar(ctx, extra);
    return ctx;
  }

  /* ============================================= PROGRAMAS DE PLACA =============================== */
  function resolverPin(d, p) {
    var spec = d.placa, id;
    if (typeof p === 'number') id = 'D' + p;
    else {
      id = String(p);
      if (spec.alias && spec.alias[id]) id = spec.alias[id];
      else if (id === 'LED_BUILTIN') id = 'D13';
      else if (/^\d+$/.test(id)) id = 'D' + id;
    }
    return id;
  }

  function crearIO(pz, d) {
    var r = rtDe(pz.id), spec = d.placa;
    var porId = C.pines(pz).porId, logica = spec.logica || 5;
    function err(clave, vars) {
      var k = clave + JSON.stringify(vars);
      if (!r.errSet[k]) { r.errSet[k] = true; r.errores.push({ clave: clave, vars: vars }); }
    }
    function pin(p) {
      var id = resolverPin(d, p);
      if (!porId[id] || porId[id].tipo !== 'io') { err('pinNoExiste', { pin: String(p), placa: d.nombre }); return null; }
      return id;
    }
    function leerV(id) { return volt(red.red(pz.id, id)) - volt(red.red(pz.id, LAB.familias.placa.tierra(pz, d)[0])); }
    var io = {
      HIGH: 1, LOW: 0, OUTPUT: 'OUTPUT', INPUT: 'INPUT', INPUT_PULLUP: 'INPUT_PULLUP',
      pinMode: function (p, m) { var id = pin(p); if (!id) return; r.modos[id] = m; },
      digitalWrite: function (p, v) {
        var id = pin(p); if (!id) return;
        if (porId[id].f.indexOf('Solo entrada') >= 0) err('soloEntrada', { pin: porId[id].nombre });
        if (spec.soloAnalog && spec.soloAnalog.indexOf(id) >= 0) err('soloAnalogico', { pin: porId[id].nombre });
        if (!r.modos[id]) err('sinPinMode', { pin: porId[id].nombre });
        if (r.modos[id] === 'INPUT' && v) { r.modos[id] = 'INPUT_PULLUP'; return; }   // como en Arduino: activa el pull-up
        delete r.pwm[id];
        r.nivel[id] = v ? 1 : 0;
      },
      analogWrite: function (p, v) {
        var id = pin(p); if (!id) return;
        if (porId[id].f.indexOf('PWM') < 0 && porId[id].f.indexOf('DAC') < 0) { err('sinPWM', { pin: porId[id].nombre, placa: d.nombre }); r.modos[id] = 'OUTPUT'; r.nivel[id] = v >= 128 ? 1 : 0; delete r.pwm[id]; return; }
        r.modos[id] = 'OUTPUT'; r.pwm[id] = U.clamp(Math.round(v), 0, 255);
      },
      digitalRead: function (p) {
        var id = pin(p); if (!id) return 0;
        var n = red.red(pz.id, id);
        if (flotante && n >= 0 && flotante[n] && r.modos[id] !== 'INPUT_PULLUP') return Math.random() < 0.5 ? 1 : 0;
        var v = leerV(id);
        if (v > logica * 0.6) r.ultLect[id] = 1; else if (v < logica * 0.3) r.ultLect[id] = 0;
        return r.ultLect[id] || 0;
      },
      analogRead: function (p) {
        var id = pin(p); if (!id) return 0;
        var max = spec.adcMax || 1023;
        if (porId[id].f.indexOf('ADC') < 0) err('sinADC', { pin: porId[id].nombre, placa: d.nombre });
        var n = red.red(pz.id, id);
        if (flotante && n >= 0 && flotante[n]) return Math.round(Math.random() * max * 0.6);
        return Math.round(U.clamp(leerV(id) / logica, 0, 1) * max);
      },
      millis: function () { return Math.floor(ahora); },
      micros: function () { return Math.floor(ahora * 1000); },
      servo: function (p, ang) { var id = pin(p); if (!id) return; r.modos[id] = 'OUTPUT'; r.servo[id] = U.clamp(ang, 0, 180); },
      tone: function (p, f) { var id = pin(p); if (!id) return; r.modos[id] = 'OUTPUT'; r.tono[id] = f; },
      noTone: function (p) { var id = pin(p); if (!id) return; delete r.tono[id]; r.nivel[id] = 0; },
      serial: function (txt) {
        r.serialHasta = ahora + 120;
        LAB.emit('serial', { pz: pz.id, texto: String(txt) });
      },
      lcd: function (fila, txt) { r.lcd = r.lcd || []; r.lcd[fila] = String(txt).slice(0, 21); },
      lcdLimpiar: function () { r.lcd = []; },
      map: function (x, a, b, c, e) { return Math.round((x - a) * (e - c) / (b - a) + c); },
      constrain: U.clamp,
      random: function (a, b) { if (b == null) { b = a; a = 0; } return Math.floor(a + Math.random() * (b - a)); },
      memoria: r.memoria
    };
    return io;
  }

  function iniciarProgramas() {
    C.piezas.forEach(function (pz) {
      var d = C.def(pz);
      if (!d || d.familia !== 'placa') return;
      var r = rtDe(pz.id);
      r.modos = {}; r.nivel = {}; r.pwm = {}; r.servo = {}; r.tono = {}; r.lcd = []; r.ultLect = {};
      r.errores = []; r.errSet = {}; r.memoria = {}; r.prog = null; r.progId = pz.props.programa;
      var pr = LAB.programas[pz.props.programa];
      if (!pr) return;
      r.io = crearIO(pz, d);
      try { r.prog = pr.crear(pz, d); if (r.prog.setup) r.prog.setup(r.io, r.memoria); }
      catch (e) { console.error('[lab] setup', e); r.prog = null; }
    });
  }

  function correrProgramas() {
    C.piezas.forEach(function (pz) {
      var d = C.def(pz);
      if (!d || d.familia !== 'placa') return;
      var r = rtDe(pz.id);
      if (r.progId !== pz.props.programa) {   // cambiaron el programa en plena simulación
        r.progId = pz.props.programa; r.modos = {}; r.nivel = {}; r.pwm = {}; r.servo = {}; r.tono = {}; r.lcd = []; r.errores = []; r.errSet = {}; r.memoria = {};
        var pr = LAB.programas[pz.props.programa];
        r.prog = null;
        if (pr) { r.io = crearIO(pz, d); r.prog = pr.crear(pz, d); if (r.prog.setup) r.prog.setup(r.io, r.memoria); }
      }
      if (r.prog && r.prog.loop) {
        try { r.prog.loop(r.io, r.memoria); } catch (e) { console.error('[lab] loop', e); }
      }
    });
  }

  /** ¿El programa puede correr en esta placa? (todos sus pines existen) */
  function compatible(pr, d) {
    if (!d.placa) return false;
    var ids = d.placa.pines.map(function (p) { return p.id; });
    return (pr.pines || []).every(function (p) {
      var id = resolverPin(d, p);
      return ids.indexOf(id) >= 0;
    });
  }

  /* ================================================ CICLO ========================================= */
  var revisar = U.retrasar(function () { if (LAB.revisor) LAB.revisor.revisar(); }, 30);
  var ultimaRevision = 0;

  var fase = 0;   // fase del PWM en este paso (secuencia de baja discrepancia: el promedio converge rápido)
  function paso() {
    ahora = performance.now() - t0;
    fase = (fase + 0.6180339887) % 1;
    correrProgramas();
    resolver();
    if (ahora - ultimaRevision > LAB.config.revisionMs) { ultimaRevision = ahora; if (LAB.revisor) LAB.revisor.revisar(); }
    LAB.emit('sim', { activo: true });
  }

  function cuadro(t) {
    if (!activo) return;
    var dt = ultimoCuadro ? Math.min(t - ultimoCuadro, 100) : 16;
    ultimoCuadro = t;
    if (LAB.lienzo) LAB.lienzo.actualizarVisual(false, dt);
    rafId = w.requestAnimationFrame(cuadro);
  }

  function iniciar() {
    if (activo) return;
    LAB.emit('simInicio');   // antes de correr los programas (el monitor serie se limpia aquí)
    activo = true;
    rt = {};
    previo = {};
    t0 = performance.now(); ahora = 0;
    asegurarRed();
    resolver();   // voltajes de arranque (los chips lógicos necesitan saber que tienen alimentación)
    iniciarProgramas();
    if (LAB.sonido) LAB.sonido.activar();
    paso();
    intervalo = setInterval(paso, LAB.config.tickMs);
    ultimoCuadro = 0;
    rafId = w.requestAnimationFrame(cuadro);
    document.documentElement.setAttribute('data-lab-sim', 'activo');
    LAB.emit('estadoSim', true);
  }

  function detener() {
    if (!activo) return;
    activo = false;
    clearInterval(intervalo); intervalo = null;
    w.cancelAnimationFrame(rafId);
    rt = {};
    if (LAB.sonido) LAB.sonido.silenciar();
    document.documentElement.removeAttribute('data-lab-sim');
    estatico();
    if (LAB.lienzo) LAB.lienzo.actualizarVisual(true, 0);
    LAB.emit('estadoSim', false);
  }

  /** Cálculo con la simulación detenida (para revisar el circuito mientras se arma). */
  var estatico = function () {
    if (activo) return;
    resolver();
    revisar();
    LAB.emit('sim', { activo: false });
  };

  LAB.on('doc', function () {
    sucioRed = true;
    C.tocarGeometria();
    if (activo) { asegurarRed(); } else estaticoDiferido();
  });
  var estaticoDiferido = U.retrasar(estatico, 60);

  LAB.sim = {
    get activo() { return activo; },
    get ahora() { return ahora; },
    get red() { return asegurarRed(); },
    get resultado() { return res; },
    get flotante() { return flotante; },
    get fase() { return fase; },
    rt: rtDe,
    ctxPieza: ctxPieza,
    iniciar: iniciar,
    detener: detener,
    alternar: function () { if (activo) detener(); else iniciar(); },
    recalcular: function () { sucioRed = true; if (!activo) estatico(); },
    /** Recalcula el circuito ya mismo (el código propio lo pide al leer un pin que acaba de cambiar). */
    resolverAhora: function () { if (activo) resolver(); },
    compatible: compatible,
    resolverPin: resolverPin,
    volt: volt
  };

  /* ================================================ SONIDO ======================================== */
  // Web Audio sin archivos: una onda cuadrada suave por cada pieza que suena.
  var actx = null, voces = {}, mudo = LAB.almacen.leer('mudo', false);
  LAB.sonido = {
    get mudo() { return mudo; },
    alternarMudo: function () { mudo = !mudo; LAB.almacen.guardar('mudo', mudo); if (mudo) this.silenciar(); return mudo; },
    activar: function () {
      if (actx || mudo) return;
      try { var AC = w.AudioContext || w.webkitAudioContext; if (AC) actx = new AC(); } catch (e) { actx = null; }
    },
    poner: function (id, f) {
      if (mudo || !actx || !activo) { if (voces[id]) this.quitar(id); return; }
      var v = voces[id];
      if (!f) { if (v) this.quitar(id); return; }
      if (!v) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'square'; g.gain.value = 0.03;
        o.connect(g); g.connect(actx.destination); o.start();
        v = voces[id] = { o: o, g: g, f: 0 };
      }
      if (Math.abs(v.f - f) > 0.5) { v.o.frequency.setValueAtTime(f, actx.currentTime); v.f = f; }
    },
    quitar: function (id) { var v = voces[id]; if (!v) return; try { v.o.stop(); v.o.disconnect(); v.g.disconnect(); } catch (e) { /* nada */ } delete voces[id]; },
    silenciar: function () { Object.keys(voces).forEach(function (k) { LAB.sonido.quitar(k); }); }
  };
})(window);
