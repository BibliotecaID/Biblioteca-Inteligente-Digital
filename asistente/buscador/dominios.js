/* Detección de dominio en una pregunta (contexto de la conversación). No contiene palabras: todas vienen de
   asistente/datos/dominios.js. Lo usa asistente/respuesta/responder.js.

   - nombrado(texto)      ¿la pregunta NOMBRA un dominio? ("me refería a electrónica", "en matemáticas")
   - porSenales(texto)    ¿su vocabulario es de un dominio? ("resistencia en un circuito" → electrónica)
   - ambiguo(texto)       ¿trae una palabra ambigua activa? ("resistencia")
   - correccion(texto)    ¿es una corrección? ("no, de electrónica") → { resto }
   - sinPalabrasDe(texto, id)  quita los nombres y señales de un dominio ("la de electrónica" → "la de")
   - temaDeLaPregunta(texto)   lo que se preguntó, con sus acentos, para "No tengo esa información sobre «…»"

   Se compara contra el texto normalizado con abreviaturas pero SIN sinónimos: los sinónimos de lexico.js
   convierten "electrónica" en "simulador", y aquí hace falta la palabra tal como la escribió el alumno.
   Tolerancia a errores: una palabra de 5 letras o más cuenta si está a una letra de distancia y no es más corta
   que la forma escrita en los datos ("electronico" = "electronica", "resistensia" = "resistencia"; pero
   "materia" NO es "material"). */
