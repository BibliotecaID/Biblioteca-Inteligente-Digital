/* Registro de preguntas frecuentes: cada pregunta hecha (con su conteo y quién la contestó) y las que no
   tuvieron respuesta. Se guarda en localStorage, es decir, SOLO en el navegador de esta computadora: sin
   servidor no hay forma de juntar las preguntas de todos los visitantes.
   exportarPreguntas() descarga un JSON para revisarlo y mejorar el banco de preguntas. */
(function () {
  'use strict';

  var A = window.BID.asistente;

  function clave() { return A.config.CLAVES.registro; }

  function leer() {
    try {
      return JSON.parse(window.localStorage.getItem(clave()) || 'null') || { preguntas: {}, sinRespuesta: {} };
    } catch (err) {
      return { preguntas: {}, sinRespuesta: {} };
    }
  }

  function guardar(reg) {
    try { window.localStorage.setItem(clave(), JSON.stringify(reg)); } catch (err) { /* sin almacenamiento o lleno */ }
  }

  function sumar(tabla, llave, texto, fuente, dominio) {
    var hoy = new Date().toISOString().slice(0, 10);
    if (!tabla[llave]) {
      if (Object.keys(tabla).length >= A.config.REGISTRO_MAX) return; // límite: no crece sin fin
      tabla[llave] = { texto: texto, conteo: 0, fuente: fuente, primera: hoy };
    }
    tabla[llave].conteo += 1;
    tabla[llave].fuente = fuente;
    if (dominio) tabla[llave].dominio = dominio; // de qué dominio se hablaba (para mejorar esa parte de la base)
    tabla[llave].ultima = hoy;
  }

  function lista(tabla) {
    return Object.keys(tabla).map(function (k) { return tabla[k]; })
      .sort(function (a, b) { return b.conteo - a.conteo; });
  }

  A.registro = {
    /* fuente: 'banco' | 'conocimiento' | 'sistema' (saludos, ayuda…) | 'ninguna' | 'ia'
       dominio: id del dominio activo o fijado cuando se preguntó (opcional) */
    anotar: function (pregunta, fuente, dominio) {
      var reg, llave;
      if (!A.config.REGISTRO_ACTIVO) return;
      llave = A.texto.normalizar(pregunta);
      if (!llave) return;
      reg = leer();
      sumar(reg.preguntas, llave, String(pregunta).slice(0, 200), fuente, dominio);
      if (fuente === 'ninguna') sumar(reg.sinRespuesta, llave, String(pregunta).slice(0, 200), fuente, dominio);
      guardar(reg);
    },

    datos: function () {
      var reg = leer();
      return {
        exportado: new Date().toISOString(),
        nota: 'Solo contiene las preguntas hechas en este navegador.',
        preguntas: lista(reg.preguntas),
        sinRespuesta: lista(reg.sinRespuesta)
      };
    },

    borrar: function () {
      try { window.localStorage.removeItem(clave()); } catch (err) { /* nada */ }
    },

    /* Descarga el registro como archivo JSON (funciona con doble clic, sin servidor). */
    exportarPreguntas: function () {
      var json = JSON.stringify(A.registro.datos(), null, 2);
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'preguntas-asistente-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return A.registro.datos();
    }
  };
})();
