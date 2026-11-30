/* Memoria de la visita (estado de la conversación). Sirve para entender seguimientos ("explícamelo más fácil",
   "¿y qué es una resistencia?"), para saber de qué dominio se viene hablando y para no repetir la oferta de guía.
   Se guarda en sessionStorage: se borra sola al cerrar la pestaña. Sin cuentas ni datos permanentes.

   Qué se recuerda:
     temaActual          último tema respondido { conocimiento_id, pregunta_id, ubicacion_id, titulo }
     vistos              ids de conocimiento ya respondidos (para no recomendarlos otra vez)
     ultimas             últimas preguntas (MEMORIA_PREGUNTAS) como { pregunta, dominio, conTema, buscada }
                         buscada = se buscó en la base (con o sin respuesta): es la que corrige "no, de electrónica"
     dominioActivo       id de datos/dominios.js de la última respuesta clara (o null)
     dominioFijado       true = el alumno lo eligió o corrigió: se busca SOLO dentro de él
     sinRespuestaSeguidas  preguntas seguidas sin respuesta (el dominio activo caduca con DOMINIO_CADUCA_TRAS)
     aclaracion          pregunta en espera de "¿te refieres a…?" { pregunta, termino, opciones: [ids] } o null
     mensajes            cuántas preguntas van en la visita
     guideNoticeShown    true = ya se dio el aviso "Si en algún momento quieres que te guíe…"
     guia                { ofrecidos: [ubicacion_id], rechazados: [ubicacion_id], pendiente: [ubicacion_id] }
                         pendiente = lo que se acaba de ofrecer (para entender un "sí" o "no" escrito) */
(function () {
  'use strict';

  var A = window.BID.asistente;
  var memoria = null;

  function vacia() {
    return {
      temaActual: null, vistos: [], ultimas: [],
      dominioActivo: null, dominioFijado: false, sinRespuestaSeguidas: 0,
      aclaracion: null, mensajes: 0, guideNoticeShown: false,
      guia: { ofrecidos: [], rechazados: [], pendiente: [] }
    };
  }

  function clave() { return A.config.CLAVES.conversacion; }

  /* Completa una memoria guardada por una versión anterior (sin los campos nuevos). */
  function completar(m) {
    var v = vacia();
    Object.keys(v).forEach(function (k) { if (m[k] === undefined) m[k] = v[k]; });
    ['ofrecidos', 'rechazados', 'pendiente'].forEach(function (k) { if (!m.guia[k]) m.guia[k] = []; });
    m.ultimas = (m.ultimas || []).map(function (u) { return typeof u === 'string' ? { pregunta: u, dominio: null, conTema: false } : u; });
    return m;
  }

  function leer() {
    if (memoria) return memoria;
    try {
      memoria = completar(JSON.parse(window.sessionStorage.getItem(clave()) || 'null') || vacia());
    } catch (err) {
      memoria = vacia(); // sin sessionStorage (modo privado estricto): memoria solo mientras la página siga abierta
    }
    return memoria;
  }

  function guardar() {
    try { window.sessionStorage.setItem(clave(), JSON.stringify(memoria)); } catch (err) { /* sin almacenamiento */ }
  }

  function agregarUnico(lista, valores) {
    (valores || []).forEach(function (v) { if (v && lista.indexOf(v) === -1) lista.push(v); });
  }

  A.conversacion = {
    /* Copia de lo que se recuerda (es el "contexto" que recibe responder()). */
    contexto: function () {
      var m = leer();
      return JSON.parse(JSON.stringify(m));
    },

    /* Se llama después de cada respuesta. res es lo que devolvió responder():
         res.tema            → nuevo tema actual (si lo hay)
         res.dominio         → nuevo dominio activo (undefined = sin cambio; null = se olvida)
         res.dominioFijado   → true si el dominio quedó fijado (aclaración o corrección)
         res.aclaracion      → pregunta en espera de aclaración (cualquier otra respuesta la borra)
         res.avisoGuia       → se mostró el aviso de la guía
         res.guia            → lugares que se ofrecieron en esta respuesta
         res.preguntaEfectiva→ la pregunta que de verdad se contestó (tras una aclaración) */
    recordar: function (pregunta, res) {
      var m = leer();
      var cfg = A.config;
      res = res || {};
      m.mensajes += 1;

      if (res.dominio !== undefined) {
        m.dominioActivo = res.dominio || null;
        m.dominioFijado = !!(res.dominio && res.dominioFijado);
        m.sinRespuestaSeguidas = 0;
      } else if (res.fuente === 'ninguna') {
        m.sinRespuestaSeguidas += 1;
        if (cfg.DOMINIO_CADUCA_TRAS && m.sinRespuestaSeguidas >= cfg.DOMINIO_CADUCA_TRAS && !m.dominioFijado) {
          m.dominioActivo = null;
        }
      }

      m.ultimas.push({ pregunta: String(res.preguntaEfectiva || pregunta).slice(0, 200),
        dominio: m.dominioActivo, conTema: !!res.tema, buscada: !!res.tema || res.fuente === 'ninguna' });
      while (m.ultimas.length > cfg.MEMORIA_PREGUNTAS) m.ultimas.shift();

      if (res.tema) {
        m.temaActual = res.tema;
        if (res.tema.conocimiento_id && m.vistos.indexOf(res.tema.conocimiento_id) === -1) m.vistos.push(res.tema.conocimiento_id);
      }

      m.aclaracion = res.aclaracion || null;

      if (res.avisoGuia) m.guideNoticeShown = true;
      agregarUnico(m.guia.ofrecidos, res.guia);
      m.guia.pendiente = (res.guia || []).slice();
      if (res.guiaRespondida && !res.guiaRespondida.acepto) agregarUnico(m.guia.rechazados, res.guiaRespondida.ids);
      guardar();
    },

    /* El alumno tocó "Sí" o "No" en "¿Quieres que te guíe hasta ahí?". Con "No" ese lugar ya no se le vuelve a
       ofrecer (salvo que pregunte "¿dónde está…?"). */
    respuestaGuia: function (ids, acepto) {
      var m = leer();
      if (!acepto) agregarUnico(m.guia.rechazados, ids);
      m.guia.pendiente = [];
      guardar();
    },

    reiniciar: function () {
      memoria = vacia();
      guardar();
    }
  };
})();