(function () {
  'use strict';

  var A = window.BID.asistente;
  var T = A.texto;
  var cache = null;

  function base(texto) { return T.aplicarAbreviaturas(T.normalizar(texto)); }

  function preparado() {
    var D, porLargo;
    if (cache) return cache;
    D = (window.BID_DATA.asistente || {}).dominios || {};
    porLargo = function (a, b) { return b.length - a.length; };
    cache = { porId: {}, lista: [], ambiguos: [], correcciones: [] };
    (D.lista || []).forEach(function (d) {
      var x;
      if (!d || !d.id) return;
      x = {
        id: d.id, nombre: d.nombre || d.id, etiqueta: d.etiqueta || d.nombre || d.id,
        nombres: (d.nombres || []).map(base).filter(Boolean).sort(porLargo),
        senales: (d.senales || []).map(base).filter(Boolean).sort(porLargo)
      };
      cache.porId[x.id] = x;
      cache.lista.push(x);
    });
    (D.ambiguos || []).forEach(function (a) {
      if (!a || a.activo !== true || !a.termino) return;
      cache.ambiguos.push({
        termino: a.termino,
        formas: [a.termino].concat(a.formas || []).map(base).filter(Boolean),
        pregunta: a.pregunta || '',
        opciones: (a.opciones || []).filter(function (o) { return o && cache.porId[o.dominio]; })
      });
    });
    cache.correcciones = (D.correcciones || []).map(base).filter(Boolean).sort(porLargo);
    return cache;
  }

  /* ¿Una palabra escrita por el alumno equivale a una forma de los datos? */
  function igualPalabra(escrita, forma) {
    if (escrita === forma) return true;
    if (forma.length < 5 || /^\d+$/.test(forma) || escrita.length < forma.length) return false;
    return T.distancia(escrita, forma) <= 1;
  }

  /* ¿El texto (ya normalizado) contiene la forma? Frases: exactas. Palabras: con tolerancia. */
  function contiene(normal, forma) {
    if (forma.indexOf(' ') !== -1) return (' ' + normal + ' ').indexOf(' ' + forma + ' ') !== -1;
    return normal.split(' ').some(function (p) { return igualPalabra(p, forma); });
  }

  /* Quita una forma del texto normalizado (frases exactas; palabras con la misma tolerancia). */
  function quitarForma(normal, forma) {
    if (forma.indexOf(' ') !== -1) {
      return (' ' + normal + ' ').split(' ' + forma + ' ').join(' ').replace(/\s+/g, ' ').trim();
    }
    return normal.split(' ').filter(function (p) { return !igualPalabra(p, forma); }).join(' ');
  }

  function dentroDe(id, entre) { return !entre || entre.indexOf(id) !== -1; }

  A.dominios = {
    /* Datos de un dominio: { id, nombre, etiqueta, nombres, senales } o null. */
    info: function (id) { return id ? preparado().porId[id] || null : null; },

    /* Dominio que la pregunta nombra. Si nombra dos distintos, gana el que aparece en "entre" (las opciones de
       una aclaración); si sigue habiendo dos, no se decide (null). */
    nombrado: function (texto, entre) {
      var normal = base(texto);
      var hallados = preparado().lista.filter(function (d) {
        return dentroDe(d.id, entre) && d.nombres.some(function (n) { return contiene(normal, n); });
      });
      return hallados.length === 1 ? hallados[0].id : null;
    },

    /* Dominio con más señales (y nombres) en la pregunta, si hay uno solo con el máximo.
       excluir: formas de una palabra ambigua, que no cuentan como señal de nadie. */
    porSenales: function (texto, excluir, entre) {
      var normal = base(texto);
      var mejor = null;
      var empate = false;
      var max = 0;
      excluir = excluir || [];
      preparado().lista.forEach(function (d) {
        var n;
        if (!dentroDe(d.id, entre)) return;
        n = d.senales.concat(d.nombres).filter(function (s) {
          return excluir.indexOf(s) === -1 && contiene(normal, s);
        }).length;
        if (n > max) { max = n; mejor = d.id; empate = false; } else if (n && n === max) empate = true;
      });
      return max > 0 && !empate ? mejor : null;
    },

    /* Primera palabra ambigua ACTIVA de la pregunta: { termino, formas, pregunta, opciones } o null. */
    ambiguo: function (texto) {
      var normal = base(texto);
      return preparado().ambiguos.filter(function (a) {
        return a.opciones.length >= 2 && a.formas.some(function (f) { return contiene(normal, f); });
      })[0] || null;
    },

    /* Frase de corrección o aclaración ("me refería a…"). Devuelve { frase, resto } o null. */
    correccion: function (texto) {
      var normal = base(texto);
      var frase = preparado().correcciones.filter(function (c) {
        return (' ' + normal + ' ').indexOf(' ' + c + ' ') !== -1;
      })[0];
      if (!frase) return null;
      return { frase: frase, resto: quitarForma(normal, frase) };
    },

    /* El texto sin los nombres ni las señales del dominio: si no queda nada con significado, la frase solo
       servía para elegir el dominio ("electrónica", "la de electrónica"). */
    sinPalabrasDe: function (texto, id) {
      var d = A.dominios.info(id);
      var normal = base(texto);
      if (!d) return normal;
      /* así también se reconoce el texto de los botones ("Laboratorio Verde" es señal de matemáticas,
         "Simulador de electrónica" es un nombre de electrónica) */
      d.nombres.concat(d.senales).forEach(function (f) { normal = quitarForma(normal, f); });
      return normal;
    },

    /* Lo que se preguntó, tal como lo escribió (con acentos), sin las palabras vacías del principio y del final:
       "¿Qué es un capacitor?" → "capacitor". */
    temaDeLaPregunta: function (texto) {
      var vacias = T.lexico().vacias;
      var omitir = (((window.BID_DATA.asistente || {}).dominios || {}).omitirEnTema || []).map(base);
      var palabras = String(texto || '').split(/\s+/).map(function (p) {
        return p.replace(/^[¿¡"'«(\[]+|[?!.,;:"'»)\]]+$/g, '');
      }).filter(Boolean);
      var util = function (p) { var n = base(p); return n && !vacias[n]; };
      var alInicio = function (p) { return util(p) && omitir.indexOf(base(p)) === -1; };
      var i = 0;
      var j = palabras.length - 1;
      while (i <= j && !alInicio(palabras[i])) i++;
      while (j >= i && !util(palabras[j])) j--;
      return i <= j ? palabras.slice(i, j + 1).join(' ') : String(texto || '').trim();
    },

    /* Para pruebas: olvida lo preparado (si se cambian los datos sin recargar). */
    reiniciar: function () { cache = null; }
  };
})();
