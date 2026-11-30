/* Rotación de las preguntas que muestra la ventanilla: cada vez que se abre elige N al azar entre las que
   tienen visible_en_ventanilla = true, sin repetir las que se mostraron justo antes (si alcanzan).
   Las mostradas se recuerdan en localStorage para que también roten entre visitas. */
(function () {
  'use strict';

  var A = window.BID.asistente;

  function barajar(lista, azar) {
    var copia = lista.slice();
    var i, j, t;
    for (i = copia.length - 1; i > 0; i--) {
      j = Math.floor(azar() * (i + 1));
      t = copia[i]; copia[i] = copia[j]; copia[j] = t;
    }
    return copia;
  }

  A.rotacion = {
    /* Función pura (se prueba sola): pool = ids posibles, previas = ids mostrados antes. */
    elegir: function (pool, previas, n, azar) {
      var nuevas, viejas;
      azar = azar || Math.random;
      previas = previas || [];
      nuevas = barajar(pool.filter(function (id) { return previas.indexOf(id) === -1; }), azar);
      viejas = barajar(pool.filter(function (id) { return previas.indexOf(id) !== -1; }), azar);
      return nuevas.concat(viejas).slice(0, n);
    },

    /* Elige las preguntas de la ventanilla y recuerda cuáles salieron. Devuelve las entradas completas. */
    siguientes: function () {
      var clave = A.config.CLAVES.mostradas;
      var preguntas = A.buscador.estado.preguntas;
      var pool = Object.keys(preguntas).filter(function (id) { return preguntas[id].visible_en_ventanilla === true; });
      var previas = [];
      var elegidas;
      try { previas = JSON.parse(window.localStorage.getItem(clave) || '[]'); } catch (err) { previas = []; }
      elegidas = A.rotacion.elegir(pool, previas, A.config.PREGUNTAS_VENTANILLA);
      try { window.localStorage.setItem(clave, JSON.stringify(elegidas)); } catch (err) { /* nada */ }
      return elegidas.map(function (id) { return preguntas[id]; });
    }
  };
})();
