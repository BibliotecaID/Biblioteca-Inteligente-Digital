/* =====================================================================================================
   INTERFAZ · BIBLIOTECA DE COMPONENTES (buscador, categorías, vista previa diferida, arrastrar y soltar)
   - Las vistas previas se dibujan solo cuando el elemento entra en pantalla (IntersectionObserver).
   - Clic o Enter: agrega la pieza al centro del lienzo. Arrastrar: la suelta donde caiga.
   - Clic derecho: abre su ficha "¿Cómo funciona?".
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, U = LAB.util;
  var raiz, lista, buscador, filtros, conteo, observador, filtro = 'todo';
  var NS = 'http://www.w3.org/2000/svg';

  /** Vista previa en miniatura de una entrada del catálogo. */
  function vistaPrevia(d, margen) {
    var pz = { id: 'vista', tipo: d.id, x: 0, y: 0, rot: 0, props: U.mezclar({}, d._fam.propsBase || {}, U.clonar(d.props)), _v: 1 };
    var c = d._fam.caja ? d._fam.caja(pz, d) : { x: 0, y: 0, w: 20, h: 20 }, m = margen == null ? 6 : margen;
    return '<svg xmlns="' + NS + '" viewBox="' + (c.x - m) + ' ' + (c.y - m) + ' ' + (c.w + 2 * m) + ' ' + (c.h + 2 * m) + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + d._fam.dibujar(pz, d) + '</svg>';
  }
  LAB.vistaPrevia = vistaPrevia;

  function textoBusqueda(d) {
    if (!d._busca) d._busca = U.normal([d.nombre, d.id, d.sub, d.desc, (d.etiquetas || []).join(' '), d.marca].join(' '));
    return d._busca;
  }

  function coincide(d, palabras) {
    var t = textoBusqueda(d);
    return palabras.every(function (p) { return t.indexOf(p) >= 0; });
  }

  function htmlItem(d) {
    return '<button type="button" class="lab-item" data-tipo="' + d.id + '" title="' + U.esc(d.nombre) + '">' +
      '<span class="lab-item-vista" data-vista="' + d.id + '"></span>' +
      '<span><span class="lab-item-nombre">' + U.esc(d.nombre) + '</span>' + (d.desc ? '<span class="lab-item-desc">' + U.esc(d.desc) + '</span>' : '') + '</span></button>';
  }

  function render() {
    var texto = U.normal(buscador.value.trim()), palabras = texto ? texto.split(/\s+/) : [];
    var lec = LAB.lecciones.motor && LAB.lecciones.motor.actual;
    var todas = LAB.catalogo.filter(function (d) {
      if (!d._fam) d._fam = LAB.familias[d.familia];
      if (!d._fam) return false;
      if (filtro === 'destacados' && !d.destacado) return false;
      if (filtro === 'leccion' && !(lec && lec.componentes.indexOf(d.id) >= 0)) return false;
      return !palabras.length || coincide(d, palabras);
    });
    var html = '';
    if (!todas.length) {
      html = '<p class="lab-sin-resultados">' + LAB.t('ui.sinResultados', { q: U.esc(buscador.value) }) + '</p>';
    } else if (palabras.length || filtro !== 'todo') {
      // resultados planos: primero los que empiezan con lo buscado
      todas.sort(function (a, b) {
        var pa = U.normal(a.nombre).indexOf(palabras[0] || '') === 0 ? 0 : 1, pb = U.normal(b.nombre).indexOf(palabras[0] || '') === 0 ? 0 : 1;
        return pa - pb || (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0);
      });
      html = todas.map(htmlItem).join('');
    } else {
      LAB.config.categorias.forEach(function (cat, i) {
        var deCat = todas.filter(function (d) { return d.categoria === cat.id; });
        if (!deCat.length) return;
        var abierta = i < 2;
        html += '<details class="lab-grupo"' + (abierta ? ' open' : '') + '><summary><svg class="lab-icono"><use href="#lab-i-flecha"/></svg><span>' + U.esc(cat.nombre) + '</span><span>' + deCat.length + '</span></summary>';
        var sub = null;
        deCat.sort(function (a, b) { return (a.sub || '').localeCompare(b.sub || ''); }).forEach(function (d) {
          if (d.sub && d.sub !== sub) { sub = d.sub; html += '<div class="lab-subgrupo">' + U.esc(sub) + '</div>'; }
          html += htmlItem(d);
        });
        html += '</details>';
      });
    }
    lista.innerHTML = html;
    conteo.textContent = LAB.t('ui.conteo', { n: todas.length, total: LAB.catalogo.length });
    observar();
  }

  function observar() {
    if (observador) observador.disconnect();
    var nodos = lista.querySelectorAll('[data-vista]');
    if (!('IntersectionObserver' in w)) { Array.prototype.forEach.call(nodos, pintar); return; }
    observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) { pintar(e.target); observador.unobserve(e.target); } });
    }, { root: lista, rootMargin: '120px' });
    Array.prototype.forEach.call(nodos, function (n) { observador.observe(n); });
  }
  function pintar(nodo) {
    if (nodo._listo) return;
    nodo._listo = true;
    var d = LAB.def(nodo.getAttribute('data-vista'));
    try { nodo.innerHTML = vistaPrevia(d); } catch (e) { console.error('[lab] vista previa', d.id, e); }
  }

  function renderFiltros() {
    var lec = LAB.lecciones.motor && LAB.lecciones.motor.actual;
    var l = [['todo', LAB.t('ui.filtroTodo')], ['destacados', LAB.t('ui.filtroDestacados')]];
    if (lec) l.push(['leccion', LAB.t('ui.filtroLeccion')]);
    if (filtro === 'leccion' && !lec) filtro = 'todo';
    filtros.innerHTML = l.map(function (f) { return '<button type="button" class="lab-chip" data-filtro="' + f[0] + '" aria-pressed="' + (filtro === f[0]) + '">' + f[1] + '</button>'; }).join('');
  }

  /* ------------------------------------------ arrastrar y soltar ---------------------------------- */
  function iniciarArrastre() {
    var tipo = null, x0 = 0, y0 = 0, fantasma = null, movido = false, idp = null;
    lista.addEventListener('pointerdown', function (ev) {
      var it = ev.target.closest('.lab-item'); if (!it || ev.button !== 0) return;
      tipo = it.getAttribute('data-tipo'); x0 = ev.clientX; y0 = ev.clientY; movido = false; idp = ev.pointerId;
    });
    w.addEventListener('pointermove', function (ev) {
      if (!tipo || ev.pointerId !== idp) return;
      if (!movido && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) {
        // en pantallas táctiles, un movimiento vertical es desplazar la lista, no arrastrar
        if (ev.pointerType === 'touch' && Math.abs(ev.clientY - y0) > Math.abs(ev.clientX - x0)) { tipo = null; return; }
        movido = true;
        fantasma = document.createElement('div');
        fantasma.className = 'lab-fantasma';
        fantasma.textContent = LAB.def(tipo).nombre;
        raiz.appendChild(fantasma);
        if (raiz.getAttribute('data-hoja') === 'biblioteca') LAB.ui.mostrarHoja('');
      }
      if (fantasma) fantasma.style.transform = 'translate(' + (ev.clientX + 12) + 'px,' + (ev.clientY + 12) + 'px)';
    });
    w.addEventListener('pointerup', function (ev) {
      if (!tipo || ev.pointerId !== idp) { tipo = null; return; }
      var t = tipo; tipo = null;
      if (fantasma) { fantasma.remove(); fantasma = null; }
      if (!movido) return;   // el clic lo atiende "click"
      var esc = raiz.querySelector('.lab-escena').getBoundingClientRect();
      if (ev.clientX >= esc.left && ev.clientX <= esc.right && ev.clientY >= esc.top && ev.clientY <= esc.bottom) agregar(t, ev.clientX, ev.clientY);
    });
    lista.addEventListener('click', function (ev) {
      var it = ev.target.closest('.lab-item'); if (!it || movido) { movido = false; return; }
      agregar(it.getAttribute('data-tipo'));
      if (raiz.getAttribute('data-hoja') === 'biblioteca') LAB.ui.mostrarHoja('');
    });
    lista.addEventListener('contextmenu', function (ev) {
      var it = ev.target.closest('.lab-item'); if (!it) return;
      ev.preventDefault();
      LAB.ui.ficha.abrir(it.getAttribute('data-tipo'));
    });
  }

  function agregar(tipo, x, y) {
    if (LAB.sim.activo) { LAB.ui.toast(LAB.t('ui.detenerParaEditar')); return; }
    var pz = LAB.lienzo.soltar(tipo, x, y, LAB.propsLeccion ? LAB.propsLeccion(tipo) : null);
    if (pz) LAB.ui.toast(LAB.t('ui.agregado', { nombre: LAB.def(tipo).nombre }));
  }

  LAB.ui = LAB.ui || {};
  LAB.ui.biblioteca = {
    iniciar: function (r) {
      raiz = r;
      lista = raiz.querySelector('.lab-lista');
      buscador = raiz.querySelector('.lab-buscador');
      filtros = raiz.querySelector('.lab-filtros');
      conteo = raiz.querySelector('.lab-conteo');
      buscador.addEventListener('input', U.retrasar(render, 120));
      buscador.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { var p = lista.querySelector('.lab-item'); if (p) { agregar(p.getAttribute('data-tipo')); } }
        if (ev.key === 'Escape') { buscador.value = ''; render(); }
      });
      filtros.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-filtro]'); if (!b) return;
        filtro = b.getAttribute('data-filtro'); renderFiltros(); render();
      });
      iniciarArrastre();
      LAB.on('leccion', function () { renderFiltros(); if (filtro === 'leccion' || LAB.lecciones.motor.actual) { filtro = LAB.lecciones.motor.actual ? 'leccion' : 'todo'; renderFiltros(); } render(); });
      renderFiltros();
      render();
    },
    render: render,
    buscar: function (txt) { buscador.value = txt; render(); }
  };
})(window);
