/* Validación automática de los datos del asistente. Corre cada vez que se cargan (al abrir la ventanilla y en
   asistente/pruebas/pruebas.html). Revisa: ids únicos, campos obligatorios presentes y del tipo correcto,
   ubicacion_id y respuesta_id que existan, destinos de ubicaciones que existan en la página.
   Devuelve { errores: [], avisos: [] }. Una entrada con errores NO entra al buscador (no rompe la página).
   Los problemas salen en la consola del navegador como "[Asistente] …". */
(function () {
  'use strict';

  var A = window.BID.asistente;

  function esTexto(v) { return typeof v === 'string' && v.trim().length > 0; }
  function esLista(v) { return Object.prototype.toString.call(v) === '[object Array]'; }

  function revisarIds(lista, nombre, res) {
    var vistos = {};
    lista.forEach(function (e, i) {
      if (!e || !esTexto(e.id)) { res.errores.push(nombre + ' #' + (i + 1) + ': falta "id"'); return; }
      if (vistos[e.id]) res.errores.push(nombre + ': id repetido "' + e.id + '"');
      vistos[e.id] = true;
    });
    return vistos;
  }

  /* --- Dominios (datos/dominios.js) y el campo "dominio" de cada entrada ---------------------------------
     - dominio que no existe → error (la entrada no se usa); dominio que falta → aviso (la entrada funciona,
       pero no da contexto y queda fuera cuando hay un dominio fijado).
     - término ambiguo activo cuyo dominio no tiene ninguna entrada con esa palabra → aviso (se preguntaría
       "¿te refieres a…?" para terminar en "no tengo esa información"). */
  function revisarDominios(dom, con, preg, res, error) {
    var ids = {};
    (dom.lista || []).forEach(function (d) {
      if (!d || !esTexto(d.id)) { res.errores.push('dominios: un dominio no tiene "id"'); return; }
      if (ids[d.id]) res.errores.push('dominios: id repetido "' + d.id + '"');
      ids[d.id] = d;
      if (!esTexto(d.nombre) || !esTexto(d.etiqueta)) res.errores.push('dominios "' + d.id + '": falta "nombre" o "etiqueta"');
      if (!esLista(d.nombres) || !esLista(d.senales)) res.errores.push('dominios "' + d.id + '": "nombres" y "senales" deben ser listas');
    });

    function revisarEntrada(e, nombre) {
      var lista;
      if (!e) return;
      if (e.dominio == null || e.dominio === '') { res.avisos.push(nombre + ' "' + e.id + '": falta "dominio"'); return; }
      lista = esLista(e.dominio) ? e.dominio : [e.dominio];
      lista.forEach(function (d) {
        if (!ids[d]) error(e.id, nombre + ' "' + e.id + '": el dominio "' + d + '" no existe en datos/dominios.js');
      });
    }
    con.forEach(function (e) { revisarEntrada(e, 'conocimiento'); });
    preg.forEach(function (e) { revisarEntrada(e, 'preguntas_base'); });

    (dom.ambiguos || []).forEach(function (a) {
      var formas;
      if (!a || !esTexto(a.termino)) { res.errores.push('dominios: un término ambiguo no tiene "termino"'); return; }
      if (!esLista(a.opciones) || a.opciones.length < 2) res.errores.push('ambiguo "' + a.termino + '": necesita al menos 2 opciones');
      (a.opciones || []).forEach(function (o) {
        if (!o || !ids[o.dominio]) res.errores.push('ambiguo "' + a.termino + '": el dominio "' + (o && o.dominio) + '" no existe');
      });
      if (a.activo !== true) return;
      formas = [a.termino].concat(a.formas || []).map(A.texto.normalizar);
      (a.opciones || []).forEach(function (o) {
        var tiene = con.concat(preg).some(function (e) {
          var d = e && e.dominio;
          var lista = esLista(d) ? d : [d];
          var texto;
          if (!e || lista.indexOf(o.dominio) === -1) return false;
          texto = ' ' + A.texto.normalizar([e.titulo, e.pregunta_visible].concat(e.palabras_clave || [], e.sinonimos || [], e.variantes || []).join(' ')) + ' ';
          return formas.some(function (f) { return texto.indexOf(' ' + f + ' ') !== -1; });
        });
        if (!tiene) res.avisos.push('ambiguo "' + a.termino + '": ninguna entrada de "' + o.dominio + '" tiene esa palabra');
      });
    });
  }

  A.validar = function (datos) {
    var res = { errores: [], avisos: [], invalidos: {} };
    var D = datos || {};
    var ubic = D.ubicaciones || [];
    var con = D.conocimiento || [];
    var preg = D.preguntasBase || [];
    var edificios = {};
    var secciones = {};
    var idsUbic, idsCon, frases = {};

    function error(id, texto) {
      res.errores.push(texto);
      if (id) res.invalidos[id] = true;
    }

    ((window.BID_DATA || {}).edificios || []).forEach(function (e) { edificios[e.id] = e; });
    (((window.BID_DATA || {}).contenido || {}).secciones || []).forEach(function (s) { secciones[s.id] = s; });
    secciones.informacion = true; // la sección general de Información

    /* --- Ubicaciones --- */
    idsUbic = revisarIds(ubic, 'ubicaciones', res);
    ubic.forEach(function (u) {
      var donde = 'ubicaciones "' + (u && u.id) + '"';
      if (!u) return;
      ['nombre', 'lugar', 'selector'].forEach(function (c) {
        if (!esTexto(u[c])) error(u.id, donde + ': falta "' + c + '"');
      });
      if (u.tipo !== 'hotspot' && u.tipo !== 'seccion') error(u.id, donde + ': "tipo" debe ser "hotspot" o "seccion"');
      if (!u.destino) error(u.id, donde + ': falta "destino"');
      else if (u.tipo === 'hotspot' && !edificios[u.destino.hotspot]) {
        error(u.id, donde + ': el hotspot "' + u.destino.hotspot + '" no existe en data/edificios.js');
      } else if (u.tipo === 'seccion' && !secciones[u.destino.seccion]) {
        error(u.id, donde + ': la sección "' + u.destino.seccion + '" no existe en data/contenido.js');
      }
      if (u.respaldo && !idsUbic[u.respaldo]) error(u.id, donde + ': "respaldo" no existe');
      if (!esLista(u.contenidos)) res.avisos.push(donde + ': "contenidos" debería ser una lista');
      if (!esTexto(u.descripcion)) res.avisos.push(donde + ': "descripcion" vacía');
    });

    /* --- Conocimiento --- */
    idsCon = revisarIds(con, 'conocimiento', res);
    con.forEach(function (c) {
      var donde = 'conocimiento "' + (c && c.id) + '"';
      if (!c) return;
      ['tema', 'subtema', 'titulo', 'fuente'].forEach(function (k) {
        if (!esTexto(c[k])) error(c.id, donde + ': falta "' + k + '"');
      });
      if (A.config.ORIGENES.indexOf(c.origen) === -1) error(c.id, donde + ': "origen" no válido (' + c.origen + ')');
      if (!esTexto(c.contenido)) error(c.id, donde + ': "contenido" vacío' + (c.importar ? ' (su sección de la página no tiene texto)' : ''));
      if (!esLista(c.palabras_clave) || !c.palabras_clave.length) error(c.id, donde + ': faltan "palabras_clave"');
      if (!esLista(c.sinonimos)) error(c.id, donde + ': "sinonimos" debe ser una lista');
      if (c.ubicacion_id !== null && !idsUbic[c.ubicacion_id]) error(c.id, donde + ': ubicacion_id "' + c.ubicacion_id + '" no existe en ubicaciones');
      (c.tambien_en || []).forEach(function (u) {
        if (!idsUbic[u]) res.avisos.push(donde + ': tambien_en "' + u + '" no existe en ubicaciones');
      });
      (c.relacionados || []).forEach(function (r) {
        if (!idsCon[r]) res.avisos.push(donde + ': relacionado "' + r + '" no existe');
      });
    });

    /* --- Preguntas base --- */
    revisarIds(preg, 'preguntas_base', res);
    preg.forEach(function (p) {
      var donde = 'preguntas_base "' + (p && p.id) + '"';
      if (!p) return;
      if (!esTexto(p.pregunta_visible)) error(p.id, donde + ': falta "pregunta_visible"');
      if (!esTexto(p.tema)) error(p.id, donde + ': falta "tema"');
      if (!esLista(p.variantes)) error(p.id, donde + ': "variantes" debe ser una lista');
      if (!esLista(p.palabras_clave) || !p.palabras_clave.length) error(p.id, donde + ': faltan "palabras_clave"');
      if (!esLista(p.sinonimos)) error(p.id, donde + ': "sinonimos" debe ser una lista');
      if (typeof p.visible_en_ventanilla !== 'boolean') error(p.id, donde + ': "visible_en_ventanilla" debe ser true o false');
      if (!esTexto(p.respuesta) && !esTexto(p.respuesta_id)) error(p.id, donde + ': falta "respuesta" o "respuesta_id"');
      if (esTexto(p.respuesta_id) && !idsCon[p.respuesta_id]) error(p.id, donde + ': respuesta_id "' + p.respuesta_id + '" no existe en conocimiento');
      if (p.ubicacion_id !== null && !idsUbic[p.ubicacion_id]) error(p.id, donde + ': ubicacion_id "' + p.ubicacion_id + '" no existe en ubicaciones');
      /* la misma frase en dos preguntas distintas: el buscador no sabría cuál elegir */
      [p.pregunta_visible].concat(p.variantes || []).forEach(function (f) {
        var n = A.texto.normalizar(f);
        if (!n) return;
        if (frases[n] && frases[n] !== p.id) res.avisos.push(donde + ': la frase "' + f + '" también está en "' + frases[n] + '"');
        frases[n] = p.id;
      });
    });
    if (!preg.some(function (p) { return p && p.visible_en_ventanilla === true; })) {
      res.avisos.push('preguntas_base: ninguna tiene visible_en_ventanilla = true');
    }

    revisarDominios(D.dominios || {}, con, preg, res, error);

    return res;
  };
})();
