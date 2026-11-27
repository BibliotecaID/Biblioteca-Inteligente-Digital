/* =====================================================================================================
   INTERFAZ · FICHA "¿CÓMO FUNCIONA?" (diálogo)
   Pestañas: Cómo funciona · Pines (visor de pinout en placas) · Datos · Código.
   El texto largo vive en catalogo/fichas/<archivo>.js y se carga solo cuando se abre la ficha.
   Lo que no exista todavía se muestra como "Próximamente".
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, U = LAB.util;
  var dlg, tipoActual = null, pestana = 'como';

  function tabla(filas) {
    return '<table class="lab-tabla"><tbody>' + filas.map(function (f) { return '<tr><th scope="row">' + U.esc(f[0]) + '</th><td>' + U.esc(f[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
  }

  function resaltarCodigo(txt) {
    return U.esc(txt).split('\n').map(function (l) {
      var i = l.indexOf('//'), cod = i >= 0 ? l.slice(0, i) : l, com = i >= 0 ? l.slice(i) : '';
      cod = cod.replace(/(&quot;[^&]*&quot;|"[^"]*")/g, '<span class="lab-cod-txt">$1</span>')
        .replace(/\b(void|int|float|const|for|if|else|return|bool|long|unsigned|char|while|#include)\b/g, '<span class="lab-cod-pal">$1</span>')
        .replace(/\b(\d+(\.\d+)?)\b/g, '<span class="lab-cod-num">$1</span>');
      return cod + (com ? '<span class="lab-cod-com">' + com + '</span>' : '');
    }).join('\n');
  }
  LAB.resaltarCodigo = resaltarCodigo;

  function bloqueCodigo(txt) {
    return '<div class="lab-codigo"><button type="button" class="lab-btn" data-copiar>' + LAB.t('ui.copiar') + '</button><pre><code>' + resaltarCodigo(txt) + '</code></pre></div>';
  }
  LAB.bloqueCodigo = bloqueCodigo;

  function contenido(d) {
    var f = LAB.fichas[d.id] || {};
    var pines = LAB.circuito ? null : null;
    switch (pestana) {
      case 'como': {
        var h = '';
        if (f.como) h += f.como.map(function (p) { return '<p>' + U.esc(p) + '</p>'; }).join('');
        else h += '<p>' + U.esc(d.desc || '') + '</p><p>' + LAB.t('ui.fichaProximamente') + '</p>';
        if (d.uso) h += '<h3>' + LAB.t('ui.paraQueSirve') + '</h3><p>' + U.esc(d.uso) + '</p>';
        if (f.cuidado) h += '<h3>' + LAB.t('ui.cuidados') + '</h3><p>' + U.esc(f.cuidado) + '</p>';
        return h;
      }
      case 'pines': {
        var tmp = { id: 'ficha', tipo: d.id, x: 0, y: 0, rot: 0, props: U.mezclar({}, d._fam.propsBase || {}, U.clonar(d.props)), _v: 1 };
        var lista = d._fam.pines ? d._fam.pines(tmp, d) : [];
        if (d.familia === 'protoboard') return '<p>' + LAB.t('ui.pinesProtoboard') + '</p>';
        var h2 = '';
        if (d.familia === 'placa' || d.familia === 'modulo') h2 += '<div class="lab-pinout">' + LAB.vistaPrevia(d, 26) + '</div>';
        h2 += '<table class="lab-tabla"><thead><tr><th>' + LAB.t('ui.pin') + '</th><th>' + LAB.t('ui.funciones') + '</th></tr></thead><tbody>' +
          lista.map(function (p) {
            var fs = (p.f || []).map(function (x) { return '<span class="lab-etiqueta" data-f="' + U.esc(x) + '">' + U.esc(x) + '</span>'; }).join('');
            if (p.tipo && p.tipo !== 'io' && p.tipo !== 'OTRO') fs = '<span class="lab-etiqueta">' + U.esc(LAB.t('pin.' + p.tipo)) + '</span>' + fs;
            return '<tr><th scope="row">' + U.esc(p.nombre) + '</th><td>' + (fs || '—') + '</td></tr>';
          }).join('') + '</tbody></table>';
        return h2;
      }
      case 'datos': {
        var filas = (d.datos || []).slice();
        if (d.vcc && !filas.some(function (x) { return /alimentaci/i.test(x[0]); })) filas.push([LAB.t('ui.alimentacion'), d.vcc[0] + '–' + d.vcc[1] + ' V']);
        if (d.modulo) {
          if (d.modulo.vcc) filas.push([LAB.t('ui.alimentacion'), d.modulo.vcc[0] + '–' + d.modulo.vcc[1] + ' V']);
          if (d.modulo.logica) filas.push([LAB.t('ui.nivelLogico'), d.modulo.logica + ' V']);
          if (d.modulo.i) filas.push([LAB.t('ui.consumo'), U.si(d.modulo.i, 'A')]);
          if (d.modulo.bus) filas.push([LAB.t('ui.comunicacion'), d.modulo.bus.toUpperCase()]);
        }
        if (d.placa) filas.push([LAB.t('ui.nivelLogico'), d.placa.logica + ' V']);
        if (!filas.length) return '<p>' + LAB.t('ui.fichaProximamente') + '</p>';
        return tabla(filas) + '<p>' + LAB.t('ui.datosAviso') + '</p>';
      }
      case 'codigo': {
        if (f.codigo) return '<p>' + LAB.t('ui.codigoAyuda') + '</p>' + bloqueCodigo(f.codigo);
        if (d.familia === 'placa') {
          return '<p>' + LAB.t('ui.codigoPlaca') + '</p>' + Object.keys(LAB.programas).filter(function (k) { return !LAB.programas[k].propio && LAB.sim.compatible(LAB.programas[k], d); }).map(function (k) {
            return '<h3>' + U.esc(LAB.programas[k].nombre) + '</h3>' + bloqueCodigo(LAB.programas[k].codigo);
          }).join('');
        }
        return '<p>' + LAB.t('ui.fichaProximamente') + '</p>';
      }
    }
    return '';
  }

  function render() {
    var d = LAB.def(tipoActual); if (!d) return;
    var cat = LAB.config.categorias.filter(function (c) { return c.id === d.categoria; })[0];
    var pest = [['como', 'ui.fichaComo'], ['pines', 'ui.fichaPines'], ['datos', 'ui.fichaDatos'], ['codigo', 'ui.fichaCodigo']];
    dlg.innerHTML =
      '<div class="lab-ficha-cabeza"><span class="lab-item-vista">' + LAB.vistaPrevia(d) + '</span>' +
      '<div><h2 id="lab-ficha-titulo">' + U.esc(d.nombre) + '</h2><p>' + U.esc(cat ? cat.nombre : '') + (d.sub ? ' · ' + U.esc(d.sub) : '') + '</p></div>' +
      '<button type="button" class="lab-btn lab-btn-icono" data-cerrar aria-label="' + LAB.t('ui.cerrar') + '"><svg class="lab-icono"><use href="#lab-i-cerrar"/></svg></button></div>' +
      '<div class="lab-ficha-cuerpo"><div class="lab-pestanas" role="tablist">' +
      pest.map(function (p) { return '<button type="button" role="tab" data-fp="' + p[0] + '" aria-selected="' + (p[0] === pestana) + '">' + LAB.t(p[1]) + '</button>'; }).join('') +
      '</div><div data-fc>' + contenido(d) + '</div>' +
      '<div class="lab-fila-botones"><button type="button" class="lab-btn lab-btn-primario" data-agregar><svg class="lab-icono"><use href="#lab-i-nuevo"/></svg>' + LAB.t('ui.agregarCircuito') + '</button></div></div>';
  }

  LAB.ui = LAB.ui || {};
  LAB.ui.ficha = {
    iniciar: function (raiz) {
      dlg = raiz.querySelector('.lab-ficha');
      dlg.addEventListener('click', function (ev) {
        if (ev.target === dlg) { dlg.close(); return; }   // clic en el fondo
        if (ev.target.closest('[data-cerrar]')) { dlg.close(); return; }
        var p = ev.target.closest('[data-fp]'); if (p) { pestana = p.getAttribute('data-fp'); render(); return; }
        var c = ev.target.closest('[data-copiar]');
        if (c) {
          var txt = c.parentNode.querySelector('pre').textContent;
          var ok = function () { c.textContent = LAB.t('ui.copiado'); setTimeout(function () { c.textContent = LAB.t('ui.copiar'); }, 1400); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { copiarViejo(txt); ok(); });
          else { copiarViejo(txt); ok(); }
          return;
        }
        if (ev.target.closest('[data-agregar]')) { var t = tipoActual; dlg.close(); if (!LAB.sim.activo) LAB.lienzo.soltar(t, null, null, LAB.propsLeccion ? LAB.propsLeccion(t) : null); }
      });
    },
    abrir: function (tipo, pest) {
      var d = LAB.def(tipo); if (!d) return;
      tipoActual = tipo; pestana = pest || 'como';
      render();
      if (!dlg.open) dlg.showModal();
      if (!LAB.fichas[d.id]) LAB.cargarScript('catalogo/fichas/' + (d.ficha || 'basicos') + '.js', function () { if (tipoActual === tipo && dlg.open) render(); });
    }
  };

  function copiarViejo(txt) {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* nada */ }
    ta.remove();
  }
  LAB.copiarTexto = function (txt, cb) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(cb, function () { copiarViejo(txt); if (cb) cb(); });
    else { copiarViejo(txt); if (cb) cb(); }
  };
})(window);
