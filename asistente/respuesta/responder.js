/* responder(pregunta, contexto): la ÚNICA puerta para contestar. La ventanilla (y después SCAAAM) solo
   llaman a esta función; nunca al buscador directamente.

   Orden de búsqueda: (a) banco de preguntas base → (b) base de conocimiento general → (c) "no tengo esa
   información" (se registra como sin respuesta). Antes revisa, en este orden:
     1. "sí" / "no" escritos a la oferta de guía
     2. respuesta a una aclaración pendiente o corrección ("electrónica", "no, me refería a electrónica")
     3. saludos, seguimientos ("dame un ejemplo", "explícame más"), preguntas vagas y dos temas
     4. palabra ambigua ("resistencia"): se resuelve con el dominio de la conversación o se pregunta
   El CONTEXTO (asistente/datos/dominios.js + memoria/conversacion.js):
     - dominio activo: el de la última respuesta clara; sus entradas tienen prioridad (no filtra).
     - dominio fijado: el que el alumno eligió o corrigió; filtra duro (nunca responde con otro dominio salvo
       un cambio claro de tema). Si nada pasa el umbral: "No tengo esa información sobre X en Y".
   Después del buscador local está el punto de conexión para IA (asistente/respuesta/ia.js), hoy apagado.

   Devuelve una Promise con:
     { fuente: 'banco' | 'conocimiento' | 'sistema' | 'ninguna' | 'ia',
       tipo, id, confianza,
       bloques: [ { titulo?, parrafos: [], recomendacion } ],
       guia: [ ubicacion_id… ]      lugares a los que se ofrece guiar (ya filtrados: sin repetir la oferta)
       avisoGuia: ''                el aviso único "Si en algún momento quieres que te guíe…" (o vacío)
       opciones: [ { etiqueta, dominio } ]  botones de "¿te refieres a…?" (solo tipo 'aclaracion')
       accion: { guiar: ubicacion_id }      el alumno escribió "sí" a la oferta de guía
       sugerencias: [ texto… ], sugerenciasTitulo
       tema, dominio, dominioFijado }   lo que se recuerda para los seguimientos
   Ningún texto está escrito aquí: todo sale de asistente/datos/. */
