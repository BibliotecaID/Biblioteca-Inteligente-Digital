/* Carga diferida del asistente: los datos y el buscador NO se descargan al abrir la página (el recorrido
   no paga su peso). Se piden la primera vez que se abre la ventanilla, o al llamar a guiarA() o a
   exportarPreguntas(). Usa <script> clásicos en orden (sin fetch ni ES modules: funciona con file://).
   La lista de archivos está en asistente/configuracion.js (SCRIPTS_DIFERIDOS). */
(function () {
  'use strict';

  var A = window.BID.asistente;
  var promesa = null;

  function cargarScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('No se pudo cargar ' + src)); };
      document.body.appendChild(s);
    });
  }

  function avisar(validacion) {
    if (!window.console) return;
    validacion.errores.forEach(function (e) { console.warn('[Asistente] error: ' + e); });
    if ((BID.config && BID.config.DEBUG) || validacion.errores.length) {
      validacion.avisos.forEach(function (e) { console.info('[Asistente] aviso: ' + e); });
    }
  }

  /* Devuelve siempre la misma Promise: los archivos se cargan una sola vez. */
  A.cargar = function () {
    if (promesa) return promesa;
    promesa = A.config.SCRIPTS_DIFERIDOS.reduce(function (cadena, archivo) {
      return cadena.then(function () { return cargarScript(encodeURI(A.config.CARPETA + archivo)); });
    }, Promise.resolve()).then(function () {
      var validacion = A.buscador.preparar();
      avisar(validacion);
      return validacion;
    });
    promesa.catch(function (err) {
      promesa = null; // permite reintentar
      if (window.console) console.error('[Asistente]', err);
    });
    return promesa;
  };

  /* Descarga el registro de preguntas (ver asistente/memoria/registro.js). Uso: exportarPreguntas() en la
     consola del navegador (F12). */
  A.exportarPreguntas = function () {
    return A.cargar().then(function () { return A.registro.exportarPreguntas(); });
  };
  window.exportarPreguntas = A.exportarPreguntas;
})();
