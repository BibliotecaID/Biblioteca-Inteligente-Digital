/* Máquina de estados finitos: estado actual, transiciones permitidas y hooks onEnter/onExit.
   Uso:
     var m = BID.createStateMachine({ states: { A: { to: ['B'] }, B: { enabled: false, to: ['A'] } } });
     m.on('A', { onEnter: function (payload, anterior) {}, onExit: function (siguiente, payload) {} });
     m.go('A');
   Un estado con enabled:false existe (slot reservado) pero no se puede entrar a él hasta m.enable(nombre). */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  BID.createStateMachine = function (def) {
    var estados = {};
    var actual = null;
    var oyentes = [];
    var ocupado = false;
    var cola = [];

    Object.keys(def.states).forEach(function (nombre) {
      var s = def.states[nombre];
      estados[nombre] = {
        nombre: nombre,
        enabled: s.enabled !== false,
        to: (s.to || []).slice(),
        enter: [],
        exit: []
      };
    });

    function seguro(fn, a, b) {
      try {
        fn(a, b);
      } catch (err) {
        if (window.console && console.error) console.error('[BID] error en un hook de estado', err);
      }
    }

    function can(siguiente) {
      var s = estados[siguiente];
      if (!s || !s.enabled) return false;
      if (actual === null) return true;
      return estados[actual].to.indexOf(siguiente) !== -1;
    }

    /* Los go() pedidos dentro de un hook se encolan y se ejecutan al terminar el cambio en curso. */
    function go(siguiente, payload) {
      var anterior;
      var pendiente;
      if (ocupado) {
        cola.push([siguiente, payload]);
        return true;
      }
      if (!can(siguiente)) {
        if (BID.config && BID.config.DEBUG && window.console) {
          console.warn('[BID] transición de estado no permitida: ' + actual + ' → ' + siguiente);
        }
        return false;
      }
      ocupado = true;
      anterior = actual;
      if (anterior !== null) {
        estados[anterior].exit.forEach(function (fn) { seguro(fn, siguiente, payload); });
      }
      actual = siguiente;
      oyentes.forEach(function (fn) { seguro(fn, siguiente, anterior); });
      estados[siguiente].enter.forEach(function (fn) { seguro(fn, payload, anterior); });
      ocupado = false;
      if (cola.length) {
        pendiente = cola.shift();
        go(pendiente[0], pendiente[1]);
      }
      return true;
    }

    return {
      go: go,
      can: can,

      on: function (nombre, hooks) {
        var s = estados[nombre];
        if (!s || !hooks) return;
        if (hooks.onEnter) s.enter.push(hooks.onEnter);
        if (hooks.onExit) s.exit.push(hooks.onExit);
      },

      /* fn(estadoNuevo, estadoAnterior): se llama antes de los onEnter. */
      subscribe: function (fn) {
        oyentes.push(fn);
      },

      current: function () {
        return actual;
      },

      is: function (nombre) {
        return actual === nombre;
      },

      isAny: function (nombres) {
        return nombres.indexOf(actual) !== -1;
      },

      isEnabled: function (nombre) {
        return !!(estados[nombre] && estados[nombre].enabled);
      },

      enable: function (nombre, valor) {
        if (estados[nombre]) estados[nombre].enabled = valor !== false;
      },

      list: function () {
        return Object.keys(estados).map(function (nombre) {
          return { nombre: nombre, enabled: estados[nombre].enabled, to: estados[nombre].to.slice() };
        });
      }
    };
  };
})();
