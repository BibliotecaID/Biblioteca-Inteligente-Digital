/* Ventanilla flotante del asistente (esquina inferior derecha, ícono de avión).
   Usa el botón que ya estaba reservado en index.html (#chatbot-fab, flag CHATBOT de js/core/config.js).
   - Al abrir: carga los datos (la primera vez), muestra 3 preguntas base que rotan y enfoca la caja de texto.
   - Cada respuesta: explicación + recomendación del lugar. "¿Quieres que te guíe hasta ahí?" (Sí → guiarA()) solo
     cuando responder() lo manda (no se repite en cada mensaje); el aviso único de la guía; los botones de
     "¿te refieres a…?" cuando una palabra es ambigua. El Sí/No se anota en la memoria de la visita.
   - Teclado nativo del dispositivo (un <input> normal). Tab, Esc y lectores de pantalla.
   Solo llama a BID.asistente.responder() y a BID.asistente.guiarA(): no conoce al buscador.
   Todos los textos salen de asistente/datos/textos.js (los del botón, antes de cargar, del atributo aria). */
(function () {
  'use strict';

  var BID = window.BID;
  var A = BID.asistente;
  var fab = document.getElementById('chatbot-fab');
  var raiz, registro, sugeridas, campo, form, cargando = false, abierta = false, bienvenida = false;
  var SVG = 'http://www.w3.org/2000/svg';

  if (!fab || !BID.config || !BID.config.CHATBOT) return;

  function I() { return ((window.BID_DATA.asistente || {}).textos || {}).interfaz || {}; }
  function R() { return ((window.BID_DATA.asistente || {}).textos || {}).respuestas || {}; }
  function el(tag, props, hijos) { return BID.util.el(tag, props, hijos); }

  /* Ícono de avión dibujado aquí (SVG en línea; sin archivos externos). Toma el color del texto. */
  function iconoAvion() {
    var svg = document.createElementNS(SVG, 'svg');
    var path = document.createElementNS(SVG, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'ventanilla-fab__icono');
    path.setAttribute('d', 'M12 2.5c.8 0 1.5.7 1.5 1.5v5.2l7.5 4.3v2l-7.5-2.2v4.9l2.2 1.6v1.7L12 20.6l-3.7.9v-1.7l2.2-1.6v-4.9L3 15.5v-2l7.5-4.3V4c0-.8.7-1.5 1.5-1.5z');
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }

  /* --- Marcado (se crea una vez, después de cargar los textos) -------------------------------------- */
  function construir() {
    var t = I();
    var cerrar = el('button', { 'class': 'ventanilla__cerrar', 'type': 'button', 'aria-label': t.cerrar });
    var enviar = el('button', { 'class': 'ventanilla__enviar', 'type': 'submit', 'aria-label': t.enviar });

    registro = el('div', { 'class': 'ventanilla__registro', 'role': 'log', 'aria-live': 'polite',
      'aria-label': t.registroConversacion, 'tabindex': '0' });
    sugeridas = el('div', { 'class': 'ventanilla__sugeridas' });
    campo = el('input', { 'class': 'ventanilla__campo', 'id': 'ventanilla-campo', 'type': 'text', 'maxlength': '200',
      'autocomplete': 'off', 'enterkeyhint': 'send', 'placeholder': t.placeholder });
    form = el('form', { 'class': 'ventanilla__form', 'novalidate': true }, [
      el('label', { 'class': 'sr-only', 'for': 'ventanilla-campo', 'text': t.campo }), campo, enviar
    ]);

    raiz = el('section', { 'class': 'ventanilla', 'id': 'ventanilla', 'role': 'dialog', 'aria-modal': 'false',
      'aria-labelledby': 'ventanilla-titulo' }, [
      el('header', { 'class': 'ventanilla__cabeza' }, [
        el('div', null, [
          el('h2', { 'class': 'ventanilla__titulo', 'id': 'ventanilla-titulo', 'text': t.titulo }),
          el('p', { 'class': 'ventanilla__subtitulo', 'text': t.subtitulo })
        ]),
        cerrar
      ]),
      registro,
      sugeridas,
      form
    ]);
    raiz.inert = true;
    document.body.appendChild(raiz);
    fab.setAttribute('aria-controls', 'ventanilla');

    cerrar.addEventListener('click', function () { cerrarVentanilla(true); });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      preguntar(campo.value);
    });
    /* Esc cierra la ventanilla (y no llega al recorrido, donde Esc cerraría el edificio abierto) */
    raiz.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.stopPropagation(); cerrarVentanilla(true); }
    });
  }

  /* --- Preguntas sugeridas (rotan cada vez que se abre) ------------------------------------------- */
  function pintarSugeridas() {
    var lista = A.rotacion.siguientes();
    sugeridas.textContent = '';
    if (!lista.length) { sugeridas.hidden = true; return; }
    sugeridas.hidden = false;
    sugeridas.appendChild(el('p', { 'class': 'ventanilla__sugeridas-titulo', 'id': 'ventanilla-sugeridas', 'text': I().sugeridasTitulo }));
    sugeridas.appendChild(el('ul', { 'class': 'ventanilla__lista', 'aria-labelledby': 'ventanilla-sugeridas' },
      lista.map(function (pb) {
        var b = el('button', { 'class': 'ventanilla__sugerida', 'type': 'button', 'text': pb.pregunta_visible });
        b.addEventListener('click', function () { preguntar(pb.pregunta_visible); });
        return el('li', null, [b]);
      })));
  }

  /* --- Mensajes ------------------------------------------------------------------------------------------ */
  function bajar() { registro.scrollTop = registro.scrollHeight; }

  function mensajeTu(texto) {
    registro.appendChild(el('div', { 'class': 'vmsg vmsg--tu' }, [
      el('span', { 'class': 'sr-only', 'text': I().tu + ': ' }),
      el('p', { 'text': texto })
    ]));
  }

  /* Cierra la ventanilla (si así está configurado) y lleva al lugar; si no se puede, lo dice. */
  function guiarHacia(id) {
    var u = A.buscador.estado.ubicaciones[id];
    if (!u) return;
    if (A.config.CERRAR_AL_GUIAR) cerrarVentanilla(false);
    A.guiarA(id).then(function (ok) {
      if (!ok) {
        registro.appendChild(el('div', { 'class': 'vmsg vmsg--asistente' }, [el('p', { 'text': A.buscador.plantilla(R().guiaNoDisponible, { lugar: u.lugar }) })]));
        bajar();
      }
    });
  }

  function botonesGuia(contenedor, ids) {
    var ubic = A.buscador.estado.ubicaciones;
    var caja = el('div', { 'class': 'vmsg__botones', 'role': 'group', 'aria-label': R().preguntaGuia });
    var botones = [];
    function terminar() { botones.forEach(function (b) { b.disabled = true; }); }

    ids.forEach(function (id) {
      var u = ubic[id];
      var b = el('button', { 'class': 'vmsg__si', 'type': 'button', 'text': ids.length > 1 ? I().si + ': ' + u.nombre : I().si });
      b.addEventListener('click', function () {
        terminar();
        A.conversacion.respuestaGuia([id], true);
        registro.appendChild(el('div', { 'class': 'vmsg vmsg--asistente' }, [el('p', { 'text': A.buscador.plantilla(R().guiando, { lugar: u.lugar }) })]));
        bajar();
        guiarHacia(id);
      });
      botones.push(b);
    });
    var no = el('button', { 'class': 'vmsg__no', 'type': 'button', 'text': I().no });
    no.addEventListener('click', function () {
      terminar();
      A.conversacion.respuestaGuia(ids, false); // ese lugar ya no se vuelve a ofrecer
      registro.appendChild(el('div', { 'class': 'vmsg vmsg--asistente' }, [el('p', { 'text': R().respuestaNo })]));
      bajar();
      campo.focus();
    });
    botones.push(no);
    botones.forEach(function (b) { caja.appendChild(b); });
    contenedor.appendChild(el('p', { 'class': 'vmsg__pregunta', 'text': R().preguntaGuia }));
    contenedor.appendChild(caja);
  }

  /* "¿Te refieres a resistencia en electrónica o en materiales aeronáuticos?": un botón por dominio. Tocar uno
     envía su texto como si el alumno lo hubiera escrito (responder() lo entiende como la aclaración). */
  function botonesAclaracion(contenedor, opciones) {
    var caja = el('div', { 'class': 'vmsg__botones', 'role': 'group', 'aria-label': I().opcionesAclaracion });
    var botones = opciones.map(function (op) {
      var b = el('button', { 'class': 'vmsg__opcion', 'type': 'button', 'text': op.etiqueta });
      b.addEventListener('click', function () {
        botones.forEach(function (x) { x.disabled = true; });
        campo.focus({ preventScroll: true });
        preguntar(op.etiqueta);
      });
      caja.appendChild(b);
      return b;
    });
    contenedor.appendChild(caja);
  }

  function mensajeAsistente(res) {
    var caja = el('div', { 'class': 'vmsg vmsg--asistente', 'data-fuente': res.fuente });
    caja.appendChild(el('span', { 'class': 'sr-only', 'text': I().asistente + ': ' }));
    res.bloques.forEach(function (b) {
      if (b.titulo) caja.appendChild(el('p', { 'class': 'vmsg__titulo', 'text': b.titulo }));
      b.parrafos.filter(Boolean).forEach(function (texto) { caja.appendChild(el('p', { 'text': texto })); });
      if (b.recomendacion) caja.appendChild(el('p', { 'class': 'vmsg__recomendacion', 'text': b.recomendacion }));
    });
    if (res.opciones && res.opciones.length) botonesAclaracion(caja, res.opciones);
    if (res.guia && res.guia.length) botonesGuia(caja, res.guia);
    if (res.avisoGuia) caja.appendChild(el('p', { 'class': 'vmsg__aviso', 'text': res.avisoGuia }));
    if (res.sugerencias && res.sugerencias.length) {
      caja.appendChild(el('p', { 'class': 'vmsg__chips-titulo', 'text': res.sugerenciasTitulo || I().tambienPuedes }));
      caja.appendChild(el('ul', { 'class': 'vmsg__chips' }, res.sugerencias.map(function (s) {
        var b = el('button', { 'class': 'vmsg__chip', 'type': 'button', 'text': s });
        b.addEventListener('click', function () { preguntar(s); });
        return el('li', null, [b]);
      })));
    }
    registro.appendChild(caja);
  }

  function preguntar(texto) {
    texto = String(texto || '').trim();
    if (!texto || !raiz) return;
    campo.value = '';
    /* En cuanto hay conversación, las preguntas sugeridas se quitan para dejar más espacio a la respuesta.
       Vuelven (otras 3) la próxima vez que se abre la ventanilla. Si se tocó una, el foco pasa a la caja. */
    if (!sugeridas.hidden) {
      if (sugeridas.contains(document.activeElement)) campo.focus({ preventScroll: true });
      sugeridas.hidden = true;
      sugeridas.textContent = '';
    }
    mensajeTu(texto);
    A.responder(texto).then(function (res) {
      mensajeAsistente(res);
      bajar();
      if (res.accion && res.accion.guiar) guiarHacia(res.accion.guiar); // escribió "sí" a la oferta de guía
    });
    bajar();
  }

  /* --- Abrir y cerrar ----------------------------------------------------------------------------------- */
  function abrir() {
    if (cargando) return;
    cargando = true;
    fab.setAttribute('aria-busy', 'true');
    A.cargar().then(function () {
      cargando = false;
      fab.removeAttribute('aria-busy');
      if (!raiz) construir();
      if (!bienvenida) {
        mensajeAsistente({ fuente: 'sistema', bloques: [{ parrafos: [R().bienvenida], recomendacion: '' }], guia: [], sugerencias: [] });
        bienvenida = true;
      }
      pintarSugeridas();
      abierta = true;
      raiz.inert = false;
      raiz.classList.add('is-open');
      fab.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('ventanilla-abierta');
      bajar();
      campo.focus({ preventScroll: true });
    }, function () {
      cargando = false; // sin datos no se abre; el error queda en la consola y se puede reintentar
      fab.removeAttribute('aria-busy');
    });
  }

  function cerrarVentanilla(devolverFoco) {
    if (!abierta) return;
    abierta = false;
    raiz.classList.remove('is-open');
    raiz.inert = true;
    fab.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('ventanilla-abierta');
    if (devolverFoco) fab.focus({ preventScroll: true });
  }

  /* El botón: ícono de avión, abre y cierra. */
  fab.textContent = '';
  fab.appendChild(iconoAvion());
  fab.classList.add('ventanilla-fab');
  fab.setAttribute('aria-expanded', 'false');
  fab.addEventListener('click', function () {
    if (abierta) cerrarVentanilla(true); else abrir();
  });
  /* Adelanta la carga en cuanto el cursor se acerca (no bloquea: scripts en segundo plano). */
  fab.addEventListener('pointerenter', function () { A.cargar(); }, { once: true });

  /* En la intro y dentro de un módulo a pantalla completa (laboratorio, guías) la ventanilla no estorba. */
  if (BID.app && BID.app.machine) {
    BID.app.machine.subscribe(function (estado) {
      if (/^INTRO_/.test(estado) || estado === 'SUBJECT_MODULE') cerrarVentanilla(false);
    });
  }

  A.ventanilla = { abrir: abrir, cerrar: cerrarVentanilla, preguntar: preguntar };
})();