(function () {
  'use strict';

  var A = window.BID.asistente;
  var T = A.texto;
  var B = A.buscador;
  var D = A.dominios;

  function R() { return (window.BID_DATA.asistente.textos || {}).respuestas || {}; }
  function I() { return (window.BID_DATA.asistente.textos || {}).interfaz || {}; }
  function L() { return (window.BID_DATA.asistente || {}).lexico || {}; }
  var p = function (texto, valores) { return B.plantilla(texto, valores || {}); };

  function ubicacion(id) { return id ? B.estado.ubicaciones[id] || null : null; }

  /* Primer resultado (en el orden de la búsqueda) cuyo puntaje REAL alcanza el umbral. */
  function primeroQueAlcanza(lista, umbral) {
    return lista.filter(function (r) { return r.puntaje >= umbral; })[0] || null;
  }

  /* --- Mejor resultado para un texto: (a) banco y, si no alcanza, (b) conocimiento ----------------------
     opciones: { solo: dominio } filtra; { bono: dominio } da prioridad (ver buscador.js). */
  function mejor(texto, opciones) {
    var C = A.config;
    var banco = primeroQueAlcanza(B.buscarBanco(texto, opciones), C.UMBRAL_BANCO);
    var con = primeroQueAlcanza(B.buscarConocimiento(texto, opciones), C.UMBRAL_CONOCIMIENTO);
    /* Una coincidencia apenas suficiente en el banco (p. ej. solo por "proyecto") no le gana a una
       coincidencia claramente mejor en la base general. */
    if (banco && con && banco.puntaje < C.BANCO_SEGURO && con.puntaje > banco.puntaje + C.MARGEN_CONOCIMIENTO) {
      banco = null;
    }
    if (banco) {
      return { fuente: 'banco', pregunta: banco.entrada, entrada: B.estado.porId[banco.entrada.respuesta_id] || null,
        puntaje: banco.puntaje };
    }
    if (con) return { fuente: 'conocimiento', pregunta: null, entrada: con.entrada, puntaje: con.puntaje };
    return null;
  }

  /* Dominio de un resultado: el de la pregunta base o, si no tiene, el de su entrada de conocimiento. */
  function dominioDe(r) {
    var d = r.pregunta ? B.dominiosDe(r.pregunta)[0] : null;
    return d || (r.entrada ? B.dominiosDe(r.entrada)[0] : null) || null;
  }

  function temaDe(r) {
    return {
      conocimiento_id: r.entrada ? r.entrada.id : null,
      pregunta_id: r.pregunta ? r.pregunta.id : null,
      ubicacion_id: r.pregunta ? r.pregunta.ubicacion_id : r.entrada.ubicacion_id,
      titulo: r.entrada ? r.entrada.titulo : r.pregunta.pregunta_visible
    };
  }

  /* === BÚSQUEDA CON CONTEXTO ===================================================================================
     Devuelve uno de:
       { r, dominio, fijado }        hay respuesta
       { aclaracion: ambiguo }       palabra ambigua sin contexto: hay que preguntar
       { dominio, fijado }           sin respuesta (dominio = de qué se hablaba, o null si no se sabe)
     ctx.forzarDominio = true (tras una aclaración o corrección): solo el dominio fijado, sin cambio de tema. */
  function buscarConContexto(texto, ctx) {
    var C = A.config;
    var amb = D.ambiguo(texto);
    var nombrado = D.nombrado(texto);
    var senal = D.porSenales(texto, amb ? amb.formas : null);
    var activo = ctx.dominioActivo || null;
    var fijado = !!(ctx.dominioFijado && activo);
    var r, libre, ids, elegido, sigueFijado;

    /* 1) Palabra ambigua: dominio nombrado > vocabulario de la pregunta > dominio de la conversación. */
    if (amb) {
      ids = amb.opciones.map(function (o) { return o.dominio; });
      elegido = ctx.forzarDominio
        ? (ids.indexOf(activo) !== -1 ? activo : null)
        : [nombrado, senal, activo].filter(function (d) { return d && ids.indexOf(d) !== -1; })[0] || null;
      if (!elegido && ctx.forzarDominio) return { dominio: activo, fijado: true };
      if (!elegido) return { aclaracion: amb };
      sigueFijado = fijado && elegido === activo;
      r = mejor(texto, { solo: elegido });
      return r ? { r: r, dominio: elegido, fijado: sigueFijado } : { dominio: elegido, fijado: sigueFijado };
    }

    /* 2) Dominio fijado: filtro duro. */
    if (fijado) {
      if (ctx.forzarDominio || !nombrado || nombrado === activo) {
        r = mejor(texto, { solo: activo });
        if (r) return { r: r, dominio: activo, fijado: true };
        if (ctx.forzarDominio) return { dominio: activo, fijado: true };
      }
      /* ¿cambio claro de tema? a) la pregunta nombra otro dominio; b) coincide muy fuerte con otro dominio */
      if (nombrado && nombrado !== activo) {
        r = mejor(texto, { bono: nombrado });
        return r ? { r: r, dominio: dominioDe(r), fijado: false } : { dominio: nombrado, fijado: false };
      }
      libre = mejor(texto, {});
      if (libre && libre.puntaje >= C.UMBRAL_CAMBIO_DOMINIO) return { r: libre, dominio: dominioDe(libre), fijado: false };
      return { dominio: activo, fijado: true };
    }

    /* 3) Sin dominio fijado: prioridad al dominio que se nombra, al del vocabulario o al de la conversación. */
    r = mejor(texto, { bono: nombrado || senal || activo });
    if (r) return { r: r, dominio: dominioDe(r) || activo, fijado: false };
    return { dominio: nombrado || senal || null, fijado: false };
  }

  /* --- Recomendación del lugar donde se practica ------------------------------------------------------ */
  function recomendacion(entrada, ubicacionId) {
    var u = ubicacion(ubicacionId);
    var texto;
    var otros;
    if (!u) return '';
    if (!entrada || entrada.origen === 'ubicacion') return entrada ? '' : p(R().recomendacionLugar, { lugar: u.lugar });
    if (entrada.origen === 'pagina') return p(R().recomendacionLugar, { lugar: u.lugar });
    texto = p(R().recomendacionMateria, { materia: entrada.tema, lugar: u.lugar });
    otros = (entrada.tambien_en || []).map(ubicacion).filter(Boolean).map(function (x) { return x.lugar; });
    if (otros.length) texto += ' ' + p(R().tambienEn, { lugares: otros.join(', ') });
    return texto;
  }

  /* --- Temas relacionados que todavía no se ven -------------------------------------------------------- */
  function relacionados(entrada, ctx, n) {
    var vistos = (ctx.vistos || []).concat(entrada ? [entrada.id] : []);
    var ids = (entrada && entrada.relacionados) || [];
    var lista = ids.map(function (id) { return B.estado.porId[id]; }).filter(Boolean);
    if (!lista.length && entrada) {
      lista = B.estado.conocimiento.map(function (x) { return x.entrada; })
        .filter(function (x) { return x.tema === entrada.tema; });
    }
    return lista.filter(function (x) { return vistos.indexOf(x.id) === -1; })
      .slice(0, n == null ? A.config.SUGERENCIAS_RELACIONADAS : n)
      .map(function (x) { return x.titulo; });
  }

  /* Temas del MISMO dominio para sugerir cuando no hay respuesta: primero los relacionados con el último tema
     (si es de ese dominio), luego los demás; sin repetir los ya vistos. */
  function temasDelDominio(dominio, ctx, n) {
    var vistos = ctx.vistos || [];
    var delDominio = function (e) { return B.dominiosDe(e).indexOf(dominio) !== -1; };
    var ultimo = ctx.temaActual && ctx.temaActual.conocimiento_id ? B.estado.porId[ctx.temaActual.conocimiento_id] : null;
    var lista = [];
    var agregar = function (e) { if (e && delDominio(e) && vistos.indexOf(e.id) === -1 && lista.indexOf(e) === -1) lista.push(e); };
    if (ultimo && delDominio(ultimo)) (ultimo.relacionados || []).map(function (id) { return B.estado.porId[id]; }).forEach(agregar);
    B.estado.conocimiento.forEach(function (x) { agregar(x.entrada); });
    return lista.slice(0, n).map(function (e) { return e.titulo; });
  }

  function preguntasSugeridas() {
    var preguntas = B.estado.preguntas;
    var pool = Object.keys(preguntas).filter(function (id) { return preguntas[id].visible_en_ventanilla; });
    return A.rotacion.elegir(pool, [], A.config.PREGUNTAS_VENTANILLA).map(function (id) { return preguntas[id].pregunta_visible; });
  }

  function temasTexto() {
    return I().temasDisponibles + ' ' + B.temasDisponibles().join(', ') + '.';
  }

  /* --- Armar respuestas -------------------------------------------------------------------------------- */
  function sistema(tipo, parrafos, conSugerencias) {
    return { fuente: 'sistema', tipo: tipo, id: null, confianza: 1, bloques: [{ parrafos: parrafos, recomendacion: '' }],
      guia: [], sugerencias: conSugerencias ? preguntasSugeridas() : [], tema: null };
  }

  /* modo: 'normal' | 'facil' | 'ejemplo' | 'ubicacion' | 'relacionado' | 'mas' */
  function bloqueDe(r, modo, ctx) {
    var e = r.entrada;
    var ubicId = r.pregunta ? r.pregunta.ubicacion_id : e.ubicacion_id;
    var titulo = e ? e.titulo : r.pregunta.pregunta_visible;
    var principal = (r.pregunta && r.pregunta.respuesta) || (e && e.contenido) || '';
    var u = ubicacion(ubicId);
    var b = { parrafos: [], recomendacion: recomendacion(e, ubicId) };

    if (modo === 'facil') {
      if (e && e.resumen) b.parrafos = [p(R().facilDe, { titulo: titulo }), e.resumen];
      else b.parrafos = [R().sinFacil, principal];
    } else if (modo === 'ejemplo') {
      if (e && e.ejemplo) b.parrafos = [p(R().ejemploDe, { titulo: titulo }), e.ejemplo];
      else b.parrafos = [p(R().sinEjemplo, { titulo: titulo })];
    } else if (modo === 'mas') {
      /* "explícame más": la explicación completa de la base general y, si existe, su ejemplo */
      b.parrafos = [p(R().masDe, { titulo: titulo }), (e && e.contenido) || principal];
      if (e && e.ejemplo) b.parrafos.push(p(R().ejemploDe, { titulo: titulo }), e.ejemplo);
      else b.parrafos.push(p(R().sinMas, { titulo: titulo }));
    } else if (modo === 'ubicacion') {
      if (!u) b.parrafos = [p(R().sinUbicacion, { titulo: titulo })];
      else if (!e || e.origen === 'ubicacion' || e.origen === 'pagina') b.parrafos = [principal];
      else {
        b.parrafos = [p(R().ubicacionDe, { titulo: titulo, materia: e.tema, lugar: u.lugar })];
        b.recomendacion = (e.tambien_en || []).length
          ? p(R().tambienEn, { lugares: e.tambien_en.map(ubicacion).filter(Boolean).map(function (x) { return x.lugar; }).join(', ') })
          : '';
      }
    } else if (modo === 'relacionado') {
      b.parrafos = [];
      b.recomendacion = '';
    } else {
      b.parrafos = [principal];
    }
    return { bloque: b, ubicacion_id: u ? u.id : null };
  }

  function desdeResultado(r, modo, ctx, directa) {
    var x = bloqueDe(r, modo, ctx);
    var res = { fuente: r.fuente, tipo: modo === 'normal' ? 'respuesta' : (directa ? '' : 'seguimiento-') + modo,
      id: r.pregunta ? r.pregunta.id : r.entrada.id, confianza: r.puntaje == null ? null : Math.round(r.puntaje * 100) / 100,
      bloques: [x.bloque], guia: x.ubicacion_id ? [x.ubicacion_id] : [],
      sugerencias: relacionados(r.entrada, ctx), tema: temaDe(r) };
    if (modo === 'relacionado') {
      res.sugerencias = relacionados(r.entrada, ctx, 4);
      res.bloques = [{ parrafos: [res.sugerencias.length ? p(R().relacionadosDe, { titulo: res.tema.titulo }) : R().sinRelacionados],
        recomendacion: '' }];
      res.guia = [];
    }
    return res;
  }

  /* Resultado de buscarConContexto() → respuesta (con el dominio que se recordará). */
  function conDominio(res, b) {
    res.dominio = b.dominio || null;
    res.dominioFijado = !!b.fijado;
    return res;
  }

  function sinRespuesta() {
    return { fuente: 'ninguna', tipo: 'sin-respuesta', id: null, confianza: 0,
      bloques: [{ parrafos: [R().sinInformacion, temasTexto()], recomendacion: '' }],
      guia: [], sugerencias: preguntasSugeridas(), tema: null };
  }

  /* "No tengo esa información sobre «capacitor» en electrónica." + 2-3 temas del MISMO dominio + aviso de la IA.
     Nunca se devuelve lo "más parecido" de otra materia. */
  function sinRespuestaEnDominio(texto, b, ctx) {
    var d = D.info(b.dominio);
    var sugerencias = temasDelDominio(b.dominio, ctx, A.config.SUGERENCIAS_SIN_RESPUESTA);
    var res = { fuente: 'ninguna', tipo: 'sin-respuesta-dominio', id: null, confianza: 0,
      bloques: [{ parrafos: [p(R().sinInformacionDominio, { tema: D.temaDeLaPregunta(texto), dominio: d.nombre }), R().avisoIA],
        recomendacion: '' }],
      guia: [], sugerencias: sugerencias,
      sugerenciasTitulo: sugerencias.length ? p(R().temasDelDominio, { dominio: d.nombre }) : '', tema: null };
    return conDominio(res, b);
  }

  /* Sin resultado: si se sabe de qué dominio se hablaba, el mensaje es de ese dominio. */
  function sinResultado(texto, b, ctx) {
    return b.dominio && D.info(b.dominio) ? sinRespuestaEnDominio(texto, b, ctx) : sinRespuesta();
  }

  /* "¿Te refieres a resistencia en electrónica o en materiales aeronáuticos?" con un botón por dominio.
     La pregunta queda en espera (res.aclaracion) hasta que el alumno elija. */
  function pedirAclaracion(amb, texto) {
    var opciones = amb.opciones.map(function (o) {
      var d = D.info(o.dominio);
      return { dominio: o.dominio, etiqueta: o.etiqueta || d.etiqueta, nombre: d.nombre };
    });
    var pregunta = amb.pregunta || p(R().aclaracion, {
      termino: amb.termino,
      opciones: opciones.map(function (o) { return o.nombre; }).join(R().aclaracionUnion)
    });
    var res = sistema('aclaracion', [pregunta], false);
    res.id = amb.termino;
    res.opciones = opciones.map(function (o) { return { etiqueta: o.etiqueta, dominio: o.dominio }; });
    res.aclaracion = { pregunta: texto, termino: amb.termino, opciones: opciones.map(function (o) { return o.dominio; }) };
    return res;
  }

  /* Recupera el resultado del tema que se recuerda (para seguimientos sin tema explícito). */
  function desdeMemoria(tema) {
    if (!tema) return null;
    var pregunta = tema.pregunta_id ? B.estado.preguntas[tema.pregunta_id] : null;
    var entrada = tema.conocimiento_id ? B.estado.porId[tema.conocimiento_id] : null;
    if (!pregunta && !entrada) return null;
    return { fuente: pregunta ? 'banco' : 'conocimiento', pregunta: pregunta, entrada: entrada, puntaje: null };
  }

  /* --- 1. "sí" / "no" escritos justo después de "¿Quieres que te guíe hasta ahí?" ------------------------- */
  function respuestaEscritaAGuia(texto, ctx) {
    var pendiente = (ctx.guia && ctx.guia.pendiente) || [];
    var frases = L().respuestasGuia || {};
    var normal = T.aplicarAbreviaturas(T.normalizar(texto));
    var es = function (lista) { return (lista || []).some(function (f) { return T.aplicarAbreviaturas(T.normalizar(f)) === normal; }); };
    var res, u;
    if (!pendiente.length || !normal) return null;
    if (es(frases.si)) {
      u = ubicacion(pendiente[0]);
      res = sistema('guiar', [p(R().guiando, { lugar: u ? u.lugar : '' })], false);
      res.accion = { guiar: pendiente[0] };
      res.guiaRespondida = { ids: pendiente.slice(), acepto: true };
      return res;
    }
    if (es(frases.no)) {
      res = sistema('guia-no', [R().respuestaNo], false);
      res.guiaRespondida = { ids: pendiente.slice(), acepto: false };
      return res;
    }
    return null;
  }

  /* --- 2. Respuesta a una aclaración pendiente, o corrección ("no, me refería a electrónica") -------------
     Fija el dominio y vuelve a contestar SOLO dentro de él: la pregunta en espera, lo que quede de la
     corrección ("me refería a la resistencia de electrónica" → "resistencia") o la última pregunta. */
  function soloSiNo(palabras) { return palabras.filter(function (w) { return w !== 'no' && w !== 'si'; }); }

  function ultimaPreguntaBuscada(ctx) {
    var u = (ctx.ultimas || []).filter(function (x) { return x.buscada || x.conTema; });
    return u.length ? u[u.length - 1].pregunta : '';
  }

  function aclaracionOCorreccion(texto, ctx) {
    var pend = ctx.aclaracion;
    var opciones = pend ? pend.opciones : null;
    var corr = D.correccion(texto);
    var dominio = D.nombrado(texto, opciones) || (pend ? D.porSenales(texto, null, opciones) : null);
    var resto, pregunta;
    if (!dominio || ctx.forzarDominio) return null;

    resto = soloSiNo(T.palabras(D.sinPalabrasDe(corr ? corr.resto : texto, dominio))).join(' ');
    if (pend && opciones.indexOf(dominio) !== -1) {
      if (!resto) pregunta = pend.pregunta;      // "electrónica", "la de electrónica", el botón
      else if (corr) pregunta = resto;           // "no, me refería a la potencia de electrónica"
      else return null;                          // una pregunta nueva completa: se contesta normal
    } else if (corr) {
      pregunta = resto || ultimaPreguntaBuscada(ctx);
    }
    if (!pregunta) return null;
    return contestarEnDominio(pregunta, dominio, ctx);
  }

  function contestarEnDominio(pregunta, dominio, ctx) {
    var forzado = JSON.parse(JSON.stringify(ctx));
    var res;
    forzado.dominioActivo = dominio;
    forzado.dominioFijado = true;
    forzado.aclaracion = null;
    forzado.forzarDominio = true;
    res = responderLocal(pregunta, forzado);
    res.dominio = dominio;
    res.dominioFijado = true;
    res.aclaracion = null;
    res.preguntaEfectiva = pregunta;
    res.tipo = 'aclarada-' + res.tipo;
    if (res.bloques[0]) res.bloques[0].parrafos.unshift(p(R().dominioAclarado, { dominio: D.info(dominio).nombre }));
    return res;
  }

  /* --- Buscador local -------------------------------------------------------------------------------------- */
  function responderLocal(pregunta, ctx) {
    var texto = String(pregunta == null ? '' : pregunta).trim();
    var prefijo = '';
    var it, sg, r, b, partes, resultados, vistos, res, modo, conectores, primera;

    if (!texto) return sistema('vaga', [R().vaga, temasTexto()], true);

    res = respuestaEscritaAGuia(texto, ctx) || aclaracionOCorreccion(texto, ctx);
    if (res) return res;

    it = B.intencion(texto);
    if (it && it.tipo !== 'vaga') {
      if (it.vacio) {
        if (it.tipo === 'saludo') return sistema('saludo', [R().saludo], true);
        return sistema(it.tipo, [R()[it.tipo]], false);
      }
      if (it.tipo === 'saludo') prefijo = R().saludoCorto;
      texto = it.resto;
    }

    /* Seguimiento: "dame un ejemplo", "más fácil", "explícame más", "¿y dónde practico eso?". Va antes que
       las preguntas vagas porque "¿qué más puedo ver?" solo tiene sentido con el tema anterior. */
    sg = B.seguimiento(texto);
    if (sg) {
      b = T.palabras(sg.resto).length ? buscarConContexto(sg.resto, ctx) : null;
      if (b && b.aclaracion) return conPrefijo(pedirAclaracion(b.aclaracion, texto), prefijo);
      r = b && b.r && b.r.puntaje >= A.config.UMBRAL_SEGUIMIENTO ? b.r : null;
      if (r) return conPrefijo(conDominio(desdeResultado(r, sg.tipo, ctx), b), prefijo);
      r = desdeMemoria(ctx.temaActual);
      if (r) return conPrefijo(desdeResultado(r, sg.tipo, ctx), prefijo);
    }

    if (B.esVaga(texto)) return conPrefijo(sistema('vaga', [R().vaga, temasTexto()], true), prefijo);
    if (sg) return sistema('sin-tema', [R().sinTemaPrevio], true);

    /* Dos temas en una sola pregunta (cada parte con el contexto; una parte ambigua sin contexto no cuenta) */
    partes = B.dividir(texto);
    if (partes.length) {
      vistos = {};
      resultados = partes.map(function (parte) { return buscarConContexto(parte, ctx); }).filter(function (x) {
        var id = x.r && (x.r.entrada ? x.r.entrada.id : x.r.pregunta.id);
        if (!x.r || vistos[id]) return false;
        vistos[id] = true;
        return true;
      });
      if (resultados.length >= 2) return conPrefijo(combinar(resultados, ctx), prefijo);
    }

    b = buscarConContexto(texto, ctx);
    if (b.aclaracion) return conPrefijo(pedirAclaracion(b.aclaracion, texto), prefijo);

    /* Seguimiento corto que empieza con "y" ("¿y cómo se usa?"): si no hubo respuesta directa, se intenta
       junto con el último tema. */
    if (!b.r && ctx.temaActual && T.palabras(texto).length <= A.config.SEGUIMIENTO_CORTO_PALABRAS) {
      conectores = (L().conectores || []).map(T.normalizar);
      primera = T.normalizar(texto).split(' ')[0];
      if (conectores.indexOf(primera) !== -1) {
        r = buscarConContexto(texto + ' ' + ctx.temaActual.titulo, ctx);
        if (r.r) b = r;
      }
    }

    if (b.r) {
      /* "¿Dónde está…?" sobre un tema o el simulador (no sobre un edificio): se contesta el lugar */
      modo = B.esUbicacion(texto) && b.r.entrada && b.r.entrada.origen !== 'ubicacion' ? 'ubicacion' : 'normal';
      return conPrefijo(conDominio(desdeResultado(b.r, modo, ctx, true), b), prefijo);
    }
    return conPrefijo(sinResultado(texto, b, ctx), prefijo);
  }

  function combinar(lista, ctx) {
    var guia = [];
    var resultados = lista.map(function (x) { return x.r; });
    var bloques = resultados.map(function (r) {
      var x = bloqueDe(r, 'normal', ctx);
      x.bloque.titulo = r.entrada ? r.entrada.titulo : r.pregunta.pregunta_visible;
      if (x.ubicacion_id && guia.indexOf(x.ubicacion_id) === -1) guia.push(x.ubicacion_id);
      return x.bloque;
    });
    var ultimo = lista[lista.length - 1];
    return conDominio({ fuente: resultados.every(function (r) { return r.fuente === 'banco'; }) ? 'banco'
        : resultados.some(function (r) { return r.fuente === 'banco'; }) ? 'banco+conocimiento' : 'conocimiento',
      tipo: 'dos-temas', id: resultados.map(function (r) { return r.pregunta ? r.pregunta.id : r.entrada.id; }).join(' + '),
      confianza: Math.round(Math.min.apply(null, resultados.map(function (r) { return r.puntaje; })) * 100) / 100,
      bloques: [{ parrafos: [R().dosTemas], recomendacion: '' }].concat(bloques),
      guia: guia, sugerencias: [], tema: temaDe(ultimo.r) }, ultimo);
  }

  function conPrefijo(res, prefijo) {
    if (prefijo && res.bloques[0]) res.bloques[0].parrafos.unshift(prefijo);
    return res;
  }

  /* --- Oferta de guía: no repetirla en cada mensaje ------------------------------------------------------
     - aviso único: en la primera respuesta con contenido (o a más tardar en el mensaje GUIA_AVISO_MENSAJE_MAX)
     - "¿Quieres que te guíe?" solo si se preguntó por un lugar o si el lugar no se había ofrecido antes;
       un lugar al que se dijo "No" solo vuelve a ofrecerse si se pregunta "¿dónde está…?". */
  function aplicarGuia(res, ctx, pregunta) {
    var g = ctx.guia || { ofrecidos: [], rechazados: [] };
    var pidioLugar = B.esUbicacion(String(pregunta || '')) || /ubicacion/.test(res.tipo || '');
    var conContenido = /^(banco|conocimiento|banco\+conocimiento)$/.test(res.fuente);
    res.guia = (res.guia || []).filter(function (id) {
      return pidioLugar || ((g.ofrecidos || []).indexOf(id) === -1 && (g.rechazados || []).indexOf(id) === -1);
    });
    res.avisoGuia = '';
    if (!ctx.guideNoticeShown && !/^(aclaracion|guiar|guia-no)$/.test(res.tipo) &&
        (conContenido || (ctx.mensajes || 0) + 1 >= A.config.GUIA_AVISO_MENSAJE_MAX)) {
      res.avisoGuia = R().avisoGuia;
    }
    return res;
  }

  /* --- La función pública -------------------------------------------------------------------------------- */
  A.responder = function (pregunta, contexto, opciones) {
    var ctx = contexto || A.conversacion.contexto();
    var local = aplicarGuia(responderLocal(pregunta, ctx), ctx, pregunta);
    var promesa = Promise.resolve(local);

    /* ===== PUNTO DE CONEXIÓN PARA IA ==========================================================
       Si config.IA está activa y el buscador no alcanzó, se le pregunta al adaptador de IA con los
       fragmentos más parecidos de la biblioteca (del dominio fijado, si lo hay). Si falla, se queda la
       respuesta local. Hoy config.IA.activa = false: esta rama no se ejecuta. */
    if (A.ia && A.ia.debeUsarse(local)) {
      promesa = A.ia.responder(pregunta, ctx, {
        fragmentos: B.buscarConocimiento(pregunta, ctx.dominioFijado ? { solo: ctx.dominioActivo } : null)
          .slice(0, 3).map(function (r) { return r.entrada; }),
        dominio: local.dominio || ctx.dominioActivo || null,
        respuestaLocal: local
      }).then(function (r) { return r || local; }, function () { return local; });
    }
    /* ========================================================================================== */

    return promesa.then(function (res) {
      /* opciones (solo para pruebas): { recordar: false } no toca la memoria; { registrar: false } no anota */
      if (!opciones || opciones.recordar !== false) A.conversacion.recordar(pregunta, res);
      if (!opciones || opciones.registrar !== false) {
        A.registro.anotar(pregunta, res.fuente, res.dominio !== undefined ? res.dominio : ctx.dominioActivo);
      }
      return res;
    });
  };
})();
