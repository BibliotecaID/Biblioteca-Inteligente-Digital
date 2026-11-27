/* =====================================================================================================
   ARDUINO · PROGRAMA "MI CÓDIGO" (une la placa virtual con el simulador)
   -----------------------------------------------------------------------------------------------------
   Se da de alta como un programa más (LAB.programa('codigo')) para que aparezca en la lista
   "Programa cargado en la placa" de cualquier placa. Su código vive en pz.props.codigo (se guarda con el
   circuito). Al simular: compila con el perfil de la placa, crea una A.Maquina y en cada paso de la
   simulación la avanza hasta el tiempo real. Si el código cambia en plena simulación, la placa se
   reinicia con el código nuevo.
   El "puerto" traduce lo que hace la máquina a los campos que ya leen la familia placa y las demás
   piezas (rt.modos, rt.nivel, rt.pwm, rt.tono, rt.servo, rt.lcd), igual que los programas de ejemplo.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino;
  var activas = {};   // pz.id → máquina en marcha (para el cuadro del monitor serie)
  var eepromCambio = false;   // alguna placa escribió en su EEPROM (se guarda con el circuito al detener)

  function puertoSim(pz, d) {
    var r = LAB.sim.rt(pz.id), C = LAB.circuito, Lg = LAB.logica, P = A.perfil(d);
    var gnd = LAB.familias.placa.tierra(pz, d)[0];
    r.logico = r.logico || {};
    function red() { return LAB.sim.red; }

    /* ---- dispositivos conectados (pantallas, sensores, drivers): los buscan las librerías ---- */
    function dispositivo(pz2, pin) {
      var d2 = C.def(pz2);
      return {
        id: pz2.id, tipo: d2.id, d: d2, pin: pin, props: pz2.props, rt: LAB.sim.rt(pz2.id), pz: pz2,
        vivo: function () { return LAB.perif ? LAB.perif.alimentado(pz2, d2) : true; },
        red: function (pinDev) { return enRedDe(pz2, pinDev); },
        placa: function (pinDev) {
          var R = red(), n = R ? R.red(pz2.id, pinDev) : -1;
          return n < 0 ? [] : R.pines(n).filter(function (q) { return q.pz === pz; }).map(function (q) { return q.pin; });
        },
        guardar: function (k, v) { pz2.props[k] = v; eepromCambio = true; },   // se guarda con el circuito al detener
        volt: function (pinDev) { var R = red(), n = R ? R.red(pz2.id, pinDev) : -1; return n < 0 ? 0 : LAB.sim.volt(n); }
      };
    }
    function enRedDe(pzX, pinX) {
      var R = red(), n = R ? R.red(pzX.id, pinX) : -1, out = [], vistos = {};
      if (n < 0) return out;
      R.pines(n).forEach(function (q) {
        if (q.pz === pzX || (q.pz === pz && pzX !== pz)) return;
        var d2 = C.def(q.pz), k = q.pz.id + '|' + q.pin;
        if (!d2 || (d2._fam && d2._fam.capa === 0) || d2.familia === 'placa' || vistos[k]) return;
        vistos[k] = true;
        out.push(dispositivo(q.pz, q.pin));
      });
      return out;
    }
    function pinCon(f) { return Object.keys(P.porId).filter(function (id) { return P.porId[id].f.indexOf(f) >= 0; }); }
    return {
      enRed: function (id) { return enRedDe(pz, id); },
      /** Dispositivos I2C: su SDA y su SCL van a los de la placa (o a los pines que diga Wire.begin(sda, scl)). */
      enI2C: function (sda, scl) {
        var R = red(); if (!R) return [];
        var lSda = sda ? [sda] : pinCon('SDA'), lScl = scl ? [scl] : pinCon('SCL'), out = [], vistos = {};
        var redesScl = lScl.map(function (id) { return R.red(pz.id, id); });
        lSda.forEach(function (id) {
          enRedDe(pz, id).forEach(function (x) {
            if (vistos[x.id] || !/^SDA/i.test(x.pin)) return;
            var nScl = R.red(x.id, x.pin.replace(/SDA/i, 'SCL'));
            if (nScl < 0 || redesScl.indexOf(nScl) < 0) return;
            vistos[x.id] = true; out.push(x);
          });
        });
        return out;
      },
      pinCon: pinCon,
      modo: function (id, m) { r.modos[id] = m; },
      logico: function (id, v) { if (v == null) delete r.logico[id]; else r.logico[id] = v; },
      flanco: function (id, v) { if (Lg) Lg.flancoPlaca(pz, id, v); },
      leerLogico: function (id, t) { return Lg ? Lg.nivelPlaca(pz, id, t) : null; },
      senales: function (id) { return Lg ? Lg.senales(pz, id) : []; },
      eeprom: {
        leer: function () { return pz.props.eeprom || {}; },
        guardar: function (obj) { pz.props.eeprom = obj; eepromCambio = true; }
      },
      nivel: function (id, v) { r.nivel[id] = v ? 1 : 0; },
      pwm: function (id, v) { if (v == null) delete r.pwm[id]; else r.pwm[id] = v; },
      tono: function (id, f) { if (f) r.tono[id] = f; else delete r.tono[id]; },
      servo: function (id, a, us) {
        r.servoUs = r.servoUs || {};
        if (a == null) { delete r.servo[id]; delete r.servoUs[id]; } else { r.servo[id] = a; r.servoUs[id] = us; }
      },
      lcd: function (filas) { r.lcd = filas; },
      leerV: function (id) { var rd = red(); return LAB.sim.volt(rd.red(pz.id, id)) - (gnd ? LAB.sim.volt(rd.red(pz.id, gnd)) : 0); },
      flotante: function (id) { var f = LAB.sim.flotante, n = red().red(pz.id, id); return !!(f && n >= 0 && f[n]); },
      resolver: function () { if (LAB.sim.resolverAhora) LAB.sim.resolverAhora(); },
      serie: function (txt) { r.serialHasta = LAB.sim.ahora + 120; LAB.emit('serial', { pz: pz.id, texto: txt, crudo: true }); },
      baudios: function (b) { LAB.emit('serialBaudios', { pz: pz.id, baudios: b }); },
      error: function (e) {
        var k = e.clave + JSON.stringify(e.vars);
        if (r.errSet[k]) return;
        r.errSet[k] = true; r.errores.push(e);
      },
      conectado: function () { return !!C.obj(pz.id); }
    };
  }

  function reportarCompilacion(pz, res) {
    var r = LAB.sim.rt(pz.id);
    var l = res.error.linea || 0;
    r.errores.push({ clave: 'codigo', nivel: 'error', vars: { titulo: 'Tu código tiene un error', msg: res.error.msg + ' Ábrelo con «Editar mi código» para corregirlo.', linea: l, donde: l ? ' · línea ' + l : '' } });
  }

  LAB.programa('codigo', {
    nombre: 'Mi código (escrito por mí)', pines: [], propio: true, codigo: '',
    crear: function (pz, d) {
      var M = null, fuente = null;
      function preparar() {
        fuente = pz.props.codigo || '';
        M = null;
        delete activas[pz.id];
        if (!fuente.trim()) return;
        var P = A.perfil(d), res = A.compilar(fuente, P);
        if (!res.ok) { reportarCompilacion(pz, res); return; }
        M = new A.Maquina(res, { perfil: P, puerto: puertoSim(pz, d), nombre: d.nombre });
        activas[pz.id] = M;
      }
      function reiniciar() {
        var r = LAB.sim.rt(pz.id);
        if (M) M.guardarEE(true);
        r.modos = {}; r.nivel = {}; r.pwm = {}; r.servo = {}; r.tono = {}; r.lcd = []; r.errores = []; r.errSet = {}; r.logico = {};
        preparar();
      }
      return {
        setup: function () { preparar(); if (M) M.paso(LAB.sim.ahora); },
        loop: function () {
          if ((pz.props.codigo || '') !== fuente) reiniciar();
          if (M) M.paso(LAB.sim.ahora);
        }
      };
    }
  });

  // cuadro de entrada del monitor serie → placas con código propio en marcha
  LAB.on('serialEntrada', function (texto) {
    Object.keys(activas).forEach(function (id) { activas[id].recibir(texto); });
  });
  LAB.on('estadoSim', function (on) {
    if (on) return;
    Object.keys(activas).forEach(function (id) { activas[id].guardarEE(true); });
    activas = {};
    if (eepromCambio) { eepromCambio = false; LAB.emit('doc', { tipo: 'ajuste' }); }   // guarda el circuito con la EEPROM
  });
  A.activas = function () { return activas; };
})(window);
