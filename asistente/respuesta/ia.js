/* ================================================================================================
   PUNTO DE CONEXIÓN PARA IA (NO CONECTADO)
   ================================================================================================
   Hoy el asistente responde SOLO con el buscador local. Este archivo deja listo el lugar donde, más
   adelante, se conectará una IA gratuita como RESPALDO: solo se le pregunta cuando el buscador no
   alcanza (config.IA.usarCuando), nunca en lugar de la biblioteca.

   Diseño por adaptadores: cada proveedor es un objeto con la misma forma, así que cambiar de proveedor
   es registrar otro adaptador y cambiar config.IA.proveedor, sin tocar la ventanilla ni el buscador.

   Para conectar uno (cuando el autor lo decida; hoy CLAUDE.md prohíbe APIs externas, así que primero
   hay que cambiar esa regla):
     1. Crear asistente/respuesta/ia-<proveedor>.js con:
          BID.asistente.ia.registrar('<proveedor>', {
            responder: function (pregunta, contexto, pistas) {
              // pistas.fragmentos = entradas de la biblioteca más parecidas: mandarlas a la IA para que
              // responda CON ESOS DATOS y no invente. Debe devolver una Promise de { texto: '…' }.
            }
          });
     2. Agregar ese archivo a SCRIPTS_DIFERIDOS (asistente/configuracion.js), después de 'respuesta/ia.js'.
     3. En configuracion.js: IA: { activa: true, proveedor: '<proveedor>', usarCuando: 'sin-respuesta' }.
   Si la IA falla o tarda, se usa la respuesta local (nunca se queda sin contestar). */
(function () {
  'use strict';

  var A = window.BID.asistente;
  var adaptadores = {};

  A.ia = {
    registrar: function (nombre, adaptador) {
      if (nombre && adaptador && typeof adaptador.responder === 'function') adaptadores[nombre] = adaptador;
    },

    activa: function () {
      var cfg = A.config.IA || {};
      return !!(cfg.activa && adaptadores[cfg.proveedor]);
    },

    /* ¿Hay que preguntarle a la IA? Solo si está activa y el buscador no alcanzó. */
    debeUsarse: function (local) {
      var cfg = A.config.IA || {};
      if (!A.ia.activa()) return false;
      if (local.fuente === 'ninguna') return true;
      return cfg.usarCuando === 'baja-confianza' && local.fuente === 'conocimiento';
    },

    /* Devuelve una Promise con una respuesta en el mismo formato que el buscador local. */
    responder: function (pregunta, contexto, pistas) {
      var adaptador = adaptadores[(A.config.IA || {}).proveedor];
      return Promise.resolve(adaptador.responder(pregunta, contexto, pistas)).then(function (r) {
        if (!r || !r.texto) return null;
        return { fuente: 'ia', tipo: 'respuesta', id: null, confianza: null,
          bloques: [{ parrafos: [String(r.texto)], recomendacion: '' }], guia: [], sugerencias: [], tema: null };
      });
    }
  };
})();
