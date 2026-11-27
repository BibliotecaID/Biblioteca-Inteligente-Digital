/* =====================================================================================================
   INTERFAZ · PANEL DE PROPIEDADES
   Muestra lo editable de la pieza seleccionada (lo declara su familia con editables()), sus mediciones
   en vivo (lecturas()) y acciones. Tipos de campo: select · check · rango · numero · valor (acepta
   "4.7k", "100n"…) · resistencia (valor + bandas de color que se actualizan en ambos sentidos).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, C = LAB.circuito, U = LAB.util;
  var seccion, actualId = null, propio = false;

  function campoHTML(pz, d, c, i) {
    var v = pz.props[c.clave], id = 'lab-campo-' + i;
    switch (c.tipo) {
      case 'select':
        return '<div class="lab-campo"><label for="' + id + '">' + U.esc(c.etiqueta) + '</label><select id="' + id + '" data-i="' + i + '">' +
          c.opciones.map(function (o) { return '<option value="' + U.esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + U.esc(o[1]) + '</option>'; }).join('') + '</select></div>';
      case 'check':
        return '<div class="lab-campo"><label class="lab-check"><input type="checkbox" data-i="' + i + '"' + (v && +v !== 0 ? ' checked' : '') + '> ' + U.esc(c.etiqueta) + '</label></div>';
      case 'rango':
        return '<div class="lab-campo"><label for="' + id + '">' + U.esc(c.etiqueta) + '</label><div class="lab-rango"><input id="' + id + '" type="range" data-i="' + i + '" min="' + c.min + '" max="' + c.max + '" step="' + (c.paso || 1) + '" value="' + v + '">' +
          '<output data-salida="' + i + '">' + fmt(v, c) + '</output></div></div>';
      case 'numero':
        return '<div class="lab-campo"><label for="' + id + '">' + U.esc(c.etiqueta) + (c.unidad ? ' (' + c.unidad + ')' : '') + '</label><input id="' + id + '" type="number" inputmode="decimal" data-i="' + i + '" min="' + c.min + '" max="' + c.max + '" step="' + (c.paso || 'any') + '" value="' + v + '"' + (c.soloLectura ? ' disabled' : '') + '></div>';
      case 'valor':
        return '<div class="lab-campo"><label for="' + id + '">' + U.esc(c.etiqueta) + '</label><input id="' + id + '" type="text" inputmode="decimal" spellcheck="false" data-i="' + i + '" value="' + U.esc(U.si(v, c.unidad, 4).replace(' ', '')) + '"><span class="lab-campo-error" hidden data-error="' + i + '">' + LAB.t('ui.valorInvalido') + '</span></div>';
      case 'resistencia': {
        var bandas = LAB.colores.bandas(pz.props.ohms, +pz.props.bandas || 4, +pz.props.tol || 5, +pz.props.ppm || 100), n = bandas.length;
        var opcColor = function (k, sel, permitidas) {
          return permitidas.map(function (cid) { return '<option value="' + cid + '"' + (cid === sel ? ' selected' : '') + '>' + LAB.colores.nombre[cid] + '</option>'; }).join('');
        };
        var dig = ['negro', 'cafe', 'rojo', 'naranja', 'amarillo', 'verde', 'azul', 'violeta', 'gris', 'blanco'];
        var mult = dig.concat(['oro', 'plata']), tol = ['cafe', 'rojo', 'verde', 'azul', 'violeta', 'gris', 'oro', 'plata', 'ninguno'], ppm = ['cafe', 'rojo', 'naranja', 'amarillo', 'azul', 'violeta'];
        var nd = n === 4 ? 2 : 3, sel = '';
        for (var b = 0; b < n; b++) {
          var permit = b < nd ? dig : b === nd ? mult : b === nd + 1 ? tol : ppm;
          var hex = LAB.colores.porId[bandas[b]] ? LAB.colores.porId[bandas[b]].hex : 'transparent';
          sel += '<select data-banda="' + b + '" style="--b:' + hex + '" aria-label="Banda ' + (b + 1) + '">' + opcColor(b, bandas[b], permit) + '</select>';
        }
        return '<div class="lab-campo"><label for="lab-ohms">' + LAB.t('ui.resistencia') + '</label><input id="lab-ohms" type="text" inputmode="decimal" spellcheck="false" data-ohms value="' + U.esc(U.si(pz.props.ohms, 'Ω', 4).replace(' ', '')) + '">' +
          '<span class="lab-campo-error" hidden data-error="ohms">' + LAB.t('ui.valorInvalido') + '</span></div>' +
          '<div class="lab-campo"><span>' + LAB.t('ui.bandas') + '</span><div class="lab-bandas" style="--n:' + n + '">' + sel + '</div></div>' +
          '<div class="lab-campo"><label for="lab-nbandas">' + LAB.t('ui.numBandas') + '</label><select id="lab-nbandas" data-nbandas><option value="4"' + (n === 4 ? ' selected' : '') + '>4 bandas</option><option value="5"' + (n === 5 ? ' selected' : '') + '>5 bandas</option><option value="6"' + (n === 6 ? ' selected' : '') + '>6 bandas</option></select></div>';
      }
      case 'codigo': {   // código propio de una placa: resumen y botón para abrir el editor
        var cod = pz.props.codigo || '', nl = cod ? cod.split('\n').length : 0;
        var txt = !cod ? LAB.t('ed.estadoVacio') : LAB.t(pz.props.programa === 'codigo' ? 'ed.estadoCargado' : 'ed.estadoGuardado', { n: nl });
        var nEE = Object.keys(pz.props.eeprom || {}).length;
        return '<div class="lab-campo lab-campo-codigo"><span>' + U.esc(c.etiqueta) + '</span><p>' + U.esc(txt) + '</p>' +
          '<button type="button" class="lab-btn" data-editor><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-codigo"/></svg>' + LAB.t(cod ? 'ed.editar' : 'ed.escribir') + '</button>' +
          (nEE ? '<p>' + LAB.t('ed.eeprom', { n: nEE }) + '</p><button type="button" class="lab-btn" data-borrar-eeprom><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-borrar"/></svg>' + LAB.t('ed.borrarEeprom') + '</button>' : '') +
          '</div>';
      }
    }
    return '';
  }
  function fmt(v, c) { return (c.paso && c.paso < 1 ? (+v).toFixed(String(c.paso).split('.')[1].length) : Math.round(v)) + (c.unidad ? ' ' + c.unidad : ''); }

  function lecturasHTML(pz, d) {
    var f = d._fam;
    if (!f.lecturas) return '';
    var l = [];
    try { l = f.lecturas(pz, d, LAB.sim.ctxPieza(pz)) || []; } catch (e) { l = []; }
    if (!l.length) return '';
    return l.map(function (x) { return '<dt>' + U.esc(x[0]) + '</dt><dd>' + U.esc(x[1]) + '</dd>'; }).join('');
  }

  function render() {
    var sel = C.seleccion.map(C.obj).filter(Boolean);
    if (!sel.length) { seccion.innerHTML = vacio(); actualId = null; return; }
    if (sel.length > 1) {
      actualId = null;
      seccion.innerHTML = '<h2>' + LAB.t('ui.variosSeleccionados', { n: sel.length }) + '</h2><p>' + LAB.t('ui.variosAyuda') + '</p>' + botones(true);
      return;
    }
    var o = sel[0];
    actualId = o.id;
    if (!o.tipo) { seccion.innerHTML = cableHTML(o); return; }
    var d = C.def(o), f = d._fam, campos = f.editables ? f.editables(o, d) || [] : [];
    seccion._campos = campos;
    var cat = LAB.config.categorias.filter(function (c) { return c.id === d.categoria; })[0];
    var lect = lecturasHTML(o, d);
    var aj = (f.ajuste && (!f.ajuste.soloSi || f.ajuste.soloSi(d))) || (d.modulo && d.modulo.ajuste);
    seccion.innerHTML =
      '<h2>' + U.esc(d.nombre) + '</h2>' +
      '<p>' + U.esc(d.desc || (cat ? cat.nombre : '')) + '</p>' +
      (campos.length ? '<div class="lab-campos">' + campos.map(function (c, i) { return campoHTML(o, d, c, i); }).join('') + '</div>' : '') +
      (aj ? '<p>' + LAB.t('ui.ajusteSim', { que: U.esc((aj.etiqueta || '').toLowerCase()) }) + '</p>' : '') +
      '<h3>' + LAB.t('ui.mediciones') + '</h3>' +
      (lect ? '<dl class="lab-lecturas" data-lecturas>' + lect + '</dl>' : '<p>' + LAB.t('ui.sinMediciones') + '</p>') +
      botones(false, d);
  }

  function botones(varios, d) {
    return '<div class="lab-fila-botones">' +
      (d ? '<button type="button" class="lab-btn lab-btn-primario" data-ficha="' + d.id + '"><svg class="lab-icono"><use href="#lab-i-libro"/></svg>' + LAB.t('ui.comoFunciona') + '</button>' : '') +
      (varios ? '' : '<button type="button" class="lab-btn" data-accion="rotar"><svg class="lab-icono"><use href="#lab-i-rotar"/></svg>' + LAB.t('ui.rotar') + '</button>') +
      '<button type="button" class="lab-btn" data-accion="duplicar"><svg class="lab-icono"><use href="#lab-i-duplicar"/></svg>' + LAB.t('ui.duplicar') + '</button>' +
      '<button type="button" class="lab-btn" data-accion="borrar"><svg class="lab-icono"><use href="#lab-i-borrar"/></svg>' + LAB.t('ui.borrar') + '</button></div>';
  }

  function cableHTML(c) {
    var a = C.posExtremo(c.a), b = C.posExtremo(c.b), largo = Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 0.254);
    return '<h2>' + LAB.t('ui.cable') + '</h2><p>' + LAB.t('ui.cableAyuda') + '</p>' +
      '<div class="lab-campos"><div class="lab-campo"><span>' + LAB.t('ui.colorCable') + '</span><div class="lab-colores" style="padding:0">' +
      LAB.config.coloresCable.map(function (k) { return '<button type="button" data-color="' + k.hex + '" style="background:' + k.hex + '" aria-pressed="' + (k.hex === c.color) + '" aria-label="' + LAB.t('color.' + k.id) + '" title="' + LAB.t('color.' + k.id) + '"></button>'; }).join('') +
      '</div></div></div><h3>' + LAB.t('ui.mediciones') + '</h3><dl class="lab-lecturas"><dt>' + LAB.t('ui.largo') + '</dt><dd>≈ ' + largo + ' mm</dd><dt>' + LAB.t('ui.dobleces') + '</dt><dd>' + (c.puntos || []).length + '</dd></dl>' +
      '<div class="lab-fila-botones"><button type="button" class="lab-btn" data-accion="borrar"><svg class="lab-icono"><use href="#lab-i-borrar"/></svg>' + LAB.t('ui.borrar') + '</button></div>';
  }

  function vacio() {
    var n = C.piezas.length;
    return '<h2>' + LAB.t('ui.sinSeleccion') + '</h2><p>' + LAB.t('ui.sinSeleccionAyuda') + '</p>' +
      '<h3>' + LAB.t('ui.circuito') + '</h3><dl class="lab-lecturas"><dt>' + LAB.t('ui.piezas') + '</dt><dd>' + n + '</dd><dt>' + LAB.t('ui.cables') + '</dt><dd>' + C.cables.length + '</dd></dl>' +
      '<h3>' + LAB.t('ui.atajos') + '</h3><dl class="lab-lecturas">' +
      [['R', 'ui.atajoRotar'], ['Supr', 'ui.atajoBorrar'], ['Ctrl Z / Ctrl Y', 'ui.atajoDeshacer'], ['Ctrl C / Ctrl V', 'ui.atajoCopiar'], ['Ctrl D', 'ui.atajoDuplicar'], ['Esc', 'ui.atajoEsc'], ['Rueda / pellizco', 'ui.atajoZoom'], ['Espacio + arrastrar', 'ui.atajoPan']]
        .map(function (a) { return '<dt>' + U.esc(a[0]) + '</dt><dd>' + LAB.t(a[1]) + '</dd>'; }).join('') + '</dl>';
  }

  function aplicar(pz, clave, valor, confirmar, campo) {
    C.prop(pz, clave, valor);
    if (campo && campo.alCambiar) campo.alCambiar(pz);
    propio = true;
    if (confirmar) C.confirmar(LAB.sim.activo ? 'ajuste' : 'prop');
    else LAB.emit('doc', { tipo: 'ajuste' });
    propio = false;
    LAB.lienzo.render();
  }

  function alCambiar(ev, vivo) {
    var pz = C.obj(actualId); if (!pz || !pz.tipo) return;
    var t = ev.target, campos = seccion._campos || [];
    if (t.hasAttribute('data-ohms')) {
      var v = U.leerValor(t.value);
      var err = seccion.querySelector('[data-error="ohms"]');
      if (!(v > 0) || v > 1e10) { t.setAttribute('aria-invalid', 'true'); err.hidden = false; return; }
      t.removeAttribute('aria-invalid'); err.hidden = true;
      if (vivo) return;
      aplicar(pz, 'ohms', v, true); render(); return;
    }
    if (t.hasAttribute('data-nbandas')) { aplicar(pz, 'bandas', +t.value, true); render(); return; }
    if (t.hasAttribute('data-banda')) {
      var sels = seccion.querySelectorAll('[data-banda]'), b = Array.prototype.map.call(sels, function (s) { return s.value; });
      var r = LAB.colores.valor(b);
      C.prop(pz, 'tol', r.tol); if (r.ppm) C.prop(pz, 'ppm', r.ppm);
      aplicar(pz, 'ohms', Math.max(r.ohms, 0.01), true); render(); return;
    }
    var i = t.getAttribute('data-i'); if (i == null) return;
    var c = campos[+i]; if (!c) return;
    var valor;
    if (c.tipo === 'check') valor = c.numero ? (t.checked ? 1 : 0) : t.checked;
    else if (c.tipo === 'select') valor = c.numero ? +t.value : t.value;
    else if (c.tipo === 'rango' || c.tipo === 'numero') {
      valor = parseFloat(t.value); if (isNaN(valor)) return;
      if (c.min != null) valor = Math.max(c.min, valor);
      if (c.max != null) valor = Math.min(c.max, valor);
      var o = seccion.querySelector('[data-salida="' + i + '"]'); if (o) o.textContent = fmt(valor, c);
    } else if (c.tipo === 'valor') {
      valor = U.leerValor(t.value);
      var e = seccion.querySelector('[data-error="' + i + '"]');
      if (!(valor > 0)) { t.setAttribute('aria-invalid', 'true'); e.hidden = false; return; }
      t.removeAttribute('aria-invalid'); e.hidden = true;
      if (vivo) return;
    }
    aplicar(pz, c.clave, valor, !vivo, c);
    if (!vivo && (c.tipo === 'select' || c.tipo === 'check')) render();
  }

  var refrescarLecturas = function () {
    var pz = actualId && C.obj(actualId);
    var dl = seccion.querySelector('[data-lecturas]');
    if (!pz || !pz.tipo || !dl) return;
    var h = lecturasHTML(pz, C.def(pz));
    if (dl.innerHTML !== h) dl.innerHTML = h;
  };
  var ultimo = 0;

  LAB.ui = LAB.ui || {};
  LAB.ui.propiedades = {
    iniciar: function (raiz) {
      seccion = raiz.querySelector('[data-seccion="propiedades"]');
      seccion.addEventListener('change', function (ev) { alCambiar(ev, false); });
      seccion.addEventListener('input', function (ev) { if (ev.target.type === 'range') alCambiar(ev, true); else if (ev.target.type === 'text') alCambiar(ev, true); });
      seccion.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.target.blur(); });
      seccion.addEventListener('click', function (ev) {
        var f = ev.target.closest('[data-ficha]'); if (f) { LAB.ui.ficha.abrir(f.getAttribute('data-ficha')); return; }
        if (ev.target.closest('[data-editor]') && actualId && LAB.ui.editor) { LAB.ui.editor.abrir(actualId); return; }
        if (ev.target.closest('[data-borrar-eeprom]') && actualId) {
          if (LAB.sim.activo) { LAB.ui.toast(LAB.t('ui.detenerParaEditar')); return; }
          var pe = C.obj(actualId); C.prop(pe, 'eeprom', {}); C.confirmar('prop'); LAB.ui.toast(LAB.t('ed.eepromBorrada')); return;
        }
        var col = ev.target.closest('[data-color]');
        if (col) { LAB.lienzo.colorCable = col.getAttribute('data-color'); render(); }
      });
      LAB.on('seleccion', function () {
        render();
        if (C.seleccion.length && !LAB.ui.quedarseEnPestana && LAB.ui.pestana !== 'propiedades' && LAB.ui.pestana !== 'leccion') LAB.ui.mostrarPestana('propiedades');
      });
      LAB.on('doc', function (e) {
        if (propio) return;
        if (e && e.tipo === 'ajuste' || e && e.tipo === 'interaccion') { refrescarLecturas(); var pz = actualId && C.obj(actualId); if (pz) { var r = seccion.querySelector('input[type=range]'); if (r && document.activeElement !== r) render(); } return; }
        render();
      });
      LAB.on('propsVivas', function (pz) { if (pz.id === actualId) { var r = seccion.querySelector('input[type=range]'); if (r) render(); } });
      LAB.on('sim', function () { var t = Date.now(); if (t - ultimo > 300) { ultimo = t; refrescarLecturas(); } });
      render();
    },
    render: render
  };
})(window);
