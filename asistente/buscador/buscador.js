/* Buscador local (JavaScript puro, sin librerías ni servidor).
   1. preparar(): completa las entradas que importan texto de la página, valida los datos y arma el índice.
   2. buscarBanco() / buscarConocimiento(): puntúan cada entrada de 0 a 1 contra la pregunta.
        - cobertura: qué tanto de la pregunta encuentra la entrada (palabras clave, título, sinónimos…),
          con tolerancia a errores de ortografía (asistente/buscador/texto.js);
        - frase: qué tanto de una de sus frases (pregunta visible, variantes o título) aparece en la pregunta.
      El umbral de confianza para aceptar un resultado está en asistente/configuracion.js.
   3. intencion(), seguimiento(), dividir(): saludos y preguntas vagas, seguimientos ("dame un ejemplo")
      y preguntas con dos temas. Las frases vienen de asistente/datos/lexico.js. */
(function () {
  'use strict';

  var A = window.BID.asistente;
  var T = A.texto;

  /* Peso de cada campo: una palabra encontrada en el título vale más que una encontrada en el contenido. */
  var PESOS_BANCO = { frases: 1, palabras_clave: 1, sinonimos: 0.9 };
  var PESOS_CONOCIMIENTO = { titulo: 1, palabras_clave: 1, sinonimos: 0.9, subtema: 0.8, tema: 0.5, contenido: 0.35 };

  var estado = { listo: false, banco: [], conocimiento: [], porId: {}, ubicaciones: {}, preguntas: {}, validacion: null };

  function datos() { return (window.BID_DATA && window.BID_DATA.asistente) || {}; }

  function plantilla(texto, valores) {
    return String(texto || '').replace(/\{(\w+)\}/g, function (todo, clave) {
      return valores[clave] != null ? valores[clave] : '';
    }).replace(/(^|\s)([Aa]) el /g, '$1$2l ').replace(/(^|\s)([Dd])e el /g, '$1$2el '); // "a el Hangar" → "al Hangar"
  }

  /* --- Texto importado de la página (para no copiarlo dos veces) ------------------------------------ */
  function textoDeSeccion(id) {
    var secciones = (((window.BID_DATA || {}).contenido || {}).secciones || []);
    var s = secciones.filter(function (x) { return x.id === id; })[0];
    var partes = [];
    if (!s) return '';
    if (s.texto) partes.push(s.texto);
    (s.items || []).forEach(function (item) {
      var cuerpo = item.texto || (item.lista || []).join(', ');
      if (cuerpo) partes.push((item.subtitulo ? item.subtitulo + ': ' : '') + cuerpo);
    });
    return partes.join('. ').replace(/\.\./g, '.');
  }

  function textoDeEdificio(id, ubicaciones) {
    var edificio = ((window.BID_DATA || {}).edificios || []).filter(function (e) { return e.id === id; })[0];
    var u = ubicaciones[id];
    var R = (datos().textos || {}).respuestas || {};
    var materias;
    if (!edificio) return '';
    materias = (edificio.materias || []).map(function (m) { return m.nombre; }).filter(Boolean);
    return plantilla(materias.length ? R.edificioMaterias : R.edificioSinMaterias, {
      nombre: edificio.etiqueta,
      descripcion: u && u.descripcion ? u.descripcion : edificio.etiqueta + '.',
      materias: materias.join(', ')
    });
  }

  function completar(entrada, ubicaciones) {
    var copia = {};
    Object.keys(entrada).forEach(function (k) { copia[k] = entrada[k]; });
    if (copia.importar && copia.importar.de === 'contenido') copia.contenido = textoDeSeccion(copia.importar.seccion);
    if (copia.importar && copia.importar.de === 'edificio') copia.contenido = textoDeEdificio(copia.importar.id, ubicaciones);
    return copia;
  }

  /* --- Índice ---------------------------------------------------------------------------------------- */
  function campo(textos, peso) {
    var lista = [];
    (textos || []).forEach(function (t) { lista.push(T.palabras(t)); });
    return { listas: lista, peso: peso };
  }

  function indexar(entrada, tipo) {
    var c = {};
    if (tipo === 'banco') {
      c.frases = campo([entrada.pregunta_visible].concat(entrada.variantes || []), PESOS_BANCO.frases);
      c.palabras_clave = campo(entrada.palabras_clave, PESOS_BANCO.palabras_clave);
      c.sinonimos = campo(entrada.sinonimos, PESOS_BANCO.sinonimos);
    } else {
      c.titulo = campo([entrada.titulo], PESOS_CONOCIMIENTO.titulo);
      c.palabras_clave = campo(entrada.palabras_clave, PESOS_CONOCIMIENTO.palabras_clave);
      c.sinonimos = campo(entrada.sinonimos, PESOS_CONOCIMIENTO.sinonimos);
      c.subtema = campo([entrada.subtema], PESOS_CONOCIMIENTO.subtema);
      c.tema = campo([entrada.tema], PESOS_CONOCIMIENTO.tema);
      c.contenido = campo([entrada.contenido], PESOS_CONOCIMIENTO.contenido);
    }
    /* bolsa: cada palabra con el mayor peso con que aparece */
    var bolsa = {};
    Object.keys(c).forEach(function (k) {
      c[k].listas.forEach(function (lista) {
        lista.forEach(function (p) { if (!bolsa[p] || bolsa[p] < c[k].peso) bolsa[p] = c[k].peso; });
      });
    });
    return { entrada: entrada, tipo: tipo, campos: c, bolsa: bolsa, palabrasBolsa: Object.keys(bolsa) };
  }

  /* --- Puntaje ----------------------------------------------------------------------------------------- */
  function mejorEnBolsa(q, item) {
    var mejor = 0;
    var i, p, s;
    if (item.bolsa[q]) return item.bolsa[q];
    for (i = 0; i < item.palabrasBolsa.length; i++) {
      p = item.palabrasBolsa[i];
      s = T.similitud(q, p) * item.bolsa[p];
      if (s > mejor) mejor = s;
    }
    return mejor;
  }

  function coberturaFrase(lista, consulta) {
    var suma = 0;
    if (!lista.length) return 0;
    lista.forEach(function (t) {
      var mejor = 0;
      consulta.forEach(function (q) { var s = T.similitud(q, t); if (s > mejor) mejor = s; });
      suma += mejor;
    });
    return suma / lista.length;
  }

  /* Devuelve { puntaje, cobertura }. Una entrada que reconoce menos de COBERTURA_MIN de la pregunta
     queda en 0 (no basta con una palabra común como "proyecto"). */
  function puntuar(consulta, item) {
    var suma = 0;
    var frase = 0;
    var cobertura, listas;
    if (!consulta.length) return { puntaje: 0, cobertura: 0 };
    consulta.forEach(function (q) { suma += mejorEnBolsa(q, item); });
    cobertura = suma / consulta.length;
    if (cobertura < A.config.COBERTURA_MIN) return { puntaje: 0, cobertura: cobertura };
    listas = item.tipo === 'banco' ? item.campos.frases.listas : item.campos.titulo.listas;
    listas.forEach(function (l) { var f = coberturaFrase(l, consulta); if (f > frase) frase = f; });
    return {
      puntaje: item.tipo === 'banco' ? 0.65 * cobertura + 0.35 * frase : 0.7 * cobertura + 0.3 * frase,
      cobertura: cobertura
    };
  }

  /* Dominios de una entrada: el campo "dominio" puede ser un texto o una lista. */
  function dominiosDe(entrada) {
    var d = entrada && entrada.dominio;
    if (!d) return [];
    return Object.prototype.toString.call(d) === '[object Array]' ? d : [d];
  }

  /* opciones (las dos son opcionales):
       solo: id de dominio → filtro duro: las entradas de otros dominios no se consideran
       bono: id de dominio → sus entradas suben BONO_DOMINIO_ACTIVO para ORDENAR; "puntaje" sigue siendo el real,
             así el umbral de confianza se compara siempre contra el puntaje sin bono. */
  function buscarEn(lista, texto, opciones) {
    var consulta = T.palabras(texto);
    var o = opciones || {};
    var bono = A.config.BONO_DOMINIO_ACTIVO || 0;
    return lista.filter(function (item) {
      return !o.solo || dominiosDe(item.entrada).indexOf(o.solo) !== -1;
    }).map(function (item) {
      var p = puntuar(consulta, item);
      var extra = o.bono && p.puntaje > 0 && dominiosDe(item.entrada).indexOf(o.bono) !== -1 ? bono : 0;
      return { entrada: item.entrada, puntaje: p.puntaje, orden: p.puntaje + extra, cobertura: p.cobertura };
    }).filter(function (r) { return r.puntaje > 0; })
      .sort(function (a, b) { return b.orden - a.orden; });
  }

  /* --- Intenciones y seguimientos ---------------------------------------------------------------------- */
  function frasesOrdenadas(grupos) {
    var lista = [];
    Object.keys(grupos || {}).forEach(function (tipo) {
      (grupos[tipo] || []).forEach(function (f) { lista.push({ tipo: tipo, frase: T.aplicarAbreviaturas(T.normalizar(f)) }); });
    });
    return lista.filter(function (x) { return x.frase; }).sort(function (a, b) { return b.frase.length - a.frase.length; });
  }

  function quitar(normal, frase) {
    return (' ' + normal + ' ').replace(' ' + frase + ' ', ' ').replace(/\s+/g, ' ').trim();
  }

  A.buscador = {
    estado: estado,
    plantilla: plantilla,

    /* Une los datos, valida y arma el índice. Devuelve el resultado de la validación. */
    preparar: function () {
      var D = datos();
      var ubicaciones = {};
      var completo, validacion;
      (D.ubicaciones || []).forEach(function (u) { if (u && u.id) ubicaciones[u.id] = u; });
      completo = {
        ubicaciones: D.ubicaciones || [],
        conocimiento: (D.conocimiento || []).map(function (e) { return completar(e, ubicaciones); }),
        preguntasBase: D.preguntasBase || [],
        dominios: D.dominios || {}
      };
      validacion = A.validar(completo);
      estado.validacion = validacion;
      estado.ubicaciones = ubicaciones;
      estado.porId = {};
      estado.preguntas = {};
      estado.conocimiento = completo.conocimiento.filter(function (e) { return e && !validacion.invalidos[e.id]; })
        .map(function (e) { estado.porId[e.id] = e; return indexar(e, 'conocimiento'); });
      estado.banco = completo.preguntasBase.filter(function (e) { return e && !validacion.invalidos[e.id]; })
        .map(function (e) { estado.preguntas[e.id] = e; return indexar(e, 'banco'); });
      estado.listo = true;
      return validacion;
    },

    dominiosDe: dominiosDe,
    buscarBanco: function (texto, opciones) { return buscarEn(estado.banco, texto, opciones); },
    buscarConocimiento: function (texto, opciones) { return buscarEn(estado.conocimiento, texto, opciones); },

    /* Saludo / agradecimiento / despedida / pregunta vaga.
       Devuelve { tipo, resto } (resto = la pregunta sin el saludo) o null. */
    intencion: function (texto) {
      var lex = (datos().lexico || {}).intenciones || {};
      var normal = T.aplicarAbreviaturas(T.normalizar(texto));
      var lista = frasesOrdenadas({ saludo: lex.saludo, agradecimiento: lex.agradecimiento, despedida: lex.despedida });
      var i, x, resto;
      for (i = 0; i < lista.length; i++) {
        x = lista[i];
        /* el saludo solo cuenta al principio ("hola, ¿qué es…?"); gracias y adiós, en cualquier parte */
        if (x.tipo === 'saludo' ? (normal + ' ').indexOf(x.frase + ' ') === 0 : T.contieneFrase(normal, x.frase)) {
          resto = quitar(normal, x.frase);
          return { tipo: x.tipo, resto: resto, vacio: T.palabras(resto).length === 0 };
        }
      }
      if (A.buscador.esVaga(normal)) return { tipo: 'vaga', resto: '', vacio: true };
      return null;
    },

    esVaga: function (texto) {
      var lex = (datos().lexico || {}).intenciones || {};
      var normal = T.aplicarAbreviaturas(T.normalizar(texto));
      if (!normal) return true;
      if (T.palabras(normal).length === 0) return true; // solo palabras vacías: "¿qué es esto?"
      return (lex.vaga || []).some(function (f) {
        var nf = T.aplicarAbreviaturas(T.normalizar(f));
        return nf === normal || T.dice(nf, normal) >= 0.85;
      });
    },

    /* ¿Pregunta por un lugar? ("dónde", "cómo llego", "en qué edificio") */
    esUbicacion: function (texto) {
      var lex = (datos().lexico || {}).intenciones || {};
      var normal = T.aplicarAbreviaturas(T.normalizar(texto));
      return (lex.ubicacion || []).some(function (f) { return T.contieneFrase(normal, f); });
    },

    /* Seguimiento que depende del tema anterior. Devuelve { tipo: facil|ejemplo|ubicacion|relacionado, resto } o null.
       "resto" es lo que queda de la pregunta ("dame un ejemplo de límites" → "limites"). */
    seguimiento: function (texto) {
      var normal = T.aplicarAbreviaturas(T.normalizar(texto));
      var lista = frasesOrdenadas((datos().lexico || {}).seguimientos);
      var i;
      for (i = 0; i < lista.length; i++) {
        if (T.contieneFrase(normal, lista[i].frase)) {
          return { tipo: lista[i].tipo, resto: quitar(normal, lista[i].frase) };
        }
      }
      return null;
    },

    /* Separa una pregunta con dos temas por sus conectores ("y", "también"…). Solo devuelve partes
       que tengan palabras con significado; si queda una sola parte, devuelve []. */
    dividir: function (texto) {
      var conectores = ((datos().lexico || {}).conectores || []).map(T.normalizar);
      var normal = T.aplicarAbreviaturas(T.normalizar(texto));
      var partes = [[]];
      normal.split(' ').forEach(function (p) {
        if (conectores.indexOf(p) !== -1) partes.push([]);
        else partes[partes.length - 1].push(p);
      });
      partes = partes.map(function (p) { return p.join(' '); }).filter(function (p) { return T.palabras(p).length > 0; });
      return partes.length >= 2 ? partes : [];
    },

    /* Temas disponibles (para sugerir cuando no hay respuesta). */
    temasDisponibles: function () {
      var vistos = {};
      var lista = [];
      estado.conocimiento.forEach(function (item) {
        var e = item.entrada;
        if (e.origen === 'ubicacion' || e.origen === 'pagina') return;
        e.tema.split(/,| y /).forEach(function (t) {
          t = t.trim();
          if (t && !vistos[t]) { vistos[t] = true; lista.push(t); }
        });
      });
      return lista;
    }
  };
})();
