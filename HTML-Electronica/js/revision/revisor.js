/* =====================================================================================================
   REVISIÓN INTELIGENTE DEL CIRCUITO
   -----------------------------------------------------------------------------------------------------
   Junta los avisos de dos fuentes:
   1. Cada familia revisa sus propias piezas (familia.revisar): LED sin resistencia, capacitor invertido,
      sobrevoltaje de un módulo, batería que no alcanza, etc.
   2. Reglas globales (LAB.regla) que miran el circuito completo: cortocircuitos, corriente de pines,
      voltaje en placas de 3.3 V, GND común, entradas flotantes, cargas inductivas sin diodo, conflictos
      de pines, buses I2C/SPI/UART mal conectados y errores del programa.
   Cada aviso: { nivel: 'error'|'advertencia'|'sugerencia', clave, vars, piezas: [ids], cables: [ids] }.
   Los textos están en idiomas/es.js como "aviso.<clave>.t" (título) y "aviso.<clave>.d" (explicación).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, C = LAB.circuito, U = LAB.util;

  var ORDEN = { error: 0, advertencia: 1, sugerencia: 2 };
  var avisos = [];

  function fam(pz) { var d = C.def(pz); return d && d._fam; }

  /* ============================================ REGLAS GLOBALES =================================== */

  // 1) Cortocircuitos en fuentes y salidas de la placa
  LAB.regla({
    id: 'cortos',
    revisar: function (ctx) {
      var l = [];
      ctx.res.els.forEach(function (e) {
        if (e.t !== 'V' || !(e.fuente || e.pinSalida)) return;
        var pz = C.obj(e.pz); if (!pz) return;
        var mismo = e.p === e.n && e.p >= 0;
        var caida = e.v - (ctx.V(e.p) - ctx.V(e.n));
        var corto = mismo || (e.v > 0.5 && caida > e.v * 0.5 && !e.limitando);
        if (!corto) return;
        var cables = ctx.red.cables(e.p).concat(ctx.red.cables(e.n));
        if (e.pinSalida) l.push({ nivel: 'error', clave: 'cortoPin', vars: { pin: e.etiqueta.replace(/^D/, ''), i: U.si(Math.abs(e.i), 'A') }, piezas: [pz.id], cables: cables });
        else l.push({ nivel: 'error', clave: 'corto', vars: { fuente: C.def(pz).nombre, i: U.si(Math.abs(e.i), 'A') }, piezas: [pz.id], cables: cables });
      });
      return l;
    }
  });

  // 2) Corriente de pines de la placa y de sus salidas de 5 V y 3.3 V
  LAB.regla({
    id: 'corrientePlaca',
    revisar: function (ctx) {
      var l = [];
      ctx.res.els.forEach(function (e) {
        if (e.t !== 'V') return;
        var pz = C.obj(e.pz), d = pz && C.def(pz);
        if (!d || d.familia !== 'placa') return;
        var p = d.placa, I = Math.abs(e.i);
        if (e.pinSalida) {
          var lim = p.ipin || [0.02, 0.04];
          if (e.v > 0.5 && (e.v - (ctx.V(e.p) - ctx.V(e.n))) > e.v * 0.5) return;   // ya lo reporta "corto"
          if (I > lim[1]) l.push({ nivel: 'error', clave: 'pinCorriente', vars: { pin: nombrePin(pz, e.etiqueta), i: U.si(I, 'A'), max: U.si(lim[1], 'A') }, piezas: [pz.id] });
          else if (I > lim[0] * 1.05) l.push({ nivel: 'advertencia', clave: 'pinCorrienteAlta', vars: { pin: nombrePin(pz, e.etiqueta), i: U.si(I, 'A'), max: U.si(lim[0], 'A') }, piezas: [pz.id] });
        } else if (e.fuente && e.imax && e.i > e.imax) {
          l.push({ nivel: e.i > e.imax * 1.6 ? 'error' : 'advertencia', clave: 'salidaPlaca', vars: { pin: nombrePin(pz, e.etiqueta), i: U.si(e.i, 'A'), max: U.si(e.imax, 'A') }, piezas: [pz.id] });
        }
      });
      return l;
    }
  });

  function nombrePin(pz, id) { var p = C.pines(pz).porId[id]; return p ? p.nombre : id; }

  // 3) Voltaje incorrecto en pines de placas (3.3 V, VIN, polaridad)
  LAB.regla({
    id: 'voltajePlaca',
    revisar: function (ctx) {
      var l = [];
      C.piezas.forEach(function (pz) {
        var d = C.def(pz);
        if (!d || d.familia !== 'placa') return;
        var c = LAB.sim.ctxPieza(pz), logica = d.placa.logica || 5, gnd = LAB.familias.placa.tierra(pz, d)[0];
        C.pines(pz).forEach(function (p) {
          if (!c.conectado(p.id)) return;
          var V = c.dv(p.id, gnd);
          if (p.tipo === 'io') {
            if (logica < 4 && V > 3.6) l.push({ nivel: 'error', clave: 'placa33', vars: { pin: p.nombre, v: U.si(V, 'V'), placa: d.nombre }, piezas: [pz.id] });
            else if (V > logica + 0.5) l.push({ nivel: 'error', clave: 'pinSobrevoltaje', vars: { pin: p.nombre, v: U.si(V, 'V'), max: logica + ' V' }, piezas: [pz.id] });
            else if (V < -0.5) l.push({ nivel: 'error', clave: 'pinNegativo', vars: { pin: p.nombre, v: U.si(V, 'V') }, piezas: [pz.id] });
          } else if (p.tipo === 'VIN') {
            if (V < -0.5) l.push({ nivel: 'error', clave: 'polaridadPlaca', vars: { pin: p.nombre, v: U.si(V, 'V') }, piezas: [pz.id] });
            else if (V > 20) l.push({ nivel: 'error', clave: 'vinAlto', vars: { v: U.si(V, 'V') }, piezas: [pz.id] });
            else if (V > 12.5) l.push({ nivel: 'advertencia', clave: 'vinCaliente', vars: { v: U.si(V, 'V') }, piezas: [pz.id] });
            else if (V > 0.5 && V < 6.5) l.push({ nivel: 'sugerencia', clave: 'vinBajo', vars: { v: U.si(V, 'V') }, piezas: [pz.id] });
          } else if (p.tipo === '5V' || p.tipo === '3V3') {
            // ¿una fuente externa empuja contra el regulador de la placa?
            var e = c.elemento(p.id);
            if (e && e.i < -0.05) l.push({ nivel: 'advertencia', clave: 'fuenteContraPlaca', vars: { pin: p.nombre, i: U.si(-e.i, 'A') }, piezas: [pz.id] });
          }
        });
      });
      return l;
    }
  });

  // 4) GND común entre fuentes distintas
  LAB.regla({
    id: 'gndComun',
    revisar: function (ctx) {
      var l = [], positivos = {};
      ctx.res.els.forEach(function (e) { if (e.t === 'V' && e.fuente) positivos[e.p] = true; });
      var gndPlacas = {}, negativos = [];
      C.piezas.forEach(function (pz) {
        var d = C.def(pz), f = d && d._fam;
        if (!f || !f.tierra) return;
        var pin = (f.tierra(pz, d) || [])[0]; if (!pin) return;
        var n = ctx.red.red(pz.id, pin); if (n < 0) return;
        if (d.familia === 'placa') gndPlacas[n] = pz;
        else if (d.familia === 'bateria' || d.familia === 'fuente-lab') negativos.push({ pz: pz, n: n });
      });
      negativos.forEach(function (b) {
        if (gndPlacas[b.n] || positivos[b.n]) return;
        var islaB = ctx.res.isla[b.n];
        if (islaB < 0) return;
        Object.keys(gndPlacas).forEach(function (g) {
          if (ctx.res.isla[+g] === islaB) l.push({ nivel: 'advertencia', clave: 'gndComun', vars: { fuente: C.def(b.pz).nombre, placa: C.def(gndPlacas[g]).nombre }, piezas: [b.pz.id, gndPlacas[g].id] });
        });
      });
      // dos placas unidas por señales sin GND compartido
      return l;
    }
  });

  // 5) Entradas flotantes (botón sin pull-up / pull-down)
  LAB.regla({
    id: 'flotantes',
    revisar: function (ctx) {
      var l = [], flot = LAB.sim.flotante;
      if (!flot) return l;
      C.piezas.forEach(function (pz) {
        var d = C.def(pz);
        if (!d || d.familia !== 'placa') return;
        var r = LAB.sim.rt(pz.id);
        C.pines(pz).forEach(function (p) {
          if (p.tipo !== 'io') return;
          var n = ctx.red.red(pz.id, p.id);
          if (n < 0 || !flot[n] || !ctx.red.conectado(pz, p.id)) return;
          var modo = r.modos && r.modos[p.id];
          var conBoton = ctx.red.piezas(n).filter(function (o) { var f = C.def(o).familia; return f === 'boton' || f === 'interruptor'; })[0];
          if (LAB.sim.activo && (modo === 'INPUT' || (!modo && r.prog && r.ultLect && p.id in r.ultLect)))
            l.push({ nivel: 'advertencia', clave: 'entradaFlotante', vars: { pin: p.nombre }, piezas: [pz.id].concat(conBoton ? [conBoton.id] : []) });
          else if (!LAB.sim.activo && conBoton)
            l.push({ nivel: 'sugerencia', clave: 'botonSinResistencia', vars: { pin: p.nombre }, piezas: [conBoton.id, pz.id] });
        });
      });
      return l;
    }
  });

  // 6) Carga inductiva (motor, relevador, solenoide) conmutada sin diodo de protección
  LAB.regla({
    id: 'inductivas',
    revisar: function (ctx) {
      var l = [];
      C.piezas.forEach(function (pz) {
        var d = C.def(pz);
        if (!d || !d.inductiva) return;
        var pins = C.pines(pz).map(function (p) { return p.id; });
        if (pins.length < 2) return;
        var a = ctx.red.red(pz.id, pins[0]), b = ctx.red.red(pz.id, pins[1]);
        if (a < 0 || b < 0 || !ctx.red.conectado(pz, pins[0]) || !ctx.red.conectado(pz, pins[1])) return;
        var vecinos = ctx.red.piezas(a).concat(ctx.red.piezas(b));
        var conmutado = vecinos.some(function (o) { var od = C.def(o); return od.modelo && /npn|pnp|nmos|pmos/.test(od.modelo.tipo || ''); });
        if (!conmutado) return;
        var conDiodo = ctx.red.piezas(a).some(function (o) {
          var od = C.def(o);
          if (od.familia !== 'diodo') return false;
          var da = ctx.red.red(o.id, 'a'), dk = ctx.red.red(o.id, 'k');
          return (da === a && dk === b) || (da === b && dk === a);
        });
        if (!conDiodo) l.push({ nivel: 'advertencia', clave: 'inductivaSinDiodo', vars: { nombre: d.nombre }, piezas: [pz.id] });
      });
      return l;
    }
  });

  // 7) Pines: conflictos entre salidas y buses I2C / SPI / UART mal conectados
  LAB.regla({
    id: 'buses',
    revisar: function (ctx) {
      var l = [], salidas = {};
      ctx.res.els.forEach(function (e) {
        if (e.t === 'V' && e.pinSalida && e.p >= 0) (salidas[e.p] = salidas[e.p] || []).push(e);
      });
      Object.keys(salidas).forEach(function (n) {
        var s = salidas[n];
        if (s.length > 1) l.push({ nivel: 'advertencia', clave: 'conflictoPines', vars: { pines: s.map(function (e) { return nombrePin(C.obj(e.pz), e.etiqueta); }).join(' y ') }, piezas: s.map(function (e) { return e.pz; }) });
      });
      C.piezas.forEach(function (pz) {
        var d = C.def(pz);
        if (!d || !d.modulo) return;
        var bus = d.modulo.bus, c = LAB.sim.ctxPieza(pz);
        C.pines(pz).forEach(function (p) {
          var f = p.f || [], nombre = p.nombre;
          var placas = c.placaEn(p.id).filter(function (x) { return x.tipo === 'io' || x.tipo === 'OTRO'; });
          if (!placas.length) return;
          var q = placas[0], dq = C.def(q.pz);
          function correctos(fn) { return dq.placa.pines.filter(function (x) { return x.f.indexOf(fn) >= 0 && x.tipo === 'io'; }).map(function (x) { return x.n; }).join(' o '); }
          if (bus !== 'spi' && (f.indexOf('SDA') >= 0 || f.indexOf('SCL') >= 0)) {
            var fn = f.indexOf('SDA') >= 0 ? 'SDA' : 'SCL';
            if (q.f.indexOf(fn) < 0) l.push({ nivel: 'error', clave: 'i2cMal', vars: { modulo: d.nombre, pin: fn, placa: dq.nombre, actual: q.nombre, correcto: correctos(fn) }, piezas: [pz.id, q.pz.id] });
          }
          if (bus === 'spi') ['MOSI', 'MISO', 'SCK'].forEach(function (fn2) {
            if (f.indexOf(fn2) >= 0 && q.f.indexOf(fn2) < 0) l.push({ nivel: 'error', clave: 'spiMal', vars: { modulo: d.nombre, pin: nombre, fn: fn2, placa: dq.nombre, actual: q.nombre, correcto: correctos(fn2) }, piezas: [pz.id, q.pz.id] });
          });
          if (bus === 'uart' && (/^(TX|TXD)$/i.test(nombre) && q.f.indexOf('TX') >= 0 || /^(RX|RXD)$/i.test(nombre) && q.f.indexOf('RX') >= 0))
            l.push({ nivel: 'advertencia', clave: 'uartCruzado', vars: { modulo: d.nombre, pin: nombre, actual: q.nombre }, piezas: [pz.id, q.pz.id] });
        });
      });
      return l;
    }
  });

  // 8) Errores del programa (analogWrite en pin sin PWM, pin inexistente…) y placa sin programa
  LAB.regla({
    id: 'programa',
    revisar: function () {
      var l = [];
      C.piezas.forEach(function (pz) {
        var d = C.def(pz);
        if (!d || d.familia !== 'placa') return;
        var r = LAB.sim.rt(pz.id);
        (r.errores || []).forEach(function (e) {
          var nivel = e.nivel || { sinPWM: 'error', pinNoExiste: 'error', soloEntrada: 'error', soloAnalogico: 'error', sinADC: 'advertencia', sinPinMode: 'sugerencia' }[e.clave] || 'advertencia';
          l.push({ nivel: nivel, clave: e.clave, vars: e.vars, piezas: [pz.id] });
        });
        if (LAB.sim.activo && !pz.props.programa && C.pines(pz).some(function (p) { return p.tipo === 'io' && LAB.sim.red.conectado(pz, p.id); }))
          l.push({ nivel: 'sugerencia', clave: 'sinPrograma', vars: { placa: d.nombre }, piezas: [pz.id] });
      });
      return l;
    }
  });

  /* ================================================ REVISAR ======================================= */
  function revisar() {
    var res = LAB.sim.resultado;
    if (!res) return avisos;
    var redes = LAB.sim.red, l = [];
    var ctx = { res: res, red: redes, V: function (n) { return n >= 0 ? res.V[n] : 0; } };
    C.piezas.forEach(function (pz) {
      var f = fam(pz), d = C.def(pz);
      if (!f || !f.revisar) return;
      try {
        (f.revisar(pz, d, LAB.sim.ctxPieza(pz)) || []).forEach(function (a) { a.piezas = a.piezas || [pz.id]; a.nombre = d.nombre; l.push(a); });
      } catch (err) { console.error('[lab] revisar', pz.tipo, err); }
    });
    LAB.reglas.forEach(function (r) {
      try { l = l.concat(r.revisar(ctx) || []); } catch (err) { console.error('[lab] regla', r.id, err); }
    });
    // sin repetidos
    var vistos = {}, final = [];
    l.forEach(function (a) {
      var k = a.clave + '|' + (a.piezas || []).join(',') + '|' + JSON.stringify(a.vars || {});
      if (vistos[k]) return;
      vistos[k] = true;
      a.titulo = LAB.t('aviso.' + a.clave + '.t', a.vars);
      a.texto = (a.nombre ? a.nombre + ': ' : '') + LAB.t('aviso.' + a.clave + '.d', a.vars);
      final.push(a);
    });
    final.sort(function (a, b) { return ORDEN[a.nivel] - ORDEN[b.nivel]; });
    var firmaNueva = final.map(function (a) { return a.titulo + a.texto + a.nivel; }).join('§');
    var cambio = firmaNueva !== LAB.revisor._firma;
    LAB.revisor._firma = firmaNueva;
    avisos = final;
    if (cambio) LAB.emit('avisos', avisos);
    return avisos;
  }

  LAB.revisor = {
    revisar: revisar,
    get avisos() { return avisos; },
    cuenta: function () {
      var c = { error: 0, advertencia: 0, sugerencia: 0 };
      avisos.forEach(function (a) { c[a.nivel]++; });
      return c;
    },
    _firma: ''
  };
})(window);
