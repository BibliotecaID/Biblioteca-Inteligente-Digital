/* Corre los casos de asistente/pruebas/casos.js, la validación de datos y la prueba de rotación, y pinta una
   tabla. No anota nada en el registro de preguntas del navegador. Resultado también en window.RESULTADOS_ASISTENTE. */
(function () {
  'use strict';

  var A = window.BID.asistente;
  /* claves propias: las pruebas no tocan la memoria ni el registro de la página */
  A.config.CLAVES = { conversacion: 'bid.asistente.pruebas.conversacion', registro: 'bid.asistente.pruebas.registro',
    mostradas: 'bid.asistente.pruebas.mostradas' };
  var salida = document.getElementById('salida');
  var resumen = document.getElementById('resumen');

  function celda(fila, texto, clase) {
    var td = document.createElement('td');
    td.textContent = texto;
    if (clase) td.className = clase;
    fila.appendChild(td);
  }

  function textoDe(res) {
    return res.bloques.map(function (b) {
      return (b.titulo ? b.titulo + ': ' : '') + b.parrafos.join(' ') + (b.recomendacion ? ' → ' + b.recomendacion : '');
    }).join(' | ') +
      (res.guia.length ? ' [¿Te guío?: ' + res.guia.join(', ') + ']' : '') +
      (res.opciones ? ' [Botones: ' + res.opciones.map(function (o) { return o.etiqueta; }).join(' / ') + ']' : '') +
      (res.avisoGuia ? ' [AVISO: ' + res.avisoGuia + ']' : '') +
      (res.fuente === 'ninguna' && res.sugerencias.length ? ' [Sugiere: ' + res.sugerencias.join(' / ') + ']' : '');
  }

  /* espera (todo opcional): fuente, id, tipo,
       dominio  (id o null) dominio activo DESPUÉS de responder (lo que queda en la memoria)
       fijado   (true/false) si el dominio quedó fijado
       aviso    (true/false) si salió el aviso único de la guía
       guia     (true/false) si se ofreció "¿Quieres que te guíe?"
       opciones (true) si mostró botones de aclaración
       contiene (texto) la respuesta incluye ese texto
       sugerenciasDe (id de dominio) todas las sugerencias son de ese dominio */
  function comparar(caso, res) {
    var e = caso.espera;
    var m = A.conversacion.contexto();
    var est = A.buscador.estado;
    var titulos;
    if (e.fuente && e.fuente !== res.fuente) return false;
    if (e.id && e.id !== res.id) return false;
    if (e.tipo && e.tipo !== res.tipo) return false;
    if ('dominio' in e && e.dominio !== m.dominioActivo) return false;
    if ('fijado' in e && e.fijado !== m.dominioFijado) return false;
    if ('aviso' in e && e.aviso !== !!res.avisoGuia) return false;
    if ('guia' in e && e.guia !== res.guia.length > 0) return false;
    if ('opciones' in e && e.opciones !== !!(res.opciones && res.opciones.length)) return false;
    if (e.contiene && textoDe(res).indexOf(e.contiene) === -1) return false;
    if (e.sugerenciasDe) {
      titulos = {};
      est.conocimiento.forEach(function (x) { titulos[x.entrada.titulo] = A.buscador.dominiosDe(x.entrada); });
      if (!res.sugerencias.length || res.sugerencias.some(function (t) { return (titulos[t] || []).indexOf(e.sugerenciasDe) === -1; })) return false;
    }
    return true;
  }

  function estadoMemoria() {
    var m = A.conversacion.contexto();
    return (m.dominioActivo || '—') + (m.dominioFijado ? ' (fijado)' : '');
  }

  function probarRotacion() {
    var pool = Object.keys(A.buscador.estado.preguntas).filter(function (id) {
      return A.buscador.estado.preguntas[id].visible_en_ventanilla;
    });
    var previas = [];
    var ok = true;
    var vueltas = 25;
    var i, elegidas;
    for (i = 0; i < vueltas; i++) {
      elegidas = A.rotacion.elegir(pool, previas, A.config.PREGUNTAS_VENTANILLA);
      if (elegidas.length !== Math.min(A.config.PREGUNTAS_VENTANILLA, pool.length)) ok = false;
      if (elegidas.some(function (id, k) { return elegidas.indexOf(id) !== k; })) ok = false; // repetida
      if (pool.length >= 2 * A.config.PREGUNTAS_VENTANILLA &&
          elegidas.some(function (id) { return previas.indexOf(id) !== -1; })) ok = false;   // repite las de antes
      if (elegidas.some(function (id) { return !A.buscador.estado.preguntas[id].visible_en_ventanilla; })) ok = false;
      previas = elegidas;
    }
    return { ok: ok, detalle: vueltas + ' aperturas, ' + pool.length + ' preguntas visibles; última: ' + previas.join(', ') };
  }

  var validacion = A.buscador.preparar();
  var casos = window.CASOS_ASISTENTE || [];
  var filas = [];

  casos.reduce(function (cadena, caso, i) {
    return cadena.then(function () {
      if (caso.reiniciar) A.conversacion.reiniciar();
      if (caso.antes) caso.antes(A); // p. ej. simular que se tocó "No" en la oferta de guía
      return A.responder(caso.pregunta, null, { registrar: false }).then(function (res) {
        filas.push({ n: i + 1, grupo: caso.grupo, pregunta: caso.pregunta, respuesta: textoDe(res), fuente: res.fuente,
          tipo: res.tipo, id: res.id, confianza: res.confianza, dominio: estadoMemoria(), espera: caso.espera,
          paso: comparar(caso, res) });
      });
    });
  }, (A.conversacion.reiniciar(), Promise.resolve())).then(function () {
    var rot = probarRotacion();
    var pasan = filas.filter(function (f) { return f.paso; }).length;
    var tabla = document.createElement('table');
    var cab = document.createElement('tr');
    ['#', 'Grupo', 'Pregunta', 'Respuesta', 'Fuente', 'Tipo / id', 'Confianza', 'Dominio después', 'Esperado', 'Resultado'].forEach(function (t) {
      var th = document.createElement('th'); th.textContent = t; cab.appendChild(th);
    });
    tabla.appendChild(cab);
    filas.forEach(function (f) {
      var tr = document.createElement('tr');
      celda(tr, String(f.n));
      celda(tr, f.grupo);
      celda(tr, f.pregunta);
      celda(tr, f.respuesta, 'larga');
      celda(tr, f.fuente);
      celda(tr, f.tipo + (f.id ? ' · ' + f.id : ''));
      celda(tr, f.confianza == null ? '' : String(f.confianza));
      celda(tr, f.dominio);
      celda(tr, JSON.stringify(f.espera));
      celda(tr, f.paso ? 'PASA' : 'FALLA', f.paso ? 'pasa' : 'falla');
      tabla.appendChild(tr);
    });
    salida.appendChild(tabla);
    resumen.textContent = 'Casos: ' + pasan + ' de ' + filas.length + ' pasan · Rotación: ' + (rot.ok ? 'PASA' : 'FALLA') +
      ' (' + rot.detalle + ') · Validación: ' + validacion.errores.length + ' errores, ' + validacion.avisos.length + ' avisos';
    window.RESULTADOS_ASISTENTE = { filas: filas, rotacion: rot, validacion: validacion, pasan: pasan, total: filas.length };
    validacion.errores.concat(validacion.avisos).forEach(function (t) {
      var li = document.createElement('li'); li.textContent = t; document.getElementById('validacion').appendChild(li);
    });
  });
})();
